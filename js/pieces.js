// The chess set, drawn for this site. Each piece is a silhouette, a shaded side, and a few details.
const FOOT = 'M26 90h48a5 5 0 0 0 5-5v-2a8 8 0 0 0-8-8H29a8 8 0 0 0-8 8v2a5 5 0 0 0 5 5z';
const SHAPES = {
  p: ['M50 22a14 14 0 0 1 8 25.500h3a3.500 3.500 0 0 1 0 7h-2c1 8 4 14 9 20.500H32c5-6.500 8-12.500 9-20.500h-2a3.500 3.500 0 0 1 0-7h3A14 14 0 0 1 50 22z', ''],
  r: ['M28 17h11v8h6v-8h10v8h6v-8h11v19l-8 7 3 32H33l3-32-8-7z', 'M37 43h26'],
  n: ['M33 75c-1-14 15-19 15-31-5 4-10 9-17 12-6 2-11-4-8-10l13-19-1-12 11 7c20-1 31 20 27 53z', 'M56 30c8 9 11 24 9 38M30 48l3-3'],
  b: ['M50 9a6 6 0 0 1 3.500 10.800C66 29 70 42 60 52h2a3.500 3.500 0 0 1 0 7h-2c1 6 3 11 7 16H33c4-5 6-10 7-16h-2a3.500 3.500 0 0 1 0-7h2c-10-10-6-23 6.500-32.200A6 6 0 0 1 50 9z', 'M57 27 47 39'],
  q: ['M20 24a5 5 0 1 1 6 5l10 17 1-23a5 5 0 1 1 5 0l8 22 8-22a5 5 0 1 1 5 0l1 23 10-17a5 5 0 1 1 6-5c0 3-2 4-4 5l-7 46H31l-7-46c-2-1-4-2-4-5z', 'M33 62h34'],
  k: ['M46 7h8v7h7v8h-7v7c9-5 25-3 25 13 0 14-10 19-12 33H33c-2-14-12-19-12-33 0-16 16-18 25-13v-7h-7v-8h7z', 'M50 33v19M34 62h32'],
};
const SETS = {
  w: { fill: '#fffaf3', line: '#17343c', shade: '#dcccbf', detail: '#17343c' },
  b: { fill: '#1d3a43', line: '#071a20', shade: '#0f262d', detail: '#8fc3cd' },
};
const eye = { n: '<circle cx="43" cy="35" r="3"/>' };

export const pieceSprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
  Object.entries(SHAPES).map(([t]) => `<clipPath id="c-${t}"><path d="${SHAPES[t][0]}"/><path d="${FOOT}"/></clipPath>`).join('') + '</defs>' +
  Object.entries(SETS).flatMap(([side, c]) => Object.entries(SHAPES).map(([t, [d, more]]) => `<symbol id="p-${side}${t}" viewBox="0 0 100 100">
<g stroke="${c.line}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round">
<path d="${d}" fill="${c.fill}"/><path d="${FOOT}" fill="${c.fill}"/>
<path clip-path="url(#c-${t})" d="M58 0h42v100H52c9-26 12-62 6-100z" fill="${c.shade}" stroke="none"/>
<path d="${d}" fill="none"/><path d="${FOOT}" fill="none"/>${more ? `<path d="${more}" fill="none" stroke="${c.detail}" stroke-width="4"/>` : ''}</g>
<g fill="${c.detail}">${eye[t] ?? ''}</g></symbol>`)).join('') + '</svg>';

export const PIECE_NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
export const pieceSvg = code => `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#p-${code}"/></svg>`;
