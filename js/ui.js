// Small helpers shared by the three views.
import { BOTS, VALUE } from './bots.js';
import { COACHES } from './coaches.js';
import { badge } from './badges.js';
import { portrait } from './birds.js';
import { Chess } from '../vendor/chess.js';
import { pieceSvg } from './pieces.js';
import { SITES } from './players.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const botById = id => [...BOTS, ...COACHES].find(b => b.id === id);
export const say = text => { $('spoken').textContent = text; };
export const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}.${z(d.getMonth() + 1)}.${z(d.getDate())}`; };

let timer;
export function toast(text, label, act) {
  const t = $('toast');
  t.innerHTML = `<span>${esc(text)}</span>${label ? `<button type="button">${esc(label)}</button>` : ''}`;
  if (label) t.lastChild.onclick = () => { t.hidden = true; act(); };
  t.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => { t.hidden = true; }, label ? 7000 : 3500);
}

export async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch { toast('Copying was blocked by the browser.'); }
}

// A small picture of a position.
export function mini(fen, side = 'w') {
  const men = new Chess(fen, { skipValidation: true }).board().flatMap((row, r) => row.map((c, f) => c && `<use href="#p-${c.color}${c.type}" x="${side === 'b' ? 7 - f : f}" y="${side === 'b' ? 7 - r : r}" width="1" height="1"/>`)).filter(Boolean).join('');
  return `<svg class="mini" viewBox="0 0 8 8" aria-hidden="true"><rect width="8" height="8" class="lt"/><path class="dk" d="${Array.from({ length: 32 }, (_, i) => `M${(i % 4) * 2 + 1 - (i >> 2) % 2} ${i >> 2}h1v1h-1z`).join('')}"/>${men}</svg>`;
}

// Feathers drifting down the page, for a win.
export function feathers(colors, n = 44) {
  const box = document.createElement('div');
  box.className = 'shower'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;--c:${colors[i % colors.length]};--d:${(Math.random() * 1.6).toFixed(2)}s;--t:${(3 + Math.random() * 2.5).toFixed(2)}s;--r:${Math.round(Math.random() * 360)}deg;--x:${Math.round(Math.random() * 160 - 80)}px"></i>`).join('');
  document.body.append(box); setTimeout(() => box.remove(), 7500);
}

const FULL = { p: 8, n: 2, b: 2, r: 2, q: 1 };
// What `side` has taken, and how far ahead it is.
function haul(chess, side) {
  const count = { w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 } };
  for (const row of chess.board()) for (const c of row) if (c) count[c.color][c.type]++;
  const other = side === 'w' ? 'b' : 'w';
  const sum = s => Object.entries(count[s]).reduce((n, [t, k]) => n + VALUE[t] * k, 0);
  const taken = Object.keys(FULL).flatMap(t => Array(Math.max(0, FULL[t] - count[other][t])).fill(other + t));
  return { taken, lead: sum(side) - sum(other) };
}

export function strip(el, { name, note = '', bird, calm, chess, side, clock = '', turn }) {
  const { taken, lead } = haul(chess, side);
  el.classList.toggle('turn', !!turn);
  el.innerHTML = `${portrait(bird, { calm })}<div><b>${esc(name)}</b> <small>${esc(note)}</small><div class="haul" aria-label="Captured pieces">${taken.map(pieceSvg).join('')}${lead > 0 ? `<small>+${lead}</small>` : ''}</div></div>${clock ? `<time>${clock}</time>` : ''}`;
}

// A two-column move list. `judged` holds the grades, and may stop before the last move.
export function moveList(el, moves, at, pick, judged, KINDS) {
  const cell = (m, i) => {
    if (!m) return '<span></span>';
    const k = KINDS?.[judged?.[i]?.kind], loud = k && !['best', 'excellent', 'good', 'book', 'forced'].includes(judged[i].kind);
    return `<button type="button" data-i="${i}"${i === at - 1 ? ' aria-current="true"' : ''}${k ? ` title="${k.name}"${loud ? ` style="color:${k.color}"` : ''}` : ''}>${m.san}${k ? `${badge(judged[i].kind)}<span class="sr">${k.name}</span>` : ''}</button>`;
  };
  const rows = [], lead = moves[0]?.color === 'b' ? 1 : 0, first = +(moves[0]?.before.split(' ')[5] ?? 1);
  for (let i = -lead; i < moves.length; i += 2) rows.push(`<li><span>${first + (i + lead) / 2}</span>${cell(moves[i], i)}${cell(moves[i + 1], i + 1)}</li>`);
  el.innerHTML = rows.join('') || '<li class="none">No moves yet</li>';
  el.onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i + 1); };
  const now = el.querySelector('[aria-current]');
  if (now) el.scrollTop = now.offsetTop - el.clientHeight / 2; else if (!at) el.scrollTop = 0;
}

// The "find a player" form, used on the Games and Review pages.
export const lookupForm = (id, { site }) => `<form id="${id}">${segmented(id + 'Site', 'Find a player\u2019s games', Object.entries(SITES), site)}
<div class="search"><label class="sr" for="${id}Name">Username</label><input id="${id}Name" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="31" placeholder="Username"><button type="submit" class="main">Find games</button></div></form>`;
export const wireLookup = (id, act) => { $(id).onsubmit = e => { e.preventDefault(); const name = $(id + 'Name').value; if (name.trim()) act($(id).querySelector(':checked').value, name); else $(id + 'Name').focus(); }; };

export const segmented = (name, label, options, value) => `<fieldset class="seg"><legend>${label}</legend><div>${options.map(([v, t]) => `<input type="radio" name="${name}" id="${name}-${v}" value="${v}"${v === value ? ' checked' : ''}><label for="${name}-${v}">${t}</label>`).join('')}</div></fieldset>`;
