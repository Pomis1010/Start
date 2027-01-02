// The board: draws a position, animates between positions, and reports the moves a person makes.
import { badge } from './badges.js';
import { Chess } from '../vendor/chess.js';
import { pieceSvg, PIECE_NAMES } from './pieces.js';

const FILES = 'abcdefgh';
const SVG = 'http://www.w3.org/2000/svg';

export class Board {
  constructor(root) {
    this.root = root;
    root.innerHTML = '<svg class="squares" viewBox="0 0 8 8" aria-hidden="true"><path class="dk" d="' + Array.from({ length: 32 }, (_, i) => `M${(i % 4) * 2 + 1 - (i >> 2) % 2} ${i >> 2}h1v1h-1z`).join('') + '"/></svg><div class="marks"></div><div class="coords" aria-hidden="true"></div><div class="men"></div><svg class="arrows" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="badge" hidden></div><div class="promo" hidden></div>';
    [, this.marks, this.coords, this.men, this.svg, this.badge, this.promo] = root.children;
    this.pieces = new Map();     // square -> { code, el }
    this.turnedRound = false;
    this.movable = null;         // 'w', 'b', 'both' or null
    this.drawn = [];             // arrows and rings the person draws
    this.shown = [];             // arrows the page shows
    this.cursor = 'e2';
    this.set(new Chess().fen());
    root.addEventListener('pointerdown', e => this.#down(e));
    root.addEventListener('pointermove', e => this.#moved(e));
    root.addEventListener('pointerup', e => this.#up(e));
    root.addEventListener('pointercancel', () => this.#letGo());
    root.addEventListener('contextmenu', e => e.preventDefault());
    root.addEventListener('keydown', e => this.#key(e));
    root.addEventListener('focus', () => this.#paint());
    root.addEventListener('blur', () => this.#paint());
  }

  // Position of a square as [column, row] on screen.
  at(sq) {
    const f = FILES.indexOf(sq[0]), r = 8 - sq[1];
    return this.turnedRound ? [7 - f, 7 - r] : [f, r];
  }
  name(col, row) {
    if (col < 0 || row < 0 || col > 7 || row > 7) return null;
    return this.turnedRound ? FILES[7 - col] + (row + 1) : FILES[col] + (8 - row);
  }
  #place(el, sq) { const [x, y] = this.at(sq); el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
  #hit(e) {
    const b = this.root.getBoundingClientRect();
    return this.name(Math.floor((e.clientX - b.left) / b.width * 8), Math.floor((e.clientY - b.top) / b.height * 8));
  }

  set(fen, { last = null, still = false } = {}) {
    this.chess = new Chess(fen, { skipValidation: true });
    this.last = last;
    this.picked = null; this.drawn = []; this.promo.hidden = true; this.badge.hidden = true;
    const want = new Map();
    for (const row of this.chess.board()) for (const c of row) if (c) want.set(c.square, c.color + c.type);
    const old = this.pieces, now = new Map(), spare = [];
    for (const [sq, p] of old) if (want.get(sq) === p.code) { now.set(sq, p); want.delete(sq); } else spare.push([sq, p]);
    for (const [sq, code] of want) {
      let i = last && last.to === sq ? spare.findIndex(([s, p]) => s === last.from && p.code[0] === code[0]) : -1;
      if (i < 0) i = spare.findIndex(([, p]) => p.code === code);
      let p;
      if (i >= 0) { p = spare.splice(i, 1)[0][1]; if (p.code !== code) { p.code = code; p.el.innerHTML = pieceSvg(code); } }
      else {
        p = { code, el: document.createElement('div') };
        p.el.className = 'man still'; p.el.innerHTML = pieceSvg(code);
        this.men.append(p.el);
      }
      now.set(sq, p);
    }
    for (const [sq, p] of spare) { if (!still && last && sq === last.to) this.#puff(sq, p.code[0]); p.el.remove(); }
    for (const p of old.values()) p.el.classList.remove('land');
    if (!still && last) now.get(last.to)?.el.classList.add('land');
    this.pieces = now;
    for (const [sq, p] of now) {
      p.el.classList.toggle('still', still || p === this.dropped);
      this.#place(p.el, sq);
    }
    this.dropped = null;
    requestAnimationFrame(() => { for (const p of now.values()) p.el.classList.remove('still'); });
    this.#paint();
  }

  // A puff of feathers where a piece was taken.
  #puff(sq, side) {
    const d = document.createElement('div'), [x, y] = this.at(sq);
    d.className = 'puff ' + side; d.style.cssText = `left:${(x + .5) * 12.5}%;top:${(y + .5) * 12.5}%`;
    d.innerHTML = Array.from({ length: 8 }, (_, i) => `<i style="--a:${i * 45 + Math.random() * 30}deg;--far:${40 + Math.random() * 45}px"></i>`).join('');
    this.root.append(d); setTimeout(() => d.remove(), 800);
  }

  face(side) {
    const turned = side === 'b';
    if (this.turnedRound !== turned || !this.coords.childElementCount) {
      this.turnedRound = turned;
      for (const [sq, p] of this.pieces) { p.el.classList.add('still'); this.#place(p.el, sq); }
      this.coords.innerHTML = [...Array(8).keys()].map(i =>
        `<i class="f" style="left:${i * 12.5}%">${this.name(i, 7)[0]}</i><i class="r" style="top:${i * 12.5}%">${this.name(0, i)[1]}</i>`).join('');
      this.#paint();
    }
  }
  get side() { return this.turnedRound ? 'b' : 'w'; }

  arrows(list) { this.shown = list; this.#paint(); }

  // Puts a grade's badge on a square's corner.
  stamp(sq, kind) {
    this.badge.hidden = !kind;
    if (!kind) return;
    const [x, y] = this.at(sq);
    this.badge.style.cssText = `left:${(x + 1) * 12.5}%;top:${y * 12.5}%`;
    if (this.stamped !== sq + kind) { this.stamped = sq + kind; this.badge.className = 'badge ' + kind; this.badge.innerHTML = badge(kind); }
  }

  #mark(sq, cls) { const d = document.createElement('div'); d.className = 'sq ' + cls; this.#place(d, sq); this.marks.append(d); }
  #paint() {
    this.marks.textContent = '';
    if (this.last) { this.#mark(this.last.from, 'last'); this.#mark(this.last.to, 'last'); }
    if (this.chess.isCheck()) for (const [sq, p] of this.pieces) if (p.code === this.chess.turn() + 'k') this.#mark(sq, 'check');
    if (this.picked) {
      this.#mark(this.picked, 'picked');
      for (const m of this.#targets(this.picked)) this.#mark(m.to, m.captured ? 'take' : 'dot');
    }
    for (const a of this.drawn) if (a.from === a.to) this.#mark(a.from, 'ring');
    if (document.activeElement === this.root && this.keys) this.#mark(this.cursor, 'cursor');
    this.svg.textContent = '';
    for (const a of [...this.shown, ...this.drawn]) if (a.from !== a.to) this.#arrow(a);
  }
  #arrow({ from, to, color = '#0c4b57' }) {
    const [a, b] = this.at(from), [c, d] = this.at(to), len = Math.hypot(c - a, d - b), w = .1, head = .24;
    const g = document.createElementNS(SVG, 'path');
    const n = len - .12;
    g.setAttribute('d', `M.2 ${-w}H${n - .4}V${-head}L${n} 0L${n - .4} ${head}V${w}H.2z`);
    g.setAttribute('transform', `translate(${a + .5} ${b + .5}) rotate(${Math.atan2(d - b, c - a) * 180 / Math.PI})`);
    g.setAttribute('fill', color); g.setAttribute('opacity', '.82');
    this.svg.append(g);
  }

  #mine(sq) {
    const p = this.pieces.get(sq);
    return p && this.movable && p.code[0] === this.chess.turn() && (this.movable === 'both' || this.movable === p.code[0]);
  }
  #targets(sq) { return this.chess.moves({ square: sq, verbose: true }).filter((m, i, all) => all.findIndex(o => o.to === m.to) === i); }

  #down(e) {
    if (e.target.closest('.promo')) return;
    this.keys = false;
    const sq = this.#hit(e);
    if (!sq) return;
    if (e.button === 2) { this.line = sq; return; }
    if (e.button) return;
    if (this.drawn.length) { this.drawn = []; this.#paint(); }
    if (!this.promo.hidden) { this.promo.hidden = true; this.set(this.chess.fen(), { last: this.last }); return; }
    if (this.picked && this.picked !== sq && this.#targets(this.picked).some(m => m.to === sq)) return this.#play(this.picked, sq);
    if (!this.#mine(sq)) { this.picked = null; return this.#paint(); }
    this.again = this.picked === sq;
    this.picked = sq; this.cursor = sq;
    this.drag = { sq, el: this.pieces.get(sq).el, x: e.clientX, y: e.clientY, far: false };
    this.root.setPointerCapture(e.pointerId);
    this.#paint();
  }
  #moved(e) {
    const d = this.drag;
    if (!d) return;
    if (!d.far && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
    d.far = true;
    const b = this.root.getBoundingClientRect(), cell = b.width / 8;
    d.el.classList.add('held');
    d.el.style.transform = `translate(${e.clientX - b.left - cell / 2}px,${e.clientY - b.top - cell / 2}px) scale(1.15)`;
  }
  #up(e) {
    if (e.button === 2 && this.line) {
      const to = this.#hit(e), from = this.line;
      this.line = null;
      if (!to) return;
      const same = this.drawn.findIndex(a => a.from === from && a.to === to);
      if (same >= 0) this.drawn.splice(same, 1); else this.drawn.push({ from, to, color: '#d4245c' });
      return this.#paint();
    }
    const d = this.drag;
    if (!d) return;
    const to = this.#hit(e), far = d.far;
    this.#letGo(far && to && to !== d.sq && this.#targets(d.sq).some(m => m.to === to));
    if (far && to && to !== d.sq) {
      if (this.#targets(d.sq).some(m => m.to === to)) { this.dropped = this.pieces.get(d.sq); this.#play(d.sq, to); }
    } else if (!far && this.again) { this.picked = null; this.#paint(); }
  }
  #letGo(moving) {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    d.el.classList.remove('held');
    if (!moving) this.#place(d.el, d.sq);
  }

  #play(from, to) {
    this.picked = null;
    const options = this.chess.moves({ square: from, verbose: true }).filter(m => m.to === to);
    if (!options.length) return;
    if (!options[0].promotion) { this.#paint(); return this.onMove?.({ from, to }); }
    const [x, y] = this.at(to), color = options[0].color;
    this.#place(this.pieces.get(from).el, to);
    this.promo.hidden = false;
    this.promo.style.cssText = `left:${x * 12.5}%;${y < 4 ? 'top:0' : 'bottom:0'}`;
    this.promo.innerHTML = ['q', 'n', 'r', 'b'].map(t => `<button type="button" data-t="${t}" aria-label="Promote to ${PIECE_NAMES[t]}">${pieceSvg(color + t)}</button>`).join('');
    this.promo.onclick = e => {
      const t = e.target.closest('button')?.dataset.t;
      if (t) { this.promo.hidden = true; this.root.focus({ preventScroll: true }); this.onMove?.({ from, to, promotion: t }); }
    };
    if (this.keys) this.promo.firstChild.focus();
  }

  #key(e) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.target !== this.root || !this.movable) return;
    if (step) {
      const [x, y] = this.at(this.cursor);
      this.cursor = this.name(x + step[0], y + step[1]) ?? this.cursor;
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (this.picked && this.#targets(this.picked).some(m => m.to === this.cursor)) { this.keys = true; e.preventDefault(); e.stopPropagation(); return this.#play(this.picked, this.cursor); }
      this.picked = this.#mine(this.cursor) && this.picked !== this.cursor ? this.cursor : null;
    } else if (e.key === 'Escape') this.picked = null;
    else return;
    this.keys = true;
    e.preventDefault(); e.stopPropagation();
    this.#paint();
    const p = this.pieces.get(this.cursor);
    this.onSpeak?.(this.cursor + (p ? `, ${p.code[0] === 'w' ? 'white' : 'black'} ${PIECE_NAMES[p.code[1]]}` : ', empty') + (this.picked === this.cursor ? ', picked up' : ''));
  }
}
