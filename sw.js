// Keeps a copy of the site on the device, so the installed app opens without internet.
// Pages, styles and scripts: always the newest from the site, and the kept copy when there is no connection.
// Engine, fonts and icons: the kept copy. Change HEAVY's number if one of those files is ever replaced.
const SITE = 'rookery-site', HEAVY = 'rookery-heavy-1', PATIENCE = 5000;
const FILES = ['./', 'privacy.html', 'manifest.json', 'css/style.css', ...['account', 'analysis', 'app', 'badges', 'birds', 'board', 'bots', 'cloud', 'coaches', 'engine', 'games', 'install', 'openings', 'pieces', 'play', 'players', 'review', 'scenes', 'sound', 'store', 'sync', 'ui', 'voice'].map(f => `js/${f}.js`)];
const BIG = ['vendor/chess.js', 'vendor/stockfish/stockfish.js', 'vendor/stockfish/stockfish.wasm', 'fonts/gabarito.woff2', 'fonts/gabarito-ext.woff2', 'fonts/caprasimo.woff2', 'icons/icon-192.png', 'icons/favicon-48.png'];
const home = new URL('./', self.location).href;
const isHeavy = url => /^(vendor|fonts|icons)\//.test(url.slice(home.length));

async function keep(name, files) {
  const box = await caches.open(name);
  // One missing file must not stop the rest from being kept.
  await Promise.all(files.map(async f => { const url = new URL(f, home).href; try { const r = await fetch(url, { cache: 'no-cache' }); if (r.ok) await box.put(url, r); } catch {} }));
}

self.addEventListener('install', e => e.waitUntil(Promise.all([keep(SITE, FILES), keep(HEAVY, BIG)]).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('rookery-') && ![SITE, HEAVY].includes(name)) await caches.delete(name);
  await self.clients.claim();
})()));

// After one timeout, the rest of that page comes from the kept copy too, so old and new files are not mixed.
let giveUpUntil = 0;

async function newest(url) {
  const box = await caches.open(SITE), kept = await box.match(url);
  if (kept && Date.now() < giveUpUntil) return kept;
  const stop = new AbortController(), timer = kept && setTimeout(() => { giveUpUntil = Date.now() + 15000; stop.abort(); }, PATIENCE);
  try {
    const r = await fetch(url, { cache: 'no-cache', signal: stop.signal });
    if (!r.ok) return kept ?? r;
    await box.put(url, r.clone());
    return r;
  } catch (err) {
    if (kept) return kept;
    throw err;
  } finally { clearTimeout(timer); }
}

async function heavy(url) {
  const box = await caches.open(HEAVY), kept = await box.match(url);
  if (kept) return kept;
  const r = await fetch(url);
  if (r.ok) await box.put(url, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  url.search = url.hash = '';
  // Anything that is not part of this site, such as a player search, goes straight to the internet.
  if (e.request.method !== 'GET' || !url.href.startsWith(home)) return;
  const at = e.request.mode === 'navigate' && /\/(index\.html)?$/.test(url.pathname) ? home : url.href;
  e.respondWith(isHeavy(at) ? heavy(at) : newest(at));
});
