// The Games page: your own games and any player you look up, with filters, sorting and bulk reviews.
import { badge } from './badges.js';
import { Chess } from '../vendor/chess.js';
import { Engine } from './engine.js';
import { KINDS, analyse, summarise, upToDate, resultText } from './analysis.js';
import { portrait } from './birds.js';
import { pieceSvg } from './pieces.js';
import * as players from './players.js';
import { games, settings, saveSettings } from './store.js';
import { $, esc, toast, copy, segmented, lookupForm, wireLookup, mini } from './ui.js';

const PAGE = 60, FEW = 25;
const crew = Array.from({ length: Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)) }, () => new Engine());
const pick = { result: 'all', brilliant: false, tricky: false, sort: 'new', text: '' };
let go, batch = null, limit = PAGE, trouble = '', shown = false;

const here = () => players.player(settings.shelf);          // the player on show, or undefined for your own games
const shelf = () => here()?.games ?? games.all();
const number = n => n.toLocaleString();

export function setup(navigate) {
  go = navigate;
  $('lookup').innerHTML = lookupForm('look', settings);
  wireLookup('look', lookup);
  $('shelves').onclick = e => { const b = e.target.closest('button'); if (b) { saveSettings({ shelf: b.dataset.key }); trouble = ''; reset(); show(); } };
  $('results').onchange = e => { pick.result = e.target.value; reset(); list(); };
  $('withBrilliant').onchange = e => { pick.brilliant = e.target.checked; reset(); list(); };
  $('withTricky').onchange = e => { pick.tricky = e.target.checked; reset(); list(); };
  $('sort').onchange = e => { pick.sort = e.target.value; reset(); list(); };
  $('search').oninput = e => { pick.text = e.target.value.toLowerCase(); reset(); list(); };
  $('more').onclick = () => { limit += PAGE; list(); };
  $('allCopy').onclick = () => copy(sorted().map(g => g.pgn).join('\n\n'), 'Copied as PGN.');
  $('status').onclick = e => {
    const what = e.target.dataset.do, p = here();
    if (what === 'stop') p.loading?.abort();
    if (what === 'older' || what === 'new') lookup(p.site, p.name);
    if (what === 'forget') { saveSettings({ shelf: '' }); players.forget(p.key); reset(); show(); toast(`${p.name} removed from this page.`); }
  };
  $('scan').onclick = e => {
    const what = e.target.dataset.do;
    if (what === 'halt') { batch = null; crew.forEach(c => c.cancel()); list(); }
    if (what === 'few') reviewMany(due().slice(0, FEW));
    if (what === 'every') reviewMany(due());
  };
  $('list').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.closest('li').dataset.id;
    if (b.dataset.do === 'review') go('review', id);
    if (b.dataset.do === 'drop') { const undo = games.remove(id); show(); toast('Game removed.', 'Undo', () => { undo(); show(); }); }
  };
}
const reset = () => { limit = PAGE; };

export function hide() { shown = false; }
export async function show() {
  shown = true;
  await players.restore();
  const p = here();
  if (p && !p.full) { await players.fill(p); }
  frame();
}

// Searches for a player and shows their games as they come in.
export async function lookup(site, name) {
  trouble = ''; saveSettings({ site });
  $('status').textContent = `Looking for ${name.trim()} on ${players.SITES[site]}`;
  let last = 0, timer;
  const changed = p => {
    if (settings.shelf !== p.key && !changed.opened) { changed.opened = true; saveSettings({ shelf: p.key }); reset(); }
    clearTimeout(timer);
    const wait = Math.max(0, 400 - (Date.now() - last));
    timer = setTimeout(() => { last = Date.now(); if (shown) frame(); }, wait);
  };
  try {
    const p = await players.find(site, name, changed);
    if (!p.games.length) trouble = `${p.name} has no finished games on ${players.SITES[site]}.`;
  } catch (e) { trouble = e instanceof players.Problem ? e.message : `Something went wrong: ${e.message}`; }
  if (shown) frame();
}

function frame() {
  const p = here(), n = shelf().length, tabs = [['', `My games`, games.all().length], ...players.all().map(x => [x.key, `${x.name}, ${players.SITES[x.site]}`, x.full ? x.games.length : null])];
  $('shelves').hidden = tabs.length < 2;
  $('shelves').innerHTML = tabs.map(([k, t, c]) => `<button type="button" data-key="${esc(k)}" aria-pressed="${k === (p?.key ?? '')}">${esc(t)}${c == null ? '' : ` <small>${number(c)}</small>`}</button>`).join('');
  $('status').innerHTML = (trouble ? `<p class="error" role="alert">${esc(trouble)}</p>` : '') + (p ? `<p>${p.loading ? `Loading games: ${number(n)} so far` : p.done ? `All ${number(n)} games by ${esc(p.name)}` : `The newest ${number(n)} games by ${esc(p.name)}`}</p>${p.loading ? '<button type="button" data-do="stop">Stop</button>' : `${p.done ? '<button type="button" data-do="new">Check for new games</button>' : '<button type="button" data-do="older">Load older games</button>'}<button type="button" data-do="forget" class="plain">Remove player</button>`}` : '');
  record();
  $('none').hidden = n > 0 || !!p; $('shelf').hidden = !n;
  list();
}

/* ---- filtering and sorting ---- */
// Unfinished games, variants, and games where your side is not known count as "other".
const outcome = g => g.variant || g.result === '*' ? 'other' : g.result === '1/2-1/2' ? 'draw' : !g.you ? 'other' : (g.result === '1-0') === (g.you === 'w') ? 'win' : 'loss';
const reviewable = g => !g.variant && !g.unreadable && g.moves > 0;
const due = () => matches(false).filter(g => !g.review && reviewable(g));
const side = (g, pair) => g.you ? pair[g.you === 'w' ? 0 : 1] : null;

// Reviews graded by older rules are graded again one at a time, so that a long list does not freeze the page.
const older = new Set();
function regrade() {
  const [g] = older;
  if (!shown) return older.clear();
  older.delete(g);
  if (g.review && !upToDate(g)) { summarise(g); games.save(g); }
  older.size ? setTimeout(regrade, 20) : (record(), list());
}
function sum(g) {
  if (!g.review || upToDate(g)) return g.review ? g.sum : null;
  if (g.sum) { older.add(g); if (older.size === 1) setTimeout(regrade, 20); return g.sum; }
  summarise(g); games.save(g);
  return g.sum;
}
function accuracy(g) {
  const pair = sum(g)?.acc ?? g.given;
  return pair ? side(g, pair) ?? Math.max(...pair.filter(x => x != null)) : null;
}
const count = (g, kind) => { const s = sum(g); return s ? side(g, s[kind]) ?? s[kind][0] + s[kind][1] : 0; };

function matches(moves = true, result = pick.result) {
  return shelf().filter(g => (result === 'all' || outcome(g) === result)
    && (!pick.text || `${g.white} ${g.black} ${g.opening}`.toLowerCase().includes(pick.text))
    && (!moves || !(pick.brilliant || pick.tricky) || pick.brilliant && count(g, 'brilliant') > 0 || pick.tricky && count(g, 'tricky') > 0));
}
function sorted() {
  const list = matches();
  if (pick.sort === 'old') return list.reverse();
  if (pick.sort === 'new') return list;
  const way = pick.sort === 'high' ? -1 : 1, keyed = list.map(g => [accuracy(g), g]);
  return keyed.sort(([a], [b]) => a == null ? (b == null ? 0 : 1) : b == null ? -1 : (a - b) * way).map(x => x[1]);
}

// Games saved before positions were kept get theirs when they scroll into view.
const sight = new IntersectionObserver(seen => {
  for (const { target, isIntersecting } of seen) {
    if (!isIntersecting) continue;
    sight.unobserve(target);
    const g = games.get(target.dataset.id);
    try { const c = new Chess(); c.loadPgn(g.pgn); g.fen = c.fen(); games.save(g); target.querySelector('.tile').outerHTML = mini(g.fen, g.you ?? 'w'); } catch {}
  }
}, { rootMargin: '200px' });

// Wins, draws and losses as one bar, with the average accuracy and the favourite opening.
function record() {
  const all = shelf().filter(g => ['win', 'draw', 'loss'].includes(outcome(g))), n = { win: 0, draw: 0, loss: 0 }, opened = new Map();
  for (const g of all) { n[outcome(g)]++; if (g.opening) opened.set(g.opening, (opened.get(g.opening) ?? 0) + 1); }
  const marks = shelf().map(accuracy).filter(x => x != null), top = [...opened].sort((a, b) => b[1] - a[1])[0];
  $('record').hidden = all.length < 3;
  $('record').innerHTML = `<div><b>${Math.round(n.win / all.length * 100)}%</b><span>of ${number(all.length)} games won</span><div class="wdl" role="img" aria-label="${n.win} won, ${n.draw} drawn, ${n.loss} lost">${['win', 'draw', 'loss'].map(k => n[k] ? `<i class="${k}" style="flex:${n[k]}"></i>` : '').join('')}</div></div>${marks.length ? `<div><b>${(marks.reduce((a, b) => a + b, 0) / marks.length).toFixed(1)}</b><span>average accuracy over ${number(marks.length)} game${marks.length > 1 ? 's' : ''}</span></div>` : ''}${top && top[1] > 1 ? `<div><b class="words">${esc(top[0])}</b><span>favourite opening, ${number(top[1])} times</span></div>` : ''}`;
}

/* ---- drawing ---- */
function list() {
  const found = sorted(), left = due().length, done = shelf().filter(g => g.review).length;
  const counts = { all: 0, win: 0, draw: 0, loss: 0, other: 0 };
  for (const g of matches(true, 'all')) { counts.all++; counts[outcome(g)]++; }
  const focus = document.activeElement?.id;
  $('results').innerHTML = segmented('result', 'Result', [['all', 'All'], ['win', 'Win'], ['draw', 'Draw'], ['loss', 'Loss'], ['other', 'Other']].map(([v, t]) => [v, `${t}<small>${number(counts[v])}</small>`]), pick.result);
  if (focus?.startsWith('result-')) $(focus)?.focus();
  const hunting = pick.brilliant || pick.tricky || pick.sort === 'high' || pick.sort === 'low';
  $('scan').hidden = !left && !batch;
  $('scan').innerHTML = batch ? `<p>Reviewing: ${number(batch.done)} of ${number(batch.total)} done</p><button type="button" data-do="halt">Stop</button>`
    : `<p>${hunting ? `${pick.brilliant || pick.tricky ? 'Brilliant and tricky moves are found by reviewing a game.' : 'Games without an accuracy come last until they are reviewed.'} ` : ''}${number(done)} of ${number(shelf().length)} reviewed.</p>${left > FEW ? `<button type="button" data-do="few" class="main">Review the next ${FEW}</button><button type="button" data-do="every">Review all ${number(left)}</button>` : `<button type="button" data-do="every" class="main">Review ${left === 1 ? 'the last one' : `all ${left}`}</button>`}`;
  const keepRow = document.activeElement?.closest?.('#list li')?.dataset.id, keepDo = document.activeElement?.dataset?.do;
  $('list').innerHTML = found.slice(0, limit).map(row).join('') || `<li class="none">${(pick.brilliant || pick.tricky) && left ? 'None found yet. Review more games to look for them.' : 'No games match.'}</li>`;
  for (const li of $('list').children) { const g = li.dataset.id && games.get(li.dataset.id); if (g && !g.fen && reviewable(g)) sight.observe(li); }
  if (keepRow) $('list').querySelector(`li[data-id="${CSS.escape(keepRow)}"] [data-do="${keepDo}"]`)?.focus({ preventScroll: true });
  $('more').hidden = found.length <= limit;
  $('more').textContent = `Show more (${number(found.length - limit)} left)`;
}

function row(g) {
  const o = outcome(g), s = sum(g), acc = accuracy(g), who = (n, e) => `${esc(n)}${e ? ` <small>${esc(e)}</small>` : ''}`;
  const marks = s ? ['brilliant', 'tricky'].map(k => [k, count(g, k)]).filter(x => x[1]).map(([k, n]) => `<span title="${KINDS[k].name}">${badge(k)}${n}</span>`).join('') : '';
  const about = [g.opening || 'Unnamed opening', `${Math.ceil(g.moves / 2)} moves`, g.speed, (g.date ?? '').replaceAll('.', '-').replaceAll('-??', '')].filter(Boolean).map(esc).join(', ');
  const tile = `<span class="shot">${g.fen && !g.variant ? mini(g.fen, g.you ?? 'w') : `<span class="tile">${pieceSvg((g.you ?? 'w') + 'k')}</span>`}${g.bot ? portrait(g.bot) : ''}</span>`;
  return `<li data-id="${esc(g.id)}">${tile}<div><b>${who(g.white, g.whiteElo)} – ${who(g.black, g.blackElo)}</b><small>${about}</small></div>
<span class="how ${o}">${{ win: 'Win', loss: 'Loss', draw: 'Draw' }[o] ?? (g.variant ? 'Variant' : esc(resultText(g)))}</span><span class="marks2">${marks}</span>
<span class="acc">${acc != null ? `${acc.toFixed(1)}<small>${s ? 'accuracy' : esc(players.SITES[players.player(g.player)?.site] ?? 'accuracy')}</small>` : ''}</span>
${reviewable(g) ? `<button type="button" data-do="review">${g.review ? 'Open review' : 'Review'}</button>` : '<small class="cannot">No review</small>'}${g.player ? '' : `<button type="button" data-do="drop" class="plain" aria-label="Remove ${esc(g.white)} against ${esc(g.black)}">Remove</button>`}</li>`;
}

/* ---- reviewing many ---- */
async function reviewMany(queue) {
  if (!queue.length || batch) return;
  const mine = batch = { done: 0, total: queue.length };
  list();
  await Promise.all(crew.map(async engine => {
    while (batch === mine && queue.length) {
      const g = queue.shift();
      if (!g.review) {
        let moves;
        try { const c = new Chess(); c.loadPgn(g.pgn); moves = c.history({ verbose: true }); } catch { moves = []; }
        if (!moves.length) { g.unreadable = true; games.save(g); mine.total--; continue; }
        let data;
        try { data = await analyse(engine, moves, { depth: +settings.depth, start: moves[0].before }); }
        catch (e) { if (batch === mine) { batch = null; toast(e.message); } return; }
        if (batch !== mine || !data) return;
        g.review ??= data; summarise(g); games.save(g);
      }
      mine.done++;
      if (shown) list();
    }
  }));
  if (batch !== mine) return;
  batch = null;
  if (shown) list();
  toast(`Reviewed ${number(mine.done)} game${mine.done === 1 ? '' : 's'}.`);
}
