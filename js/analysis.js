// Turns engine scores into the things a review shows. No page code in here.
import { Chess } from '../vendor/chess.js';
import { MATE } from './engine.js';
import { VALUE, uci } from './bots.js';
import { isBook } from './openings.js';

// Every grade a move can get, in the order the review lists them.
export const KINDS = {
  brilliant:  { name: 'Brilliant', color: '#5fe3d8', means: 'Gives up a piece on purpose, and it is right. Does not count if you were winning easily without it, unless it forces mate, or if the piece was lost anyway.' },
  great:      { name: 'Great', color: '#9cc3ff', means: 'The only good move. Anything else would have been a blunder. Simply taking a free piece, or saving one, does not count.' },
  tricky:     { name: 'Tricky', color: '#cdaeff', means: 'A sound move that sets a problem: only one reply holds, and it is not an obvious one.' },
  best:       { name: 'Best move', color: '#a8e07f', means: 'Exactly what the engine would play.' },
  excellent:  { name: 'Excellent', color: '#c4e8a5', means: 'Costs less than 2 points of winning chance.' },
  good:       { name: 'Good', color: '#d5e6e2', means: 'Costs 2 to 5 points of winning chance.' },
  book:       { name: 'Opening', color: '#dcb89c', means: 'A known opening move.' },
  inaccuracy: { name: 'Inaccuracy', color: '#ffd75e', means: 'Costs 5 to 10 points of winning chance.' },
  mistake:    { name: 'Mistake', color: '#ff9d5c', means: 'Costs 10 to 20 points of winning chance.' },
  blunder:    { name: 'Blunder', color: '#ff6b62', means: 'Costs 20 points of winning chance or more.' },
  miss:       { name: 'Miss', color: '#ffb3c4', means: 'The other side had just slipped, and this did not punish it.' },
  forced:     { name: 'Forced', color: '#a9cfd5', means: 'The only legal move.' },
  missedwin:  { name: 'Missed win', color: '#ff86d3', means: 'You were winning, and this lets the game level out.' },
};
// Grades for moves that cost something, and so are worth practising.
export const WEAK = ['inaccuracy', 'mistake', 'blunder', 'miss', 'missedwin'];

export const resultText = g => ({ '1-0': 'White won', '0-1': 'Black won', '1/2-1/2': 'a draw' })[g.result] ?? 'unfinished';

const isMate = s => Math.abs(s) > MATE - 1000;

// Chance of White winning, 0 to 100. The curve is the one Lichess publishes for its accuracy figure.
export const winChance = s => isMate(s) ? (s > 0 ? 100 : 0) : 100 / (1 + Math.exp(-0.00368208 * s));
const forSide = (s, side) => side === 'w' ? winChance(s) : 100 - winChance(s);

export function scoreText(s) {
  if (isMate(s)) { const n = MATE - Math.abs(s); return n ? (s > 0 ? 'M' : '-M') + n : '#'; }
  const p = (Math.abs(s) / 100).toFixed(1);
  return p === '0.0' ? '0.0' : (s > 0 ? '+' : '-') + p;
}

// The score of a finished position, or null if play goes on.
export function finalScore(chess) {
  if (chess.isCheckmate()) return chess.turn() === 'w' ? -MATE : MATE;
  return chess.isStalemate() || chess.isInsufficientMaterial() ? 0 : null;
}

const captures = fen => new Chess(fen).moves({ verbose: true }).filter(m => m.captured);

// What a capture wins at once: the piece taken, less the piece that is lost if it can be taken back.
const gain = m => VALUE[m.captured] - (captures(m.after).some(r => r.to === m.to) ? VALUE[m.piece] || 10 : 0);

// The most a move leaves for the taking, after counting what it took itself: loss is any material, piece a whole piece on `square`.
// Stops looking once the loss reaches `enough`.
function offered(move, enough = Infinity) {
  const took = VALUE[move.captured || 'k'];
  let loss = 0, piece = 0, square = null;
  for (const reply of captures(move.after)) {
    if (reply.captured === 'p' || VALUE[reply.captured] - took <= Math.min(loss, piece)) continue;
    // What comes back at once, by taking back or by taking something else. Then it is a trade, not a gift.
    const answers = captures(reply.after);
    let back = answers.some(r => r.to === reply.to) ? VALUE[reply.piece] || 10 : 0;
    for (const r of answers) if (r.to !== reply.to && VALUE[r.captured] > back) back = Math.max(back, gain(r));
    const given = VALUE[reply.captured] - back, n = given - took;
    loss = Math.max(loss, n);
    if (loss >= enough) break;
    // A rook for a bishop or knight is not a whole piece.
    if (!(VALUE[reply.captured] === 5 && back === 3) && n > piece) { piece = n; square = reply.to; }
  }
  return { loss, piece, square };
}

// Was the piece about to be taken for free or for less? Then moving it away is an obvious thing to do.
function wasAttacked(move) {
  const c = new Chess(move.before);
  if (c.inCheck()) return false;
  const f = move.before.split(' '); f[1] = move.color === 'w' ? 'b' : 'w'; f[3] = '-';
  return captures(f.join(' ')).some(r => r.to === move.from && gain(r) >= 2);
}

// Nothing was given up on purpose if every other move loses as much.
const hadChoice = move => new Chess(move.before).moves({ verbose: true }).some(o => uci(o) !== uci(move) && offered(o, 1).loss < 1);

// True if the other side now has a single good reply that is easy to overlook.
function setsTrap(move, reply, chance, chanceIfMissed) {
  if (!reply || chanceIfMissed == null || chance - chanceIfMissed < 15 || chance < 15) return false;
  const c = new Chess(move.after), options = c.moves({ verbose: true }), answer = options.find(m => uci(m) === reply);
  return options.length > 3 && !!answer && answer.to !== move.to && VALUE[answer.captured || 'k'] < 3;
}

// What a move may cost in winning chance, in points out of 100, and still get each grade.
// These are the limits chess.com gives in its help pages. How it works out the chances themselves is not public.
const LIMIT = { excellent: 2, good: 5, inaccuracy: 10, mistake: 20 };

// moves: verbose history. data: { scores, best, second }, one entry per position, start included.
export const judge = (moves, data) => moves.map(grader(data));

// Grades the moves of one game in order, one call per move. Move i needs the scores up to position i + 1.
export function grader({ scores, best, second }) {
  let lossBefore = 0, inBook = true;
  const gifts = {};              // where each side last left a piece on offer
  return (m, i, moves) => {
    const side = m.color;
    const before = forSide(scores[i], side), after = forSide(scores[i + 1], side);
    const loss = Math.max(0, before - after);
    const isBest = best[i] === uci(m), mates = m.san.endsWith('#');
    inBook = inBook && isBook(m.after);
    const options = new Chess(m.before).moves().length;
    const retake = i > 0 && moves[i - 1].captured && moves[i - 1].to === m.to;
    // The chance with the strongest other move.
    const other = !isBest ? before : second[i] == null ? null : forSide(second[i], side);
    const trap = () => !retake && after >= 15 && setsTrap(m, best[i + 1], 100 - after, second[i + 1] == null ? null : 100 - forSide(second[i + 1], side));
    const sacrifice = () => {
      if (retake || mates || m.promotion || after < 48 || other == null) return false;
      const gift = offered(m), old = gifts[side]?.move === i - 2 ? gifts[side].square : null;
      // When the game is already won, only giving up a rook or queen to force mate still counts.
      if (gift.piece < 1 || other >= 85 && !(isBest && gift.piece >= 5 && isMate(scores[i + 1]))) return false;
      gifts[side] = { square: gift.square, move: i };
      // Still the same piece as before, which the other side chose to leave.
      if (gift.square === old && m.to !== old && moves[i - 1]?.to !== old) return false;
      return hadChoice(m);
    };
    // Anything else would have been a blunder, and the game was still open: not lost anyway, and not won anyway.
    const onlyMove = () => isBest && !retake && !mates && other != null && before - other >= LIMIT.mistake && before > 30 && other < 70 && !(m.captured && gain(m) > 0) && !wasAttacked(m);
    const sound = loss < LIMIT.excellent;
    let kind;
    if (inBook) kind = 'book';
    else if (options === 1) kind = 'forced';
    else if (sound && (isBest || loss < 1) && sacrifice()) kind = 'brilliant';
    else if (sound && onlyMove()) kind = 'great';
    else if (sound && !mates && trap()) kind = 'tricky';
    else if (isBest || mates) kind = 'best';
    else if (sound) kind = 'excellent';
    else if (loss < LIMIT.good) kind = 'good';
    else if (loss < LIMIT.inaccuracy) kind = 'inaccuracy';
    else if (before >= 80 && after >= 35 && after <= 65) kind = 'missedwin';
    else if (lossBefore >= LIMIT.inaccuracy && after >= 40) kind = 'miss';
    else kind = loss < LIMIT.mistake ? 'mistake' : 'blunder';
    // The engine's own choice costs nothing, even if it thinks again a move later.
    const cost = lossBefore = isBest ? 0 : loss;
    // Lichess's published curve, made steeper to match the accuracy chess.com gives the same games.
    const accuracy = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.08 * cost) - 3.1669));
    return { kind, loss, accuracy, side, isBest };
  };
}

// Accuracy and special moves for [White, Black], worked out once per review and kept with the game.
const EDITION = 2;             // raise this when the grading changes, so that stored summaries are redone
export const upToDate = g => g.sum?.edition === EDITION && g.sum.depth === g.review?.depth;
export function summarise(g) {
  if (!g.review) return null;
  if (upToDate(g)) return g.sum;
  const c = new Chess(); c.loadPgn(g.pgn);
  const judged = judge(c.history({ verbose: true }), g.review), each = f => ['w', 'b'].map(f);
  const count = kind => each(s => judged.filter(j => j.side === s && j.kind === kind).length);
  return g.sum = { edition: EDITION, depth: g.review.depth, acc: each(s => accuracyOf(judged, s)), brilliant: count('brilliant'), tricky: count('tricky') };
}

// Four parts plain mean and one part harmonic mean, so that one disaster counts but does not erase a good game.
// This blend came closest to chess.com's figures on 38 real games: about 3 points off on average.
export function accuracyOf(judged, side) {
  const a = judged.filter(j => j.side === side).map(j => j.accuracy);
  if (!a.length) return null;
  const mean = a.reduce((x, y) => x + y, 0) / a.length;
  const harmonic = a.length / a.reduce((x, y) => x + 1 / Math.max(y, 3), 0);
  return .8 * mean + .2 * harmonic;
}

const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
export const sanOf = (fen, u) => {
  try { return new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san; } catch { return null; }
};

// One or two plain sentences on a move.
export function explain(m, i, j, { scores, best }) {
  const better = best[i] && !j.isBest ? sanOf(m.before, best[i]) : null;
  const s = scores[i + 1], own = m.color === 'w' ? s : -s;
  const answer = best[i + 1] && new Chess(m.after).moves({ verbose: true }).find(r => uci(r) === best[i + 1]);
  const instead = better ? ` ${better} was stronger.` : '';
  if (m.san.endsWith('#')) return 'Checkmate. Nothing beats that.';
  switch (j.kind) {
    case 'book': return 'A known opening move.';
    case 'forced': return 'The only legal move.';
    case 'brilliant': return 'It gives up a piece on purpose, and it works.';
    case 'great': return own > 230 ? 'The only move that keeps the win.' : 'The one move that holds the position. Every other choice was clearly worse.';
    case 'tricky': return `It sets a problem. ${answer?.san ?? 'One move'} is the only good answer, and it is easy to miss.`;
    case 'best': return 'The engine would play the same.';
    case 'excellent': return `Almost exactly as good as the top choice.${better ? ` The engine slightly prefers ${better}.` : ''}`;
    case 'good': return `A sound move.${instead}`;
  }
  let why = '';
  if (own < -(MATE - 1000)) why = ` It allows mate in ${MATE - Math.abs(s)}.`;
  else if (answer?.captured && VALUE[answer.captured] >= 3 && j.loss >= 10) why = ` It lets ${answer.san} take the ${NAMES[answer.captured]}.`;
  else if (answer && j.loss >= 10) why = ` The trouble is ${answer.san} in reply.`;
  if (j.kind === 'missedwin') return `The game was there to be won, and this lets it level out.${why}${better ? ` ${better} kept the win.` : ''}`;
  if (j.kind === 'miss') return `The move before was an error, and this lets it go unpunished.${instead}`;
  if (j.kind === 'inaccuracy') return `Playable, but it gives a little away.${instead}`;
  return `This costs about ${Math.round(j.loss)} points of winning chance.${why}${instead}`;
}

// Scores one position of a game: the one before move i. Resolves to null if cancelled.
export async function measure(engine, moves, i, { depth, start }) {
  const c = new Chess(i < moves.length ? moves[i].before : moves[i - 1]?.after ?? start), end = finalScore(c);
  if (end != null) return { score: end, best: null, second: null };
  const r = await engine.search({ fen: start, moves: moves.slice(0, i).map(uci), depth, multipv: 2, whiteToMove: c.turn() === 'w' });
  return r && { score: r.lines[0].score, best: r.best, second: r.lines[1]?.score ?? null };
}

// Scores every position of a game. Calls step(done, total); resolves to null if cancelled.
export async function analyse(engine, moves, options, step) {
  const data = { scores: [], best: [], second: [], depth: options.depth };
  for (let i = 0; i <= moves.length; i++) {
    const p = await measure(engine, moves, i, options);
    if (!p) return null;
    data.scores.push(p.score); data.best.push(p.best); data.second.push(p.second);
    step?.(i + 1, moves.length + 1);
  }
  return data;
}
