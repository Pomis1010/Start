// Turns engine scores into the things a review shows. No page code in here.
import { Chess } from '../vendor/chess.js';
import { MATE } from './engine.js';
import { VALUE, uci } from './bots.js';
import { isBook } from './openings.js';

export const KINDS = {
  brilliant:  { icon: '!!', name: 'Brilliant', color: '#5fe3d8' },
  great:      { icon: '!',  name: 'Only move', color: '#9cc3ff' },
  best:       { icon: '★',  name: 'Best', color: '#a8e07f' },
  excellent:  { icon: '✓',  name: 'Excellent', color: '#c4e8a5' },
  good:       { icon: '·',  name: 'Good', color: '#d5e6e2' },
  book:       { icon: '≡',  name: 'Opening', color: '#dcb89c' },
  forced:     { icon: '→',  name: 'Forced', color: '#a9cfd5' },
  inaccuracy: { icon: '?!', name: 'Inaccuracy', color: '#ffd75e' },
  miss:       { icon: '✕',  name: 'Missed chance', color: '#ff9db4' },
  mistake:    { icon: '?',  name: 'Mistake', color: '#ff9d5c' },
  blunder:    { icon: '??', name: 'Blunder', color: '#ff6b62' },
};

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
    let kind;
    if (inBook) kind = 'book';
    else if (options === 1) kind = 'forced';
    else if (isBest || loss < .6) {
      const onlyOne = isBest && second[i] != null && before - forSide(second[i], side) > 14;
      const gift = m.san.endsWith('#') ? 0 : offered(m);
      if (after > 48 && !retake && (gift >= 5 || gift >= 2 && before < 97)) kind = 'brilliant';
      else if (onlyOne && !retake && !m.san.endsWith('#')) kind = 'great';
      else kind = 'best';
    } else if (loss < 2) kind = 'excellent';
    else if (loss < 5) kind = 'good';
    else if (loss < 10) kind = 'inaccuracy';
    else if (lossBefore >= 15 && after >= 40) kind = 'miss';
    else kind = loss < 15 ? 'mistake' : 'blunder';
    lossBefore = loss;
    const accuracy = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
    return { kind, loss, accuracy, side, isBest };
  });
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
    case 'best': return 'The engine would play the same.';
    case 'excellent': return `Almost exactly as good as the top choice.${better ? ` The engine slightly prefers ${better}.` : ''}`;
    case 'good': return `A sound move.${instead}`;
  }
  let why = '';
  if (own < -(MATE - 1000)) why = ` It allows mate in ${MATE - Math.abs(s)}.`;
  else if (answer?.captured && VALUE[answer.captured] >= 3 && j.loss >= 10) why = ` It lets ${answer.san} take the ${NAMES[answer.captured]}.`;
  else if (answer && j.loss >= 10) why = ` The trouble is ${answer.san} in reply.`;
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
