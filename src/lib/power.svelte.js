// Shared power state: the lever flips it, everything else reacts.
export const sys = $state({ power: false });
export const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
