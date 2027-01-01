// Short wooden knocks made on the spot, so there are no audio files.
let ctx, on = true;
export const setSound = v => { on = v; };
addEventListener('pointerdown', () => { try { ctx ??= new AudioContext(); ctx.resume().catch(() => {}); } catch {} });

function knock(at, pitch, loud) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(pitch, t); o.frequency.exponentialRampToValueAtTime(pitch * .5, t + .06);
  g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.001, t + .09);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .1);
}
function note(at, pitch, len) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = pitch; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.14, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
export function play(kind) {
  if (!on || !ctx || ctx.state !== 'running') return;
  if (kind === 'move') knock(0, 320, .35);
  if (kind === 'capture') { knock(0, 240, .45); knock(.045, 420, .3); }
  if (kind === 'check') { knock(0, 320, .35); note(.05, 740, .2); }
  if (kind === 'end') { note(0, 392, .3); note(.14, 494, .3); note(.28, 587, .5); }
}
export const soundFor = m => play(/[+#]/.test(m.san) ? 'check' : m.captured ? 'capture' : 'move');
