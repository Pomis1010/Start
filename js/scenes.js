// Where each bird lives. A scene is a full-page picture plus the colours that go with it.
import { DEEP } from './birds.js';

const W = 1600, H = 900;
const f = (d, c, o) => `<path d="${d}" fill="${c}"${o ? ` opacity="${o}"` : ''}/>`;
const s = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ` opacity="${o}"` : ''}/>`;
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const wob = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };  // steady "random" 0 to 1

// A soft ridge through evenly spaced heights, filled down to the bottom.
const ridge = (ys, c) => f(ys.map((y, i) => { const x = i * W / (ys.length - 1), px = (i - 1) * W / (ys.length - 1), m = (x - px) / 2; return i ? `C${px + m} ${ys[i - 1]} ${x - m} ${y} ${x} ${y}` : `M0 ${y}`; }).join('') + `V${H}H0z`, c);
const crag = (pts, c) => f(`M0 ${H}L${pts.map(q => q.join(' ')).join('L')}L${W} ${H}z`, c);
const disc = (x, y, r, c, halo = c) => `<circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="${halo}" opacity=".16"/><circle cx="${x}" cy="${y}" r="${r * 1.4}" fill="${halo}" opacity=".22"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const cloud = (x, y, k, c, o = .85) => `<g class="drift" style="animation-duration:${60 + k * 40}s"><path transform="translate(${x} ${y}) scale(${k})" d="M0 40h190a27 27 0 0 0-8-53 46 46 0 0 0-84-22 35 35 0 0 0-58 25A25 25 0 0 0 0 40z" fill="${c}" opacity="${o}"/></g>`;
const flock = (x, y, k, c) => s(`M${x} ${y}q${8 * k}-${9 * k} ${15 * k} 0q${7 * k}-${9 * k} ${15 * k} 0M${x + 52 * k} ${y - 26 * k}q${7 * k}-${8 * k} ${13 * k} 0q${6 * k}-${8 * k} ${13 * k} 0M${x + 86 * k} ${y + 12 * k}q${6 * k}-${7 * k} ${11 * k} 0q${5 * k}-${7 * k} ${11 * k} 0`, c, 3);
const water = (y, c, gleam, n = 16) => `<rect y="${y}" width="${W}" height="${H - y}" fill="${c}"/>` + many(n, i => { const d = wob(i, 2), yy = y + 14 + (H - y - 20) * d * d, w = 40 + 190 * d; return `<rect x="${wob(i) * W - w / 2}" y="${yy}" width="${w}" height="${3 + 6 * d}" rx="4" fill="${gleam}" opacity="${.25 + .4 * wob(i, 3)}"/>`; });
const puff = (x, y, r, c, lit) => `<rect x="${x - r * .09}" y="${y}" width="${r * .18}" height="${r * 1.7}" fill="${lit[1]}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * .62}" cy="${y + r * .35}" r="${r * .66}" fill="${c}"/><circle cx="${x + r * .62}" cy="${y + r * .38}" r="${r * .62}" fill="${c}"/><circle cx="${x + r * .3}" cy="${y - r * .25}" r="${r * .55}" fill="${lit[0]}"/>`;
const pine = (x, y, h, c, lit) => many(3, i => { const t = y - h + i * h * .25, b = t + h * .46, w = h * (.15 + i * .075); return f(`M${x} ${t}C${x + w * .3} ${t + h * .22} ${x + w * .7} ${b - h * .05} ${x + w} ${b}H${x - w}C${x - w * .7} ${b - h * .05} ${x - w * .3} ${t + h * .22} ${x} ${t}z`, c) + (lit ? f(`M${x} ${t}C${x + w * .3} ${t + h * .22} ${x + w * .7} ${b - h * .05} ${x + w} ${b}H${x + w * .35}z`, lit, .6) : ''); }) + `<rect x="${x - h * .02}" y="${y - h * .05}" width="${h * .04}" height="${h * .1}" fill="${c}"/>`;
const reeds = (x0, x1, n, y, c, head) => many(n, i => { const x = x0 + (x1 - x0) * (i + wob(i, 5) * .8) / n, h = 110 + 190 * wob(i, 6), lean = (wob(i, 7) - .5) * 60; return s(`M${x} ${y}Q${x + lean * .2} ${y - h * .6} ${x + lean} ${y - h}`, c, 6) + (i % 2 ? s(`M${x + lean * .93} ${y - h * .92}L${x + lean * 1.06} ${y - h * 1.16}`, head, 17) : s(`M${x + 4} ${y}Q${x + 40} ${y - h * .5} ${x + 74} ${y - h * .62}`, c, 5)); });
const block = (x, w, h, c, lit, glow, y = H) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x + w * .72}" y="${y - h}" width="${w * .28}" height="${h}" fill="${lit}"/>` + (glow ? many(Math.floor(h / 62) * 3, i => wob(i + x, 8) > .42 ? `<rect x="${x + w * (.1 + .2 * (i % 3))}" y="${y - h + 24 + Math.floor(i / 3) * 56}" width="${w * .11}" height="26" rx="2" fill="${glow}" opacity="${.5 + .5 * wob(i, x)}"/>` : '') : '');
const leaf = (x, y, r, a, c, vein) => `<g transform="translate(${x} ${y}) rotate(${a})">${f(`M0 0C${r * .1} -${r * .42} ${r * .6} -${r * .46} ${r} 0 ${r * .6} ${r * .46} ${r * .1} ${r * .42} 0 0z`, c)}${s(`M0 0H${r * .9}M${r * .25} 0l${r * .16}-${r * .2}M${r * .25} 0l${r * .16} ${r * .2}M${r * .48} 0l${r * .16}-${r * .17}M${r * .48} 0l${r * .16} ${r * .17}`, vein, 4, .5)}</g>`;
const grass = (y, c, n = 70) => f(`M0 ${H}V${y}` + many(n, i => `l${W / n / 2}-${16 + 30 * wob(i, 9)}l${W / n / 2} ${16 + 30 * wob(i, 9)}`) + `V${H}z`, c);
// The landmark of a scene. While you choose an opponent it slides by dx, into the gap beside the card.
const key = (dx, art) => `<g class="key" style="--dx:${dx}px">${art}</g>`;
const stars = (n, c) => many(n, i => `<circle cx="${wob(i, 11) * W}" cy="${wob(i, 12) * 430}" r="${1.2 + 2 * wob(i, 13)}" fill="${c}" opacity="${.35 + .6 * wob(i, 14)}"/>`);
const blooms = (n, y, colors) => many(n, i => { const x = wob(i, 15) * W, yy = y + wob(i, 16) * (H - y - 20), c = colors[i % colors.length]; return s(`M${x} ${yy}v22`, '#3f6b3a', 4) + many(5, k => `<circle cx="${x + 8 * Math.cos(k * 1.257)}" cy="${yy + 8 * Math.sin(k * 1.257)}" r="6" fill="${c}"/>`) + `<circle cx="${x}" cy="${yy}" r="5" fill="#fff6cf"/>`; });
const fence = (y, c, lit) => `<rect y="${y}" width="${W}" height="14" fill="${c}"/><rect y="${y + 52}" width="${W}" height="14" fill="${c}"/>` + many(27, i => f(`M${i * 62 - 6} ${y + 110}V${y - 22}l14-16 14 16v${132}z`, lit));

// sky: [top, bottom]. ui: panel, raised panel, accent, light square, dark square.
const SCENES = {
  home: { sky: ['#ff9f7a', '#ffd9a8'], ui: ['#0b3a46', '#175a69', '#ff8d52', '#ffe9d6', '#e58b5b'], art: () =>
    disc(1180, 330, 92, '#fff1cf', '#fff6dd') + cloud(160, 170, 1.2, '#ffe9cf') + cloud(900, 120, .8, '#ffe9cf', .7) + flock(700, 150, 1.3, '#a4503f') + flock(1320, 190, .8, '#a4503f') +
    ridge([520, 440, 500, 410, 480, 430, 520], '#e98266') + ridge([600, 560, 610, 540, 600, 560, 590], '#b65a5c') + water(620, '#2a7d8c', '#ffc79a', 20) +
    f('M1010 900V560l-26-22V470h30v24h24v-24h34v24h24v-24h30v68l-26 22v340z', '#3a3550') + f('M1060 900V470h12v24h24v-24h30v68l-26 22v340z', '#54476a') + `<rect x="1034" y="580" width="20" height="34" rx="10" fill="#ffd98a"/>` +
    ridge([760, 800, 770, 830, 790, 820, 760], '#14505d') + reeds(-20, 380, 16, 910, '#0b3a46', '#7a3f35') + reeds(1280, 1620, 14, 910, '#0b3a46', '#7a3f35') },
  pip: { sky: ['#ffc46b', '#ffeebf'], ui: ['#4b2a17', '#6f442a', '#ffb52e', '#fff1da', '#d99a5b'], art: () =>
    disc(300, 260, 84, '#fffbe6', '#fff') + cloud(820, 150, 1.1, '#fff8e3') + cloud(1230, 250, .7, '#fff8e3', .7) + ridge([560, 500, 540, 480, 530, 490, 540], '#e8c062') + key(-470, puff(1290, 470, 120, '#6f9a4a', ['#8fb85e', '#7d4a2d'])) + puff(1500, 520, 90, '#5f8a42', ['#7fa953', '#7d4a2d']) + puff(120, 540, 86, '#6f9a4a', ['#8fb85e', '#7d4a2d']) +
    ridge([650, 620, 660, 610, 650, 630, 640], '#93b453') + fence(690, '#d9b184', '#fff3dc') + grass(800, '#5c8a3c') + blooms(26, 800, ['#ff8f6b', '#fff', '#ffcf3d', '#e9607a']) },
  crumb: { sky: ['#f59a8c', '#ffdcc2'], ui: ['#2c3247', '#454e6b', '#ff9f7d', '#f6eff1', '#98a5bd'], art: () =>
    key(-430, disc(1220, 300, 80, '#fff0d8', '#fff3e0')) + cloud(260, 160, 1.1, '#ffd0bd') + flock(700, 220, 1.1, '#8c4f58') +
    many(13, i => block(i * 128 - 20, 120, 300 + 190 * wob(i, 20), '#d08387', '#dc9592')) + many(11, i => block(i * 152 - 40, 140, 210 + 200 * wob(i, 21), '#8d6a83', '#9f7a90', '#ffdf9a')) + many(9, i => block(i * 190 - 60, 176, 130 + 150 * wob(i, 22), '#4f4b6b', '#5f5a7c', '#ffd27a')) +
    s('M-20 560Q400 640 820 570T1640 590', '#2c3247', 5) + s('M-20 590Q400 680 820 600T1640 626', '#2c3247', 5) + [180, 236, 980, 1036, 1092, 1420].map((x, i) => f(`M${x} ${[592, 596, 566, 566, 568, 572][i]}c-4-20 4-30 15-31 9-1 14 5 13 12l8 3-8 4c0 9-6 14-14 14z`, '#2c3247')).join('') + `<rect y="850" width="1600" height="60" fill="#2c3247"/>` },
  marge: { sky: ['#8fd0df', '#e9f6e6'], ui: ['#5a1f1c', '#7f332c', '#ffc53a', '#fff4df', '#d9775f'], art: () =>
    disc(1300, 210, 74, '#fff6cf', '#fff') + cloud(180, 130, 1.3, '#fff') + cloud(760, 210, .9, '#fff', .8) + ridge([560, 510, 550, 500, 540, 520, 550], '#a9cf8a') + ridge([640, 600, 620, 660, 610, 640, 620], '#e7c45a') + many(9, i => s(`M${700 + i * 110} 900Q${800 + i * 60} 760 ${900 + i * 30} 640`, '#c99f35', 5, .5)) +
    key(560, f('M90 760V500l130-110 130 110v260z', '#b9382f') + f('M350 760V500l-130-110h250l120 110v260z', '#cf4a3d') + f('M70 512L220 382l20 18L90 530zM220 382h262l126 122-18 18L470 400H238z', '#7d241f') + f('M180 760V610h80v150z', '#fff4df') + s('M180 760l80-150M260 760l-80-150M180 610h80v150h-80z', '#b9382f', 8) + `<circle cx="220" cy="520" r="24" fill="#fff4df"/>`) +
    puff(1460, 560, 110, '#5f9148', ['#7cad5c', '#6b4126']) + ridge([760, 740, 770, 750, 780, 750, 760], '#8fb44f') + grass(830, '#5f8c3c') + blooms(18, 820, ['#fff', '#ffcf3d', '#ff8277']) },
  skipper: { sky: ['#5cc0d6', '#dff4ec'], ui: ['#0c3f52', '#17607a', '#ffc53a', '#f4f8f4', '#5fa9bd'], art: () =>
    disc(360, 230, 70, '#fffbe0', '#fff') + cloud(620, 130, 1.2, '#fff') + cloud(1120, 210, .8, '#fff', .8) + flock(900, 300, 1.2, '#33606c') + water(560, '#2b8ba3', '#c9f1ee', 26) +
    key(-540, f('M1180 620c60-70 160-80 240-60 90 20 150 50 200 60v300h-500z', '#35535c') + f('M1300 590l18-300h70l18 300z', '#fffaf3') + f('M1353 290h35l18 300h-50z', '#e3ddd3') + f('M1314 360h78l4 66h-86zM1307 480h92l4 62h-100z', '#e0433a') + f('M1306 290h94v-16h-94zM1318 274v-52h70v52zM1310 222l43-36 43 36z', '#33434a') + `<rect x="1334" y="230" width="38" height="40" fill="#ffe27a"/>` + f('M1334 250L900 170v150z', '#fff3b0', .28)) +
    f('M150 640h210l-34 54H190z', '#e0433a') + f('M250 630V500l96 130z', '#fffaf3') + f('M240 630V530l-62 100z', '#e6ded2') + `<rect x="242" y="490" width="7" height="150" fill="#5a4332"/>` +
    `<rect y="800" width="1600" height="24" fill="#a77a50"/>` + many(28, i => `<rect x="${i * 60}" y="824" width="52" height="90" fill="${i % 2 ? '#8a6240' : '#946a46'}"/>`) + many(6, i => `<rect x="${i * 300 + 40}" y="740" width="34" height="170" rx="6" fill="#6e4c31"/><rect x="${i * 300 + 36}" y="734" width="42" height="14" rx="6" fill="#fffaf3"/>`) },
  echo: { sky: ['#ffc83d', '#ffeaa0'], ui: ['#123c33', '#1f5b4d', '#ffcf3d', '#fff3d3', '#e27a5c'], art: () =>
    disc(820, 290, 110, '#fff8dc', '#fff') + ridge([500, 430, 520, 410, 500, 440, 520], '#e9a33a') + ridge([600, 540, 590, 520, 600, 560, 590], '#7fae55') + ridge([720, 690, 730, 700, 740, 690, 720], '#2f8a5c') +
    [[-40, 130, 430, 20], [-60, 380, 420, -18], [-40, 640, 400, -30], [-30, 820, 420, -8], [60, 960, 380, -62]].map(([x, y, r, a], i) => leaf(x, y, r, a, i % 2 ? '#1f6b4a' : '#2c8757', '#a9d979')).join('') +
    [[1640, 90, 440, 160], [1660, 360, 430, 200], [1640, 620, 430, 205], [1620, 840, 430, 186], [1500, 960, 360, 245]].map(([x, y, r, a], i) => leaf(x, y, r, a, i % 2 ? '#2c8757' : '#1a5d41', '#a9d979')).join('') + s('M420-10Q500 180 640 110T900-10', '#1f6b4a', 10) + [[500, 104], [1180, 60]].map(([x, y]) => many(6, k => `<ellipse cx="${x}" cy="${y}" rx="11" ry="30" fill="#e9607a" transform="rotate(${k * 60} ${x} ${y}) translate(0 -24)"/>`) + `<circle cx="${x}" cy="${y}" r="11" fill="#ffe27a"/>`).join('') },
  drum: { sky: ['#dfe9a6', '#f8f1cf'], ui: ['#2f2a1c', '#4d452f', '#ff7a5c', '#f8efdc', '#b98b60'], art: () =>
    key(-270, disc(1060, 250, 86, '#fffbe0', '#fff')) + many(12, i => pine(i * 150 - 20, 640, 330 + 120 * wob(i, 30), '#b3c67c')) + many(10, i => pine(i * 185 - 60, 740, 380 + 130 * wob(i, 31), '#7f9a55', '#93ae63')) + ridge([720, 690, 720, 700, 730, 700, 720], '#647d3f') +
    [[70, 130], [330, 74], [1270, 88], [1490, 150]].map(([x, w], k) => f(`M${x} -10h${w}l${w * .12} 800 ${w * .5} 130H${x - w * .55}l${w * .5}-130z`, '#6b4a30') + f(`M${x + w * .66} -10h${w * .34}l${w * .12} 800 ${w * .5} 130h-${w * .7}z`, '#8a6342') + many(8, i => s(`M${x + w * (.12 + .5 * wob(i, k + 40))} ${40 + i * 95}v${38 + 20 * wob(i, k)}`, '#4b3120', 5, .7)) + `<ellipse cx="${x + w * .42}" cy="${[310, 420, 260, 460][k]}" rx="${w * .16}" ry="${w * .24}" fill="#2f1f14"/>`).join('') + grass(820, '#465a2c') + [[420, 838], [1180, 846], [1236, 858]].map(([x, y]) => `<rect x="${x - 9}" y="${y}" width="18" height="40" fill="#f6e7cf"/>${f(`M${x - 38} ${y + 4}a38 32 0 0 1 76 0z`, '#dd2f3c')}<circle cx="${x - 12}" cy="${y - 12}" r="5" fill="#fff"/><circle cx="${x + 14}" cy="${y - 8}" r="4" fill="#fff"/>`).join('') },
  stilts: { sky: ['#f78f86', '#ffd9b3'], ui: ['#452a3b', '#67435a', '#ffb48a', '#ffeee3', '#c98d86'], art: () =>
    key(-330, disc(1120, 400, 120, '#fff0c9', '#ffe9c4')) + cloud(240, 190, 1.3, '#ffb7a2', .8) + cloud(700, 130, .8, '#ffc5ab', .7) + flock(480, 320, 1.2, '#7e4355') + ridge([520, 490, 515, 480, 510, 495, 520], '#c96f78') + ridge([570, 550, 575, 545, 570, 555, 570], '#935369') + water(570, '#e79a8b', '#fff0c9', 28) + key(-330, `<rect x="1040" y="590" width="160" height="12" rx="6" fill="#fff0c9"/><rect x="1010" y="630" width="220" height="12" rx="6" fill="#fff0c9" opacity=".8"/><rect x="1060" y="676" width="130" height="12" rx="6" fill="#fff0c9" opacity=".6"/>`) +
    ridge([800, 830, 790, 840, 800, 830, 790], '#67435a') + reeds(-30, 560, 24, 910, '#452a3b', '#8a4a44') + reeds(1080, 1630, 22, 910, '#452a3b', '#8a4a44') },
  pinch: { sky: ['#8f78c9', '#f3c9dc'], ui: ['#33264f', '#4f3e78', '#ffd23d', '#f6f0fc', '#a48dcb'], art: () =>
    disc(420, 300, 78, '#fff6dd', '#fff') + cloud(820, 170, 1.1, '#d9b6e2', .8) + flock(1120, 240, 1, '#4f3e78') + ridge([560, 500, 560, 490, 550, 510, 560], '#a078bd') + ridge([640, 610, 650, 600, 640, 620, 640], '#7a5aa3') +
    [[60, 64], [250, 46], [1180, 52], [1340, 70], [1520, 56]].map(([x, w], k) => `<rect x="${x}" y="-10" width="${w}" height="920" fill="#f4eef4"/><rect x="${x + w * .68}" y="-10" width="${w * .32}" height="920" fill="#d6c8e2"/>` + many(11, i => f(`M${x} ${30 + i * 84 + 20 * wob(i, k)}h${w * (.3 + .4 * wob(i, k + 3))}l-${w * .2} 9h-${w * .1}z`, '#33264f'))).join('') +
    f('M560 700q120 60 260 0l-24 60q-106 44-212 0z', '#6b4a30') + s('M548 706q130 50 284 0M566 730q120 44 246 0M590 752q100 34 196 0', '#94683f', 9) + `<circle cx="640" cy="694" r="20" fill="none" stroke="#ffcf3d" stroke-width="8"/>` + f('M700 700l16-34 16 34zM746 704l12-46 22 42z', '#8ff0f0') + `<circle cx="686" cy="700" r="13" fill="#fff"/>` + grass(800, '#4f3e78') + blooms(14, 820, ['#ffd23d', '#ff9fc4', '#fff']) },
  vesper: { sky: ['#8e2f4e', '#f58a6e'], ui: ['#2b1626', '#4d2943', '#ff8272', '#ffe6de', '#c45f6a'], art: () =>
    key(-330, disc(1130, 300, 150, '#ffe3c2', '#ffd2b0') + `<circle cx="1090" cy="270" r="20" fill="#f3cda8"/><circle cx="1170" cy="340" r="28" fill="#f3cda8"/><circle cx="1150" cy="240" r="12" fill="#f3cda8"/>`) + cloud(300, 220, 1.3, '#a9405a', .7) + flock(820, 190, 1.5, '#2b1626') + flock(640, 330, 1, '#2b1626') +
    ridge([600, 540, 590, 520, 600, 540, 590], '#a8435a') + key(-310, f('M980 760V560l20-40 20 40v60h30V470l28-60 28 60v150h34v-90l22-44 22 44v230z', '#5c2743') + [[1072, 500], [1002, 590], [1162, 560]].map(([x, y]) => `<rect x="${x}" y="${y}" width="13" height="24" rx="6" fill="#ffc98a"/>`).join('')) + ridge([740, 690, 740, 700, 760, 710, 740], '#5c2743') +
    s('M200 920C210 700 190 560 240 380M236 470C180 400 120 380 60 300M222 560C300 500 350 470 400 360M120 352C110 300 90 260 96 210M352 440C410 430 440 400 480 350M240 380C230 320 250 270 300 200', '#1d0e1a', 22) + s('M60 300C40 270 20 260-10 250M400 360C396 320 410 290 440 260M300 200C310 160 300 130 320 90M240 380C200 320 190 280 196 220', '#1d0e1a', 11) + ridge([850, 820, 850, 830, 850, 820, 850], '#1d0e1a') + [[1330, 800], [1420, 820], [520, 826]].map(([x, y]) => f(`M${x} ${y + 70}v-60a26 26 0 0 1 52 0v60z`, '#3a1d33')).join('') },
  minerva: { sky: ['#0d2c42', '#2f7f8b'], ui: ['#0e2b36', '#1b4a59', '#ffa447', '#eef3ea', '#5b93a0'], art: () =>
    stars(70, '#fff6d8') + key(-370, disc(1160, 230, 84, '#fff3cf', '#d9f0dc') + `<circle cx="1196" cy="206" r="72" fill="#1c5364"/>`) + ridge([560, 480, 540, 470, 550, 490, 540], '#23697a') + many(13, i => pine(i * 138 - 20, 690, 320 + 130 * wob(i, 50), '#18505f')) + many(10, i => pine(i * 180 - 40, 800, 380 + 150 * wob(i, 51), '#103c4a', '#17505f')) +
    f('M-20 640C160 620 300 650 470 610l6 22C320 690 150 670-20 690z', '#3a2a22') + f('M330 634c40-40 70-50 110-50l4 12c-36 4-60 16-84 42z', '#3a2a22') + f('M1620 560c-120-10-220 20-330 0l-4 20c110 34 220 10 334 34z', '#3a2a22') + [[520, 720], [640, 760], [1010, 740], [900, 700], [1240, 690], [760, 800]].map(([x, y], i) => `<circle class="glow" style="animation-delay:${i * .7}s" cx="${x}" cy="${y}" r="5" fill="#ffe27a"/>`).join('') + ridge([850, 830, 860, 830, 850, 840, 850], '#0a2630') },
  talon: { sky: ['#f2b33d', '#fff0bf'], ui: ['#33404a', '#50626f', '#ffc53a', '#fff5da', '#d9a441'], art: () =>
    disc(820, 250, 90, '#fffbe6', '#fff') + cloud(260, 330, 1.2, '#fff6da', .8) + cloud(1020, 400, 1.4, '#fff6da', .7) + crag([[0, 560], [150, 430], [260, 520], [430, 360], [600, 540], [760, 430], [900, 560], [1100, 400], [1260, 530], [1420, 390], [1600, 540]], '#e2b765') + crag([[0, 700], [180, 560], [330, 660], [520, 520], [700, 700], [880, 620], [1060, 720], [1280, 560], [1440, 660], [1600, 580]], '#b98a58') +
    f('M0 900V380l90-40 60 60 70-30 40 90 90 40-30 90 60 60-20 130 50 120z', '#5f5148') + f('M150 400l70-30 40 90 90 40-30 90 60 60-20 130 50 120H250l20-160-60-90 20-110z', '#7a695c') + f('M1600 900V330l-80-30-50 70-80-20-30 110-90 50 40 90-70 70 30 110-50 120z', '#5f5148') + f('M1520 300l-50 70-80-20-30 110-90 50 40 90-70 70 30 110-50 120h170l-10-170 60-80-10-150 70-70z', '#4b4039') + cloud(420, 800, 2.4, '#fff6da', .9) + cloud(900, 830, 2, '#fff6da', .9) },
  puddle: { sky: ['#8fdcec', '#eafbe9'], ui: ['#0d4455', '#19657a', '#ffd84a', '#f4fcf8', '#6bbcc8'], art: () =>
    key(-420, disc(1240, 190, 66, '#fffbe0', '#fff')) + cloud(240, 130, 1.1, '#fff') + cloud(880, 90, .8, '#fff', .8) + ridge([400, 360, 400, 350, 390, 365, 395], '#a9d8a0') + [90, 260, 1330, 1490].map((x, i) => puff(x, [350, 380, 370, 340][i], [84, 62, 70, 90][i], '#6fb37c', ['#8fcb93', '#6b4a30'])).join('') + ridge([450, 440, 455, 438, 452, 440, 450], '#7fbf6f') + water(450, '#4fb4c6', '#dcfaf6', 30) +
    `<g class="deep"><g transform="translate(980 920) scale(7.2)" fill="#03161d">${DEEP}<circle class="stare" cx="4" cy="-88" r="1.3" fill="#fff6cf"/></g></g>` +
    [[180, 760, 90], [330, 820, 70], [1380, 740, 80], [1240, 830, 100], [1500, 830, 74]].map(([x, y, r], i) => f(`M${x} ${y}l${r}-${r * .12}a${r} ${r * .34} 0 1 1-${r * .3}-${r * .16}z`, '#3f9a6a') + (i % 2 ? '' : many(5, k => `<ellipse cx="${x}" cy="${y}" rx="9" ry="24" fill="#ffd0e0" transform="rotate(${k * 36 - 72} ${x} ${y}) translate(0 -18)"/>`))).join('') + reeds(-30, 240, 12, 910, '#2f7f5a', '#8a5a34') + reeds(1400, 1630, 12, 910, '#2f7f5a', '#8a5a34') + `<rect class="dusk" width="${W}" height="${H}" fill="#03141a"/>` },
};

export const sceneOf = id => SCENES[id] ? id : 'home';
export function sceneSvg(id) {
  const { sky, art } = SCENES[sceneOf(id)];
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="sky-${id}" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset=".62" stop-color="${sky[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sky-${id})"/>${art()}</svg>`;
}

// Puts a scene behind the page and recolours everything to match.
let now = null;
export function setScene(id) {
  id = sceneOf(id);
  if (id === now) return;
  const box = document.getElementById('scene'), old = [...box.children], layer = document.createElement('div'), root = document.documentElement.style;
  layer.innerHTML = sceneSvg(id);
  if (now) layer.className = 'arrive';
  box.append(layer); now = id;
  setTimeout(() => old.forEach(o => o.remove()), 650);
  SCENES[id].ui.forEach((c, i) => root.setProperty(['--deep', '--raise', '--accent', '--hab-light', '--hab-dark'][i], c));
  root.setProperty('--ground', SCENES[id].sky[1]);
  document.querySelector('meta[name=theme-color]').content = SCENES[id].ui[0];  // the strip with the time and battery
}
export const setDread = v => document.documentElement.style.setProperty('--dread', v.toFixed(3));

// On the opponent and games screens the picture ends where the page content begins, so little of it is covered.
export function fitScene() {
  const box = document.getElementById('scene'), edge = ['.star', '.banner'].map(q => document.querySelector(q)).find(e => e.offsetParent);
  box.style.cssText = edge ? `position:absolute;bottom:auto;height:${Math.ceil(edge.getBoundingClientRect().bottom + scrollY) + (edge.matches('.banner') ? 100 : 2)}px` : '';
  box.classList.toggle('posed', !!edge?.matches('.star'));
}
