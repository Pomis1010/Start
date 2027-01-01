// The twelve birds, drawn in profile. The light comes from the right, so every back is in shade.
// portrait(id) is a framed tile; portrait(id, { cut: true }) is the bird alone, flat along the bottom.
const p = (d, fill, o) => `<path d="${d}" fill="${fill}"${o ? ` opacity="${o}"` : ''}/>`;
const line = (d, c, w = 2, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const eye = (x, y, r = 4, ring = '') => `<g class="eye">${ring ? `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${ring}"/>` : ''}<circle cx="${x}" cy="${y}" r="${r}" fill="#10201f"/><circle cx="${x + 1.3}" cy="${y - 1.5}" r="${r * .36}" fill="#fff"/></g>`;
const ROUND = 'M14 100C12 76 24 68 26 46 28 22 68 18 71 45c2 18 15 30 13 55z';
const SHADE = p('M14 100C12 76 24 68 26 46 27 34 37 27 48 26 36 38 41 54 37 70c-3 11-4 20-3 30z', '#000', .15);
const GLOW = line('M53 29c7 1.500 11 5 13 10', '#fff', 2.200, .4);
// Rows of small feather ticks.
const ticks = (c, rows, o = .4) => rows.map(([x, y, n]) => line(Array.from({ length: n }, (_, i) => `M${x + i * 9} ${y}q3 4 6 0`).join(''), c, 1.600, o)).join('');

const ART = {
  pip: ['#f6c177',
    p('M34 27l-6-15 12 9 3-15 8 13 10-10-2 16z', '#7d4a2d') + p(ROUND, '#a86a41') + SHADE + p('M30 100c0-18 12-30 30-30 12 2 20 14 20 30z', '#f3dcc0') + ticks('#a86a41', [[42, 82, 3], [37, 90, 4]]) +
    p('M17 88c6-14 18-16 25-8-3 10-12 16-25 20z', '#7d4a2d') + line('M22 91c6-3 11-6 15-10M21 96c5-2 9-4 13-8', '#c98d5f', 1.800) + GLOW +
    p('M52 52c6-8 18-6 19 2-3 8-14 10-19-2z', '#f3dcc0') + p('M53 53c3 3 7 4 11 3-3 4-9 4-11-3z', '#ff8f6b', .6) + p('M69 39l18 3-18 11z', '#ffb52e') + p('M69 46l18-4-18 11z', '#d98b12') + eye(56, 40, 5.400)],
  crumb: ['#ffd0b5',
    p(ROUND, '#8497a8') + SHADE + p('M23 64c12 8 38 8 53-2l5 14c-18 10-46 10-62 0z', '#4f9c86') + p('M19 76c16 10 44 10 62 0l2 9c-20 9-48 9-66 0z', '#8c6aa5') + ticks('#dff5ee', [[28, 71, 5]], .5) + ticks('#e8d8f3', [[25, 84, 6]], .45) + GLOW +
    p('M68 43l15 5-15 5z', '#4b4f59') + p('M66 39c6-2 9 2 8 6l-7 1z', '#f2f4f5') + eye(56, 41, 4, '#ff8d3c') +
    '<g class="snack">' + p('M78 51l13-4 4 8-12 5z', '#d9a05b') + p('M80 53l11-3 2 4-10 3z', '#f5d9a8') + '</g>'],
  marge: ['#9ad0d6',
    p('M38 28c-7-11 4-18 8-9 2-11 14-10 12 0 7-7 15 1 8 10z', '#e0433a') + line('M45 20l1 6M57 19l-1 7', '#ff8277', 2) + p(ROUND, '#fdf5ea') + SHADE + p('M14 100c2-16 14-22 26-16 8 4 10 10 10 16z', '#e9d8c4') + line('M22 97c4-5 10-7 16-4M29 99c3-3 7-4 11-2', '#c9b299', 2) + ticks('#cdb79e', [[50, 76, 3], [54, 85, 3]], .8) + GLOW +
    p('M68 39l17 6-17 6z', '#ffb52e') + p('M68 46l17-1-17 6z', '#d98b12') + p('M67 51c8-1 10 14 4 17-7-1-8-11-4-17z', '#e0433a') + eye(56, 40, 4) + line('M50 33c3-2 7-2 10 0', '#a88f78', 2)],
  skipper: ['#4db3c8',
    p(ROUND, '#ffffff') + SHADE + p('M12 100c0-20 14-30 34-24 6 8 8 16 7 24z', '#9fb0b9') + p('M12 100c0-7 2-12 5-16l34 16z', '#2c3a40') + line('M24 82c8-3 16-2 22 2M20 88c9-3 18-1 27 5', '#c3d0d6', 1.800) + ticks('#c8d5da', [[58, 72, 2], [60, 82, 2]], .9) +
    p('M68 37c12-1 22 4 22 12l-4 5-18-3z', '#ffc53a') + p('M68 47l18 3-1 4-17-3z', '#e09b17') + p('M80 47l6 1-1 6-6-1z', '#e0433a') + '<g class="snack">' + p('M82 53l7-3 8 19-6 2z', '#ffe08a') + p('M86 52l3-2 8 19-3 1z', '#e9b94d') + '</g>' + eye(56, 39, 4, '#ffc53a') + line('M49 31l13 2', '#8fa3ad', 2.400)],
  echo: ['#ffdf80',
    p(ROUND, '#e23d3a') + SHADE + p('M14 100c0-22 12-30 28-24 8 8 10 16 9 24z', '#2b6fc2') + p('M18 84c6-10 16-12 26-7l-2 9c-8-4-16-4-24 4z', '#ffcf3d') + line('M21 95c5-4 12-5 19-2M27 99c4-2 8-3 12-1', '#7fb2ee', 2) + ticks('#ff8d80', [[54, 74, 2], [57, 84, 2], [58, 94, 2]], .8) + GLOW +
    p('M50 34c10-4 20 0 21 10s-8 16-16 12-12-18-5-22z', '#fdf1e6') + line('M52 49c3 1 6 1 8 0M54 53c3 1 5 1 7 0', '#e9a79c', 1.600) + p('M66 31c16-2 22 12 16 26-3-7-8-9-15-9z', '#22343a') + line('M70 34c6 1 10 6 10 13', '#6b848c', 2) + p('M67 50c6 0 9 3 9 8-5 1-9-2-9-8z', '#3d5259') + eye(57, 41, 3.600)],
  drum: ['#c9e3a8',
    p('M30 38C20 30 16 20 18 10c10 2 30 2 44 16z', '#dd2f3c') + line('M26 18c8 2 17 4 26 9M27 26c6 1 12 2 17 4', '#ff7a7a', 2) + p(ROUND, '#1e2b30') + p('M44 48c10-6 24-4 27 3-4 8-10 9-14 18-6-2-14-12-13-21z', '#fbf6ee') + GLOW +
    p('M69 41l28 5-28 6z', '#98a7ab') + p('M69 47l28-1-28 6z', '#6d7d82') + p('M40 100c0-14 12-24 26-24 10 4 16 14 17 24z', '#fbf6ee') + ticks('#dd2f3c', [[52, 90, 3]], .8) + [[20, 84], [28, 78], [26, 91], [34, 87]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.400" fill="#fbf6ee"/>`).join('') + eye(57, 38, 4, '#fbf6ee')],
  stilts: ['#ffb991',
    p('M20 100c2-20 22-22 28-34 4-10-8-14-6-28 2-14 24-16 28-3 3 11-8 16-6 28 2 14 16 20 14 37z', '#a9bcc6') + p('M20 100c2-20 22-22 28-34 4-10-8-14-6-28 1-6 5-10 11-12-7 12 1 21 0 34-1 14-13 22-13 40z', '#000', .14) + p('M52 100c-2-14 2-24 6-34l6 2c0 12 4 20 6 32z', '#f7f7f2') + line('M58 74v6M61 82v6M58 90v5', '#3a4b53', 2.200) + line('M26 92c5-4 10-6 15-7M27 98c5-3 9-4 13-5', '#dbe6ea', 2) +
    p('M62 28C44 20 26 22 10 34c18-4 32-2 46 4z', '#24343b') + p('M67 30l32 9-32 5z', '#f5a524') + p('M67 37l32 2-32 5z', '#cf7d0d') + eye(60, 33, 3.200, '#ffe27a')],
  pinch: ['#b9a4dd',
    p(ROUND, '#16242b') + p('M26 100c0-16 14-28 32-28 14 2 22 14 22 28z', '#ffffff') + p('M14 100c0-16 6-26 16-30 6 10 6 20 4 30z', '#1f6f8f') + line('M20 92c3-6 6-10 9-13M24 97c2-4 4-8 6-11', '#5fc3e0', 2) + GLOW + ticks('#c9d5da', [[48, 84, 3], [46, 93, 3]], .9) +
    p('M69 38l20 7-20 8z', '#4a5d66') + p('M69 46l20-1-20 8z', '#2f3f46') + eye(57, 40, 4, '#dfe9ec') + '<g class="snack"><circle cx="90" cy="58" r="8" fill="none" stroke="#ffcf3d" stroke-width="4"/><path d="M85 48l5-5 5 5-5 5z" fill="#8ff0f0"/><path d="M90 43l5 5-5 5z" fill="#4fc4cc"/></g>'],
  vesper: ['#e9747a',
    p(ROUND, '#2a2338') + p('M24 72l8 8 5-9 7 10 7-9 7 9 6-8 5 27H18z', '#3d3352') + line('M30 86l5 6 5-6 6 7 6-7 6 6 5-5', '#63557f', 2) +
    p('M67 34c16 0 24 7 26 15-10-1-18 2-26 5z', '#15111f') + p('M67 34c12-1 18 4 21 9-8-3-14-3-21 0z', '#4b3f63') + eye(56, 40, 4, '#8f80b4') + line('M48 31l14 4', '#15111f', 3)],
  minerva: ['#2f8797',
    p('M22 22l18 10h20l18-10c0 12 2 20 2 30 0 24 8 30 6 48H14c-2-18 6-24 6-48 0-10 2-18 2-30z', '#9a6a45') + p('M22 22l18 10c-12 10-12 42-16 68H14c-2-18 6-24 6-48 0-10 2-18 2-30z', '#000', .15) + p('M34 74h32c6 8 8 16 8 26H26c0-10 2-18 8-26z', '#e9cfae') +
    p('M36 82l4 5 4-5zM48 82l4 5 4-5zM60 82l4 5 4-5zM42 92l4 5 4-5zM54 92l4 5 4-5z', '#7c5233') + line('M17 76c2 5 2 10 1 16M82 76c-2 5-2 10-1 16', '#c99a6f', 2) +
    '<circle cx="36" cy="47" r="15" fill="#f2dfc4"/><circle cx="64" cy="47" r="15" fill="#f2dfc4"/><circle cx="36" cy="47" r="12" fill="none" stroke="#d8b98f" stroke-width="1.500" stroke-dasharray="2 3"/><circle cx="64" cy="47" r="12" fill="none" stroke="#d8b98f" stroke-width="1.500" stroke-dasharray="2 3"/>' + eye(37, 47, 6.500, '#ff9a2e') + eye(63, 47, 6.500, '#ff9a2e') + p('M50 50l6 7-6 11-6-11z', '#3b3330') + p('M22 22l26 20-4 3-22-9zM78 22L52 42l4 3 22-9z', '#70472b')],
  talon: ['#ffd25e',
    p(ROUND, '#4b6473') + SHADE + p('M30 100c0-20 10-32 30-34 14 4 22 18 22 34z', '#f6ead9') +
    line('M40 80h8M54 78h8M68 80h7M36 91h8M50 89h8M64 91h8', '#4b6473', 3.500) + line('M18 90c3-7 6-11 10-14M20 97c3-6 6-9 9-12', '#8ea6b3', 2) +
    p('M50 50c8 4 18 2 21-2 0 10-6 16-14 20-6-4-9-10-7-18z', '#f6ead9') + p('M54 46l9 1c1 8-1 14-5 18-4-4-6-11-4-19z', '#2a3b45') +
    p('M67 36c12 0 19 7 17 19-5-5-10-6-17-5z', '#31434d') + p('M67 36c5 0 8 2 9 5-3 3-6 4-9 4z', '#ffc53a') + eye(57, 39, 4, '#ffc53a') + line('M48 31l15 3', '#2a3b45', 2.800)],
};

const DUCKLING = p('M24 88C18 74 28 66 38 64c-8-10-4-30 14-30s22 16 15 27c14 2 18 14 11 27z', '#ffd84a') + p('M24 88C18 74 28 66 38 64c-7-9-4-26 8-29-5 9-3 20 4 27-12 5-15 15-11 26z', '#e89d1c', .28) +
  p('M34 86c0-12 12-18 24-12 2 8-4 14-10 14z', '#f2bb2a') + line('M40 82c4-4 9-5 14-4M43 86c3-2 6-3 9-3', '#ffe78d', 2) + p('M50 35l-2-9 7 6 5-5 0 9z', '#ffd84a') + line('M60 38c5 2 8 6 8 11', '#fff3b8', 2.200, .9) +
  p('M65 46c8-2 15 1 17 5-3 5-11 6-18 4z', '#ff8d3c') + p('M64 52l18-1c-3 5-11 6-18 4z', '#d96a1e') + p('M58 54c3-1 6 0 7 2-2 2-6 2-7-2z', '#ff9f6b', .7) + eye(56, 47, 3.800);

// Something large keeps Puddle company. It is nearer when she is winning.
export const DEEP = '<path d="M-52 0c0-30 26-26 30-46 3-16-18-20-10-36 8-14 34-12 40 2 5 12-6 20-4 34 2 18 34 18 36 46z"/><path d="M2-90l32-4-30 20z"/><path d="M-26-94l-8-14 14 7 2-15 9 13 9-10 1 15z"/>';
function pond(calm) {
  const water = calm > .66 ? '#123a48' : calm > .33 ? '#2b7387' : '#7ccbd6', low = calm > .66 ? '#0a2833' : calm > .33 ? '#1d5c6e' : '#58b3c1';
  return [water, `<g transform="translate(58 100) scale(${(.35 + calm * .63).toFixed(2)})" fill="${calm > .66 ? '#041419' : '#1a4d5b'}" opacity="${(.3 + calm * .6).toFixed(2)}">${DEEP}</g>${p('M0 82q12-6 25 0t25 0 25 0 25 0v18H0z', low)}${DUCKLING}${line('M12 90q14-5 28 0t28 0 20 0', '#fff', 2.500, .5)}`];
}
const PERSON = ['#ff9e6b', p('M18 100c0-22 14-32 32-32s32 10 32 32z', '#fffaf3') + '<circle cx="50" cy="43" r="21" fill="#fffaf3"/>'];

export const tint = id => id === 'puddle' ? '#7ccbd6' : (ART[id] ?? PERSON)[0];
export function portrait(id, { calm = 0, cut = false } = {}) {
  const [bg, art] = id === 'puddle' ? (cut ? [0, `<g transform="translate(-4 12)">${DUCKLING}</g>`] : pond(calm)) : ART[id] ?? PERSON;
  return `<svg class="bird" viewBox="0 0 100 100" aria-hidden="true">${cut ? '' : `<rect width="100" height="100" fill="${bg}"/>`}<g class="body">${art}</g></svg>`;
}
