// Starts the site and switches between its three views.
import { Board } from './board.js';
import { pieceSprite } from './pieces.js';
import { setSound } from './sound.js';
import { settings, saveSettings } from './store.js';
import { $, say } from './ui.js';
import * as play from './play.js';
import * as review from './review.js';
import * as games from './games.js';

document.body.insertAdjacentHTML('afterbegin', pieceSprite);
const board = new Board($('board'));
board.onSpeak = say;

let view = null, target = null;
function go(name, id) { target = id ?? null; if (location.hash === '#' + name) route(); else location.hash = name; }
function route() {
  const name = ['play', 'games', 'review'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'play';
  if (view === 'play') play.hide();
  if (view === 'review') review.hide();
  if (view === 'games') games.hide();
  view = name;
  $('stage').hidden = name === 'games'; $('archive').hidden = name !== 'games';
  for (const a of document.querySelectorAll('nav a')) a.hash === '#' + name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (name === 'games') { document.body.classList.remove('choosing'); document.documentElement.style.setProperty('--dread', '0%'); games.show(); }
  else { const id = target; target = null; name === 'play' ? play.show() : review.show(id); }
}

function applySettings() {
  document.documentElement.dataset.board = settings.theme;
  setSound(settings.sound);
  $('sound').setAttribute('aria-pressed', settings.sound); $('sound').textContent = settings.sound ? 'Sound on' : 'Sound off';
  $('theme').value = settings.theme;
}
$('sound').onclick = () => { saveSettings({ sound: !settings.sound }); applySettings(); };
$('theme').onchange = e => { saveSettings({ theme: e.target.value }); applySettings(); };

addEventListener('keydown', e => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
  const n = { ArrowLeft: -1, ArrowRight: 1, Home: -999, End: 999 }[e.key];
  if (!n || view === 'games') return;
  e.preventDefault();
  (view === 'play' ? play : review).step(n);
});

function start(state) {
  review.draft.text = state?.draft ?? '';
  applySettings();
  play.setup(board, go); review.setup(board, (site, name) => { go('games'); games.lookup(site, name); }); games.setup(go);
  addEventListener('hashchange', route);
  route();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ draft: review.draft.text }));
hot?.ready ? hot.ready(start) : start(hot?.data);
