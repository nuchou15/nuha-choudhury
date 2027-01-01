// 3D puzzle board: tiles you can click (or use the arrow keys + Enter) to rotate.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage, textTexture } from './stage.js';
import { BASE, CONV, fmt } from '../pipe.js';

const DIRV = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W as [x, z]
const ABBR = { R: 'RECT', B: 'BUCK', U: 'BOOST', V: 'INV', X: 'XFMR' };
const AC = new THREE.Color(0x59c8ff), DC = new THREE.Color(0xffb23e), GOOD = new THREE.Color(0x5fd48a), BAD = new THREE.Color(0xff6b4a);
const GREY = new THREE.Color(0x3a4046);

export function createBoard(host, { onTurn, reduced = false }) {
  // state first: createStage calls back into onResize straight away
  let aspect = 1, dims = [4, 6], builtFor = -1, tiles = [], board = null, cursor = null, hover = null, win = false, ready = false;
  let sx = 0, sy = 0; const mouse = { x: 0, y: 0 };
  const stage = createStage(host, { fov: 32, bloom: .7, threshold: .8, onResize: (w, h) => { aspect = w / h; if (ready) fit(); }, onFrame: (dt, t) => frame(dt, t) });
  const { scene, camera, dom } = stage;

  scene.add(new THREE.HemisphereLight(0x9aa8b8, 0x1a1410, .9));
  const key = new THREE.DirectionalLight(0xfff0d8, 1.6); key.position.set(3, 8, 4); scene.add(key);
  const winLight = new THREE.PointLight(0x5fd48a, 0, 14, 2); winLight.position.set(0, 3, 0); scene.add(winLight);

  const slabGeo = new RoundedBoxGeometry(.94, .12, .94, 2, .04);
  const slabMat = () => new THREE.MeshStandardMaterial({ color: 0x15181b, metalness: .6, roughness: .45, emissive: 0xffb23e, emissiveIntensity: 0 });
  const bodyGeo = new RoundedBoxGeometry(.62, .28, .5, 3, .06);
  const wireGeo = new THREE.BoxGeometry(.5, .06, .15);
  const hubGeo = new THREE.CylinderGeometry(.1, .1, .08, 16);
  const arrowGeo = new THREE.ConeGeometry(.09, .2, 12);
  const ringGeo = new THREE.TorusGeometry(.065, .02, 8, 16);
  const srcGeo = new THREE.CylinderGeometry(.3, .3, .26, 32);
  const loadGeo = new RoundedBoxGeometry(.72, .28, .72, 3, .06);
  const labelGeo = new THREE.PlaneGeometry(.58, .44);
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1d2125, metalness: .8, roughness: .35 });

  function label(l1, l2, col) {
    return textTexture(256, 192, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#e9e6df'; g.font = '700 64px "IBM Plex Mono", ui-monospace, monospace'; g.fillText(l1, w / 2, h * .36);
      g.fillStyle = col; g.font = '500 46px "IBM Plex Mono", ui-monospace, monospace'; g.fillText(l2, w / 2, h * .74);
    });
  }

  function build(grid, level) {
    if (board) scene.remove(board);
    board = new THREE.Group(); scene.add(board); tiles = [];
    const R = grid.length, C = grid[0].length; dims = [R, C];
    const frame = new THREE.Mesh(new RoundedBoxGeometry(C + .5, .14, R + .5, 3, .06), new THREE.MeshStandardMaterial({ color: 0x0f1214, metalness: .8, roughness: .4 }));
    frame.position.y = -.12; board.add(frame);
    const trim = new THREE.Mesh(new RoundedBoxGeometry(C + .56, .04, R + .56, 2, .02), new THREE.MeshStandardMaterial({ color: 0xb8923c, metalness: 1, roughness: .3 }));
    trim.position.y = -.2; board.add(trim);
    grid.forEach((row, r) => row.forEach((t, c) => {
      if (t.k === '.') return;
      const g = new THREE.Group(); g.position.set(c - (C - 1) / 2, 0, r - (R - 1) / 2); board.add(g);
      const sm = slabMat(), slab = new THREE.Mesh(slabGeo, sm); slab.userData = { r, c }; g.add(slab);
      const rotor = new THREE.Group(); g.add(rotor);
      const wm = new THREE.MeshStandardMaterial({ color: GREY, roughness: .5, metalness: .3, emissive: 0x000000, emissiveIntensity: 0 });
      for (const p of BASE[t.k]) {
        const [dx, dz] = DIRV[p], w = new THREE.Mesh(wireGeo, wm);
        w.position.set(dx * .25, .09, dz * .25); if (dz) w.rotation.y = Math.PI / 2; rotor.add(w);
      }
      const o = { t, r, c, g, rotor, wm, sm, turn: 0, label: null, labelKey: '', parts: [] };
      if ('ILT'.includes(t.k)) { const h = new THREE.Mesh(hubGeo, wm); h.position.y = .09; rotor.add(h); }
      else if (CONV[t.k]) {
        const bm = new THREE.MeshStandardMaterial({ color: 0x23282c, metalness: .7, roughness: .35, emissive: 0x000000, emissiveIntensity: 0 });
        const body = new THREE.Mesh(bodyGeo, bm); body.position.y = .2; rotor.add(body);
        const arrow = new THREE.Mesh(arrowGeo, new THREE.MeshStandardMaterial({ color: 0x8a9096, emissive: 0x000000 })); arrow.rotation.z = -Math.PI / 2; arrow.position.set(.4, .09, 0); rotor.add(arrow);
        const ring = new THREE.Mesh(ringGeo, darkMetal); ring.rotation.x = Math.PI / 2; ring.position.set(-.4, .09, 0); rotor.add(ring);
        o.bm = bm; o.arrow = arrow;
      } else if (t.k === 'S') {
        const sm2 = new THREE.MeshStandardMaterial({ color: 0x23282c, metalness: .7, roughness: .35, emissive: 0x000000 }); const s = new THREE.Mesh(srcGeo, sm2); s.position.y = .19; g.add(s); o.bm = sm2;
      } else {
        const lm = new THREE.MeshStandardMaterial({ color: 0x23282c, metalness: .7, roughness: .35, emissive: 0x000000 }); const l = new THREE.Mesh(loadGeo, lm); l.position.y = .19; g.add(l); o.bm = lm;
      }
      if (!'ILT'.includes(t.k)) {
        const lb = new THREE.Mesh(labelGeo, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false })); lb.rotation.x = -Math.PI / 2;
        lb.position.y = t.k === 'S' ? .33 : .345; g.add(lb); o.label = lb;
      }
      o.turn = -t.rot * Math.PI / 2; rotor.rotation.y = o.turn;
      tiles.push(o);
    }));
    fit();
  }

  function fit() {
    const [R, C] = dims, tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max((C / 2 + .5) / (tf * aspect), (R / 2 + .9) / (tf * .8)) * 1.02;
    camera.position.set(0, d * .8, d * .62); camera.lookAt(0, 0, 0);
  }

  function colorOf(s) { return s ? (s.t === 'AC' ? AC : DC) : null; }

  // Called by the Svelte page whenever the grid or its result changes
  function setGame(grid, res, level, li) {
    if (li !== builtFor) { builtFor = li; build(grid, level); }
    win = res.win;
    for (const o of tiles) {
      const t = grid[o.r][o.c], st = res.lit[o.r][o.c], col = colorOf(st), bad = res.bad.get(`${o.r},${o.c}`);
      // smooth rotation: always take the short way round
      const want = -t.rot * Math.PI / 2, TAU = Math.PI * 2;
      let d = ((want - o.turn) % TAU + TAU) % TAU; if (d > Math.PI) d -= TAU;
      if (Math.abs(d) > 1e-3) o.turn += d;
      // wires
      if (col) { o.wm.color.copy(col); o.wm.emissive.copy(col); o.wm.emissiveIntensity = 2.2; }
      else { o.wm.color.copy(GREY); o.wm.emissive.set(0); o.wm.emissiveIntensity = 0; }
      // converter / source / load bodies
      if (o.bm) {
        const edge = bad ? BAD : (t.k === 'Z' || t.k === 'D') ? (res.win ? GOOD : res.overload ? BAD : null) : col;
        if (edge) { o.bm.emissive.copy(edge); o.bm.emissiveIntensity = t.k === 'Z' || t.k === 'D' ? .6 : .35; } else o.bm.emissiveIntensity = 0;
        if (o.arrow) { o.arrow.material.color.copy(bad ? BAD : col || new THREE.Color(0x8a9096)); o.arrow.material.emissive.copy(bad ? BAD : col || new THREE.Color(0)); o.arrow.material.emissiveIntensity = col || bad ? 1.6 : 0; }
      }
      // labels
      let l1 = '', l2 = '', lc = '#98a0a6';
      if (CONV[t.k]) { l1 = ABBR[t.k]; l2 = st ? fmt(st).replace(' ', '') : CONV[t.k].short; lc = col ? '#' + col.getHexString() : '#98a0a6'; }
      else if (t.k === 'S') { l1 = level.source.v + 'V'; l2 = level.source.t; lc = '#' + colorOf(level.source).getHexString(); }
      else if (t.k === 'Z' || t.k === 'D') { l1 = level.need.v + 'V'; l2 = 'NEEDS ' + level.need.t; lc = '#5fd48a'; }
      const k = l1 + l2 + lc;
      if (o.label && k !== o.labelKey) { o.labelKey = k; o.label.material.map?.dispose(); o.label.material.map = label(l1, l2, lc); o.label.material.needsUpdate = true; }
    }
  }

  // ---- interaction ----
  const ray = new THREE.Raycaster(), m = new THREE.Vector2();
  const pick = e => { const r = dom.getBoundingClientRect(); m.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(m, camera);
    const h = ray.intersectObjects(tiles.map(o => o.g.children[0]), false)[0]; return h ? tiles.find(o => o.g.children[0] === h.object) : null; };
  dom.addEventListener('pointermove', e => {
    const r = dom.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * 2 - 1; mouse.y = (e.clientY - r.top) / r.height * 2 - 1;
    const o = pick(e); hover = o && !o.t.fixed ? o : null; dom.style.cursor = hover ? 'pointer' : 'default';
  });
  dom.addEventListener('pointerleave', () => { hover = null; });
  dom.addEventListener('click', e => { const o = pick(e); if (o && !o.t.fixed) { cursor = o; onTurn(o.r, o.c); } });
  // keyboard: arrows move a highlight, Enter or Space rotates
  dom.tabIndex = 0; dom.setAttribute('role', 'application'); dom.setAttribute('aria-label', 'Puzzle board. Use the arrow keys to move between tiles and Enter to rotate the tile.');
  dom.addEventListener('keydown', e => {
    const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (mv) { e.preventDefault(); let r = (cursor?.r ?? 0), c = (cursor?.c ?? -1); const find = (rr, cc) => tiles.find(o => o.r === rr && o.c === cc);
      for (let i = 0; i < 8; i++) { r += mv[0]; c += mv[1]; if (r < 0 || c < 0 || r >= dims[0] || c >= dims[1]) break; const o = find(r, c); if (o) { cursor = o; break; } }
      if (!cursor) cursor = tiles.find(o => !o.t.fixed) || null; }
    else if ((e.key === 'Enter' || e.key === ' ') && cursor) { e.preventDefault(); if (!cursor.t.fixed) onTurn(cursor.r, cursor.c); }
  });

  function frame(dt, t) {
    if (!reduced) { sx += (mouse.x - sx) * Math.min(1, dt * 3); sy += (mouse.y - sy) * Math.min(1, dt * 3); if (board) { board.rotation.y = sx * .08; board.rotation.x = sy * .04; } }
    for (const o of tiles) {
      o.rotor.rotation.y += (o.turn - o.rotor.rotation.y) * Math.min(1, dt * (reduced ? 60 : 14));
      const hl = (o === hover ? .35 : 0) + (o === cursor && document.activeElement === dom ? .5 : 0);
      o.sm.emissiveIntensity += (hl - o.sm.emissiveIntensity) * Math.min(1, dt * 12);
    }
    winLight.intensity += ((win ? 40 + Math.sin(t * 3) * 8 : 0) - winLight.intensity) * Math.min(1, dt * 4);
  }

  ready = true; fit();
  return { setGame, dispose() { stage.dispose(); } };
}
