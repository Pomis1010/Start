// Reads the coaches' lines aloud, using the voices that are already on the device.
const synth = globalThis.speechSynthesis;
export const canSpeak = !!synth && 'SpeechSynthesisUtterance' in globalThis;
let on = true, woken = false, talking = null;

export const setVoice = v => { on = v; if (!v) hush(); };
export const hush = () => { if (canSpeak && (synth.speaking || synth.pending)) synth.cancel(); };
addEventListener('pagehide', hush);
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
if (canSpeak) synth.getVoices();  // some browsers only start loading the list when it is first asked for

// Joke and robot voices that some devices list as English.
const ODD = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Eddy|Flo|Fred|Good News|Grandma|Grandpa|Jester|Junior|Kathy|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/;
const tag = v => v.lang.replace('_', '-');

export function pickVoice(all, { like, lang }) {
  const english = all.filter(v => /^en\b/i.test(tag(v)) && !ODD.test(v.name)), near = english.filter(v => v.localService), list = near.length ? near : english;
  for (const want of like) { const v = list.find(v => want.test(v.name)); if (v) return v; }
  return list.find(v => tag(v) === lang) ?? list.find(v => v.default) ?? list[0] ?? null;
}

// Phones and tablets only let a page speak after it has spoken once during a tap. Call this from one.
export function wake() {
  if (woken || !on || !canSpeak) return;
  woken = true;
  const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u);
}

// `moving` is told when the voice starts and stops. `after` waits for the line before instead of cutting it off.
export function speak(who, text, { after = false, moving } = {}) {
  if (!on || !canSpeak || !text) return;
  if (!after) hush();
  woken = true;
  const u = talking = new SpeechSynthesisUtterance(aloud(text)), v = pickVoice(synth.getVoices(), who);
  if (v) u.voice = v;
  u.lang = v ? tag(v) : 'en-GB'; u.pitch = who.pitch; u.rate = who.rate;
  u.onstart = () => moving?.(true);
  u.onend = u.onerror = () => { if (talking === u) { talking = null; moving?.(false); } };
  synth.speak(u);
}

// Chess moves in words: "Nxf3+" becomes "knight takes f 3, check".
const NAMES = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
const spell = sq => sq.toUpperCase().split('').join(' ');
export const aloud = text => text
  .replace(/\b(O-O-O|O-O)([+#])?/g, (_, c, end) => (c === 'O-O' ? 'castling short' : 'castling long') + (end ? (end === '#' ? ', mate' : ', check') : ''))
  .replace(/(^|[\s(])([KQRBN])?([a-h]?[1-8]?)(x)?([a-h][1-8])(?:=([QRBN]))?([+#])?(?![a-z0-9])/g, (_, gap, piece, from, x, to, up, end) =>
    gap + [piece ? NAMES[piece] : x ? '' : 'pawn', from && spell(from), x ? 'takes' : piece ? '' : 'to', spell(to), up && `and becomes a ${NAMES[up]}`].filter(Boolean).join(' ') + (end ? (end === '#' ? ', mate' : ', check') : ''));
