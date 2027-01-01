// Looks up a player's public games on chess.com or Lichess, and keeps them in this browser (IndexedDB).
// Both services offer these feeds to anyone, with no key or login.
export const SITES = { chesscom: 'chess.com', lichess: 'Lichess' };
const BATCH = 2000;            // how many games one search brings in before it waits to be asked for more
const KEEP = /^(Event|Site|Date|White|Black|Result|WhiteElo|BlackElo|TimeControl|SetUp|FEN)$/;

export class Problem extends Error {}

/* ---- keeping them ---- */
const players = new Map();     // key -> { key, site, name, months, done, games }
const asked = req => new Promise(ok => { req.onsuccess = () => ok(req.result); req.onerror = () => ok(null); });
const database = new Promise(ok => {
  try {
    const r = indexedDB.open('rookery', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('players', { keyPath: 'key' });
      r.result.createObjectStore('games', { keyPath: 'id' }).createIndex('player', 'player');
    };
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch { ok(null); }
});
async function write(act) {
  const db = await database;
  if (!db) return;
  try { const t = db.transaction(['players', 'games'], 'readwrite'); act(t.objectStore('players'), t.objectStore('games')); } catch {}
}
const keep = (p, fresh) => write((ps, gs) => { const { games, loading, full, ...rest } = p; ps.put(rest); for (const g of fresh) gs.put(g); });

let restored;
export const restore = () => restored ??= database.then(async db => {
  if (db) for (const p of await asked(db.transaction('players').objectStore('players').getAll()) ?? []) if (!players.has(p.key)) players.set(p.key, { ...p, games: [], full: false });
});
// Reads a stored player's games the first time they are needed.
export async function fill(p) {
  if (p.full) return;
  const db = await database;
  const stored = db && await asked(db.transaction('games').objectStore('games').index('player').getAll(p.key)) || [];
  if (p.full) return;
  p.full = true; merge(p, stored);
}
export const all = () => [...players.values()];
export const player = key => players.get(key);
export const gameById = id => { for (const p of players.values()) { const g = p.games.find(x => x.id === id); if (g) return g; } };
export const saveGame = g => write((ps, gs) => gs.put(g));
export function forget(key) {
  const p = players.get(key);
  p?.loading?.abort(); players.delete(key);
  write((ps, gs) => { ps.delete(key); gs.index('player').getAllKeys(key).onsuccess = e => e.target.result.forEach(k => gs.delete(k)); });
}
function merge(p, list) {
  const have = new Set(p.games.map(g => g.id)), fresh = list.filter(g => g && !have.has(g.id) && have.add(g.id));
  p.games = [...p.games, ...fresh].sort((a, b) => b.time - a.time);
  return fresh;
}

/* ---- fetching ---- */
let refused = false;
document.addEventListener('securitypolicyviolation', e => { if (/api\.chess\.com|lichess\.org/.test(e.blockedURI)) refused = true; });

async function get(url, p, signal) {
  const site = SITES[p.site];
  let res;
  try { res = await fetch(url, { signal, headers: { Accept: p.site === 'lichess' ? 'application/x-ndjson' : 'application/json' } }); }
  catch (e) {
    if (signal.aborted) throw e;
    await new Promise(ok => setTimeout(ok, 60));
    throw new Problem(refused ? `This copy of Rookery is not allowed to contact ${site}. Name search works on the GitHub Pages copy. Here, you can paste a PGN instead.` : `Could not reach ${site}. Check your connection and try again.`);
  }
  if (res.ok) return res;
  if (res.status === 403) throw new Problem(`${site} turned this request away. If you use a VPN, try without it, or paste a PGN instead.`);
  // Lichess also says "not found" when it will not share games with a visitor, so check that the player exists.
  if (res.status === 404 && p.site === 'lichess' && (await fetch(`https://lichess.org/api/user/${encodeURIComponent(p.name)}`, { signal }).catch(() => null))?.ok)
    throw new Problem(`Lichess knows ${p.name} but would not share their games just now. Try again later, or paste a PGN instead.`);
  if (res.status === 404) throw new Problem(`There is no ${site} player called “${p.name}”. Check the spelling.`);
  if (res.status === 429) throw new Problem(`${site} is asking for a short break. Try again in a minute.`);
  throw new Problem(`${site} answered with an error (${res.status}). Try again in a little while.`);
}

// Finds a player and brings in their games, newest first. Calls `changed` as they arrive.
// Searching again picks up new games, then carries on with older ones.
export async function find(site, text, changed) {
  const name = text.trim().replace(/^@/, '');
  if (!/^[\w-]{2,30}$/.test(name)) throw new Problem('Type a username: letters, numbers, dashes and underscores only.');
  const key = `${site}:${name.toLowerCase()}`;
  await restore();
  const p = players.get(key) ?? { key, site, name, months: [], done: false, games: [], full: true };
  if (p.loading) return p;
  await fill(p);
  const stop = p.loading = new AbortController();
  let room = BATCH;
  const add = list => {
    const fresh = merge(p, list);
    room -= fresh.length;
    const me = fresh.find(g => g.you);
    if (me) p.name = me.you === 'w' ? me.white : me.black;
    players.set(key, p); keep(p, fresh); changed?.(p);
  };
  try { await (site === 'lichess' ? fromLichess : fromChesscom)(p, add, stop.signal, () => room); add([]); }
  catch (e) { if (!stop.signal.aborted) throw e; }
  finally { p.loading = null; if (players.has(key)) changed?.(p); }
  return p;
}

async function fromChesscom(p, add, signal, room) {
  const base = `https://api.chess.com/pub/player/${encodeURIComponent(p.name.toLowerCase())}/games/`;
  const { archives = [] } = await (await get(base + 'archives', p, signal)).json();
  const now = new Date().toISOString().slice(0, 7).replace('-', '/');      // their months run on UTC
  const months = archives.map(u => /\d{4}\/\d{2}$/.exec(u)?.[0]).filter(Boolean).reverse();
  for (const month of months) {
    if (p.months.includes(month)) continue;
    if (room() <= 0) { p.done = false; return; }
    const { games = [] } = await (await get(base + month, p, signal)).json();
    if (month !== now) p.months.push(month);
    add(games.map(g => chesscomGame(g, p)));
  }
  p.done = true;
}

async function fromLichess(p, add, signal, room) {
  const pull = async (query, each) => {
    const res = await get(`https://lichess.org/api/games/user/${encodeURIComponent(p.name)}?pgnInJson=true&opening=true&accuracy=true&lastFen=true&clocks=false&evals=false&${query}`, p, signal);
    const reader = res.body.getReader(), text = new TextDecoder();
    let rest = '', n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      const lines = (rest + (done ? '\n' : text.decode(value, { stream: true }))).split('\n');
      rest = lines.pop();
      const list = lines.filter(l => l.trim()).map(l => lichessGame(JSON.parse(l), p));
      n += list.length;
      if (list.length) each(list);
      if (done) return n;
    }
  };
  // New games are added only once they have all arrived, so that a stop leaves no gap.
  if (p.games.length) { const fresh = []; await pull(`since=${p.games[0].time + 1}`, l => fresh.push(...l)); add(fresh); }
  while (!p.done && room() > 0) {
    const want = Math.min(room(), 500), oldest = p.games.at(-1)?.time;
    if (await pull(`max=${want}${oldest ? `&until=${oldest - 1}` : ''}`, add) < want) p.done = true;
  }
}

/* ---- reading their formats ---- */
const header = (pgn, k) => new RegExp(`^\\[${k} "((?:[^"\\\\]|\\\\.)*)"\\]`, 'm').exec(pgn)?.[1] ?? '';
const day = ms => { const d = new Date(ms), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}.${z(d.getMonth() + 1)}.${z(d.getDate())}`; };

// Drops clock times and spare headers, which make up most of the size.
export function tidy(pgn) {
  const heads = [], body = [];
  for (const line of pgn.split('\n')) { const h = /^\[(\w+) "/.exec(line); if (!h) body.push(line); else if (KEEP.test(h[1])) heads.push(line.trim()); }
  const text = body.join(' ').replace(/\{[^}]*\}/g, ' ').replace(/\b\d+\.\.\.\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const moves = text.split(' ').filter(t => /^[a-hKQRBNO]/.test(t.replace(/^\d+\./, ''))).length;
  return { pgn: heads.join('\n') + '\n\n' + text, moves };
}

function entry(p, id, pgn, more) {
  const t = tidy(pgn), white = header(pgn, 'White') || 'White', black = header(pgn, 'Black') || 'Black', me = p.name.toLowerCase();
  return { id: `${p.key}/${id}`, player: p.key, ...t, white, black, whiteElo: header(pgn, 'WhiteElo'), blackElo: header(pgn, 'BlackElo'), result: header(pgn, 'Result') || '*', you: white.toLowerCase() === me ? 'w' : black.toLowerCase() === me ? 'b' : null, bot: null, date: day(more.time), ...more };
}

function chesscomGame(g, p) {
  if (!g.pgn) return null;
  const slug = header(g.pgn, 'ECOUrl').split('/openings/')[1] ?? '', a = g.accuracies;
  return entry(p, g.uuid ?? g.url, g.pgn, {
    time: g.end_time * 1000, speed: g.time_class ?? '', variant: g.rules && g.rules !== 'chess' ? g.rules : null,
    fen: g.fen ?? null, opening: slug.replace(/(?:-|\.{3})\d+\..*$/, '').replaceAll('-', ' ').trim(), given: a ? [a.white, a.black] : null,
  });
}
function lichessGame(g, p) {
  const a = ['white', 'black'].map(s => g.players?.[s]?.analysis?.accuracy);
  return g.pgn ? entry(p, g.id, g.pgn, {
    time: g.createdAt, speed: g.speed ?? '', variant: ['standard', 'fromPosition'].includes(g.variant) ? null : g.variant,
    fen: g.lastFen ?? null, opening: g.opening?.name ?? '', given: a[0] != null && a[1] != null ? a : null,
  }) : null;
}
