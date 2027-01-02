// Keeps the games on this device and the online copy the same. Without an account it does nothing.
import * as cloud from './cloud.js';
import { games, read, write } from './store.js';

// phase: idle, busy, ok or error
export const state = { phase: 'idle', at: 0, error: '', code: '' };
let tell = () => {}, timer = 0, running = null, again = false;
const set = (o, changed = 0) => { Object.assign(state, o); tell(changed); };

// Games changed here and not saved online yet: id and a counter, so a change made while saving is not missed.
const waiting = () => read('unsaved', {});
export const unsaved = () => Object.keys(waiting()).length;
function mark(ids) { const w = waiting(); for (const id of ids) w[id] = (w[id] ?? 0) + 1; write('unsaved', w); }
function unmark(ids, was) { const w = waiting(); for (const id of ids) if (!was || w[id] === was[id]) delete w[id]; write('unsaved', w); }

async function bring() {
  let changed = 0;
  for (;;) {
    const since = read('since', null), page = await cloud.pull(since), w = waiting();
    if (!page.length) break;
    // A game changed on this device as well stays as it is here, and is sent up next.
    const { dropped, improved } = games.merge(page.filter(d => !w[d.id]).map(d => d.gone ? { id: d.id, gone: true } : { ...JSON.parse(d.game), id: d.id }));
    unmark(dropped); mark(improved);
    write('since', { at: page.at(-1).at, id: page.at(-1).id }); changed += page.length;
    if (page.length < cloud.PAGE) break;
  }
  return changed;
}

const MOST = 300000;  // the same limit as in firestore.rules
async function send() {
  for (;;) {
    const was = waiting(), items = []; let size = 0;
    for (const id of Object.keys(was)) {
      const g = games.own(id);
      let game = g && JSON.stringify(g);
      if (game?.length > MOST) game = JSON.stringify({ ...g, review: undefined });
      if (game?.length > MOST) { unmark([id]); continue; }
      items.push(game ? { id, game } : { id, gone: true }); size += game?.length ?? 0;
      if (items.length === 200 || size > 3e6) break;
    }
    if (!items.length) return;
    await cloud.push(items);
    unmark(items.map(i => i.id), was);
  }
}

// Resolves to true when both sides are the same.
export function sync() {
  if (!cloud.who()) return Promise.resolve(false);
  if (running) { again = true; return running; }
  clearTimeout(timer);
  set({ phase: 'busy' });
  return running = (async () => {
    let changed = 0;
    try {
      do { again = false; changed += await bring(); await send(); } while (again);
      running = null; set({ phase: 'ok', at: Date.now(), error: '', code: '' }, changed);
      return true;
    } catch (e) {
      running = null; set({ phase: 'error', error: e instanceof cloud.Trouble ? e.message : 'Something went wrong while saving. It will be tried again.', code: e.code ?? '' }, changed);
      return false;
    }
  })();
}

// kind: register or signIn. Games already on this device join the account.
export async function enter(kind, email, password) {
  const before = cloud.who();
  await cloud[kind](email, password);
  if (!before) { write('since', null); mark(games.all().map(g => g.id)); }
  else if (before.uid !== cloud.who().uid) { const w = waiting(); write('since', null); games.keep(g => w[g.id]); }
  return sync();
}

// The games leave this device, so the next person does not see them. They stay in the account.
export async function signOut() {
  if (!await sync() && unsaved()) throw new cloud.Trouble(`${unsaved()} game${unsaved() > 1 ? 's are' : ' is'} not saved to your account yet, so you are still signed in. ${state.error}`);
  games.keep(() => false); forget();
}
// Stops using the account here and keeps the games on this device.
export function forget() { write('unsaved', {}); write('since', null); cloud.leave(); set({ phase: 'idle', error: '', code: '' }); }
export async function erase(password) { await cloud.erase(password); forget(); }

export function setup(onChange) {
  tell = onChange;
  games.watch(id => { if (!cloud.who()) return; mark([id]); clearTimeout(timer); timer = setTimeout(sync, 2500); });
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - state.at > 60000) sync(); });
  // Signed in or out in another tab: start again with the right games.
  addEventListener('storage', e => { if (e.key === 'rookery.account' && read('account', null)?.uid !== cloud.who()?.uid) location.reload(); });
  sync();
}
