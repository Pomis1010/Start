// Turns the site into an app: offline copy, the install button, and steps for browsers that have no button of their own.
import { games } from './store.js';
import { active } from './cloud.js';

const $ = id => document.getElementById(id);
const inApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let offer = null;

const ua = navigator.userAgent;
// An iPad calls itself a Mac, but a Mac has no touch screen.
const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const steps = apple ? ['Tap the Share button, the square with an arrow pointing up.', 'Scroll down and tap “Add to Home Screen”.', 'Tap “Add”.']
  : /Android/.test(ua) ? ['Open your browser’s menu, usually three dots in a corner.', 'Tap “Install app” or “Add to Home screen”.', 'Confirm.']
  : /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua) ? ['Open the File menu at the top of the screen.', 'Choose “Add to Dock”.', 'Click “Add”.']
  : ['Open this page in Chrome or Edge.', 'Click the install icon at the right of the address bar.', 'Click “Install”.'];

export function setupInstall() {
  // Inside another page, such as a preview, the browser allows none of this.
  if (self !== top || !isSecureContext || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  if (inApp) { navigator.storage?.persist?.().catch(() => {}); return; }
  $('getApp').hidden = false;
  // On Apple devices the app cannot see what the browser has saved.
  const bring = !apple ? [] : active() ? ['Open the app and sign in there. Your games come along.'] : games.all().length ? ['Your saved games stay in this browser. To bring them along, create an account here, then sign in inside the app.'] : [];
  $('appSteps').innerHTML = [...steps, ...bring].map(s => `<li>${s}</li>`).join('');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; $('appSteps').hidden = true; });
  addEventListener('appinstalled', () => { $('getApp').hidden = true; });
  $('install').onclick = async () => {
    if (!offer) { $('appSteps').hidden = !$('appSteps').hidden; $('install').setAttribute('aria-expanded', !$('appSteps').hidden); return; }
    offer.prompt(); await offer.userChoice; offer = null;
  };
}
