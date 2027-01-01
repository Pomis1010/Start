// Choosing a bird, and playing a game against it (or against someone beside you).
import { Chess } from '../vendor/chess.js';
import { BOTS, chooseMove, uci } from './bots.js';
import { portrait } from './birds.js';
import { Engine } from './engine.js';
import { openingName } from './openings.js';
import { games, live, settings, saveSettings } from './store.js';
import { play as sound, soundFor } from './sound.js';
import { $, esc, botById, say, toast, today, strip, moveList, segmented } from './ui.js';

const engine = new Engine();
const CLOCKS = [['0', 'None'], ['180', '3 min'], ['300-3', '5 + 3'], ['600', '10 min']];
let board, go, g = null, shown = false;

const rating = b => b.rating ? `about ${b.rating}` : 'not yet weighed';
const other = s => s === 'w' ? 'b' : 'w';
const clockText = ms => { const s = Math.max(0, ms) / 1000; return s < 10 ? s.toFixed(1) : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; };
const any = list => list[Math.floor(Math.random() * list.length)];

export function setup(theBoard, navigate) {
  board = theBoard; go = navigate;
  const saved = live.get();
  if (saved) {
    try {
      const chess = new Chess();
      for (const m of saved.moves) chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
      g = { ...saved, bot: botById(saved.bot) ?? null, chess, at: saved.moves.length, since: null, calm: 0, line: '', over: null };
      g.line = g.bot ? 'There you are. Your move?' : '';
    } catch { live.set(null); }
  }
  setInterval(tick, 200);
  addEventListener('pagehide', persist);
}

export function show() {
  shown = true;
  board.arrows([]);
  if (g) { panel(); draw(true); if (g.base && !g.over && g.chess.history().length) g.since = Date.now(); botTurn(); }
  else chooser();
}
export function hide() { shown = false; if (g && !g.over) { bank(); g.since = null; persist(); } engine.cancel(); g && (g.busy = false); }

/* ---- choosing ---- */
function chooser() {
  const b = botById(settings.bot) ?? BOTS.at(-1);
  document.body.classList.add('choosing');
  document.documentElement.style.setProperty('--dread', '0%');
  const chess = new Chess(), you = settings.side === 'b' ? 'b' : 'w';
  board.movable = null; board.face(you); board.set(chess.fen(), { still: true });
  const strips = pick => {
    strip($('far'), { name: pick.name, note: pick.kind, bird: pick.id, chess, side: other(you) });
    strip($('near'), { name: 'You', bird: 'you', chess, side: you });
  };
  strips(b);
  $('panel').innerHTML = `<h1>Pick a bird to play</h1>
<div id="hero" class="hero"></div>
<div class="roster" role="radiogroup" aria-label="Opponents">${BOTS.map(x => `<button type="button" role="radio" data-id="${x.id}" aria-checked="${x === b}">${portrait(x.id)}<b>${x.name}</b><small>${x.rating ?? '?'}</small></button>`).join('')}</div>
<div class="two">${segmented('side', 'You play', [['w', 'White'], ['r', 'Either'], ['b', 'Black']], settings.side)}${segmented('clock', 'Clock', CLOCKS, settings.clock)}</div>
<button type="button" class="main" id="start"></button>
<button type="button" class="plain" id="pair">Two players on this board</button>
<p class="fine">Every bird is free from the start. Ratings are rough guides.</p>`;
  const hero = x => {
    $('hero').innerHTML = `${portrait(x.id)}<div><h2>${x.name}</h2><p>${x.kind}, ${rating(x)}</p><p>${x.about}</p></div><q>${x.say.start}</q>`;
    $('start').textContent = `Play ${x.name}`;
  };
  hero(b);
  const roster = $('panel').querySelector('.roster');
  roster.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    for (const o of roster.children) o.setAttribute('aria-checked', o === t);
    saveSettings({ bot: t.dataset.id }); hero(botById(t.dataset.id)); strips(botById(t.dataset.id));
  };
  $('panel').onchange = e => { if (e.target.name) saveSettings({ [e.target.name]: e.target.value }); };
  $('start').onclick = () => begin(botById(settings.bot));
  $('pair').onclick = () => begin(null);
}

function begin(bot) {
  const you = !bot ? 'w' : settings.side === 'r' ? any(['w', 'b']) : settings.side;
  const [base, inc = 0] = settings.clock.split('-').map(Number);
  g = { bot, you, chess: new Chess(), base: base * 1000, inc: inc * 1000, left: { w: base * 1000, b: base * 1000 }, since: null, at: 0, over: null, calm: 0, line: bot?.say.start ?? '' };
  persist(); panel(); draw(true); botTurn();
  if (bot) say(`Game started. You are ${you === 'w' ? 'White' : 'Black'} against ${bot.name}.`);
}

function persist() {
  if (!g || g.over) return;
  live.set({ bot: g.bot?.id ?? null, you: g.you, base: g.base, inc: g.inc, left: { ...g.left, [g.chess.turn()]: remaining(g.chess.turn()) }, moves: g.chess.history({ verbose: true }).map(uci) });
}

/* ---- the game ---- */
const remaining = s => g.left[s] - (g.since && g.chess.turn() === s ? Date.now() - g.since : 0);
function bank() { if (g.since) { const s = g.chess.turn(); g.left[s] = remaining(s); g.since = Date.now(); } }
function tick() {
  if (!shown || !g?.base || g.over || !g.since) return;
  const s = g.chess.turn();
  if (remaining(s) <= 0) {
    g.left[s] = 0; g.since = null;
    const bare = g.chess.board().flat().filter(c => c && c.color !== s).length === 1;
    return finish(bare ? '1/2-1/2' : s === 'w' ? '0-1' : '1-0', bare ? 'Time ran out, but a lone king cannot win' : 'on time');
  }
  for (const [id, side] of [['far', other(board.side)], ['near', board.side]]) { const t = $(id).querySelector('time'); if (t) { t.textContent = clockText(remaining(side)); t.classList.toggle('low', remaining(side) < 20000); } }
}

function panel() {
  document.body.classList.remove('choosing');
  $('panel').onchange = null;
  $('panel').innerHTML = `${g.bot ? '<div id="talk" class="hero talk"></div>' : '<h1>Two players</h1>'}
<div id="result" class="result" hidden></div><p id="opening" class="fine"></p><ol id="moves" class="moves"></ol>
<div class="nav"><button type="button" id="first" aria-label="First position">⏮</button><button type="button" id="back" aria-label="Back one move">◀</button><button type="button" id="next" aria-label="Forward one move">▶</button><button type="button" id="latest" aria-label="Latest position">⏭</button></div>
<div class="tools" id="tools"><button type="button" id="undo">Take back</button><button type="button" id="hint">Hint</button><button type="button" id="turn">Flip board</button><button type="button" id="resign">${g.bot ? 'Resign' : 'End game'}</button></div>`;
  $('first').onclick = () => step(-999); $('back').onclick = () => step(-1); $('next').onclick = () => step(1); $('latest').onclick = () => step(999);
  $('undo').onclick = undo; $('hint').onclick = hint;
  $('turn').onclick = () => { board.face(other(board.side)); g.faced = board.side; draw(true); };
  $('resign').onclick = e => {
    if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = g.bot ? 'Really resign?' : 'Really end?'; setTimeout(() => { if (e.target.isConnected) { delete e.target.dataset.sure; e.target.textContent = g?.bot ? 'Resign' : 'End game'; } }, 3000); return; }
    if (!g.bot) return finish('*', 'Game ended early');
    finish(g.you === 'w' ? '0-1' : '1-0', 'by resignation');
  };
  board.onMove = m => move(m);
}

export function step(n) {
  if (!g || !shown) return;
  const end = g.chess.history().length, to = Math.max(0, Math.min(end, g.at + n));
  if (to !== g.at) { g.at = to; draw(Math.abs(n) > 1); }
}

function draw(still) {
  const moves = g.chess.history({ verbose: true }), here = g.at === moves.length, last = moves[g.at - 1];
  const turn = g.chess.turn(), side = g.faced ?? (g.bot ? g.you : 'w');
  const fen = last ? last.after : moves[0]?.before ?? g.chess.fen(), now = here ? g.chess : new Chess(fen);
  board.movable = here && !g.over ? (g.bot ? (turn === g.you ? g.you : null) : 'both') : null;
  board.face(side); board.arrows([]); board.set(fen, { last, still });
  for (const [id, s] of [['far', other(side)], ['near', side]]) {
    const mine = !g.bot || s === g.you;
    strip($(id), { name: mine ? (g.bot ? 'You' : s === 'w' ? 'White' : 'Black') : g.bot.name, note: mine ? '' : g.bot.rating ?? '', bird: mine ? 'you' : g.bot.id, calm: g.calm, chess: now, side: s, turn: !g.over && turn === s, clock: g.base ? clockText(remaining(s)) : '' });
  }
  if (g.bot) {
    $('talk').innerHTML = `${portrait(g.bot.id, g.calm)}<q>${esc(g.line)}</q>`;
    document.documentElement.style.setProperty('--dread', g.bot.id === 'puddle' ? Math.round(g.calm * 78) + '%' : '0%');
  }
  $('opening').textContent = openingName(moves.map(m => m.after)) || '';
  moveList($('moves'), moves, g.at, i => { g.at = i; draw(true); });
  $('first').disabled = $('back').disabled = !g.at; $('next').disabled = $('latest').disabled = here;
  $('undo').disabled = !moves.length || (g.bot && moves.length === 1 && g.you === 'b');
  $('hint').disabled = !board.movable;
  $('tools').hidden = !!g.over;
  $('result').hidden = !g.over;
}

function move(m) {
  if (g.over) return;
  const side = g.chess.turn();
  bank();
  const mv = g.chess.move(m);
  if (g.base) { if (g.chess.history().length > 1) g.left[side] += g.since ? g.inc : 0; g.since = Date.now(); }
  g.at = g.chess.history().length;
  soundFor(mv);
  say(`${g.bot && side !== g.you ? g.bot.name : side === 'w' ? 'White' : 'Black'}: ${mv.san}`);
  speak(mv, side);
  persist();
  draw();
  const c = g.chess;
  if (c.isCheckmate()) return finish(side === 'w' ? '1-0' : '0-1', 'by checkmate');
  if (c.isStalemate()) return finish('1/2-1/2', 'Stalemate');
  if (c.isInsufficientMaterial()) return finish('1/2-1/2', 'Not enough pieces left to win');
  if (c.isThreefoldRepetition()) return finish('1/2-1/2', 'The same position came up three times');
  if (c.isDrawByFiftyMoves()) return finish('1/2-1/2', 'Fifty moves without a capture or pawn move');
  botTurn();
}

function speak(mv, side) {
  const b = g.bot;
  if (!b) return;
  const theirs = side !== g.you, n = g.chess.history().length;
  let line;
  if (theirs && mv.san.includes('+') && Math.random() < .6) line = b.say.check;
  else if (b.mood) {
    const mood = g.calm > .66 ? 2 : g.calm > .25 ? 1 : 0;
    if (theirs && (mood !== g.mood || n - (g.spoke ?? 0) >= 6) && n > 2) { line = any(b.mood[mood].filter(x => x !== g.line)); g.mood = mood; }
  } else if (mv.captured && Math.random() < .55) line = theirs ? b.say.capture : b.say.lost;
  if (line) { g.line = line; g.spoke = n; }
}

async function botTurn() {
  if (!shown || !g?.bot || g.over || g.busy || g.chess.turn() === g.you) return;
  const mine = g, n = g.chess.history().length, began = Date.now();
  g.busy = true;
  let r;
  try { r = await chooseMove(engine, g.bot, g.chess); }
  catch (e) { g.busy = false; return toast(e.message, 'Try again', () => location.reload()); }
  const wait = (mine.base && mine.base < 200000 ? 250 : 520) + Math.random() * 350 - (Date.now() - began);
  if (wait > 0) await new Promise(ok => setTimeout(ok, wait));
  if (mine !== g) return;
  g.busy = false;
  if (!r?.move || g.over || !shown || g.chess.history().length !== n || g.chess.turn() === g.you) return;
  const edge = r.score * (g.you === 'w' ? -1 : 1);
  g.calm = Math.max(0, Math.min(1, edge / 800));
  move({ from: r.move.from, to: r.move.to, promotion: r.move.promotion });
}

function undo() {
  engine.cancel(); g.busy = false;
  g.chess.undo();
  if (g.bot && g.chess.turn() !== g.you) g.chess.undo();
  g.at = g.chess.history().length;
  if (g.since) g.since = Date.now();
  persist(); draw(); botTurn();
}

async function hint() {
  const h = g.chess.history({ verbose: true }), n = h.length, mine = g;
  $('hint').disabled = true;
  try {
    const r = await engine.search({ fen: h[0]?.before ?? g.chess.fen(), moves: h.map(uci), depth: 13, whiteToMove: g.chess.turn() === 'w' });
    if (r?.best && mine === g && g.chess.history().length === n && g.at === n) board.arrows([{ from: r.best.slice(0, 2), to: r.best.slice(2, 4) }]);
  } catch (e) { toast(e.message); }
  if (mine === g && $('hint')) $('hint').disabled = !board.movable;
}

function finish(result, why) {
  engine.cancel(); bank();
  g.over = { result, why }; g.since = null; g.busy = false;
  live.set(null);
  const won = result === '1/2-1/2' ? null : result === (g.you === 'w' ? '1-0' : '0-1');
  const b = g.bot;
  if (b) g.line = won == null ? b.say.draw : won ? b.say.lose : b.say.win;
  const names = { [g.you]: b ? 'You' : 'White', [other(g.you)]: b ? b.name : 'Black' };
  const head = result === '*' ? 'Game ended' : won == null ? 'Draw' : b ? (won ? 'You won' : `${b.name} won`) : `${result === '1-0' ? 'White' : 'Black'} won`;
  const text = why.startsWith('by') || why.startsWith('on') ? `${head} ${why}` : `${head}. ${why}.`;
  const moves = g.chess.history({ verbose: true });
  let saved = null;
  if (moves.length > 1) {
    for (const [k, v] of [['Event', 'Rookery game'], ['Site', 'Rookery'], ['Date', today()], ['Round', '-'], ['White', names.w], ['Black', names.b], ['Result', result]]) g.chess.setHeader(k, v);
    saved = games.add({ date: today(), white: names.w, black: names.b, result, pgn: g.chess.pgn(), you: b ? g.you : null, bot: b?.id ?? null, moves: moves.length, opening: openingName(moves.map(m => m.after)) });
  }
  sound('end'); say(text); draw();
  $('result').innerHTML = `<h2>${esc(text)}</h2><div>${saved ? '<button type="button" class="main" id="toReview">Review this game</button>' : ''}<button type="button" id="again">Rematch</button><button type="button" id="fresh">New game</button></div>`;
  if (saved) $('toReview').onclick = () => { const id = saved.id; g = null; go('review', id); };
  $('again').onclick = () => begin(b);
  $('fresh').onclick = () => { g = null; chooser(); };
  (($('toReview') ?? $('again'))).focus({ preventScroll: true });
}
