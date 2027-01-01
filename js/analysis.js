// Turns engine scores into the things a review shows. No page code in here.
import { Chess } from '../vendor/chess.js';
import { MATE } from './engine.js';
import { VALUE, uci } from './bots.js';
import { isBook } from './openings.js';

// Every grade a move can get, in the order the review lists them.
export const KINDS = {
  brilliant:  { icon: '!!', name: 'Brilliant', color: '#5fe3d8', means: 'Gives up material, and it works.' },
  great:      { icon: '!',  name: 'Great', color: '#9cc3ff', means: 'The only move that keeps your position. Everything else was clearly worse.' },
  tricky:     { icon: '!?', name: 'Tricky', color: '#cdaeff', means: 'A sound move that sets a problem: only one reply holds, and it is not an obvious one.' },
  best:       { icon: '★',  name: 'Best move', color: '#a8e07f', means: 'What the engine would play, or just as strong.' },
  excellent:  { icon: '✓',  name: 'Excellent', color: '#c4e8a5', means: 'Almost as strong as the best move.' },
  good:       { icon: '·',  name: 'Good', color: '#d5e6e2', means: 'Sound, though something better was there.' },
  book:       { icon: '≡',  name: 'Opening', color: '#dcb89c', means: 'A known opening move.' },
  inaccuracy: { icon: '?!', name: 'Inaccuracy', color: '#ffd75e', means: 'Gives a little away.' },
  mistake:    { icon: '?',  name: 'Mistake', color: '#ff9d5c', means: 'Gives a lot away.' },
  blunder:    { icon: '??', name: 'Blunder', color: '#ff6b62', means: 'Throws the position away.' },
  miss:       { icon: '✕',  name: 'Miss', color: '#ffb3c4', means: 'The other side had just slipped, and this did not punish it.' },
  forced:     { icon: '→',  name: 'Forced', color: '#a9cfd5', means: 'The only legal move.' },
  missedwin:  { icon: '½',  name: 'Missed win', color: '#ff86d3', means: 'You were winning, and this lets the game level out.' },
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

// How much material a move leaves for the taking, after counting what it took.
function offered(move) {
  const c = new Chess(move.after);
  let most = 0;
  for (const reply of c.moves({ verbose: true })) {
    if (!reply.captured || reply.captured === 'p') continue;
    const guarded = c.attackers(reply.to, move.color).length > 0;
    most = Math.max(most, VALUE[reply.captured] - (guarded ? VALUE[reply.piece] || 10 : 0));
  }
  return most - VALUE[move.captured || 'k'];
}

// True if the other side now has a single good reply that is easy to overlook.
function setsTrap(move, reply, chance, chanceIfMissed) {
  if (!reply || chanceIfMissed == null || chance - chanceIfMissed < 12 || chance < 15) return false;
  const c = new Chess(move.after), options = c.moves({ verbose: true }), answer = options.find(m => uci(m) === reply);
  return options.length > 3 && !!answer && answer.to !== move.to && VALUE[answer.captured || 'k'] < 3;
}

// moves: verbose history. data: { scores, best, second }, one entry per position, start included.
export function judge(moves, { scores, best, second }) {
  let lossBefore = 0, inBook = true;
  return moves.map((m, i) => {
    const side = m.color;
    const before = forSide(scores[i], side), after = forSide(scores[i + 1], side);
    const loss = Math.max(0, before - after);
    const isBest = best[i] === uci(m);
    inBook = inBook && isBook(m.after);
    const options = new Chess(m.before).moves().length;
    const retake = i > 0 && moves[i - 1].captured && moves[i - 1].to === m.to;
    const trap = () => !retake && after >= 15 && setsTrap(m, best[i + 1], 100 - after, second[i + 1] == null ? null : 100 - forSide(second[i + 1], side));
    let kind;
    if (inBook) kind = 'book';
    else if (options === 1) kind = 'forced';
    else if (isBest || loss < .6) {
      const onlyOne = isBest && second[i] != null && before - forSide(second[i], side) > 14;
      // Giving up a piece when already winning only counts if it forces mate.
      const gift = m.san.endsWith('#') || m.promotion ? 0 : offered(m);
      if (after > 48 && !retake && gift >= 2 && (before < 97 || gift >= 5 && isBest && isMate(scores[i + 1]))) kind = 'brilliant';
      else if (onlyOne && !retake && !m.san.endsWith('#')) kind = 'great';
      else kind = trap() ? 'tricky' : 'best';
    } else if (loss < 5 && trap()) kind = 'tricky';
    else if (loss < 2) kind = 'excellent';
    else if (loss < 5) kind = 'good';
    else if (loss < 10) kind = 'inaccuracy';
    else if (before >= 80 && after >= 35 && after <= 65) kind = 'missedwin';
    else if (lossBefore >= 15 && after >= 40) kind = 'miss';
    else kind = loss < 15 ? 'mistake' : 'blunder';
    lossBefore = loss;
    const accuracy = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
    return { kind, loss, accuracy, side, isBest };
  });
}

// Accuracy and special moves for [White, Black], worked out once per review and kept with the game.
const EDITION = 1;             // raise this when the grading changes, so that stored summaries are redone
export function summarise(g) {
  if (!g.review) return null;
  if (g.sum?.edition === EDITION && g.sum.depth === g.review.depth) return g.sum;
  const c = new Chess(); c.loadPgn(g.pgn);
  const judged = judge(c.history({ verbose: true }), g.review), each = f => ['w', 'b'].map(f);
  const count = kind => each(s => judged.filter(j => j.side === s && j.kind === kind).length);
  return g.sum = { edition: EDITION, depth: g.review.depth, acc: each(s => accuracyOf(judged, s)), brilliant: count('brilliant'), tricky: count('tricky') };
}

// Average of the plain and harmonic means, so that one disaster counts but does not erase a good game.
export function accuracyOf(judged, side) {
  const a = judged.filter(j => j.side === side).map(j => j.accuracy);
  if (!a.length) return null;
  const mean = a.reduce((x, y) => x + y, 0) / a.length;
  const harmonic = a.length / a.reduce((x, y) => x + 1 / Math.max(y, 3), 0);
  return (mean + harmonic) / 2;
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
    case 'brilliant': return `It offers material, and it works. The engine agrees this is the move.`;
    case 'great': return own > 150 ? 'The only move that keeps the full advantage.' : 'The one move that holds the position. Every other choice was clearly worse.';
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

// Scores every position of a game. Calls step(done, total); resolves to null if cancelled.
export async function analyse(engine, moves, { depth, start }, step) {
  const scores = [], best = [], second = [], played = moves.map(uci);
  for (let i = 0; i <= moves.length; i++) {
    const c = new Chess(i < moves.length ? moves[i].before : moves[i - 1]?.after ?? start);
    const end = finalScore(c);
    if (end != null) { scores.push(end); best.push(null); second.push(null); }
    else {
      const r = await engine.search({ fen: start, moves: played.slice(0, i), depth, multipv: 2, whiteToMove: c.turn() === 'w' });
      if (!r) return null;
      scores.push(r.lines[0].score); best.push(r.best); second.push(r.lines[1]?.score ?? null);
    }
    step?.(i + 1, moves.length + 1);
  }
  return { scores, best, second, depth };
}
