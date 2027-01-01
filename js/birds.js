// Portraits of the twelve birds, drawn in profile on a flat tile.
const eye = (x, y, r = 4, ring = '') => `${ring ? `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${ring}"/>` : ''}<circle cx="${x}" cy="${y}" r="${r}" fill="#10201f"/><circle cx="${x + 1.3}" cy="${y - 1.5}" r="${r * .35}" fill="#fff"/>`;
const p = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const ROUND = 'M14 100C12 76 24 68 26 46 28 22 68 18 71 45c2 18 15 30 13 55z';

const ART = {
  pip: ['#f6c177',
    p('M34 27l-5-13 11 8 3-13 7 12 9-9-2 14z', '#7d4a2d') + p(ROUND, '#a86a41') + p('M30 100c0-18 12-30 30-30 12 2 20 14 20 30z', '#f3dcc0') +
    p('M52 52c6-8 18-6 19 2-3 8-14 10-19-2z', '#f3dcc0') + p('M69 39l17 3-17 11z', '#ffb52e') + p('M69 46l17-4-17 11z', '#d98b12') + eye(56, 40, 5)],
  crumb: ['#ffd0b5',
    p(ROUND, '#8497a8') + p('M23 64c12 8 38 8 53-2l5 14c-18 10-46 10-62 0z', '#4f9c86') + p('M19 76c16 10 44 10 62 0l2 9c-20 9-48 9-66 0z', '#8c6aa5') +
    p('M68 43l15 5-15 5z', '#4b4f59') + p('M66 39c6-2 9 2 8 6l-7 1z', '#f2f4f5') + eye(56, 41, 4, '#ff8d3c') +
    p('M78 51l13-4 4 8-12 5z', '#d9a05b') + p('M80 53l11-3 2 4-10 3z', '#f5d9a8')],
  marge: ['#9ad0d6',
    p('M38 27c-6-10 4-16 8-8 2-10 13-9 12 0 6-6 13 0 8 9z', '#e0433a') + p(ROUND, '#fdf5ea') + p('M14 100c2-16 14-22 26-16 8 4 10 10 10 16z', '#e9d8c4') +
    p('M68 39l17 6-17 6z', '#ffb52e') + p('M67 51c8-1 10 14 4 17-7-1-8-11-4-17z', '#e0433a') + eye(56, 40, 4)],
  skipper: ['#4db3c8',
    p(ROUND, '#ffffff') + p('M12 100c0-20 14-30 34-24 6 8 8 16 7 24z', '#9fb0b9') + p('M12 100c0-7 2-12 5-16l34 16z', '#2c3a40') +
    p('M68 37c12-1 22 4 22 12l-4 5-18-3z', '#ffc53a') + p('M80 47l6 1-1 6-6-1z', '#e0433a') + p('M82 53l7-3 8 19-6 2z', '#ffe08a') + eye(56, 39, 4, '#ffc53a')],
  echo: ['#ffdf80',
    p(ROUND, '#e23d3a') + p('M14 100c0-22 12-30 28-24 8 8 10 16 9 24z', '#2b6fc2') + p('M18 84c6-10 16-12 26-7l-2 9c-8-4-16-4-24 4z', '#ffcf3d') +
    p('M50 34c10-4 20 0 21 10s-8 16-16 12-12-18-5-22z', '#fdf1e6') + p('M66 31c16-2 22 12 16 26-3-7-8-9-15-9z', '#22343a') + p('M67 50c6 0 9 3 9 8-5 1-9-2-9-8z', '#3d5259') + eye(57, 41, 3.6)],
  drum: ['#c9e3a8',
    p('M30 38C20 30 16 20 18 10c10 2 30 2 44 16z', '#dd2f3c') + p(ROUND, '#1e2b30') + p('M44 48c10-6 24-4 27 3-4 8-10 9-14 18-6-2-14-12-13-21z', '#fbf6ee') +
    p('M69 41l28 5-28 6z', '#98a7ab') + p('M69 47l28-1-28 6z', '#6d7d82') + p('M40 100c0-14 12-24 26-24 10 4 16 14 17 24z', '#fbf6ee') + eye(57, 38, 4, '#fbf6ee')],
  stilts: ['#ffb991',
    p('M20 100c2-20 22-22 28-34 4-10-8-14-6-28 2-14 24-16 28-3 3 11-8 16-6 28 2 14 16 20 14 37z', '#a9bcc6') + p('M52 100c-2-14 2-24 6-34l6 2c0 12 4 20 6 32z', '#f7f7f2') +
    p('M62 28C44 20 26 22 10 34c18-4 32-2 46 4z', '#24343b') + p('M67 30l32 9-32 5z', '#f5a524') + p('M67 37l32 2-32 5z', '#cf7d0d') + eye(60, 33, 3.2, '#ffe27a')],
  pinch: ['#b9a4dd',
    p(ROUND, '#16242b') + p('M26 100c0-16 14-28 32-28 14 2 22 14 22 28z', '#ffffff') + p('M14 100c0-16 6-26 16-30 6 10 6 20 4 30z', '#1f6f8f') +
    p('M69 38l20 7-20 8z', '#4a5d66') + eye(57, 40, 4, '#dfe9ec') + '<circle cx="90" cy="58" r="8" fill="none" stroke="#ffcf3d" stroke-width="4"/><path d="M85 48l5-5 5 5-5 5z" fill="#8ff0f0"/>'],
  vesper: ['#e9747a',
    '<circle cx="74" cy="26" r="17" fill="#ffd9c4"/>' + p(ROUND, '#2a2338') + p('M24 72l8 8 5-9 7 10 7-9 7 9 6-8 5 27H18z', '#3d3352') +
    p('M67 34c16 0 24 7 26 15-10-1-18 2-26 5z', '#15111f') + p('M67 34c12-1 18 4 21 9-8-3-14-3-21 0z', '#4b3f63') + eye(56, 40, 4, '#8f80b4')],
  minerva: ['#2f8797',
    p('M22 22l18 10h20l18-10c0 12 2 20 2 30 0 24 8 30 6 48H14c-2-18 6-24 6-48 0-10 2-18 2-30z', '#9a6a45') + p('M34 74h32c6 8 8 16 8 26H26c0-10 2-18 8-26z', '#e9cfae') +
    p('M36 82l4 5 4-5zM48 82l4 5 4-5zM60 82l4 5 4-5zM42 92l4 5 4-5zM54 92l4 5 4-5z', '#7c5233') +
    '<circle cx="36" cy="47" r="15" fill="#f2dfc4"/><circle cx="64" cy="47" r="15" fill="#f2dfc4"/>' + eye(37, 47, 6.5, '#ff9a2e') + eye(63, 47, 6.5, '#ff9a2e') + p('M50 50l6 7-6 11-6-11z', '#3b3330') + p('M22 22l26 20-4 3-22-9zM78 22L52 42l4 3 22-9z', '#70472b')],
  talon: ['#ffd25e',
    p(ROUND, '#4b6473') + p('M30 100c0-20 10-32 30-34 14 4 22 18 22 34z', '#f6ead9') + p('M40 80h8M54 78h8M68 80h7M36 90h8M50 89h8M64 90h8', 'none') +
    '<path d="M40 80h8M54 78h8M68 80h7M36 91h8M50 89h8M64 91h8" stroke="#4b6473" stroke-width="3.500" stroke-linecap="round"/>' +
    p('M50 50c8 4 18 2 21-2 0 10-6 16-14 20-6-4-9-10-7-18z', '#f6ead9') + p('M54 46l9 1c1 8-1 14-5 18-4-4-6-11-4-19z', '#2a3b45') +
    p('M67 36c12 0 19 7 17 19-5-5-10-6-17-5z', '#31434d') + p('M67 36c5 0 8 2 9 5-3 3-6 4-9 4z', '#ffc53a') + eye(57, 39, 4, '#ffc53a')],
};

// Puddle's shadow grows as her position does. `calm` is 0 (harmless) to 1.
function puddle(calm) {
  const s = (.35 + calm * .63).toFixed(2), water = calm > .66 ? '#123a48' : calm > .33 ? '#2b7387' : '#7ccbd6', low = calm > .66 ? '#0a2833' : calm > .33 ? '#1d5c6e' : '#58b3c1';
  return [water, `<g transform="translate(58 100) scale(${s})" fill="${calm > .66 ? '#041419' : '#1a4d5b'}" opacity="${(.3 + calm * .6).toFixed(2)}">
    <path d="M-52 0c0-30 26-26 30-46 3-16-18-20-10-36 8-14 34-12 40 2 5 12-6 20-4 34 2 18 34 18 36 46z"/><path d="M2-90l32-4-30 20z"/><path d="M-26-94l-8-14 14 7 2-15 9 13 9-10 1 15z"/></g>
    <path d="M0 82q12-6 25 0t25 0 25 0 25 0v18H0z" fill="${low}"/>` +
    p('M24 88C18 74 28 66 38 64c-8-10-4-30 14-30s22 16 15 27c14 2 18 14 11 27z', '#ffd84a') + p('M34 86c0-12 12-18 24-12 2 8-4 14-10 14z', '#f2bb2a') + p('M50 35l-2-9 7 6 5-5 0 9z', '#ffd84a') +
    p('M65 46c8-2 15 1 17 5-3 5-11 6-18 4z', '#ff8d3c') + p('M64 52l18-1c-3 5-11 6-18 4z', '#d96a1e') + eye(56, 47, 3.8) + `<path d="M12 90q14-5 28 0t28 0 20 0" stroke="#fff" stroke-opacity=".5" stroke-width="2.500" fill="none"/>`];
}

const person = ['#ff9e6b', p('M18 100c0-22 14-32 32-32s32 10 32 32z', '#fffaf3') + '<circle cx="50" cy="43" r="21" fill="#fffaf3"/>'];

export function portrait(id, calm = 0) {
  const [bg, art] = id === 'puddle' ? puddle(calm) : ART[id] ?? person;
  return `<svg class="bird" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/>${art}</svg>`;
}
