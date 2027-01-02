// Choosing a bird or a coach, and playing a game against it (or against someone beside you).
import { Chess } from '../vendor/chess.js';
import { BOTS, chooseMove, uci } from './bots.js';
import { COACHES } from './coaches.js';
import { portrait, tint } from './birds.js';
import { setScene, setDread } from './scenes.js';
import { KINDS, WEAK, grader, measure, explain, accuracyOf, summarise, sanOf, resultText } from './analysis.js';
import { badge } from './badges.js';
import * as voice from './voice.js';
import { Engine } from './engine.js';
import { openingName } from './openings.js';
import { games, live, settings, saveSettings } from './store.js';
import { play as sound, soundFor } from './sound.js';
import { $, esc, botById, say, toast, today, strip, moveList, segmented, mini, feathers, lookupForm, wireLookup } from './ui.js';

const engine = new Engine();
const DEPTH = 12;              // how far the engine looks to grade a move, the same as in a review
const CLOCKS = [['0', 'None'], ['180', '3 min'], ['300-3', '5 + 3'], ['600', '10 min']];
let board, go, g = null, shown = false;

const rating = b => b.rating ? `about ${b.rating}` : 'not yet weighed';
const other = s => s === 'w' ? 'b' : 'w';
const clockText = ms => { const s = Math.max(0, ms) / 1000; return s < 10 ? s.toFixed(1) : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; };
const any = list => list[Math.floor(Math.random() * list.length)];

export function setup(theBoard, navigate, search) {
  board = theBoard; go = navigate;
  $('nestLookup').innerHTML = lookupForm('nest', settings); wireLookup('nest', search);
  const saved = live.get();
  if (saved) {
    try {
      const chess = new Chess();
      for (const m of saved.moves) chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
      g = { ...saved, bot: botById(saved.bot) ?? null, chess, at: saved.moves.length, since: null, calm: 0, line: '', over: null, ...lesson(botById(saved.bot), saved.data) };
      g.line = g.bot?.lines ? any(g.bot.lines.again) : g.bot ? 'There you are. Your move?' : '';
      if (g.data) catchUp();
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
export function hide() { shown = false; if (g && !g.over) { bank(); g.since = null; persist(); } engine.cancel(); voice.hush(); if (g) g.busy = null; }

/* ---- choosing ---- */
const beaten = () => new Set(games.all().filter(x => x.bot && x.you && x.result === (x.you === 'w' ? '1-0' : '0-1')).map(x => x.bot));

function chooser() {
  const b = botById(settings.bot) ?? BOTS.at(-1), won = beaten();
  $('choose').hidden = false; $('stage').hidden = true;
  setDread(0);
  const card = x => `<button type="button" role="radio" data-id="${x.id}" aria-checked="${x === b}"><span>${portrait(x.id)}${won.has(x.id) ? '<em title="You have beaten this bird">★<span class="sr"> beaten</span></em>' : ''}</span><b>${x.short ?? x.name}</b><small>${x.rating ?? '?'}${x.style ? ` <i>${x.style}</i>` : ''}</small></button>`;
  $('coaches').innerHTML = COACHES.map(card).join(''); $('roster').innerHTML = BOTS.map(card).join('');
  $('terms').innerHTML = segmented('side', 'You play', [['w', 'White'], ['r', 'Either'], ['b', 'Black']], settings.side) + segmented('clock', 'Clock', CLOCKS, settings.clock);
  const introduce = x => {
    const level = x.rating ? BOTS.filter(o => o.rating && o.rating <= x.rating).length : 0;
    setScene(x.id);
    $('bigbird').innerHTML = portrait(x.id, { cut: true }); $('greeting').textContent = x.say.start;
    $('about').innerHTML = `<h2>${x.name}</h2><p class="kind">${x.kind}${x.lines ? ' and coach' : ''}, ${rating(x)}</p><div class="level" role="img" aria-label="${level ? `Strength ${level} of 12` : 'Strength unknown'}">${BOTS.map((_, i) => `<i${i < level ? ' class="on"' : ''}></i>`).join('')}</div><p>${x.about}${won.has(x.id) ? ' <b class="won">You have beaten this bird.</b>' : ''}</p>`;
    $('start').textContent = `Play ${x.short ?? x.name}`;
  };
  introduce(b);
  $('coaches').onclick = $('roster').onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    for (const o of [...$('coaches').children, ...$('roster').children]) o.setAttribute('aria-checked', o === t);
    const x = botById(t.dataset.id);
    saveSettings({ bot: x.id }); introduce(x); voice.hush();
    // Back up to the big picture if most of it is above the screen.
    const pic = $('bigbird').getBoundingClientRect();
    if (pic.top < -pic.height / 2) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (x.voice) voice.speak(x.voice, x.say.start, { moving: v => $('bigbird').firstChild?.classList.toggle('talking', v) });
  };
  $('terms').onchange = e => { if (e.target.name) saveSettings({ [e.target.name]: e.target.value }); };
  $('start').onclick = () => begin(botById(settings.bot));
  $('pair').onclick = () => begin(null);
  recent();
}

// The newest games, under the poster.
export function recent() {
  const list = games.all().slice(0, 3);
  $('recent').innerHTML = list.length ? `<h2>Your latest games</h2><ul>${list.map(x => `<li><button type="button" data-id="${x.id}">${x.fen ? mini(x.fen, x.you ?? 'w') : ''}<span><b>${esc(x.white)} – ${esc(x.black)}</b><small>${esc(x.opening || 'Unnamed opening')}, ${resultText(x)}</small></span></button></li>`).join('')}</ul>`
    : `<h2>Every game gets a free review</h2><p>Finish a game and it appears here, with each move graded and explained. Won, lost or drawn, you can go back over it as often as you like.</p>`;
  $('recent').onclick = e => { const t = e.target.closest('button'); if (t) go('review', t.dataset.id); };
}

function begin(bot) {
  const you = !bot ? 'w' : settings.side === 'r' ? any(['w', 'b']) : settings.side;
  const [base, inc = 0] = settings.clock.split('-').map(Number);
  g = { bot, you, chess: new Chess(), base: base * 1000, inc: inc * 1000, left: { w: base * 1000, b: base * 1000 }, since: null, at: 0, over: null, calm: 0, line: bot?.lines ? any(bot.lines.ready) : bot?.say.start ?? '', ...lesson(bot) };
  persist(); panel(); draw(true); voice.hush(); tell(g.line); botTurn(); scrollTo(0, 0);
  if (bot) say(`Game started. You are ${you === 'w' ? 'White' : 'Black'} against ${bot.name}.`);
}

function persist() {
  if (!g || g.over) return;
  live.set({ bot: g.bot?.id ?? null, you: g.you, base: g.base, inc: g.inc, left: { ...g.left, [g.chess.turn()]: remaining(g.chess.turn()) }, moves: g.chess.history({ verbose: true }).map(uci), data: g.data });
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
  $('choose').hidden = true; $('stage').hidden = false;
  setScene(g.bot?.id ?? 'home');
  $('panel').innerHTML = `${g.bot ? `<div id="talk" class="perch${g.data ? ' lesson' : ''}"></div>` : ''}<section class="card">${g.bot ? '' : '<h1>Two players</h1>'}
<div id="result" class="result" hidden></div><p id="opening" class="fine"></p><ol id="moves" class="moves"></ol>
<div class="nav"><button type="button" id="first" aria-label="First position">⏮</button><button type="button" id="back" aria-label="Back one move">◀</button><button type="button" id="next" aria-label="Forward one move">▶</button><button type="button" id="latest" aria-label="Latest position">⏭</button></div>
<div class="tools" id="tools"><button type="button" id="undo">Take back</button><button type="button" id="hint">Hint</button>${g.data && voice.canSpeak ? '<button type="button" id="voice"></button>' : ''}<button type="button" id="turn">Flip board</button><button type="button" id="resign">${g.bot ? 'Resign' : 'End game'}</button></div></section>`;
  applyVoice();
  $('first').onclick = () => step(-999); $('back').onclick = () => step(-1); $('next').onclick = () => step(1); $('latest').onclick = () => step(999);
  $('undo').onclick = undo; $('hint').onclick = hint;
  $('turn').onclick = () => { board.face(other(board.side)); g.faced = board.side; draw(true); };
  $('resign').onclick = e => {
    if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = g.bot ? 'Really resign?' : 'Really end?'; setTimeout(() => { if (e.target.isConnected) { delete e.target.dataset.sure; e.target.textContent = g?.bot ? 'Resign' : 'End game'; } }, 3000); return; }
    if (!g.bot) return finish('*', 'Game ended early');
    finish(g.you === 'w' ? '0-1' : '1-0', 'by resignation');
  };
  if ($('voice')) $('voice').onclick = () => {
    const quiet = !settings.sound || !settings.voice;
    saveSettings({ voice: quiet });
    if (quiet && !settings.sound) $('sound').click(); else applyVoice();
    if (quiet) tell(g.line ?? g.said[g.about]);
  };
  board.onMove = m => { if (g.data) voice.wake(); move(m); };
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
    if (!$('talk').childElementCount) $('talk').innerHTML = `${portrait(g.bot.id, { cut: true })}${g.data ? '<div id="coach" class="coach"></div>' : '<q></q>'}`;
    const q = $('talk').lastChild;
    if (!g.data && q.textContent !== g.line) { q.textContent = g.line; q.style.animation = 'none'; q.offsetWidth; q.style.animation = ''; }
    setDread(g.bot.id === 'puddle' ? g.calm : 0);
  }
  $('opening').textContent = openingName(moves.map(m => m.after)) || '';
  notes(moves);
  $('first').disabled = $('back').disabled = !g.at; $('next').disabled = $('latest').disabled = here;
  $('undo').disabled = !moves.length || (g.bot && moves.length === 1 && g.you === 'b');
  $('hint').disabled = !board.movable;
  $('tools').hidden = !!g.over;
  $('result').hidden = !g.over;
}

// The move list, and what a coach says. A new grade redraws only these, so that a piece you have just picked up stays in your hand.
function notes(moves) {
  moveList($('moves'), moves, g.at, i => { g.at = i; draw(true); }, g.judged, KINDS);
  if (g.data) bubble(moves, g.at === moves.length);
}

function move(m) {
  if (g.over) return;
  const side = g.chess.turn();
  g.aside = '';
  bank();
  const mv = g.chess.move(m);
  if (g.base) { if (g.chess.history().length > 1) g.left[side] += g.since ? g.inc : 0; g.since = Date.now(); }
  g.at = g.chess.history().length;
  soundFor(mv);
  if (g.bot && side !== g.you && /[x+]/.test(mv.san)) react('hop');
  if (g.bot && side === g.you && mv.captured) react('flinch');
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

// A short movement from the bird beside the board.
function react(how) {
  const b = $('talk')?.firstChild;
  if (!b) return;
  b.classList.remove('hop', 'flinch', 'droop'); b.getBoundingClientRect(); b.classList.add(how);
}

function speak(mv, side) {
  const b = g.bot;
  if (!b) return;
  const theirs = side !== g.you, n = g.chess.history().length;
  if (b.lines) { if (theirs && mv.san.endsWith('+')) tell(g.aside = any(b.lines.check), true); return; }
  let line;
  if (theirs && mv.san.includes('+') && Math.random() < .6) line = b.say.check;
  else if (b.mood) {
    const mood = g.calm > .66 ? 2 : g.calm > .25 ? 1 : 0;
    if (theirs && (mood !== g.mood || n - (g.spoke ?? 0) >= 6) && n > 2) { line = any(b.mood[mood].filter(x => x !== g.line)); g.mood = mood; }
  } else if (mv.captured && Math.random() < .55) line = theirs ? b.say.capture : b.say.lost;
  if (line) { g.line = line; g.spoke = n; }
}

async function botTurn() {
  const studied = study();
  studied?.catch(() => {});
  if (!shown || !g?.bot || g.over || g.busy || g.chess.turn() === g.you) return;
  const mine = g, job = g.busy = {}, mineStill = () => mine === g && g.busy === job;
  let r, began = Date.now();
  try {
    if (studied) { await studied; if (!mineStill()) return; began = Date.now(); }  // a coach comments first, then moves
    r = await chooseMove(engine, g.bot, g.chess);
  } catch (e) { if (mineStill()) g.busy = null; return toast(e.message, 'Try again', () => location.reload()); }
  const wait = (mine.base && mine.base < 200000 ? 250 : mine.data ? 900 : 520) + Math.random() * 350 - (Date.now() - began);
  if (wait > 0) await new Promise(ok => setTimeout(ok, wait));
  if (!mineStill()) return;
  g.busy = null;
  if (!r?.move || g.over || !shown) return;
  const edge = r.score * (g.you === 'w' ? -1 : 1);
  g.calm = Math.max(0, Math.min(1, edge / 800));
  move({ from: r.move.from, to: r.move.to, promotion: r.move.promotion });
}

/* ---- a coach's lesson ---- */
// What a coach's game keeps: the engine's scores for each position, the grade of each move, and what was said about it.
function lesson(bot, kept) {
  if (!bot?.lines) return {};
  const data = Array.isArray(kept?.scores) ? { scores: kept.scores, best: kept.best, second: kept.second } : { scores: [], best: [], second: [] };
  return { data, judged: [], said: [], about: null, aside: '', grade: grader(data) };
}

// Scores the positions one after another, so that each move has its grade a moment after it is played.
function study() {
  const mine = g;
  if (!mine?.data || !shown) return;
  const list = () => mine.chess.history({ verbose: true });
  return mine.studying ??= (async () => {
    while (mine === g && shown) {
      const moves = list(), i = mine.data.scores.length;
      if (i > moves.length) break;
      const p = await measure(engine, moves, i, { depth: DEPTH, start: moves[0]?.before ?? mine.chess.fen() });
      if (!p || mine !== g || list()[i - 1]?.after !== moves[i - 1]?.after || mine.data.scores.length !== i) continue;  // stopped, or that move was taken back
      mine.data.scores.push(p.score); mine.data.best.push(p.best); mine.data.second.push(p.second);
      const told = catchUp();
      persist();
      if (told && !g.over) { g.line = null; comment(list(), g.about); }
      if (shown) notes(list());
    }
  })().finally(() => { mine.studying = null; });
}

// Grades every move whose scores are in. Tells whether your latest move was one of them.
function catchUp() {
  const moves = g.chess.history({ verbose: true }), from = g.judged.length;
  while (g.judged.length < Math.min(moves.length, g.data.scores.length - 1)) g.judged.push(g.grade(moves[g.judged.length], g.judged.length, moves));
  const own = g.judged.findLastIndex(j => j.side === g.you);
  g.about = own < 0 ? null : own;
  return own >= from && own >= moves.length - 2;
}

// What the coach says about move i. It stays the same when you look back at the move.
function lineFor(i) {
  const all = g.bot.lines[g.judged[i].kind], fresh = all.filter(t => !g.said.slice(-8).includes(t));
  return g.said[i] ??= any(fresh.length ? fresh : all);
}
function comment(moves, i) {
  const m = moves[i], j = g.judged[i], line = lineFor(i), better = WEAK.includes(j.kind) && g.data.best[i] && sanOf(m.before, g.data.best[i]);
  tell(better ? `${line} Better was ${better}.` : line);
  say(`${m.san}: ${KINDS[j.kind].name}. ${line}${better ? ` Better was ${better}.` : ''}`);
}
const tell = (text, after) => { if (g?.bot?.voice) voice.speak(g.bot.voice, text, { after, moving: v => $('talk')?.firstChild?.classList.toggle('talking', v) }); };

// The coach's speech bubble, and the badge on the board.
function bubble(moves, here) {
  const i = here ? g.about : g.at - 1, j = g.judged[i], m = moves[i], own = j?.side === g.you;
  let html;
  if (here && g.line) html = `<p class="line">${esc(g.line)}</p>`;
  else if (j) {
    const no = `${Math.floor(i / 2) + 1}${m.color === 'w' ? '.' : '...'}`, plain = ['best', 'book', 'forced'].includes(j.kind);
    html = `${badge(j.kind)}<h2>${no} ${m.san}: ${KINDS[j.kind].name.toLowerCase()}</h2>${own ? `<p class="line">${esc(lineFor(i))}</p>` : ''}${own && plain ? '' : `<p>${esc(explain(m, i, j, g.data))}</p>`}`;
    if (here && own && !g.over && WEAK.includes(j.kind)) html += '<div class="tools"><button type="button" id="retry">Try another move</button></div>';
  } else html = `<p class="line">${here ? '' : 'The game starts here.'}</p>`;
  if (here && g.aside && !g.line) html += `<p class="line aside">${esc(g.aside)}</p>`;
  const c = $('coach');
  if (c.dataset.now !== html) {
    c.innerHTML = c.dataset.now = html;
    c.style.animation = 'none'; c.offsetWidth; c.style.animation = '';
    if ($('retry')) $('retry').onclick = () => { undo(); $('board').scrollIntoView({ block: 'nearest' }); };
  }
  // Your piece may have been taken since.
  const on = j && (here ? moves[moves.length - 1].after : m.after);
  board.stamp(...(on && (!here || new Chess(on).get(m.to)?.color === g.you) ? [m.to, j.kind] : [null]));
}

export function applyVoice() {
  const on = settings.sound && settings.voice, b = $('voice');
  voice.setVoice(on);
  if (b) { b.textContent = on ? 'Voice on' : 'Voice off'; b.setAttribute('aria-pressed', on); }
}

function undo() {
  engine.cancel(); g.busy = null;
  g.chess.undo();
  if (g.bot && g.chess.turn() !== g.you) g.chess.undo();
  const n = g.at = g.chess.history().length;
  if (g.since) g.since = Date.now();
  if (g.data) {
    for (const list of Object.values(g.data)) list.length = Math.min(list.length, n + 1);
    g.said.length = Math.min(g.said.length, n); g.judged = []; g.grade = grader(g.data); catchUp();
    g.aside = ''; tell(g.line = any(g.bot.lines.back));
  }
  persist(); draw(); botTurn();
}

async function hint() {
  const h = g.chess.history({ verbose: true }), n = h.length, mine = g;
  $('hint').disabled = true;
  try {
    const r = await engine.search({ fen: h[0]?.before ?? g.chess.fen(), moves: h.map(uci), depth: 13, whiteToMove: g.chess.turn() === 'w' });
    if (r?.best && mine === g && g.chess.history().length === n && g.at === n) {
      if (g.data) { tell(g.line = any(g.bot.lines.hint)); notes(h); }
      board.arrows([{ from: r.best.slice(0, 2), to: r.best.slice(2, 4) }]);
    }
  } catch (e) { toast(e.message); }
  if (mine === g && $('hint')) $('hint').disabled = !board.movable;
}

function finish(result, why) {
  engine.cancel(); bank();
  g.over = { result, why }; g.since = null; g.busy = null;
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
    saved = games.add({ date: today(), white: names.w, black: names.b, result, pgn: g.chess.pgn(), you: b ? g.you : null, bot: b?.id ?? null, moves: moves.length, opening: openingName(moves.map(m => m.after)), fen: g.chess.fen() });
  }
  if (b && won != null) react(won ? 'droop' : 'hop');
  if (won && b) feathers([tint(b.id), '#fffaf3', '#ffcf3d']);
  sound('end'); say(text); draw(); tell(g.line);
  $('result').innerHTML = `<h2>${esc(text)}</h2><p id="tally" hidden></p><div>${saved ? '<button type="button" class="main" id="toReview">Review this game</button>' : ''}<button type="button" id="again">Rematch</button><button type="button" id="fresh">New game</button></div>`;
  if (saved) $('toReview').onclick = () => { const id = saved.id; g = null; go('review', id); };
  $('again').onclick = () => begin(b);
  $('fresh').onclick = () => { g = null; chooser(); };
  (($('toReview') ?? $('again'))).focus({ preventScroll: true });
  // The last move may still be waiting for its grade.
  const mine = g;
  study()?.then(() => { if (mine === g && g.judged.length === moves.length) wrapUp(saved); }).catch(() => {});
}

// After a coach's game: your grades at a glance, and the finished review kept with the game.
function wrapUp(saved) {
  const mine = g.judged.filter(j => j.side === g.you), acc = accuracyOf(g.judged, g.you);
  if (saved && !saved.review) { saved.review = { ...g.data, depth: DEPTH }; summarise(saved); games.save(saved); }
  if (!$('tally') || !mine.length) return;
  $('tally').innerHTML = `<b>${acc.toFixed(1)}</b> accuracy ${Object.keys(KINDS).map(k => [k, mine.filter(j => j.kind === k).length]).filter(x => x[1]).map(([k, n]) => `<span title="${KINDS[k].name}">${badge(k)}${n}<span class="sr"> ${KINDS[k].name}</span></span>`).join('')}`;
  $('tally').hidden = false;
}
