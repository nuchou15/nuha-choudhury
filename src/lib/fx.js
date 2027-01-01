export const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const steps = a => a.map(o => ({ opacity: o, easing: 'steps(1)' }));

// Make an element stutter like a bulb coming on
export function flick(el, delay = 0) {
  if (reduced || !el.animate) return;
  el.animate(steps([.12, 1, .25, 1, .45, 1, .7, 1]), { duration: 750, delay });
}
export function flickAll(sel = '.glow') {
  document.querySelectorAll(sel).forEach(e => flick(e, Math.random() * 700));
}
// The room lights flickering on (or briefly stuttering)
export function roomLights(el, long = true) {
  if (reduced || !el.animate) return;
  el.animate(steps(long ? [1, .2, .7, .05, .5, .9, .1, .4, 0] : [0, .35, 0, .2, 0]).map(k => ({ ...k, opacity: k.opacity * .5 })),
    { duration: long ? 1500 : 320 });
}
