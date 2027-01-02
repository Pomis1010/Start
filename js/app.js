// Starts the site and switches between its pages.
import { Board } from './board.js';
import { pieceSprite } from './pieces.js';
import { badgeSprite } from './badges.js';
import { setSound } from './sound.js';
import { setScene, setDread, fitScene } from './scenes.js';
import { setupInstall } from './install.js';
import { settings, saveSettings } from './store.js';
import { $, say } from './ui.js';
import * as play from './play.js';
import * as review from './review.js';
import * as games from './games.js';
import * as account from './account.js';
import * as sync from './sync.js';

document.body.insertAdjacentHTML('afterbegin', pieceSprite + badgeSprite);
const board = new Board($('board'));
board.onSpeak = say;

let view = null, target = null;
function go(name, id) { target = id ?? null; if (location.hash === '#' + name) route(); else location.hash = name; }
function route() {
  const name = ['play', 'games', 'review', 'account'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'play';
  if (view === 'play') play.hide();
  if (view === 'review') review.hide();
  if (view === 'games') games.hide();
  if (view === 'account') account.hide();
  view = name;
  $('archive').hidden = name !== 'games';
  if (name === 'games' || name === 'account') $('stage').hidden = $('choose').hidden = true;
  if (name === 'games') { setScene('home'); setDread(0); }
  for (const a of document.querySelectorAll('nav a, #me')) a.hash === '#' + name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  scrollTo(0, 0);
  if (name === 'games') games.show();
  else if (name === 'account') account.show();
  else { const id = target; target = null; name === 'play' ? play.show() : review.show(id); }
}

function applySettings() {
  document.documentElement.dataset.board = settings.board;
  setSound(settings.sound);
  $('sound').setAttribute('aria-pressed', settings.sound); $('sound').lastElementChild.textContent = settings.sound ? 'Sound on' : 'Sound off';
  $('theme').value = settings.board;
  play.applyVoice();
}
$('sound').onclick = () => { saveSettings({ sound: !settings.sound }); applySettings(); };
$('theme').onchange = e => { saveSettings({ board: e.target.value }); applySettings(); };

addEventListener('keydown', e => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
  const n = { ArrowLeft: -1, ArrowRight: 1, Home: -999, End: 999 }[e.key];
  if (!n || view === 'games' || view === 'account') return;
  e.preventDefault();
  (view === 'play' ? play : review).step(n);
});

function start(state) {
  review.draft.text = state?.draft ?? '';
  applySettings();
  const fit = new ResizeObserver(fitScene);
  for (const id of ['choose', 'archive', 'stage']) fit.observe($(id));
  addEventListener('resize', fitScene);
  const search = (site, name) => { go('games'); games.lookup(site, name); };
  play.setup(board, go, search); review.setup(board, search); games.setup(go);
  addEventListener('hashchange', route);
  route();
  setupInstall();
  sync.setup(changed => { account.refresh(); if (!changed) return; if (view === 'games') games.show(); if (view === 'play' && !$('choose').hidden) play.recent(); });
  account.refresh();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ draft: review.draft.text }));
hot?.ready ? hot.ready(start) : start(hot?.data);
