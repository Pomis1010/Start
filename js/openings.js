// A small opening book. Every position along these lines counts as an opening move.
import { Chess } from '../vendor/chess.js';

const LINES = `
e4|King's Pawn Opening
e4 e5|Open Game
e4 e5 Nf3 Nc6 Bb5|Ruy Lopez
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O|Ruy Lopez, Closed
e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6|Ruy Lopez, Exchange
e4 e5 Nf3 Nc6 Bb5 Nf6|Ruy Lopez, Berlin Defence
e4 e5 Nf3 Nc6 Bc4|Italian Game
e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6|Italian Game, Giuoco Pianissimo
e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3|Italian Game, Evans Gambit
e4 e5 Nf3 Nc6 Bc4 Nf6|Italian Game, Two Knights
e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5|Two Knights, Knight Attack
e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7|Two Knights, Fried Liver Attack
e4 e5 Nf3 Nc6 d4 exd4 Nxd4|Scotch Game
e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6|Scotch Game, Mieses
e4 e5 Nf3 Nc6 d4 exd4 Bc4|Scotch Gambit
e4 e5 Nf3 Nc6 Nc3 Nf6|Four Knights Game
e4 e5 Nf3 Nf6|Petrov Defence
e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4|Petrov Defence, Classical
e4 e5 Nf3 d6|Philidor Defence
e4 e5 f4|King's Gambit
e4 e5 f4 exf4 Nf3|King's Gambit Accepted
e4 e5 Nc3|Vienna Game
e4 e5 Nc3 Nf6 f4|Vienna Gambit
e4 e5 Bc4|Bishop's Opening
e4 e5 Qh5|Wayward Queen Attack
e4 e5 d4 exd4|Centre Game
e4 c5|Sicilian Defence
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6|Sicilian, Najdorf
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6|Sicilian, Dragon
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6|Sicilian, Classical
e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5|Sicilian, Sveshnikov
e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6|Sicilian, Accelerated Dragon
e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6|Sicilian, Taimanov
e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6|Sicilian, Kan
e4 c5 Nf3 Nc6 Bb5|Sicilian, Rossolimo
e4 c5 c3|Sicilian, Alapin
e4 c5 Nc3|Sicilian, Closed
e4 c5 d4 cxd4 c3|Sicilian, Smith-Morra Gambit
e4 e6|French Defence
e4 e6 d4 d5 e5 c5 c3|French, Advance
e4 e6 d4 d5 exd5 exd5|French, Exchange
e4 e6 d4 d5 Nd2|French, Tarrasch
e4 e6 d4 d5 Nc3 Bb4|French, Winawer
e4 e6 d4 d5 Nc3 Nf6|French, Classical
e4 c6|Caro-Kann Defence
e4 c6 d4 d5 e5 Bf5|Caro-Kann, Advance
e4 c6 d4 d5 exd5 cxd5|Caro-Kann, Exchange
e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5|Caro-Kann, Classical
e4 d5 exd5 Qxd5 Nc3 Qa5|Scandinavian Defence
e4 d5 exd5 Nf6|Scandinavian, Modern
e4 d6 d4 Nf6 Nc3 g6|Pirc Defence
e4 g6 d4 Bg7|Modern Defence
e4 Nf6 e5 Nd5|Alekhine Defence
e4 b6|Owen's Defence
e4 Nc6|Nimzowitsch Defence
d4|Queen's Pawn Opening
d4 d5|Closed Game
d4 d5 c4|Queen's Gambit
d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7|Queen's Gambit Declined
d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5|Queen's Gambit Declined, Exchange
d4 d5 c4 dxc4|Queen's Gambit Accepted
d4 d5 c4 c6|Slav Defence
d4 d5 c4 c6 Nf3 Nf6 Nc3 e6|Semi-Slav Defence
d4 d5 c4 e5|Albin Countergambit
d4 d5 Bf4|London System
d4 d5 Nf3 Nf6 Bf4|London System
d4 Nf6 Bf4|London System
d4 d5 e4|Blackmar-Diemer Gambit
d4 d5 Nf3 Nf6 e3|Colle System
d4 Nf6 Bg5|Trompowsky Attack
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6|King's Indian Defence
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5|King's Indian, Classical
d4 Nf6 c4 g6 Nc3 d5|Grünfeld Defence
d4 Nf6 c4 e6 Nc3 Bb4|Nimzo-Indian Defence
d4 Nf6 c4 e6 Nf3 b6|Queen's Indian Defence
d4 Nf6 c4 e6 g3 d5|Catalan Opening
d4 Nf6 c4 c5 d5|Benoni Defence
d4 Nf6 c4 c5 d5 b5|Benko Gambit
d4 Nf6 c4 e5|Budapest Gambit
d4 f5|Dutch Defence
c4|English Opening
c4 e5|English, Reversed Sicilian
c4 c5|English, Symmetrical
Nf3|Réti Opening
Nf3 d5 c4|Réti Opening
Nf3 d5 g3|King's Indian Attack
b3|Nimzo-Larsen Attack
f4|Bird's Opening
b4|Polish Opening
g4|Grob Opening
g3|King's Fianchetto Opening
Nc3|Van Geet Opening`;

const key = fen => fen.split(' ').slice(0, 3).join(' ');
let names, seen;
function build() {
  names = new Map(); seen = new Set();
  for (const line of LINES.trim().split('\n')) {
    const [moves, name] = line.split('|'), c = new Chess();
    for (const san of moves.split(' ')) { c.move(san); seen.add(key(c.fen())); }
    names.set(key(c.fen()), name);
  }
}
export const isBook = fen => { if (!seen) build(); return seen.has(key(fen)); };

// The most specific name reached in a list of positions.
export function openingName(fens) {
  if (!names) build();
  let found = '';
  for (const f of fens.slice(0, 24)) found = names.get(key(f)) ?? found;
  return found;
}
