// The archive: every finished or imported game, with reviews one at a time or all together.
import { Chess } from '../vendor/chess.js';
import { Engine } from './engine.js';
import { analyse, judge, accuracyOf } from './analysis.js';
import { portrait } from './birds.js';
import { resultText } from './review.js';
import { games, settings } from './store.js';
import { $, esc, toast, copy } from './ui.js';

const clerk = new Engine();
let go, batch = null, query = '', only = 'all';

export function setup(navigate) {
  go = navigate;
  $('find').oninput = e => { query = e.target.value.toLowerCase(); rows(); };
  $('only').onchange = e => { only = e.target.value; rows(); };
  $('allReview').onclick = reviewAll;
  $('allCopy').onclick = () => copy(games.all().map(g => g.pgn).join('\n\n'), 'All games copied as PGN.');
  $('list').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.closest('li').dataset.id;
    if (b.dataset.do === 'review') go('review', id);
    if (b.dataset.do === 'drop') { const undo = games.remove(id); show(); toast('Game removed.', 'Undo', () => { undo(); show(); }); }
  };
}

const outcome = g => g.result === '1/2-1/2' ? 'draw' : !g.you || g.result === '*' ? 'other' : (g.result === '1-0') === (g.you === 'w') ? 'won' : 'lost';
const due = () => games.all().filter(g => !g.review);

export function show() {
  const n = games.all().length, left = due().length;
  $('none').hidden = n > 0; $('shelf').hidden = !n;
  $('allReview').hidden = !left && !batch;
  $('allReview').textContent = batch ? `Stop (${batch.done} of ${batch.total})` : `Review all ${left} unreviewed`;
  rows();
}

function accuracy(g) {
  if (g.acc === undefined || g.accDepth !== g.review.depth) {
    const c = new Chess(); c.loadPgn(g.pgn);
    const j = judge(c.history({ verbose: true }), g.review);
    g.acc = ['w', 'b'].map(s => accuracyOf(j, s)); g.accDepth = g.review.depth;
    games.save();
  }
  return g.acc;
}

function rows() {
  const list = games.all().filter(g => (only === 'all' || outcome(g) === only) && `${g.white} ${g.black} ${g.opening}`.toLowerCase().includes(query));
  $('list').innerHTML = list.slice(0, 200).map(g => {
    const o = outcome(g), a = g.review && accuracy(g);
    return `<li data-id="${g.id}">${portrait(g.bot ?? 'you')}<div><b>${esc(g.white)} – ${esc(g.black)}</b><small>${[g.opening || 'Unnamed opening', `${Math.ceil(g.moves / 2)} moves`, g.date.replaceAll('.', '-').replaceAll('-??', '')].filter(Boolean).map(esc).join(', ')}</small></div>
<span class="how ${o}">${{ won: 'Won', lost: 'Lost', draw: 'Draw' }[o] ?? esc(resultText(g))}</span><span class="acc">${a ? `${a.map(x => x?.toFixed(0) ?? '–').join(' / ')}<small>accuracy</small>` : ''}</span>
<button type="button" data-do="review">${g.review ? 'Open review' : 'Review'}</button><button type="button" data-do="drop" class="plain" aria-label="Remove ${esc(g.white)} against ${esc(g.black)}">Remove</button></li>`;
  }).join('') || '<li class="none">No games match.</li>';
}

async function reviewAll() {
  if (batch) { clerk.cancel(); batch = null; return show(); }
  const jobs = due(), mine = batch = { done: 0, total: jobs.length };
  show();
  for (const g of jobs) {
    const c = new Chess(); c.loadPgn(g.pgn);
    const moves = c.history({ verbose: true });
    let data;
    try { data = await analyse(clerk, moves, { depth: +settings.depth, start: moves[0].before }); }
    catch (e) { toast(e.message); break; }
    if (batch !== mine || !data) return;
    if (games.get(g.id)) g.review ??= data;
    games.save(); mine.done++; show();
  }
  batch = null; show();
  if (mine.done === mine.total) toast(`Reviewed ${mine.total} game${mine.total > 1 ? 's' : ''}.`);
}
