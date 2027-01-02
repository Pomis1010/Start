// Accounts and the online copy of your games, through Firebase's web API.
// The key is public by design, as on every site that uses Firebase. What protects the games are the rules in firestore.rules.
const KEY = 'AIzaSyCTqKd1FOD8doy1i6BQf_qlQXFQWc4F3hI', PROJECT = 'rookery-dd02b';
const AUTH = 'https://identitytoolkit.googleapis.com/v1/', TOKEN = 'https://securetoken.googleapis.com/v1/token';
const DOCS = `projects/${PROJECT}/databases/(default)/documents`, STORE = 'https://firestore.googleapis.com/v1/';

export class Trouble extends Error { constructor(message, code) { super(message); this.code = code; } }

const mismatch = 'That email and password do not match.', badEmail = 'That does not look like an email address.';
const full = 'The account service has reached its limit for now. Your games are safe on this device and will be saved later.';
const WORDS = {
  EMAIL_EXISTS: 'There is already an account with that email. Try signing in instead.',
  INVALID_LOGIN_CREDENTIALS: mismatch, INVALID_PASSWORD: mismatch, EMAIL_NOT_FOUND: mismatch,
  INVALID_EMAIL: badEmail, MISSING_EMAIL: badEmail,
  WEAK_PASSWORD: 'That password is too easy to guess. Use at least 8 characters.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'That password is too easy to guess. Make it longer, and mix letters, numbers and symbols.',
  USER_DISABLED: 'This account has been switched off.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes, or reset your password.',
  QUOTA_EXCEEDED: full, RESOURCE_EXHAUSTED: full,
  PERMISSION_DENIED: 'You are signed in, but saving games online is not switched on for this site yet.',
};

async function ask(url, body, headers = {}) {
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'content-type': typeof body === 'string' ? 'application/x-www-form-urlencoded' : 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body), signal: AbortSignal.timeout?.(20000) });
  } catch { throw new Trouble('Could not reach the account service. Check your connection and try again.', 'OFFLINE'); }
  const data = await res.json().catch(() => null);
  if (res.ok) return data;
  const e = (Array.isArray(data) ? data[0] : data)?.error ?? {}, code = WORDS[e.status] ? e.status : String(e.message ?? '').split(/[ :]/)[0];
  throw new Trouble(WORDS[code] ?? `The account service answered with an error (${res.status}). Try again in a little while.`, res.status === 401 ? 'STALE' : code);
}
const auth = (what, body) => ask(`${AUTH}accounts:${what}?key=${KEY}`, body, { 'x-firebase-locale': (navigator.language || 'en').split('-')[0] });

/* ---- who is signed in: { uid, email, refresh, verified }. refresh is null when they have to sign in again ---- */
let me = null, token = null, until = 0;
try { me = JSON.parse(localStorage.getItem('rookery.account')); } catch {}
function remember(v) { me = v; try { v ? localStorage.setItem('rookery.account', JSON.stringify(v)) : localStorage.removeItem('rookery.account'); } catch {} }
function enter(r) { token = r.idToken; until = Date.now() + (r.expiresIn - 120) * 1000; remember({ uid: r.localId, email: r.email, refresh: r.refreshToken, verified: me?.uid === r.localId && me.verified }); }

export const who = () => me;
export const active = () => !!me?.refresh;
export function leave() { token = null; remember(null); }

export async function register(email, password) {
  enter(await auth('signUp', { email, password, returnSecureToken: true }));
  await confirmEmail().catch(() => {});
}
export const signIn = async (email, password) => enter(await auth('signInWithPassword', { email, password, returnSecureToken: true }));
export const confirmEmail = async () => auth('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: await pass() });
export const resetPassword = email => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email });
export async function checkEmail() {
  const u = (await auth('lookup', { idToken: await pass() })).users?.[0];
  if (u && me) remember({ ...me, verified: !!u.emailVerified });
}

// A pass lasts an hour, then a new one is fetched.
let fetching = null;
function pass() {
  if (token && Date.now() < until) return token;
  if (!me?.refresh) throw new Trouble('Please sign in again.', 'SIGNED_OUT');
  return fetching ??= ask(`${TOKEN}?key=${KEY}`, `grant_type=refresh_token&refresh_token=${encodeURIComponent(me.refresh)}`).then(r => {
    token = r.id_token; until = Date.now() + (r.expires_in - 120) * 1000; if (me) remember({ ...me, refresh: r.refresh_token });
    return token;
  }, e => {
    if (/TOKEN_EXPIRED|USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN/.test(e.code)) { token = null; if (me) remember({ ...me, refresh: null }); throw new Trouble('Please sign in again.', 'SIGNED_OUT'); }
    throw e;
  }).finally(() => { fetching = null; });
}

/* ---- the online copy: users/<uid>/games/<id> = { game: the game as text, gone: was it removed, at: when it was saved } ---- */
async function store(path, body) {
  const go = async () => ask(`${STORE}${DOCS}${path}`, body, { authorization: `Bearer ${await pass()}` });
  try { return await go(); } catch (e) { if (e.code !== 'STALE') throw e; token = null; return go(); }
}
const shelf = () => `${DOCS}/users/${me.uid}/games/`;
const query = async q => (await store(`/users/${me.uid}:runQuery`, { structuredQuery: { from: [{ collectionId: 'games' }], ...q } })).flatMap(r => r.document ?? []);

export const PAGE = 300;
// Everything saved after `since`, oldest first.
export async function pull(since) {
  const found = await query({
    orderBy: [{ field: { fieldPath: 'at' }, direction: 'ASCENDING' }, { field: { fieldPath: '__name__' }, direction: 'ASCENDING' }], limit: PAGE,
    ...(since && { startAt: { before: false, values: [{ timestampValue: since.at }, { referenceValue: shelf() + since.id }] } }),
  });
  return found.map(d => ({ id: d.name.split('/').pop(), at: d.fields.at.timestampValue, gone: d.fields.gone.booleanValue === true, game: d.fields.game.stringValue }));
}
export const push = items => store(':commit', { writes: items.map(({ id, game = '', gone = false }) => ({ update: { name: shelf() + id, fields: { game: { stringValue: game }, gone: { booleanValue: gone } } }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] })) });

// Removes the online games, then the account. The password is asked again so nobody else can do this on an open tablet.
export async function erase(password) {
  await signIn(me.email, password);
  for (;;) {
    const names = (await query({ select: { fields: [{ fieldPath: '__name__' }] }, limit: PAGE })).map(d => d.name);
    if (!names.length) break;
    await store(':commit', { writes: names.map(name => ({ delete: name })) });
  }
  await auth('delete', { idToken: await pass() });
  leave();
}
