// The account page: create one, sign in, see what is saved, sign out, delete.
import * as cloud from './cloud.js';
import * as sync from './sync.js';
import { games } from './store.js';
import { portrait } from './birds.js';
import { setScene, setDread } from './scenes.js';
import { $, esc, toast, segmented } from './ui.js';

let open = false, mode = 'register', email = '', note = '';
const many = (n, one) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`;
const hello = text => { $('postie').innerHTML = `${portrait('crumb', { cut: true })}<q>${esc(text)}</q>`; };

export function show() { open = true; note = ''; mode = cloud.who() ? 'signIn' : mode; $('account').hidden = false; setScene('crumb'); setDread(0); draw(); if (cloud.active() && !cloud.who().verified) cloud.checkEmail().then(() => open && draw(), () => {}); }
export function hide() { open = false; $('account').hidden = true; }

// The button in the header, and the words that say where games are kept.
export function refresh() {
  const on = cloud.active(), lost = cloud.who() && !on;
  $('me').lastElementChild.textContent = on ? 'Account' : 'Sign in';
  $('me').classList.toggle('alert', !!lost);
  $('where').textContent = on ? 'They are saved to your account.' : 'Everything is kept in this browser only.';
  if (open && lost && !$('without')) draw(); else if (open && $('syncState')) status();
}

function draw() {
  if (self !== top) { hello('I cannot fly from here.'); $('desk').innerHTML = '<h1>Accounts</h1><p>Accounts do not work in this preview. Open the site itself to register or sign in.</p>'; return; }
  cloud.active() ? member() : door();
}

/* ---- signed out ---- */
function door() {
  const back = cloud.who();
  if (back) { mode = 'signIn'; email ||= back.email; }
  const fresh = mode === 'register';
  hello(back ? 'Lost you for a moment. Sign in again?' : 'I carry games between your devices. Crumbs accepted.');
  $('desk').innerHTML = `<h1>${back ? 'Please sign in again' : 'Your games on every device'}</h1>
<p>${back ? 'Your games are still on this device. They will be saved to your account once you sign in.' : 'An account keeps your games and reviews safe, and brings them to any phone, tablet or computer. You can also keep playing without one.'}</p>
<form id="door" novalidate>${back ? '' : segmented('mode', 'Account', [['register', 'Create account'], ['signIn', 'I have one']], mode)}
<label for="email">Email</label><input id="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(email)}" required>
<label for="password">Password</label><div class="secret"><input id="password" type="password" autocomplete="${fresh ? 'new-password' : 'current-password'}" aria-describedby="doorNote" required><button type="button" id="peek" aria-pressed="false">Show</button></div>
${fresh ? '<p class="fine">At least 8 characters. Use one you do not use anywhere else.</p>' : ''}
<p id="doorNote" role="alert"${note ? '' : ' hidden'}>${esc(note)}</p>
<button class="main" id="enter">${fresh ? 'Create account' : 'Sign in'}</button>
${fresh ? '' : '<button type="button" class="plain" id="forgot">Forgot your password?</button>'}${back ? '<button type="button" class="plain" id="without">Keep playing without the account</button>' : ''}</form>
<p class="fine">${fresh ? 'If you are under 16, ask a parent or guardian first. ' : ''}The <a href="privacy.html">privacy page</a> says what is stored and how to delete it.</p>`;
  const say = (text, good) => { $('doorNote').textContent = text; $('doorNote').className = good ? 'good' : 'error'; $('doorNote').hidden = !text; };
  const busy = on => { for (const b of $('door').querySelectorAll('button')) b.disabled = on; };
  $('door').onchange = e => { if (e.target.name === 'mode') { mode = e.target.value; email = $('email').value; note = ''; door(); $('door').querySelector(':checked').focus(); } };
  $('peek').onclick = () => { const p = $('password'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; $('peek').textContent = on ? 'Hide' : 'Show'; $('peek').setAttribute('aria-pressed', on); };
  const typed = () => { email = $('email').value.trim(); if (/^\S+@\S+\.\S+$/.test(email)) return true; say('Type your email address first.'); $('email').focus(); };
  $('door').onsubmit = async e => {
    e.preventDefault();
    const password = $('password').value;
    if (!typed()) return;
    if (!password || (fresh && password.length < 8)) { say(fresh ? 'Use a password of at least 8 characters.' : 'Type your password.'); $('password').focus(); return; }
    say(''); busy(true); $('enter').textContent = fresh ? 'Creating your account' : 'Signing in';
    try { await sync.enter(mode, email, password); note = ''; email = ''; refresh(); if (open) draw(); toast(fresh ? 'Your account is ready.' : 'You are signed in.'); }
    catch (err) {
      if (cloud.active()) { refresh(); if (open) draw(); return; }
      busy(false); $('enter').textContent = fresh ? 'Create account' : 'Sign in'; say(err.message);
    }
  };
  if ($('forgot')) $('forgot').onclick = async () => {
    if (!typed()) return;
    busy(true);
    try { await cloud.resetPassword(email); say(`If there is an account for ${email}, an email is on its way with a link to choose a new password. Look in the spam folder too.`, true); }
    catch (err) { say(err.code === 'EMAIL_NOT_FOUND' ? `If there is an account for ${email}, an email is on its way with a link to choose a new password. Look in the spam folder too.` : err.message, err.code === 'EMAIL_NOT_FOUND'); }
    busy(false);
  };
  if ($('without')) $('without').onclick = () => { sync.forget(); email = ''; mode = 'register'; refresh(); draw(); };
}

/* ---- signed in ---- */
function status() {
  const s = sync.state, n = games.all().length, left = sync.unsaved();
  const text = s.phase === 'busy' ? 'Saving your games' : s.phase === 'error' ? s.error : left ? `${many(left, 'game')} waiting to be saved` : n ? `${n === 1 ? 'Your game is' : `All ${many(n, 'game')} are`} saved to your account.` : 'You have no games yet. Finish one and it is saved here by itself.';
  $('syncState').textContent = text; $('syncState').className = s.phase === 'error' ? 'error' : '';
  $('again').disabled = s.phase === 'busy';
  const line = s.phase === 'error' ? 'Fog over the rooftops. I will try again.' : n ? 'All delivered. Any crumbs?' : 'Nothing to carry yet. Go and play!', q = $('postie').lastChild;
  if (s.phase !== 'busy' && q.textContent !== line) hello(line);
}

function member() {
  const me = cloud.who();
  hello('All delivered. Any crumbs?');
  $('desk').innerHTML = `<h1>Your account</h1><p class="mail">${esc(me.email)}</p>
${me.verified ? '' : '<div class="notice"><p>Please confirm your email. We sent you a link, so look in the spam folder too. This shows that the address is really yours, so a forgotten password can be reset.</p><button type="button" id="resend">Send it again</button></div>'}
<p id="syncState" role="status"></p>
<div class="tools"><button type="button" id="again">Check now</button><button type="button" id="out">Sign out</button></div>
<p class="fine">When you sign out, your games leave this device and stay in your account.</p>
<p id="memberNote" role="alert" hidden></p>
<details><summary>Change password</summary><p class="fine">We send a link to your email where you can choose a new one.</p><button type="button" id="change">Email me the link</button></details>
<details><summary>Delete my account</summary><form id="erase"><p class="fine">This removes your account and the games saved online, for good. Games on this device stay here.</p><label for="sure">Your password</label><input id="sure" type="password" autocomplete="current-password" required><button class="danger">Delete my account</button></form></details>
<p class="fine">See the <a href="privacy.html">privacy page</a> for what is stored.</p>`;
  status();
  const say = (text, good) => { $('memberNote').textContent = text; $('memberNote').className = good ? 'good' : 'error'; $('memberNote').hidden = !text; };
  const run = (button, work, done) => async () => { say(''); button.disabled = true; try { await work(); done?.(); } catch (e) { say(e.message); if (e.code === 'SIGNED_OUT') { refresh(); draw(); return; } } if (button.isConnected) button.disabled = false; };
  const sent = () => say(`Sent to ${me.email}. Look in the spam folder too.`, true);
  $('again').onclick = () => sync.sync();
  $('out').onclick = run($('out'), sync.signOut, () => { mode = 'signIn'; refresh(); draw(); toast('You are signed out.'); });
  if ($('resend')) $('resend').onclick = run($('resend'), cloud.confirmEmail, sent);
  $('change').onclick = run($('change'), () => cloud.resetPassword(me.email), sent);
  $('erase').onsubmit = e => { e.preventDefault(); const b = $('erase').querySelector('button'); run(b, () => sync.erase($('sure').value), () => { mode = 'register'; refresh(); draw(); toast('Your account and its online games are deleted.'); })(); };
}
