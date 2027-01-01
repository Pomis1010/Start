// The twelve birds: who they are, what they say, and how they choose a move.
// Ratings are rough guides, not measured ones.
//
// Birds with `noise` look at every legal move at a shallow depth, then pick with
// some randomness plus a taste of their own. Birds with `elo` use the engine's
// built-in strength limit. Puddle has no limit.
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const BOTS = [
  { id: 'pip', name: 'Pip', kind: 'Sparrow fledgling', rating: 300, depth: 2, noise: 300, slip: .38,
    about: 'Learned the rules this morning. Forgets some of them by lunch.',
    say: { start: 'Which way do the little ones go?', capture: 'Ooh, can I keep it?', check: 'Wait, is that check? That IS check!', lost: 'You took one of mine. Rude!', win: 'I won? I WON! Mum!', lose: 'I nearly had you. Sort of.', draw: 'Nobody won? So we both did!' } },
  { id: 'crumb', name: 'Crumb', kind: 'City pigeon', rating: 500, depth: 2, noise: 240, slip: .25, taste: m => m.captured ? 170 : 0,
    about: 'Will eat anything left on the board, sensible or not.',
    say: { start: 'You going to finish that pawn?', capture: 'Nom.', check: 'Your king dropped something.', lost: 'I was eating that.', win: 'Full now. Thanks.', lose: 'Worth it for the snacks.', draw: 'Split the crumbs?' } },
  { id: 'marge', name: 'Marge', kind: 'Farmyard hen', rating: 700, depth: 3, noise: 190, slip: .17, taste: m => m.piece === 'p' ? 45 : 0,
    about: 'Loves her pawns like chicks and marches them all at once.',
    say: { start: 'Line up, little ones. Chests out.', capture: 'That is what comes of wandering off.', check: 'Mind your king, dear.', lost: 'I had a name for that one.', win: 'Early to bed for you.', lose: 'Well, I never.', draw: 'Tea, then?' } },
  { id: 'skipper', name: 'Skipper', kind: 'Harbour gull', rating: 900, depth: 4, noise: 150, slip: .11, taste: (m, ply) => m.piece === 'q' && ply < 24 ? 70 : 0,
    about: 'Swoops in with the queen far too early and grabs your chips.',
    say: { start: 'MINE. Sorry, habit. Hello.', capture: 'MINE!', check: 'Look up!', lost: 'That was MINE!', win: 'All of it. Mine.', lose: 'I let go for one second.', draw: 'Half mine. Fine.' } },
  { id: 'echo', name: 'Echo', kind: 'Scarlet parrot', rating: 1100, depth: 4, noise: 120, slip: .08, taste: (m, ply, last) => last && m.from === flip(last.from) && m.to === flip(last.to) ? 160 : 0,
    about: 'Copies your moves back at you until something breaks.',
    say: { start: 'Nice opening. Nice opening.', capture: 'Took it! Took it!', check: 'Check! Check!', lost: 'Ouch. Ouch.', win: 'Good game! Good game!', lose: 'Rematch? Rematch?', draw: 'Same! Same!' } },
  { id: 'drum', name: 'Drum', kind: 'Great woodpecker', rating: 1300, depth: 5, noise: 95, slip: .06, taste: m => m.san.includes('+') ? 110 : 0,
    about: 'If a check exists, Drum will give it. Then another.',
    say: { start: 'Knock knock.', capture: 'Chipped a bit off.', check: 'Knock. Knock.', lost: 'Hollow victory.', win: 'Timber.', lose: 'Headache.', draw: 'We both hit wood.' } },
  { id: 'stilts', name: 'Stilts', kind: 'Grey heron', rating: 1500, elo: 1500,
    about: 'Stands perfectly still for thirty moves, then strikes once.',
    say: { start: 'Take your time. I will.', capture: 'There it is.', check: 'I have been standing here a while.', lost: 'Patience.', win: 'You moved first. That was the mistake.', lose: 'The water was muddy today.', draw: 'Still waters.' } },
  { id: 'pinch', name: 'Pinch', kind: 'Magpie', rating: 1700, elo: 1700,
    about: 'Collects anything shiny. Your rooks, for example.',
    say: { start: 'Lovely set. Is it insured?', capture: 'Oh, that is going on the shelf.', check: 'What a pretty crown.', lost: 'I will be wanting that back.', win: 'Pleasure doing business.', lose: 'Daylight robbery.', draw: 'We both leave with something.' } },
  { id: 'vesper', name: 'Vesper', kind: 'Raven', rating: 1900, elo: 1900,
    about: 'Plays slowly getting-worse positions. The worse one is yours.',
    say: { start: 'I counted your plans on the way in. Two.', capture: 'One fewer.', check: 'Listen.', lost: 'Noted.', win: 'I did say.', lose: 'How interesting.', draw: 'Unfinished. I dislike that.' } },
  { id: 'minerva', name: 'Minerva', kind: 'Eagle owl', rating: 2200, elo: 2200,
    about: 'Has read every endgame book and will wait to get you there.',
    say: { start: 'Sit up straight. Begin.', capture: 'A small lesson.', check: 'Eyes forward.', lost: 'Good. You were paying attention.', win: 'Review this one carefully.', lose: 'Full marks.', draw: 'Acceptable.' } },
  { id: 'talon', name: 'Talon', kind: 'Peregrine falcon', rating: 2600, elo: 2600,
    about: 'Master strength, arriving at 300 kilometres an hour.',
    say: { start: 'Blink and it is over.', capture: 'Hit.', check: 'Above you.', lost: 'Scratch.', win: 'Done.', lose: 'Again. Now.', draw: 'Too slow. Both of us.' } },
  { id: 'puddle', name: 'Puddle', kind: 'Duckling', rating: null, movetime: 1100,
    about: 'Four days old. Just wants a friend to play with.',
    say: { start: 'Hello! I am four days old. Will you teach me?', check: 'Peep.', win: 'That was nice. You will say yes to another.', lose: 'Oh. So you can see it too.', draw: 'Let us call it a nap.' },
    mood: [
      ['Is this one the horse?', 'I like your pieces. They look warm.', 'Peep!', 'Am I doing it right?'],
      ['The pond is deeper than it looks.', 'I had eleven brothers.', 'Your king looks lonely. I will send someone.', 'Ripples mean something moved.'],
      ['Please do not look at the water.', 'It is nearly bedtime for your king.', 'I am still four days old. I have been for years.', 'Shh. Hold still.'],
    ] },
];

const flip = sq => sq[0] + (9 - sq[1]);
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
export const uci = m => m.from + m.to + (m.promotion || '');

// Chooses a move for `bot`. Resolves to { move, score } (score from White's side), or null if cancelled.
export async function chooseMove(engine, bot, chess) {
  const history = chess.history({ verbose: true });
  const legal = chess.moves({ verbose: true });
  const white = chess.turn() === 'w', ply = history.length, sign = white ? 1 : -1;
  const job = { fen: history[0]?.before ?? chess.fen(), moves: history.map(uci), whiteToMove: white };
  const named = u => legal.find(m => uci(m) === u);

  if (bot.noise) {
    const r = await engine.search({ ...job, depth: bot.depth, multipv: Math.min(legal.length, 200) });
    if (!r) return null;
    const top = r.lines[0]?.score ?? 0;
    if (Math.random() < bot.slip) return { move: legal[Math.floor(Math.random() * legal.length)], score: top };
    const last = history.at(-1);
    let pick = null, high = -Infinity;
    for (const line of r.lines) {
      const move = named(line.pv[0]);
      if (!move) continue;
      const clipped = Math.max(-1500, Math.min(1500, line.score * sign));
      const s = clipped + gauss() * bot.noise + (bot.taste?.(move, ply, last) ?? 0);
      if (s > high) { high = s; pick = move; }
    }
    return { move: pick ?? named(r.best), score: top };
  }

  // Stronger birds vary their first few moves so that games do not repeat.
  if (ply < 6) {
    const r = await engine.search({ ...job, depth: 10, multipv: 5 });
    if (!r) return null;
    const near = r.lines.filter(l => Math.abs(l.score - r.lines[0].score) <= 30);
    const l = near[Math.floor(Math.random() * near.length)];
    if (l) return { move: named(l.pv[0]), score: l.score };
  }
  const r = await engine.search({ ...job, movetime: bot.movetime ?? 450, elo: bot.elo ?? 0 });
  return r && { move: named(r.best), score: r.lines[0]?.score ?? 0 };
}

export { VALUE };
