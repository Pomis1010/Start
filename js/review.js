// Stepping through a game with the engine's view of every move, trying other moves, and practising mistakes.
import { Chess } from '../vendor/chess.js';
import { uci } from './bots.js';
import { Engine, MATE } from './engine.js';
import { KINDS, WEAK, analyse, judge, accuracyOf, summarise, explain, resultText, scoreText, winChance, finalScore, sanOf } from './analysis.js';
import { openingName } from './openings.js';
import { portrait } from './birds.js';
import { setScene, setDread } from './scenes.js';
import { games, settings, saveSettings } from './store.js';
import { soundFor } from './sound.js';
import { $, esc, say, toast, copy, strip, moveList, lookupForm, wireLookup } from './ui.js';

const engine = new Engine();
const SAMPLE = '[Event "Paris Opera"]\n[Date "1858.??.??"]\n[White "Paul Morphy"]\n[Black "Duke of Brunswick and Count Isouard"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';
let board, lookup, r = null, shown = false;
export const draft = { text: '' };

const other = s => s === 'w' ? 'b' : 'w';
const observer = new ResizeObserver(() => graph());

export function setup(theBoard, search) { board = theBoard; lookup = search; }
export function show(id) {
  shown = true;
  $('choose').hidden = true; $('stage').hidden = false; setDread(0);
  $('gauge').hidden = false;
  board.onMove = tryMove;
  if (id) open(id); else if (r) { panel(); draw(true); if (r.game && !r.data) run(); } else landing();
}
export function hide() { shown = false; $('gauge').hidden = true; board.stamp(null); engine.cancel(); observer.disconnect(); }

/* ---- bringing games in ---- */
// Splits pasted text into games and files each one. Returns the new entries.
export function importPgn(text, user) {
  const added = [], failed = [];
  const parts = text.replace(/\r/g, '').split(/\n\s*\n(?=\s*\[Event )/).map(s => s.trim()).filter(Boolean);
  for (const part of parts) {
    const c = new Chess();
    try { c.loadPgn(part, { strict: false }); } catch (e) { failed.push(e); continue; }
    const moves = c.history({ verbose: true }), h = c.getHeaders();
    if (!moves.length) { failed.push(new Error('No moves found')); continue; }
    const white = h.White && h.White !== '?' ? h.White : 'White', black = h.Black && h.Black !== '?' ? h.Black : 'Black';
    const me = user.trim().toLowerCase();
    added.push(games.add({ date: /^\d/.test(h.Date ?? '') ? h.Date : '', white, black, result: h.Result || '*', pgn: c.pgn(), you: me && white.toLowerCase() === me ? 'w' : me && black.toLowerCase() === me ? 'b' : null, bot: null, moves: moves.length, opening: openingName(moves.map(m => m.after)), fen: c.fen() }));
  }
  return { added, failed: failed.length };
}

function landing() {
  r = null;
  board.movable = null; board.face('w'); board.arrows([]);
  begin(new Chess(), null); setScene('minerva');
  $('panel').innerHTML = `<div class="perch">${portrait('minerva', { cut: true })}<q>Bring me a game. Yours, or anybody\u2019s.</q></div><section class="card"><h1>Review any game, free</h1>
${lookupForm('seek', settings)}
<h2>Or paste a game</h2>
<p>On chess.com, open the game, choose Share, then copy the PGN. One PGN or a whole file of them both work.</p>
<label for="pgn">PGN</label><textarea id="pgn" rows="4" spellcheck="false" placeholder="1. e4 e5 2. Nf3 Nc6 ..."></textarea>
<label for="user">Your username in those games (optional)</label><input id="user" autocomplete="off" value="${esc(settings.user)}">
<p id="pgnError" class="error" role="alert" hidden></p>
<button type="button" class="main" id="add">Review</button>
<div class="tools"><label class="file">Open a .pgn file<input type="file" id="file" accept=".pgn,.txt"></label><button type="button" id="sample">Try a famous game</button></div>
<p class="fine">Or just move the pieces to explore from the starting position.</p></section>`;
  wireLookup('seek', lookup);
  $('pgn').value = draft.text;
  $('pgn').oninput = e => { draft.text = e.target.value; };
  $('user').onchange = e => saveSettings({ user: e.target.value });
  const take = text => {
    saveSettings({ user: $('user').value });
    const { added, failed } = importPgn(text, settings.user);
    if (!added.length) { $('pgnError').textContent = 'That does not read as a chess game. Check that the whole PGN was copied, moves included.'; $('pgnError').hidden = false; return; }
    draft.text = '';
    if (added.length > 1 || failed) toast(`Added ${added.length} game${added.length > 1 ? 's' : ''}${failed ? `, and skipped ${failed} that could not be read` : ''}.`);
    if (added.length > 1) { saveSettings({ shelf: '' }); location.hash = 'games'; } else open(added[0].id);
  };
  $('add').onclick = () => take($('pgn').value);
  $('sample').onclick = () => take(SAMPLE);
  $('file').onchange = async e => { const f = e.target.files[0]; if (f) take(await f.text()); };
  draw(true);
}

function begin(chess, game) {
  const moves = chess.history({ verbose: true });
  r = { game, moves, start: moves[0]?.before ?? chess.fen(), at: 0, data: game?.review ?? null, side: null, practice: null, face: game?.you ?? 'w' };
  r.judged = r.data && judge(moves, r.data);
}

export function open(id) {
  const game = games.get(id);
  if (!game) return landing();
  engine.cancel();
  const c = new Chess();
  try { c.loadPgn(game.pgn); } catch { toast('That game could not be read.'); return landing(); }
  begin(c, game); panel(); draw(true); scrollTo(0, 0);
  if (!r.data) run();
}

async function run(depth = +settings.depth) {
  const mine = r;
  mine.data = mine.judged = null; panel(); draw(true);
  let data;
  try {
    data = await analyse(engine, mine.moves, { depth, start: mine.start }, (done, total) => {
      if (mine !== r || !shown || !$('bar')) return;
      $('bar').value = done / total; $('barText').textContent = `Reading the game: move ${Math.min(done, total - 1)} of ${total - 1}`;
    });
  } catch (e) { if (mine === r && $('barText')) $('barText').textContent = e.message; return; }
  if (!data) return;
  mine.game.review = data; summarise(mine.game); games.save(mine.game);
  if (mine !== r || !shown) return;
  r.data = data; r.judged = judge(r.moves, data);
  panel(); draw(true); say('Review ready.');
}

/* ---- the review panel ---- */
const dial = v => `<span class="dial" style="--v:${v ?? 0}">${v?.toFixed(1) ?? '–'}</span>`;
function panel() {
  const { game, judged } = r;
  if (!game) return landing();
  const two = ['w', 'b'], acc = judged && two.map(s => accuracyOf(judged, s));
  const counts = judged && Object.keys(KINDS).map(k => [k, ...two.map(s => judged.filter(j => j.side === s && j.kind === k).length)]);
  const wrong = judged ? mistakes().length : 0;
  setScene(game.bot ?? 'minerva');
  $('panel').innerHTML = `<div class="perch">${portrait('minerva', { cut: true })}<div id="coach" class="coach"></div></div>
<section class="card"><div class="nav"><button type="button" id="first" aria-label="First position">⏮</button><button type="button" id="back" aria-label="Back one move">◀</button><button type="button" id="next" aria-label="Forward one move">▶</button><button type="button" id="latest" aria-label="Last position">⏭</button></div>
${judged ? `<svg id="graph" class="graph" role="img" aria-label="Who was winning, move by move"></svg>
<ol id="moves" class="moves"></ol>
${wrong ? `<button type="button" class="main" id="practise">Practise ${wrong} weak move${wrong > 1 ? 's' : ''}</button>` : ''}</section>
<section class="card"><table class="score"><thead><tr><th scope="col">${esc(game.white)}</th><td></td><th scope="col">${esc(game.black)}</th></tr></thead><tbody><tr class="big"><td>${dial(acc[0])}</td><th scope="row">Accuracy</th><td>${dial(acc[1])}</td></tr>
${counts.map(([k, w, b]) => `<tr${w + b ? '' : ' class="zero"'}><td>${w}</td><th scope="row"><i style="background:${KINDS[k].color}">${KINDS[k].icon}</i>${KINDS[k].name}</th><td>${b}</td></tr>`).join('')}</tbody></table>`
    : `<div class="wait"><progress id="bar" value="0" max="1"></progress><p id="barText">Waking the engine</p></div><ol id="moves" class="moves"></ol></section><section class="card">`}
<div class="tools"><button type="button" id="turn">Flip board</button><button type="button" id="pgnCopy">Copy PGN</button>${judged && r.data.depth < 16 ? '<button type="button" id="deeper">Look deeper</button>' : ''}<button type="button" id="another">${game.player ? 'Back to games' : 'Another game'}</button></div>
${judged ? `<details><summary>What the grades mean</summary><dl>${Object.values(KINDS).map(k => `<dt><i style="background:${k.color}">${k.icon}</i>${k.name}</dt><dd>${k.means}</dd>`).join('')}</dl></details>` : ''}
${judged ? '<p class="fine">Accuracy comes from winning chances, so it will differ a little from other sites.</p>' : ''}</section>`;
  $('first').onclick = () => step(-999); $('back').onclick = () => step(-1); $('next').onclick = () => step(1); $('latest').onclick = () => step(999);
  $('turn').onclick = flipBoard;
  $('pgnCopy').onclick = () => copy(game.pgn, 'PGN copied.');
  $('another').onclick = () => { engine.cancel(); if (game.player) { r = null; location.hash = 'games'; } else landing(); };
  if ($('deeper')) $('deeper').onclick = () => run(16);
  if ($('practise')) $('practise').onclick = practise;
  observer.disconnect();
  if ($('graph')) {
    observer.observe($('graph'));
    $('graph').onclick = e => { const b = $('graph').getBoundingClientRect(); leave(); r.at = Math.round((e.clientX - b.left) / b.width * r.moves.length); draw(true); };
  }
}
const flipBoard = () => { r.face = other(r.face); draw(true); };
function leave() { r.side = null; r.practice = null; engine.cancel(); }

export function step(n) {
  if (!r || !shown || r.practice) return;
  if (r.side) {
    if (n < 0) { r.side.undo(); if (!r.side.history().length || n < -1) { leave(); if (!r.data && r.game) return run(); } return draw(); }
    return;
  }
  const to = Math.max(0, Math.min(r.moves.length, r.at + n));
  if (to === r.at) return;
  r.at = to;
  if (Math.abs(n) === 1 && n > 0) soundFor(r.moves[to - 1]);
  draw(Math.abs(n) > 1);
}

const here = () => r.at ? r.moves[r.at - 1].after : r.start;

function draw(still) {
  if (r.practice) return drawPractice(still);
  const side = r.side, line = side?.history({ verbose: true }), last = side ? line.at(-1) : r.moves[r.at - 1];
  const fen = side ? side.fen() : here(), chess = new Chess(fen);
  board.face(r.face); board.movable = 'both'; board.set(fen, { last, still }); board.arrows([]);
  strips(chess);
  if (side || !r.game) { explore(fen, line ?? []); if (r.game) listMoves(); return; }
  const j = r.judged?.[r.at - 1], d = r.data;
  if ($('practise')) $('practise').hidden = false;
  if (d) {
    gauge(d.scores[r.at]);
    if (j) {
      const m = last, better = d.best[r.at - 1];
      board.stamp(m.to, KINDS[j.kind]);
      if (better && !j.isBest && !['book', 'excellent'].includes(j.kind)) board.arrows([{ from: better.slice(0, 2), to: better.slice(2, 4) }]);
      const no = `${Math.ceil(r.at / 2 + (r.moves[0].color === 'b' ? .5 : 0))}${m.color === 'w' ? '.' : '...'}`;
      coach(KINDS[j.kind], `${no} ${m.san}: ${KINDS[j.kind].name.toLowerCase()}`, explain(m, r.at - 1, j, d), scoreText(d.scores[r.at]));
      say(`${m.san}. ${KINDS[j.kind].name}. ${explain(m, r.at - 1, j, d)}`);
    } else coach(null, `${r.game.white} against ${r.game.black}`, `${r.game.opening || 'Unnamed opening'}, ${resultText(r.game)}. Press the right arrow key to step through, or move any piece to try your own idea.`);
  } else { gauge(null); coach(null, `${r.game.white} against ${r.game.black}`, `${r.game.opening || 'Unnamed opening'}, ${resultText(r.game)}.`); }
  listMoves(); graph();
  $('first').disabled = $('back').disabled = !r.at; $('next').disabled = $('latest').disabled = r.at === r.moves.length;
}

const listMoves = () => moveList($('moves'), r.moves, r.at, i => { leave(); r.at = i; draw(true); if (!r.data) run(); }, r.judged, KINDS);

function strips(chess) {
  for (const [id, s] of [['far', other(r.face)], ['near', r.face]]) {
    const name = r.game ? r.game[s === 'w' ? 'white' : 'black'] : s === 'w' ? 'White' : 'Black';
    strip($(id), { name, bird: r.game?.bot && r.game.you !== s ? r.game.bot : 'you', chess, side: s, turn: chess.turn() === s });
  }
}
function coach(kind, head, text, score, extra = '') {
  if (!$('coach')) return;
  $('coach').innerHTML = `${kind ? `<i class="stamp" style="background:${kind.color}">${kind.icon}</i>` : ''}${score ? `<output>${score}</output>` : ''}<h2>${esc(head)}</h2><p>${esc(text)}</p>${extra}`;
}
function gauge(s) {
  const el = $('gauge'), w = s == null ? 50 : winChance(s);
  el.style.setProperty('--w', w + '%'); el.classList.toggle('turned', board.side === 'b');
  el.querySelector('span').textContent = s == null ? '' : scoreText(s).replace(/^[+-]/, '');
  el.classList.toggle('dark', w < 50);
  el.setAttribute('aria-label', s == null ? 'No evaluation yet' : `Evaluation ${scoreText(s)}`);
}

function graph() {
  const svg = $('graph');
  if (!svg || !r?.data) return;
  const W = svg.clientWidth, H = 84, n = r.moves.length, x = i => i / n * W, y = i => H - winChance(r.data.scores[i]) / 100 * H;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const pts = r.data.scores.map((_, i) => `${x(i).toFixed(1)} ${y(i).toFixed(1)}`).join('L');
  const dots = r.judged.map((j, i) => ['brilliant', 'great', 'tricky', ...WEAK.slice(1)].includes(j.kind) ? `<circle cx="${x(i + 1)}" cy="${Math.max(5, Math.min(H - 5, y(i + 1)))}" r="4.500" fill="${KINDS[j.kind].color}" stroke="#062a33" stroke-width="1.500"/>` : '').join('');
  svg.innerHTML = `<path d="M0 ${H}L${pts}L${W} ${H}z" fill="#fffaf3"/><path d="M0 ${H / 2}H${W}" stroke="#8fa3a8" stroke-dasharray="3 4"/><path d="M${x(r.at)} 0V${H}" stroke="var(--accent)" stroke-width="3"/>${dots}`;
}

/* ---- trying other moves ---- */
function tryMove(m) {
  if (r.practice) return answer(m);
  const next = r.moves[r.at];
  if (!r.side && next && next.from === m.from && next.to === m.to && (next.promotion ?? '') === (m.promotion ?? '')) return step(1);
  engine.cancel();
  r.side ??= new Chess(here());
  soundFor(r.side.move(m)); draw();
}

async function explore(fen, line) {
  const c = new Chess(fen), end = finalScore(c), mine = r, now = () => mine === r && shown && (r.side ? r.side.fen() : here()) === fen && !r.practice;
  if (!r.game && !line.length) { gauge(null); return; }
  const back = r.game ? '<button type="button" id="return">Back to the game</button>' : '<button type="button" id="undoSide">Take back</button><button type="button" id="return">Start over</button>';
  if (!$('coach')) {
    $('panel').innerHTML = `<div class="perch">${portrait('minerva', { cut: true })}<div id="coach" class="coach"></div></div><section class="card"><ol id="side" class="moves"></ol><div class="tools"><button type="button" id="turn">Flip board</button></div></section>`;
    $('turn').onclick = flipBoard;
  }
  if ($('side')) moveList($('side'), line, line.length, () => {});
  const paint = (head, text, score, lines = '') => {
    coach(null, head, text, score, `${lines}<div class="tools">${back}</div>`);
    $('return').onclick = () => { leave(); if (r.game) { draw(true); if (!r.data) run(); } else landing(); };
    if ($('undoSide')) $('undoSide').onclick = () => { engine.cancel(); r.side.undo(); if (r.side.history().length) draw(); else { leave(); landing(); } };
  };
  const title = `Your idea: ${line.map(m => m.san).slice(-4).join(' ')}`;
  if (end != null) { gauge(end); return paint(title, c.isCheckmate() ? 'Checkmate.' : 'A draw.', scoreText(end)); }
  paint(title, 'Thinking', '');
  const update = ls => {
    if (!now() || !ls.length) return;
    gauge(ls[0].score);
    board.arrows([{ from: ls[0].pv[0].slice(0, 2), to: ls[0].pv[0].slice(2, 4) }]);
    paint(title, 'The engine expects:', scoreText(ls[0].score), `<ul class="lines">${ls.map(l => `<li><b>${scoreText(l.score)}</b> ${sanLine(fen, l.pv)}</li>`).join('')}</ul>`);
  };
  try {
    const found = await engine.search({ fen, depth: 18, movetime: 2500, multipv: 3, whiteToMove: c.turn() === 'w' });
    if (found) update(found.lines);
  } catch (e) { if (now()) paint(title, e.message, ''); }
}
function sanLine(fen, pv) {
  const c = new Chess(fen), out = [];
  for (const u of pv.slice(0, 7)) { try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } }
  return out.join(' ');
}

/* ---- practising mistakes ---- */
const mistakes = () => r.judged.map((j, i) => i).filter(i => WEAK.includes(r.judged[i].kind) && r.data.best[i] && (!r.game.you || r.judged[i].side === r.game.you));
function practise() {
  r.side = null; r.practice = { list: mistakes(), n: 0, done: false, text: '' };
  drawPractice(true);
}
function drawPractice(still) {
  const q = r.practice, i = q.list[q.n], m = r.moves[i], chess = new Chess(m.before);
  r.at = i; r.face = m.color;
  board.face(r.face); board.set(m.before, { last: r.moves[i - 1], still }); board.arrows([]);
  board.movable = q.done ? null : m.color;
  strips(chess); gauge(r.data.scores[i]); listMoves(); graph();
  for (const id of ['first', 'back', 'next', 'latest']) $(id).disabled = true;
  $('practise').hidden = true;
  const more = q.n < q.list.length - 1;
  coach(null, `Weak move ${q.n + 1} of ${q.list.length}`, q.text || `${m.color === 'w' ? 'White' : 'Black'} played ${m.san} here. Find something better.`, '',
    `<div class="tools">${q.done ? '' : '<button type="button" id="reveal">Show the answer</button>'}${more ? `<button type="button" id="onward">${q.done ? 'Next one' : 'Skip'}</button>` : ''}<button type="button" id="stop">Finish</button></div>`);
  if ($('reveal')) $('reveal').onclick = () => { q.done = true; q.text = `The engine plays ${sanOf(m.before, r.data.best[i])}.`; drawPractice(); const b = r.data.best[i]; board.arrows([{ from: b.slice(0, 2), to: b.slice(2, 4) }]); };
  if ($('onward')) $('onward').onclick = () => { q.n++; q.done = false; q.text = ''; drawPractice(true); };
  $('stop').onclick = () => { leave(); draw(true); };
}
async function answer(mv) {
  const q = r.practice, n = q.n, i = q.list[n], m = r.moves[i], c = new Chess(m.before), played = c.move(mv), best = r.data.best[i];
  soundFor(played);
  board.movable = null; board.set(c.fen(), { last: played });
  const judgeIt = (good, text, kind = 'best') => {
    if (r?.practice !== q || q.n !== n) return;
    q.done = good; q.text = text; say(text);
    if (good) { drawPractice(); board.set(c.fen(), { last: played }); board.stamp(played.to, KINDS[kind]); }
    else { drawPractice(); }
  };
  if (uci(played) === best || c.isCheckmate()) return judgeIt(true, `${played.san} is exactly right.`);
  coach(null, `Weak move ${n + 1} of ${q.list.length}`, `Checking ${played.san}`);
  try {
    let s = finalScore(c);
    if (s == null) s = (await engine.search({ fen: c.fen(), depth: 13, whiteToMove: c.turn() === 'w' }))?.lines[0].score;
    if (s == null) return;
    const lost = (winChance(r.data.scores[i]) - winChance(s)) * (m.color === 'w' ? 1 : -1);
    judgeIt(lost < 4, lost < 4 ? `${played.san} works too. The engine's choice was ${sanOf(m.before, best)}.` : `${played.san} is not it${Math.abs(s) > MATE - 1000 ? ': it runs into mate' : ''}. Try again.`, lost < 2 ? 'excellent' : 'good');
  } catch (e) { toast(e.message); }
}
