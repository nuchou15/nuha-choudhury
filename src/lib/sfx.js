// Tiny synthesised sounds for the game (no audio files). Off until the player switches them on.
let ctx, on = false;
export function setSound(v) { on = v; if (v) { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } }
function note(f, at, len, type = 'triangle', vol = .12, to = f) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
export function play(name) {
  if (!on || !ctx) return;
  if (name === 'turn') note(340, 0, .07, 'square', .04, 220);
  else if (name === 'swap') { note(300, 0, .06, 'square', .04); note(450, .06, .08, 'square', .04); }
  else if (name === 'live') note(420, 0, .16, 'triangle', .1, 840);
  else if (name === 'zap') { note(160, 0, .22, 'sawtooth', .07, 50); note(900, 0, .08, 'square', .03, 200); }
  else if (name === 'win') [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * .09, .32, 'triangle', .13));
}
