// Painted 3D puzzle board: tiles you can click (or use the arrow keys + Enter) to rotate.
import * as THREE from 'three';
import { createStage } from './stage.js';
import { createLight, paint, inkMat, inked, S, Kit, canvasTexture, haloTexture } from './paint.js';
import { BASE, CONV, convOf, fmt } from '../pipe.js';

const DIRV = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W as [x, z]
const BODY = { R: 0xe2506b, B: 0x2b8fc4, U: 0xe8743a, V: 0x8a55c8, M: 0xd1408f, F: 0x54507e, X: 0x1fa07f, S: 0xc9413a, Z: 0x2f5fb0, D: 0x2f5fb0 };
const AC = 0x63e8ff, DC = 0xffc23d, GOOD = 0x7df0a0, BAD = 0xff5a45, IDLE = 0xa98a8f;
const css = c => '#' + c.toString(16).padStart(6, '0');

export function createBoard(host, { onTurn, reduced = false }) {
  // state first: createStage calls back into onResize straight away
  let aspect = 1, dims = [4, 6], builtFor = null, tiles = [], board = null, cursor = null, hover = null, win = false, ready = false;
  let sx = 0, sy = 0; const mouse = { x: 0, y: 0 };
  // no oil filter here, so the labels stay crisp
  const stage = createStage(host, { fov: 30, oil: 0, vignette: .6, maxRatio: 2, background: 0x4a318c, onResize: (w, h) => { aspect = w / h; if (ready) fit(); }, onFrame: (dt, t) => frame(dt, t) });
  const { scene, camera, dom } = stage, light = createLight();
  light.uSun.value.set(-.5, .75, .45).normalize(); light.uShade.value.set(0x7a5cc0);
  const ink = inkMat(light, .032), haloTex = haloTexture();
  const px = new THREE.BoxGeometry(1, 1, 1), slabGeo = new THREE.BoxGeometry(.93, .16, .93);
  const pipeGeo = new THREE.CylinderGeometry(.1, .1, .5, 14), hubGeo = new THREE.SphereGeometry(.155, 16, 12), cuffGeo = new THREE.CylinderGeometry(.145, .145, .1, 14);
  const arrowGeo = new THREE.ConeGeometry(.15, .24, 14), ringGeo = new THREE.TorusGeometry(.12, .045, 8, 18), labelGeo = new THREE.PlaneGeometry(.88, .667);
  const mesh = (geo, mat, p, r, s) => { const m = inked(geo, mat, ink); if (p) m.position.set(...p); if (r) m.rotation.set(...r); if (s) m.scale.set(...s); return m; };

  const label = (l1, l2, col) => canvasTexture(330, 250, (g, w, h) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#1a0f33';
    const t = (s, y, size, c) => { g.font = `800 ${size}px "Alegreya Sans", "Trebuchet MS", sans-serif`; g.lineWidth = 18; g.strokeText(s, w / 2, y, w - 24); g.fillStyle = c; g.fillText(s, w / 2, y, w - 24); };
    t(l1, h * .33, 104, '#fff6df'); t(l2, h * .75, 88, col);
  });

  const SLAB = t => (t.k === 'O' ? 0xc9922e : t.fixed ? 0x6a4bb0 : 0);

  function build(grid) {
    if (board) { scene.remove(board); board.traverse(o => { if (o.material && o.material !== ink) { o.material.map && o.material.map !== haloTex && o.material.map.dispose(); o.material.dispose(); } }); }
    board = new THREE.Group(); scene.add(board); tiles = []; cursor = hover = null;
    const R = grid.length, C = grid[0].length; dims = [R, C];
    const k = new Kit(); // wooden tray with brass rails and corner gears
    k.add(px, 0x8f4f38, { p: [0, -.2, 0], s: [C + .7, .2, R + .7] }); k.add(px, 0x3a2670, { p: [0, -.11, 0], s: [C + .1, .08, R + .1] });
    for (const s of [-1, 1]) { k.add(px, 0xf2b134, { p: [0, -.02, s * (R / 2 + .2)], s: [C + .7, .24, .2] }); k.add(px, 0xf2b134, { p: [s * (C / 2 + .2), -.02, 0], s: [.2, .24, R + .7] });
      for (const q of [-1, 1]) k.add(S.gear(10), 0xd9793d, { p: [s * (C / 2 + .2), .14, q * (R / 2 + .2)], r: [Math.PI / 2, 0, .2], s: [.72, .72, .9] }); }
    board.add(k.build(light, { ink: .04 }));
    grid.forEach((row, r) => row.forEach((t, c) => {
      if (t.k === '.') return;
      const g = new THREE.Group(); g.position.set(c - (C - 1) / 2, 0, r - (R - 1) / 2); board.add(g);
      const base = (r + c) % 2 ? 0x2c7f98 : 0x3590a0, sm = paint(light, { color: SLAB(t) || base, brush: 2.4 }), slab = mesh(slabGeo, sm); slab.userData = { r, c }; g.add(slab);
      const rotor = new THREE.Group(); g.add(rotor);
      const wm = paint(light, { color: IDLE, brush: 2 }), cuff = paint(light, { color: 0xd9793d, brush: 2 });
      const wm2 = t.k === 'C' ? paint(light, { color: IDLE, brush: 2 }) : null; // the bridge's second cable, one level up
      for (const p of BASE[t.k]) { const [dx, dz] = DIRV[p], r3 = dz ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2], up = wm2 && p % 2 ? .2 : 0;
        rotor.add(mesh(pipeGeo, up ? wm2 : wm, [dx * .235, .19 + up, dz * .235], r3), mesh(cuffGeo, cuff, [dx * .4, .19 + up, dz * .4], r3)); }
      const o = { t, r, c, g, rotor, wm, sm, slab, wm2, x: g.position.x, n: 0, lit: null, lit2: null, bad: false, base: SLAB(t) || base, hl: 0, turn: 0, label: null, labelKey: '', bm: null, arrow: null, halo: null };
      if ('ILT'.includes(t.k)) rotor.add(mesh(hubGeo, wm, [0, .19, 0]));
      else if (t.k !== 'C') {
        const conv = CONV[t.k] || t.k === 'O';
        o.bm = paint(light, { color: BODY[t.k] ?? 0xffffff, brush: 2.4 });
        if (t.k === 'O') for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(mesh(hubGeo, cuff, [a * .37, .1, b * .37], null, [.45, .45, .45])); // bolts
        if (t.k === 'F') rotor.add(mesh(new THREE.CylinderGeometry(.2, .2, .46, 18), o.bm, [0, .24, 0], [0, 0, Math.PI / 2]));
        else if (conv) { rotor.add(mesh(px, o.bm, [0, .26, 0], null, [.58, .34, .58])); o.arrow = paint(light, { color: 0xfff0cf }); rotor.add(mesh(arrowGeo, o.arrow, [.42, .24, 0], [0, 0, -Math.PI / 2]), mesh(ringGeo, cuff, [-.4, .2, 0], [0, Math.PI / 2, 0])); }
        else if (t.k === 'S') g.add(mesh(new THREE.CylinderGeometry(.34, .38, .36, 22), o.bm, [0, .25, 0])); else g.add(mesh(px, o.bm, [0, .25, 0], null, [.74, .36, .74]));
        o.label = new THREE.Mesh(labelGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); o.label.rotation.x = -Math.PI / 2; o.label.position.y = .47; o.label.renderOrder = 3; g.add(o.label);
        if ('SZD'.includes(t.k)) { o.halo = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: haloTex, color: 0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); o.halo.rotation.x = -Math.PI / 2; o.halo.position.y = .1; o.halo.renderOrder = 2; g.add(o.halo); }
      }
      o.turn = -t.rot * Math.PI / 2; rotor.rotation.y = o.turn; tiles.push(o);
    }));
    fit();
  }

  function fit() {
    const [R, C] = dims, tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max((C / 2 + .6) / (tf * aspect) + .44 * (R / 2 + .4), (R / 2 + .6) * .9 / tf + .44 * (R / 2 + .4));
    camera.position.set(0, d * .9, d * .44); camera.lookAt(0, 0, .05);
  }

  const colorOf = s => (s ? (s.t === 'AC' ? AC : DC) : null);

  // Called by the Svelte page whenever the grid or its result changes. `run` changes when a new board is needed.
  function setGame(grid, res, level, run) {
    if (run !== builtFor) { builtFor = run; build(grid); win = false; }
    const won = res.win && !win; win = res.win;
    for (const o of tiles) {
      const t = grid[o.r][o.c], id = `${o.r},${o.c}`, st = res.lit[o.r][o.c], bad = res.bad.get(id), load = res.loads.get(id), k = convOf(t, level);
      o.t = t; o.n = st?.n ?? 0; o.bad = !!bad;
      o.lit = st?.ax ? colorOf(st.ax[0]) : colorOf(st); o.lit2 = st?.ax ? colorOf(st.ax[1]) : null;
      // smooth rotation: always take the short way round
      const want = -t.rot * Math.PI / 2, TAU = Math.PI * 2;
      let d = ((want - o.turn) % TAU + TAU) % TAU; if (d > Math.PI) d -= TAU;
      if (Math.abs(d) > 1e-3) o.turn += d;
      o.wm.set(o.lit ?? (bad ? BAD : IDLE), o.lit || bad ? 1 : 0); o.wm2?.set(o.lit2 ?? IDLE, o.lit2 ? 1 : 0);
      const fried = load && load.got.length > 0 && !load.ok;
      if (o.bm) { o.bm.set(bad || fried ? BAD : load?.ok ? 0x2fae6a : BODY[k ?? t.k]); o.arrow?.set(bad ? BAD : o.lit ?? 0xfff0cf, o.lit || bad ? 1 : 0); }
      if (o.halo) o.halo.material.color.set(t.k === 'S' ? colorOf(level.sources[t.i]) : load?.ok ? GOOD : fried ? BAD : 0).multiplyScalar(.5);
      let l1, l2, lc = '#ffe3b0';
      if (k) { l1 = CONV[k].abbr; l2 = st ? fmt(st).replace(' ', '') : CONV[k].short; if (o.lit) lc = css(o.lit); }
      else if (t.k === 'F') { l1 = bad ? 'BLOWN' : 'FUSE'; l2 = `max ${level.fuse}V`; }
      else if (t.k === 'S') { const q = level.sources[t.i]; l1 = q.v + 'V'; l2 = q.t; lc = css(colorOf(q)); }
      else if (load) { l1 = load.need.v + 'V'; l2 = (load.ok ? '✓ ' : 'NEEDS ') + load.need.t; lc = css(load.need.t === 'AC' ? AC : DC); }
      const key = l1 + l2 + lc;
      if (o.label && key !== o.labelKey) { o.labelKey = key; o.labelArgs = [l1, l2, lc]; o.label.material.map?.dispose(); o.label.material.map = label(l1, l2, lc); o.label.material.needsUpdate = true; }
    }
    if (won && !reduced) for (const o of tiles) if ('ZD'.includes(o.t.k)) burst(o.g.position);
  }

  // ---- sparks when a level is solved ----
  const SPARKS = 90, sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.085, 0), new THREE.MeshBasicMaterial(), SPARKS), sp = Array.from({ length: SPARKS }, () => ({ life: 0 })), M4 = new THREE.Matrix4(), TINT = [0xffc23d, 0x63e8ff, 0xff6fa8, 0x7df0a0, 0xfff6df];
  let nextSpark = 0; sparks.frustumCulled = false; for (let i = 0; i < SPARKS; i++) { sparks.setMatrixAt(i, M4.makeScale(0, 0, 0)); sparks.setColorAt(i, new THREE.Color(TINT[i % TINT.length])); } scene.add(sparks);
  function burst(at) { for (let i = 0; i < 30; i++) { const a = Math.random() * 7, v = 1 + Math.random() * 2.6; sp[nextSpark++ % SPARKS] = { life: 1, x: at.x, y: .5, z: at.z, vx: Math.cos(a) * v, vy: 2.5 + Math.random() * 3, vz: Math.sin(a) * v, r: Math.random() * 6 }; } }
  function stepSparks(dt) {
    sp.forEach((q, i) => { if (q.life <= 0) return; q.life -= dt * .75; q.vy -= dt * 7; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const k = Math.max(0, Math.min(1, q.life * 2)); M4.makeRotationY(q.r + q.life * 9).scale(HI3.setScalar(k)).setPosition(q.x, q.y, q.z); sparks.setMatrixAt(i, M4); });
    sparks.instanceMatrix.needsUpdate = true;
  }
  const HI3 = new THREE.Vector3();

  // the label font may arrive after the first draw: redraw once it is there
  document.fonts?.load('800 104px "Alegreya Sans"').then(() => { for (const o of tiles) if (o.label && o.labelKey) { o.label.material.map?.dispose(); o.label.material.map = label(...o.labelArgs); o.label.material.needsUpdate = true; } }).catch(() => {});

  // ---- interaction ----
  const ray = new THREE.Raycaster(), m = new THREE.Vector2();
  const pick = e => { const r = dom.getBoundingClientRect(); m.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(m, camera);
    const h = ray.intersectObjects(tiles.map(o => o.slab), false)[0]; return h ? tiles.find(o => o.slab === h.object) : null; };
  dom.addEventListener('pointermove', e => {
    const r = dom.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * 2 - 1; mouse.y = (e.clientY - r.top) / r.height * 2 - 1;
    const o = pick(e); hover = o && !o.t.fixed ? o : null; dom.style.cursor = hover ? 'pointer' : 'default';
  });
  dom.addEventListener('pointerleave', () => { hover = null; });
  dom.addEventListener('click', e => { const o = pick(e); if (o && !o.t.fixed) { cursor = o; onTurn(o.r, o.c, 1); } });
  dom.addEventListener('contextmenu', e => { e.preventDefault(); const o = pick(e); if (o && !o.t.fixed) { cursor = o; onTurn(o.r, o.c, -1); } }); // right click: turn back
  // keyboard: arrows move a highlight, Enter or Space rotates
  dom.tabIndex = 0; dom.setAttribute('role', 'application'); dom.setAttribute('aria-label', 'Puzzle board. Use the arrow keys to move between tiles and Enter to rotate the tile, or Shift and Enter to rotate it back.');
  dom.addEventListener('keydown', e => {
    const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (mv) { e.preventDefault(); let r = (cursor?.r ?? 0), c = (cursor?.c ?? -1); const find = (rr, cc) => tiles.find(o => o.r === rr && o.c === cc);
      for (let i = 0; i < 8; i++) { r += mv[0]; c += mv[1]; if (r < 0 || c < 0 || r >= dims[0] || c >= dims[1]) break; const o = find(r, c); if (o) { cursor = o; break; } }
      if (!cursor) cursor = tiles.find(o => !o.t.fixed) || null; }
    else if ((e.key === 'Enter' || e.key === ' ') && cursor) { e.preventDefault(); if (!cursor.t.fixed) onTurn(cursor.r, cursor.c, e.shiftKey ? -1 : 1); }
  });

  const HI = new THREE.Color(0xfff0b8), mix = new THREE.Color(); const glowC = new THREE.Color(), WHITE = new THREE.Color(0xffffff);
  // a bright pulse runs along live cables, away from the source
  const flow = (m, col, n, t) => m.set(glowC.set(col).lerp(WHITE, Math.pow(Math.max(0, Math.sin(t * 7 - n * .9)), 6) * .75), 1);
  function frame(dt, time) {
    if (!reduced) { sx += (mouse.x - sx) * Math.min(1, dt * 3); sy += (mouse.y - sy) * Math.min(1, dt * 3); if (board) { board.rotation.y = sx * .07; board.rotation.x = sy * .04; } }
    for (const o of tiles) {
      o.rotor.rotation.y += (o.turn - o.rotor.rotation.y) * Math.min(1, dt * (reduced ? 60 : 14));
      const hl = Math.min(.75, (o === hover ? .4 : 0) + (o === cursor && document.activeElement === dom ? .55 : 0));
      o.hl += (hl - o.hl) * Math.min(1, dt * 14); o.sm.set(mix.set(o.base).lerp(HI, o.hl));
      if (reduced) continue;
      if (o.lit) { flow(o.wm, o.lit, o.n, time); } if (o.lit2) flow(o.wm2, o.lit2, o.n, time);
      o.g.position.x = o.x + (o.bad ? Math.sin(time * 42 + o.r) * .012 : 0); // faulty parts rattle
      if (win && o.halo) o.halo.scale.setScalar(1.15 + Math.sin(time * 4) * .15);
    }
    stepSparks(dt);
  }

  ready = true; fit();
  return { setGame, dispose() { haloTex.dispose(); stage.dispose(); } };
}
