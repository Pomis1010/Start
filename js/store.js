// Games and settings, kept in this browser. Everything still works if storage is blocked.
import { gameById, saveGame } from './players.js';

const mem = {};
function read(key, fallback) { try { return JSON.parse(localStorage.getItem('rookery.' + key)) ?? fallback; } catch { return mem[key] ?? fallback; } }
function write(key, value) { mem[key] = value; try { localStorage.setItem('rookery.' + key, JSON.stringify(value)); return true; } catch { return false; } }

export const settings = { sound: true, theme: 'kingfisher', depth: 12, user: '', bot: 'puddle', side: 'w', clock: '0', site: 'chesscom', shelf: '', ...read('settings', {}) };
export const saveSettings = o => { Object.assign(settings, o); write('settings', settings); };

export const live = { get: () => read('live', null), set: v => write('live', v) };

// Your own games. Looked-up games live in players.js, with the same fields.
// A game: { id, date, white, black, result, pgn, you, bot, moves, opening, review, sum }
let list = read('games', []);
export const games = {
  all: () => list,
  get: id => list.find(g => g.id === id) ?? gameById(id),
  add(g) {
    const twin = list.find(o => o.pgn === g.pgn);
    if (twin) return twin;
    g.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    list = [g, ...list]; write('games', list);
    return g;
  },
  save: g => g.player ? saveGame(g) : write('games', list),
  remove(id) { const i = list.findIndex(g => g.id === id), g = list[i]; list = list.filter(o => o.id !== id); write('games', list); return () => { list.splice(Math.min(i, list.length), 0, g); write('games', list); }; },
};
