// Game logic for the converter puzzle. Pure JS so it is easy to test.
// Directions: 0 = N, 1 = E, 2 = S, 3 = W. Rotating a tile turns it 90 degrees clockwise.
export const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];

// Ports of each tile at rotation 0
export const BASE = {
  I: [0, 2],        // straight wire
  L: [0, 1],        // elbow wire
  T: [0, 1, 2],     // tee wire (three-way split)
  C: [0, 1, 2, 3],  // bridge: two cables cross without touching
  S: [1],           // source (outputs east at rotation 0)
  Z: [3],           // load with one input
  D: [3, 0],        // load with two inputs
  F: [3, 1],        // fuse: blows above level.fuse volts
  O: [3, 1],        // socket: the player picks a converter from level.parts
  R: [3, 1], B: [3, 1], U: [3, 1], M: [3, 1], V: [3, 1], X: [3, 1] // converters: in = west, out = east
};

// Converters: what they need at the input and what they put out
export const CONV = {
  R: { name: 'Rectifier', abbr: 'RECT', short: 'AC→DC', about: 'AC in, DC out', need: 'AC', f: s => ({ t: 'DC', v: s.v }) },
  B: { name: 'Buck', abbr: 'BUCK', short: 'DC÷2', about: 'DC in, half the voltage', need: 'DC', f: s => ({ t: 'DC', v: s.v / 2 }) },
  U: { name: 'Boost', abbr: 'BOOST', short: 'DC×2', about: 'DC in, double the voltage', need: 'DC', f: s => ({ t: 'DC', v: s.v * 2 }) },
  M: { name: 'Tripler', abbr: 'TRIPLE', short: 'DC×3', about: 'DC in, triple the voltage', need: 'DC', f: s => ({ t: 'DC', v: s.v * 3 }) },
  V: { name: 'Inverter', abbr: 'INV', short: 'DC→AC', about: 'DC in, AC out', need: 'DC', f: s => ({ t: 'AC', v: s.v }) },
  X: { name: 'Transformer', abbr: 'XFMR', short: 'AC÷2', about: 'AC in, half the voltage', need: 'AC', f: s => ({ t: 'AC', v: s.v / 2 }) }
};

export const fmt = s => `${s.v} V ${s.t}`;
export const ports = t => (BASE[t.k] || []).map(d => (d + t.rot) % 4);
// The converter a tile acts as (a socket acts as whatever is plugged into it)
export const convOf = (t, level) => (t.k === 'O' ? level.parts[t.mod] : CONV[t.k] ? t.k : null);
const isLoad = t => t.k === 'Z' || t.k === 'D';
const same = (a, b) => a.t === b.t && a.v === b.v;
const AC = v => ({ t: 'AC', v }), DC = v => ({ t: 'DC', v });

export const CHAPTERS = [
  { name: 'Apprentice', from: 0, to: 5 },
  { name: 'Grid operator', from: 5, to: 10 },
  { name: 'Chief engineer', from: 10, to: 15 }
];

// Each level is a SOLVED layout. The game scrambles it before play.
// Token = kind + rotation + optional letter. S source, Z/D load, I L T C wires, F fuse, O socket, R B U M V X converters.
// The letter says which source, which load, or (on a socket) which part solves it: a is the first in the list.
export const LEVELS = [
  { name: 'Plug it in', hint: 'Click a tile to rotate it. Connect the source to the load.',
    sources: [DC(12)], needs: [DC(12)],
    grid: ['. L0 . I0 . .', 'S0 I1 L2 . L1 .', '. I0 I0 . . I1', '. . L0 I1 I1 Z0'] },
  { name: 'Wall power', hint: 'The wall gives AC but the load runs on DC. A rectifier converts AC to DC.',
    sources: [AC(12)], needs: [DC(12)],
    grid: ['S0 I1 R0 L2 L0 .', '. L1 . I0 . L3', '. . L1 L0 I1 Z0', '. I0 . . L2 .'] },
  { name: 'Step it down', hint: 'A buck converter halves a DC voltage. Converters only work in the direction of their arrow.',
    sources: [DC(24)], needs: [DC(12)],
    grid: ['. . . L1 I1 Z0', '. L0 . I0 . .', 'S0 I1 B0 L3 . U0', '. . U1 . L0 .'] },
  { name: 'Choose wisely', hint: 'Two routes reach the load. One converter gives the right voltage and the other would fry it, so connect only the right one.',
    sources: [DC(12)], needs: [DC(24)],
    grid: ['. . I0 . . .', 'S0 I1 T3 U0 I1 D3', '. . L0 B0 I1 L3', '. . . U1 . .'] },
  { name: 'Full conversion', hint: 'Chain three converters. Check what each one needs at its input.',
    sources: [AC(24)], needs: [AC(48)],
    grid: ['S0 R0 L2 . . .', '. . I0 . L1 .', '. . L0 U0 V0 Z0', 'B1 . . X0 . L0'] },

  { name: 'Two customers', hint: 'One source, two loads, and they want different voltages. A tee splits the power.',
    sources: [DC(24)], needs: [DC(24), DC(12)],
    grid: ['. L1 I1 Z0a . .', 'S0 T2 . . L0 .', '. L0 B0 I1 I1 Z0b', 'I0 . U1 . L2 .'] },
  { name: 'Cross over', hint: 'The bridge lets two cables cross without touching. Keep the AC and DC circuits apart.',
    sources: [DC(12), AC(24)], needs: [AC(12), DC(12)],
    grid: ['. L0 S1b . I0 .', 'S0a I1 C0 I1 I1 Z0b', '. L2 X1 . L1 .', '. . L0 I1 I1 Z0a'] },
  { name: 'Mind the fuse', hint: 'These fuses blow above 12 V. Get the voltage down before the fuse, then bring it back up.',
    sources: [DC(48)], needs: [DC(24)], fuse: 12,
    grid: ['. I0 . L1 . L2 .', 'S0 B0 T2 F0 I1 I1 D3', '. L1 L0 B0 F0 U0 L3', '. . I0 . . . .'] },
  { name: 'Pick your parts', hint: 'The gold sockets are bolted down. Click one to swap the converter inside it.',
    sources: [AC(48)], needs: [DC(12)], parts: ['R', 'B', 'U', 'V'],
    grid: ['. L0 L1 O0b L2 .', 'S0 O0a L3 . I0 L2', '. I0 . L1 O1b .', '. . I1 . L0 Z0'] },
  { name: 'Triple threat', hint: 'A tripler is powerful. Use it in the wrong place and the 12 V fuse blows.',
    sources: [AC(24)], needs: [DC(36)], fuse: 12,
    grid: ['S1 . L2 . . L1 Z0', 'R1 . I0 . . I0 .', 'T3 B0 F0 M0 T3 L3 .', 'L0 M0 F0 B0 L3 . L1'] },

  { name: 'Two grids', hint: 'Two full circuits share the board and cross twice. Solve one, then the other.',
    sources: [AC(12), DC(48)], needs: [DC(24), AC(12)],
    grid: ['S0a R0 L2 . L1 . .', 'S0b B0 C0 B0 L2 . I0', '. L0 U1 . I0 L1 .', '. . L0 I1 C0 I1 Z0a', 'L2 . . . L0 V0 Z0b'] },
  { name: 'Design review', hint: 'Three sockets, one 12 V fuse. Work backwards from the load: the order of the parts matters.',
    sources: [DC(6)], needs: [AC(36)], parts: ['B', 'U', 'M', 'V'], fuse: 12,
    grid: ['S1 L1 . I1 . . L2', 'L0 O0b F0 L2 . I0 .', '. I0 . O1c . L1 Z0', '. L2 . L0 O0d L3 .'] },
  { name: 'Neighbourhood', hint: 'Three homes on one AC line, and each wants something different.',
    sources: [AC(24)], needs: [AC(12), DC(24), DC(12)],
    grid: ['. I0 . L2 . .', '. L1 X0 I1 I1 Z0a', 'S0 T2 . . L1 .', '. L0 R0 T1 I1 Z0b', 'L3 . U0 L0 B0 Z0c'] },
  { name: 'Blackout', hint: 'Two supplies, five sockets and a 12 V fuse. Restore both lines.',
    sources: [DC(6), AC(48)], needs: [DC(36), DC(12)], parts: ['R', 'B', 'U', 'M'], fuse: 12,
    grid: ['S0b O0a L2 . L0 . .', '. L1 O1b . L1 O0d Z0a', 'S0a O0c C0 I1 L3 . I0', '. I0 O1b . L2 . .', 'L0 . L0 F0 I1 I1 Z0b'] },
  { name: 'Light the island', hint: 'Everything at once: split it, convert it, fuse it, and feed three districts from one line.',
    sources: [AC(24)], needs: [DC(36), AC(12), DC(6)], parts: ['R', 'B', 'M', 'V'], fuse: 12,
    grid: ['. I0 . L1 I1 I1 Z0b', '. L1 X0 T3 O0a O0c Z0a', 'S0 T2 . . L2 I0 .', '. L0 O0a O0b F0 O0b Z0c', 'L1 . I1 . L0 . L3'] }
];

export function parse(level) {
  return level.grid.map(row => row.split(' ').map(tok => {
    if (tok === '.') return { k: '.', rot: 0, fixed: true };
    const k = tok[0], i = tok[2] ? tok.charCodeAt(2) - 97 : 0;
    return { k, rot: +tok[1], fixed: 'SZDC'.includes(k), ...(k === 'O' ? { mod: i } : { i }) };
  }));
}

// Follow the power from every source. Returns what each tile carries, what is wrong, and whether all loads are happy.
export function solve(grid, level) {
  const R = grid.length, C = grid[0].length;
  const lit = grid.map(row => row.map(() => null)), bad = new Map(), loads = new Map(), q = [], seen = new Set();
  let broken = false, far = 0; // broken: a short circuit or blown fuse, which must be cleared to win
  const flag = (r, c, msg, stop) => { if (!bad.has(`${r},${c}`)) bad.set(`${r},${c}`, msg); if (stop) broken = true; };
  const send = (r, c, d, s, n) => q.push({ r: r + DIRS[d][0], c: c + DIRS[d][1], p: (d + 2) % 4, s, n });
  grid.forEach((row, r) => row.forEach((t, c) => {
    if (isLoad(t)) loads.set(`${r},${c}`, { need: level.needs[t.i], got: [], ok: false });
    if (t.k !== 'S') return;
    lit[r][c] = { ...level.sources[t.i], n: 0 }; send(r, c, ports(t)[0], level.sources[t.i], 1);
  }));
  while (q.length) {
    const { r, c, p, s, n } = q.shift();
    if (r < 0 || c < 0 || r >= R || c >= C) continue;
    const t = grid[r][c];
    if (t.k === '.' || !ports(t).includes(p)) continue;
    const key = `${r},${c},${p},${s.t}${s.v}`;
    if (seen.has(key)) continue;
    seen.add(key); far = Math.max(far, n);
    if (t.k === 'S') { if (!same(s, level.sources[t.i])) flag(r, c, 'Short circuit: two different supplies are touching', true); continue; }
    if (isLoad(t)) { loads.get(`${r},${c}`).got.push(s); lit[r][c] = { ...s, n }; continue; }
    if (t.k === 'C') { // each direction of the bridge is its own cable
      const ax = p % 2, L = (lit[r][c] ??= { ax: [null, null], n });
      if (L.ax[ax] && !same(L.ax[ax], s)) flag(r, c, 'Short circuit: two different supplies are touching', true);
      L.ax[ax] = s; send(r, c, (p + 2) % 4, s, n + 1); continue;
    }
    const k = convOf(t, level);
    if (k) {
      const cv = CONV[k], inP = (3 + t.rot) % 4, outP = (1 + t.rot) % 4;
      if (p !== inP) { flag(r, c, `${cv.name}: connected backwards`); continue; }
      if (s.t !== cv.need) { flag(r, c, `${cv.name}: needs ${cv.need} input but got ${s.t}`); continue; }
      const out = cv.f(s); lit[r][c] = { ...out, in: s, n }; send(r, c, outP, out, n + 1); continue;
    }
    if (t.k === 'F' && s.v > level.fuse) { flag(r, c, `Fuse blown: ${s.v} V is above its ${level.fuse} V limit`, true); continue; }
    if (lit[r][c] && !same(lit[r][c], s)) { flag(r, c, 'Short circuit: two different supplies are touching', true); continue; }
    lit[r][c] = { ...s, n };
    for (const d of ports(t)) if (d !== p) send(r, c, d, s, n + 1);
  }
  const all = [...loads.values()];
  for (const l of all) l.ok = l.got.length > 0 && l.got.every(x => same(x, l.need));
  const good = all.filter(l => l.ok).length, wrong = all.find(l => l.got.some(x => !same(x, l.need))), win = good === all.length && !broken;
  let msg;
  if (win) msg = all.length > 1 ? `Success! All ${all.length} loads are running.` : `Success! The load receives ${fmt(all[0].need)}.`;
  else if (broken) msg = [...bad.values()].find(m => /^(Short|Fuse)/.test(m));
  else if (wrong) msg = `A load is getting ${fmt(wrong.got.find(x => !same(x, wrong.need)))} but needs ${fmt(wrong.need)}.`;
  else if (bad.size) msg = [...bad.values()][0];
  else msg = good ? `${good} of ${all.length} loads running.` : all.length > 1 ? 'No power reaches the loads yet.' : 'No power reaches the load yet.';
  return { lit, bad, loads, win, good, msg, overload: !!wrong, far };
}

// How many different positions a tile has, and how many clicks take it from one to another
const turns = t => (t.k === 'I' ? 2 : t.k === 'C' ? 1 : 4);
export const clicks = (t, sol, level) => (t.k === 'O' ? (sol.mod - t.mod + level.parts.length) % level.parts.length : (sol.rot - t.rot + 4) % turns(t));

// Scramble a level. Also works out the tiles that matter (in order from the source) and a target number of moves.
export function setup(level, rand = Math.random) {
  const sol = parse(level), grid = parse(level), R = solve(sol, level), path = [];
  let tries = 0, par = 0;
  do {
    grid.forEach(row => row.forEach(t => { if (t.k === 'O') t.mod = Math.floor(rand() * level.parts.length); else if (!t.fixed) t.rot = Math.floor(rand() * 4); }));
  } while (solve(grid, level).win && ++tries < 30);
  sol.forEach((row, r) => row.forEach((t, c) => { if (!t.fixed && R.lit[r][c]) { path.push({ r, c, n: R.lit[r][c].n }); par += clicks(grid[r][c], t, level); } }));
  path.sort((a, b) => a.n - b.n);
  return { grid, sol, path, par };
}
export const starsFor = (moves, par, hints) => Math.min(moves <= par + 3 ? 3 : moves <= par * 1.6 + 6 ? 2 : 1, hints ? 2 : 3);

// Endless mode: a random route from source to load, with more converters and clutter as n grows
export function generate(n, rand = Math.random) {
  const pick = a => a[Math.floor(rand() * a.length)], R = n < 4 ? 4 : 5, C = n < 4 ? 6 : 7, stages = Math.min(5, 2 + Math.floor(n / 3)), fuse = n > 2 && rand() < .7 ? 24 : 0, sockets = n > 1;
  const parts = ['R', 'B', 'U', 'M', 'V', 'X'];
  for (let attempt = 0; attempt < 4000; attempt++) {
    // self-avoiding walk from the left edge to the right edge
    const used = new Set(), at = (r, c) => `${r},${c}`; let r = Math.floor(rand() * R), c = 0; const cells = [[r, c]], dirs = []; used.add(at(r, c));
    while (c < C - 1 && cells.length < R * C) {
      const ds = [0, 1, 1, 2, 3].filter(d => !(cells.length === 1 && d === 3) && r + DIRS[d][0] >= 0 && r + DIRS[d][0] < R && c + DIRS[d][1] >= 0 && !used.has(at(r + DIRS[d][0], c + DIRS[d][1])));
      if (!ds.length) break; const d = pick(ds); r += DIRS[d][0]; c += DIRS[d][1]; cells.push([r, c]); used.add(at(r, c)); dirs.push(d);
    }
    if (c < C - 1 || cells.length < 8 + Math.min(6, n)) continue;
    const straight = []; for (let i = 1; i < cells.length - 1; i++) if (dirs[i - 1] === dirs[i]) straight.push(i);
    if (straight.length < stages) continue;
    const spots = new Set(); while (spots.size < stages) spots.add(pick(straight));
    const src = pick([AC(12), AC(24), AC(48), DC(6), DC(12), DC(24), DC(48)]), g = Array.from({ length: R }, () => Array(C).fill('.')), inv = (a, b) => [a, b].sort().join('');
    let s = src, ok = true, last = '', fuses = 0;
    cells.forEach(([y, x], i) => {
      if (!ok) return;
      if (!i) { g[y][x] = `S${(dirs[0] + 3) % 4}a`; return; }
      const a = (dirs[i - 1] + 2) % 4, b = dirs[i];
      if (i === cells.length - 1) { g[y][x] = `Z${(a + 1) % 4}a`; return; }
      const rot = (b + 3) % 4;
      if (spots.has(i)) {
        // skip converters that undo the previous one or leave the 3 to 96 V range
        const can = parts.filter(k => { const o = CONV[k].need === s.t && CONV[k].f(s); return o && o.v >= 3 && o.v <= 96 && o.v % 1 === 0 && !['BU', 'RV'].includes(inv(k, last)); });
        if (!can.length) { ok = false; return; }
        const k = pick(can); last = k; s = CONV[k].f(s); g[y][x] = sockets && rand() < .45 ? `O${rot}${String.fromCharCode(97 + parts.indexOf(k))}` : `${k}${rot}`;
      } else if (dirs[i - 1] === b) { if (fuse && s.v <= fuse && !fuses && rand() < .6) { fuses++; g[y][x] = `F${rot}`; } else g[y][x] = `I${b % 2}`; }
      else g[y][x] = `L${[[0, 1], [1, 2], [2, 3], [3, 0]].findIndex(q => q.includes(a) && q.includes(b))}`;
    });
    if (!ok || same(s, src)) continue;
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (g[y][x] === '.' && rand() < Math.min(.6, .3 + n * .03)) g[y][x] = `${pick(['I', 'L', 'L', 'I', 'T', 'B', 'U'])}${Math.floor(rand() * 4)}`;
    const level = { name: `Shift ${n + 1}`, hint: 'A fresh circuit every time. They get longer as you go.', sources: [src], needs: [s], parts, ...(fuse ? { fuse } : {}), grid: g.map(q => q.join(' ')) };
    if (solve(parse(level), level).win) return level;
  }
  return { ...LEVELS[4], name: `Shift ${n + 1}` }; // practically never reached
}
