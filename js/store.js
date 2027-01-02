// Games and settings, kept in this browser. Everything still works if storage is blocked.
import { gameById, saveGame } from './players.js';

const mem = {};
export function read(key, fallback) { try { return JSON.parse(localStorage.getItem('rookery.' + key)) ?? fallback; } catch { return mem[key] ?? fallback; } }
export function write(key, value) { mem[key] = value; try { localStorage.setItem('rookery.' + key, JSON.stringify(value)); return true; } catch { return false; } }

export const settings = { sound: true, voice: true, board: 'habitat', depth: 12, user: '', bot: 'puddle', side: 'w', clock: '0', site: 'chesscom', shelf: '', ...read('settings', {}) };
export const saveSettings = o => { Object.assign(settings, o); write('settings', settings); };

export const live = { get: () => read('live', null), set: v => write('live', v) };

// Your own games. Looked-up games live in players.js, with the same fields.
// A game: { id, date, white, black, result, pgn, you, bot, moves, opening, review, sum }
let list = read('games', []), ring = () => {};
const store = id => { write('games', list); ring(id); };
export const games = {
  all: () => list,
  own: id => list.find(g => g.id === id),
  get: id => games.own(id) ?? gameById(id),
  add(g) {
    const twin = list.find(o => o.pgn === g.pgn);
    if (twin) return twin;
    g.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    list = [g, ...list]; store(g.id);
    return g;
  },
  save(g) {
    if (g.player) return saveGame(g);
    // The same game may have arrived from another device while it was open here.
    const mine = list.includes(g) ? g : list.find(o => o.id === g.id || o.pgn === g.pgn);
    if (!mine) return;
    if (mine !== g) Object.assign(mine, g, { id: mine.id });
    store(mine.id);
  },
  remove(id) { const i = list.findIndex(g => g.id === id), g = list[i]; list = list.filter(o => o.id !== id); store(id); return () => { list.splice(Math.min(i, list.length), 0, g); store(id); }; },

  /* for sync.js */
  watch(fn) { ring = fn; },
  keep(test) { list = list.filter(test); write('games', list); },
  // Takes in games from another device. Tells which local doubles were dropped, and which games gained a review here.
  merge(changes) {
    const dropped = [], improved = [];
    for (const g of changes) {
      if (g.gone) { list = list.filter(o => o.id !== g.id); continue; }
      const old = games.own(g.id), twin = list.find(o => o.pgn === g.pgn && o.id !== g.id);
      if (twin) { list = list.filter(o => o !== twin); dropped.push(twin.id); if (twin.review && !g.review) { g.review = twin.review; g.sum = twin.sum; improved.push(g.id); } }
      if (old) Object.assign(old, g); else list.push(g);
    }
    list.sort((a, b) => a.id < b.id ? 1 : -1);  // ids start with the time, so this is newest first
    write('games', list);
    return { dropped, improved };
  },
};
// Another tab changed the games.
addEventListener('storage', e => { if (e.key === 'rookery.games') { const mine = new Map(list.map(g => [g.id, g])); list = read('games', []).map(g => mine.has(g.id) ? Object.assign(mine.get(g.id), g) : g); } });
