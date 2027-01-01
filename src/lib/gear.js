export function gearPath(r, n, h) {
  let d = ''; const st = 2 * Math.PI / n;
  for (let i = 0; i < n; i++) {
    const a = i * st;
    [[a - st * .28, r - h], [a - st * .17, r], [a + st * .17, r], [a + st * .28, r - h]].forEach((p, j) => {
      d += (i || j ? 'L' : 'M') + (Math.cos(p[0]) * p[1]).toFixed(1) + ' ' + (Math.sin(p[0]) * p[1]).toFixed(1);
    });
  }
  return d + 'Z';
}
