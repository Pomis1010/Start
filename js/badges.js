// The drawn badge for each move grade. The outline tells the group even without colour:
// a rosette for the rare ones, a round one for sound moves, a stop sign for moves that cost something.
const round = n => +n.toFixed(2);
const ring = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => { const a = (i + turn) / n * 2 * Math.PI; return [round(16 + r * Math.sin(a)), round(15 - r * Math.cos(a))]; });
const petals = ring(10, 12), R = round(12 * Math.sin(Math.PI / 10) * 1.12);
const ROSETTE = `M${petals[0].join(' ')}` + [...petals.slice(1), petals[0]].map(q => `A${R} ${R} 0 0 1 ${q.join(' ')}`).join('') + 'z';
const DISC = 'M16 1.500a13.500 13.500 0 1 1 0 27 13.500 13.500 0 1 1 0-27z';
const SIGN = `M${ring(8, 12.2, .5).map(q => q.join(' ')).join('L')}z`;

const bang = x => `<path d="M${x - 2.4} 8.200a2.400 2.400 0 0 1 4.800 0l-.8 7.800a1.600 1.600 0 0 1-3.200 0z"/><circle cx="${x}" cy="21.400" r="2.100"/>`;
const pair = (a, b) => `<g transform="translate(-2.700 1) scale(.86 .93)">${a}</g><g transform="translate(7.200 1) scale(.86 .93)">${b}</g>`;
const ask = x => `<path class="l" d="M${x - 3.3} 9.800a3.500 3.500 0 1 1 5.200 3.100c-1.400.8-1.900 1.500-1.900 2.900"/><circle cx="${x}" cy="21.400" r="2"/>`;

// outline, face, edge, drawing
const ART = {
  brilliant: [ROSETTE, '#5fe3d8', '#1b9a94', '#053b40', bang(11.8) + bang(20.2)],
  great: [ROSETTE, '#9cc3ff', '#4a7fd6', '#0c2a5c', bang(16)],
  tricky: [ROSETTE, '#cdaeff', '#8a5fdc', '#2f1266', pair(bang(15), ask(16))],
  best: [DISC, '#a8e07f', '#5ba63a', '#173f10', '<path class="j" d="M16 6.800l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900-5.300-2.900-5.300 2.900 1.100-5.900-4.300-4.100 5.900-.8z"/>'],
  excellent: [DISC, '#c4e8a5', '#7fb356', '#234a15', '<path d="M23.800 6.400C15 6 9 10.600 9.600 18.200l-2 4.300a1.200 1.200 0 0 0 2.200 1l1.600-3.300c7.800.6 12.800-5 12.400-13.800z"/><path class="g" d="M12 18.600L19.600 11"/>'],
  good: [DISC, '#d5e6e2', '#8fb0a9', '#1d443d', '<path class="l" d="M9.800 15.400l4.300 4.400 8.400-9"/>'],
  book: [DISC, '#dcb89c', '#a87850', '#46240d', '<path d="M15 9.800C12.800 8.200 10 7.900 7.200 8.400v11.400c2.800-.5 5.600-.2 7.800 1.400zM17 9.800c2.200-1.600 5-1.900 7.800-1.400v11.400c-2.800-.5-5.600-.2-7.800 1.400z"/>'],
  inaccuracy: [SIGN, '#ffd75e', '#d99b14', '#4d3300', pair(ask(16), bang(17))],
  mistake: [SIGN, '#ff9d5c', '#d9621c', '#4f1b00', ask(16)],
  blunder: [SIGN, '#ff6b62', '#c52b2b', '#450406', pair(ask(16), ask(16))],
  miss: [SIGN, '#ffb3c4', '#dd6c88', '#561127', '<path class="l" d="M10.800 9.800l10.400 10.400M21.200 9.800L10.800 20.200"/>'],
  forced: [DISC, '#a9cfd5', '#6397a0', '#123c44', '<path class="l" d="M8.600 15h13.400M17 9.800l5.200 5.200-5.200 5.200"/>'],
  missedwin: [SIGN, '#ff86d3', '#cb3f9a', '#4d0538', '<path class="j" transform="rotate(24 16 15)" d="M9.600 20.400L8 10.800l4.700 3.400L16 8.400l3.300 5.800 4.700-3.400-1.600 9.600z"/>'],
};

export const badgeSprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(ART).map(([id, [shape, face, edge, ink, art]]) => {
  const join = shape === SIGN ? 'stroke-width="3" stroke-linejoin="round"' : '';
  return `<symbol id="g-${id}" viewBox="0 0 32 32"><path transform="translate(0 2)" d="${shape}" fill="${edge}" ${join && `stroke="${edge}" ${join}`}/><path d="${shape}" fill="${face}" ${join && `stroke="${face}" ${join}`}/><path d="M6.200 12.400C7.600 7 11.600 4.200 16 4.200s8.400 2.800 9.800 8.200C23 9.400 19.700 8 16 8s-7 1.400-9.800 4.400z" fill="#fff" opacity=".4"/><g fill="${ink}" stroke="none" style="--ink:${ink};--face:${face}">${art}</g></symbol>`;
}).join('')}</svg>`;

export const badge = id => `<svg class="grade" viewBox="0 0 32 32" aria-hidden="true"><use href="#g-${id}"/></svg>`;
