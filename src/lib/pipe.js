// Game logic for the converter puzzle. Pure JS so it is easy to test.
// Directions: 0 = N, 1 = E, 2 = S, 3 = W. Rotating a tile turns it 90 degrees clockwise.
export const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];

// Ports of each tile at rotation 0
export const BASE = {
  I: [0, 2],        // straight wire
  L: [0, 1],        // elbow wire
  T: [0, 1, 2],     // tee wire (three-way split)
  S: [1],           // source (outputs east at rotation 0)
  Z: [3],           // load with one input
  D: [3, 0],        // load with two inputs
  R: [3, 1], B: [3, 1], U: [3, 1], V: [3, 1], X: [3, 1] // converters: in = west, out = east
};

// Converters: what they need at the input and what they put out
export const CONV = {
  R: { name: 'Rectifier', short: 'AC→DC', need: 'AC', f: s => ({ t: 'DC', v: s.v }) },
  B: { name: 'Buck', short: 'DC÷2', need: 'DC', f: s => ({ t: 'DC', v: s.v / 2 }) },
  U: { name: 'Boost', short: 'DC×2', need: 'DC', f: s => ({ t: 'DC', v: s.v * 2 }) },
  V: { name: 'Inverter', short: 'DC→AC', need: 'DC', f: s => ({ t: 'AC', v: s.v }) },
  X: { name: 'Step-down transformer', short: 'AC÷2', need: 'AC', f: s => ({ t: 'AC', v: s.v / 2 }) }
};

export const fmt = s => `${s.v} V ${s.t}`;
export const ports = t => (BASE[t.k] || []).map(d => (d + t.rot) % 4);

// Each level is a SOLVED layout. The game scrambles the rotations before play.
// Token = kind + rotation. S source, Z/D load, I L T wires, R B U V X converters.
export const LEVELS = [
  { name: 'Plug it in', hint: 'Click a tile to rotate it. Connect the source to the load.',
    source: { t: 'DC', v: 12 }, need: { t: 'DC', v: 12 },
    grid: ['. L0 . I0 . .', 'S0 I1 L2 . L1 .', '. I0 I0 . . I1', '. . L0 I1 I1 Z0'] },
  { name: 'Wall power', hint: 'The wall gives AC but the load runs on DC. A rectifier converts AC to DC.',
    source: { t: 'AC', v: 12 }, need: { t: 'DC', v: 12 },
    grid: ['S0 I1 R0 L2 L0 .', '. L1 . I0 . L3', '. . L1 L0 I1 Z0', '. I0 . . L2 .'] },
  { name: 'Step it down', hint: 'A buck converter halves a DC voltage. Converters only work in the direction of their arrow.',
    source: { t: 'DC', v: 24 }, need: { t: 'DC', v: 12 },
    grid: ['. . . L1 I1 Z0', '. L0 . I0 . .', 'S0 I1 B0 L3 . U0', '. . U1 . L0 .'] },
  { name: 'Choose wisely', hint: 'Two routes reach the load. One converter gives the right voltage and the other would fry it, so connect only the right one.',
    source: { t: 'DC', v: 12 }, need: { t: 'DC', v: 24 },
    grid: ['. . I0 . . .', 'S0 I1 T3 U0 I1 D3', '. . L0 B0 I1 L3', '. . . U1 . .'] },
  { name: 'Full conversion', hint: 'Chain three converters. Check what each one needs at its input.',
    source: { t: 'AC', v: 24 }, need: { t: 'AC', v: 48 },
    grid: ['S0 R0 L2 . . .', '. . I0 . L1 .', '. . L0 U0 V0 Z0', 'B1 . . X0 . L0'] }
];

export function parse(level) {
  return level.grid.map(row => row.split(' ').map(tok => {
    if (tok === '.') return { k: '.', rot: 0, fixed: true };
    return { k: tok[0], rot: +tok[1], fixed: 'SZD'.includes(tok[0]) };
  }));
}

export function solve(grid, level) {
  const R = grid.length, C = grid[0].length;
  const lit = grid.map(row => row.map(() => null));
  const bad = new Map();
  const loadIn = [];
  const q = [], seen = new Set();
  grid.forEach((row, r) => row.forEach((t, c) => {
    if (t.k !== 'S') return;
    const sd = ports(t)[0];
    lit[r][c] = level.source;
    q.push({ r: r + DIRS[sd][0], c: c + DIRS[sd][1], p: (sd + 2) % 4, s: level.source });
  }));
  while (q.length) {
    const { r, c, p, s } = q.shift();
    if (r < 0 || c < 0 || r >= R || c >= C) continue;
    const t = grid[r][c];
    if (t.k === '.' || t.k === 'S') continue;
    const ps = ports(t);
    if (!ps.includes(p)) continue;
    const key = `${r},${c},${p},${s.t}${s.v}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (t.k === 'Z' || t.k === 'D') { loadIn.push(s); lit[r][c] = s; continue; }
    let out = s, outs;
    if (CONV[t.k]) {
      const cv = CONV[t.k], inP = (3 + t.rot) % 4, outP = (1 + t.rot) % 4;
      if (p !== inP) { bad.set(`${r},${c}`, `${cv.name}: connected backwards`); continue; }
      if (s.t !== cv.need) { bad.set(`${r},${c}`, `${cv.name}: needs ${cv.need} input but got ${s.t}`); continue; }
      out = cv.f(s); outs = [outP];
    } else outs = ps.filter(x => x !== p);
    lit[r][c] = { ...out, in: s };
    outs.forEach(o => q.push({ r: r + DIRS[o][0], c: c + DIRS[o][1], p: (o + 2) % 4, s: out }));
  }
  const need = level.need, ok = x => x.t === need.t && x.v === need.v;
  const win = loadIn.length > 0 && loadIn.every(ok);
  let msg;
  if (win) msg = `Success! The load receives ${fmt(need)}.`;
  else if (!loadIn.length) msg = bad.size ? [...bad.values()][0] : 'No power reaches the load yet.';
  else { const w = loadIn.find(x => !ok(x)); msg = `The load is getting ${fmt(w)} but needs ${fmt(need)}.`; }
  return { lit, bad, win, msg, overload: loadIn.some(x => !ok(x)) };
}

export function build(i, scramble = true) {
  const level = LEVELS[i], grid = parse(level);
  if (!scramble) return grid;
  let tries = 0;
  do {
    grid.forEach(row => row.forEach(t => { if (!t.fixed) t.rot = Math.floor(Math.random() * 4); }));
  } while (solve(grid, level).win && ++tries < 30);
  return grid;
}
