// Home scene: your name in vacuum tubes on a shelf, and a lever you can drag to switch the power on.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage, textTexture } from './stage.js';

// Bulb-flicker pattern: [time 0..1, brightness]. Same feel as the CSS stutter.
const PAT = [[0, 0], [.1, 1], [.18, .15], [.3, 1], [.42, .35], [.55, 1], [.7, .55], [1, 1]];
const stutter = p => { if (p <= 0) return 0; if (p >= 1) return 1; let v = 0; for (const [t, x] of PAT) if (p >= t) v = x; return v; };
const DIP = [.45, 1, .7, 1];
const OFF = .66, ON = -.66; // lever angles (radians)

export function createHome(host, { name, onToggle, reduced = false, heroUrl = 'images/hero.jpg' }) {
  let api = { setPower() {}, dispose() {} }, dead = false, stage;
  const ready = (document.fonts?.load('200 120px Jost') ?? Promise.resolve()).catch(() => {});
  ready.then(() => { if (!dead) api = init(); });
  return { setPower: on => api.setPower(on), dispose() { dead = true; api.dispose(); } };

  function init() {
    const warm = new THREE.Color(1, .78, .45), hot = new THREE.Color(1, .5, .12);
    const root = new THREE.Group();
    let power = false, powerOnAt = -99, armAngle = OFF, armVel = 0, armTarget = OFF, dragging = false, moved = 0, spark = 0;
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    const tubes = [], lights = [];
    let ready = false;

    stage = createStage(host, {
      bloom: .85, onResize: (w, h) => { if (ready) fit(w / h); },
      onFrame: (dt, t) => frame(dt, t)
    });
    const { scene, camera, dom } = stage;
    scene.fog = new THREE.FogExp2(0x0b0d0f, .018);
    scene.add(root);

    // ---- lights ----
    const hemi = new THREE.HemisphereLight(0x8899aa, 0x1a120c, .15); scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffd9a0, 0); key.position.set(3, 6, 8); scene.add(key);
    for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xff9a3c, 0, 12, 2); l.position.set(0, 1.2, 2.2); scene.add(l); lights.push(l); }

    // ---- backdrop photo (optional): images/hero.jpg ----
    const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 34), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    back.position.z = -9; scene.add(back);
    new THREE.TextureLoader().load(heroUrl, tex => { tex.colorSpace = THREE.SRGBColorSpace; back.material.map = tex; back.material.color.set(0x4a4a4a); back.material.needsUpdate = true; }, undefined, () => {});

    // ---- materials & shared geometry ----
    const brass = new THREE.MeshStandardMaterial({ color: 0xb8923c, metalness: 1, roughness: .32 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x2c3034, metalness: .85, roughness: .38 });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x15181b, metalness: .7, roughness: .5 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xcfd8e0, metalness: 0, roughness: .04, transparent: true, opacity: .2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
    const prof = [[.34, 0], [.38, .1], [.38, 1.0], [.35, 1.25], [.26, 1.42], [.12, 1.5], [0, 1.52]].map(([r, y]) => new THREE.Vector2(r, y));
    const glassGeo = new THREE.LatheGeometry(prof, 36);
    const baseGeo = new THREE.CylinderGeometry(.33, .36, .3, 24);
    const pinGeo = new THREE.CylinderGeometry(.025, .025, .2, 8);
    const wireGeo = new THREE.CylinderGeometry(.012, .012, .62, 6);
    const planeGeo = new THREE.PlaneGeometry(.66, .99);
    const haloGeo = new THREE.PlaneGeometry(2.2, 2.6);
    const haloTex = textTexture(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,200,120,1)'); gr.addColorStop(.4, 'rgba(255,130,40,.45)'); gr.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const letterTex = ch => textTexture(256, 384, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '200 300px Jost, "Helvetica Neue", Arial, sans-serif'; g.fillText(ch, w / 2, h / 2 + 12);
    });

    function makeTube(ch) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(baseGeo, brass); base.position.y = .15; g.add(base);
      for (const x of [-.14, .14]) { const p = new THREE.Mesh(pinGeo, brass); p.position.set(x, -.0, 0); g.add(p); }
      const glass = new THREE.Mesh(glassGeo, glassMat); glass.position.y = .3; glass.renderOrder = 3; g.add(glass);
      const lm = new THREE.MeshBasicMaterial({ map: letterTex(ch), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const letter = new THREE.Mesh(planeGeo, lm); letter.position.set(0, 1.08, 0); letter.renderOrder = 2; g.add(letter);
      for (const x of [-.2, .2]) { const w = new THREE.Mesh(wireGeo, steel); w.position.set(x, .62, 0); g.add(w); }
      const getter = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0xaab0b6, metalness: 1, roughness: .2 })); getter.scale.y = .4; getter.position.set(0, 1.74, 0); g.add(getter);
      const hm = new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const halo = new THREE.Mesh(haloGeo, hm); halo.position.set(0, 1.1, -.2); halo.renderOrder = 1; g.add(halo);
      const t = { g, lm, hm, k: 0, delay: Math.random() * 1.4, nextDip: 6 + Math.random() * 10, dipAt: -9 };
      tubes.push(t); return t;
    }

    // ---- name on shelves ----
    const words = name.toUpperCase().split(' ').map(w => [...w].map(makeTube));
    const shelf = new THREE.Group(); root.add(shelf);
    const rails = [];
    const P = .98;
    // ---- lever ----
    const lever = new THREE.Group(); root.add(lever);
    const plate = new THREE.Mesh(new RoundedBoxGeometry(2.7, 3.3, .22, 3, .08), panelMat); plate.position.set(0, .9, -.1); lever.add(plate);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .24, 28), brass); hub.rotation.x = Math.PI / 2; lever.add(hub);
    const arm = new THREE.Group(); lever.add(arm);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.075, .095, 1.7, 14), new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 1, roughness: .25 })); rod.position.y = .85; arm.add(rod);
    const knobMat = new THREE.MeshStandardMaterial({ color: 0xffa62b, roughness: .35, emissive: 0xff7a00, emissiveIntensity: 0 });
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.26, 24, 18), knobMat); knob.position.y = 1.85; arm.add(knob);
    const hit = [rod, knob];
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .5, 16), new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 1, roughness: .3 }));
      post.position.set(sx * 1.08, 1.34, .05); post.rotation.x = Math.PI / 2; lever.add(post);
    }
    const sparkMat = new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(.5, .8, 1) });
    const sparkMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), sparkMat); sparkMesh.position.set(1.08, 1.34, .5); lever.add(sparkMesh); sparkMat.color.setScalar(0);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3a3d40, emissive: 0xffa62b, emissiveIntensity: 0 })); lamp.position.set(0, -.55, .1); lever.add(lamp);

    // ---- layout: shelves, panel, lever, camera fit (re-run on resize) ----
    let panel;
    function fit(aspect) {
      shelf.clear(); rails.length = 0; if (panel) { root.remove(panel); panel.geometry.dispose(); }
      const wide = aspect > 1.3, rowH = 2.5;
      const rows = wide ? [words.flat()] : words;
      let maxW = 0;
      rows.forEach((row, ri) => {
        let x = 0, i = 0;
        const xs = [];
        if (wide) { words.forEach((w, wi) => { w.forEach(() => { xs.push(x); x += P; }); x += .8; }); x -= .8 + P; }
        else { row.forEach(() => { xs.push(x); x += P; }); x -= P; }
        const W = x + P; maxW = Math.max(maxW, W);
        row.forEach((t, k) => { t.g.position.set(xs[k] - x / 2, -ri * rowH, 0); shelf.add(t.g); });
        const rail = new THREE.Mesh(new RoundedBoxGeometry(W + .5, .26, .9, 2, .04), steel); rail.position.set(0, -ri * rowH - .13, 0); shelf.add(rail);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(W + .5, .05, .04), brass); strip.position.set(0, -ri * rowH - .1, .46); shelf.add(strip);
      });
      const blockH = rows.length * rowH;
      panel = new THREE.Mesh(new RoundedBoxGeometry(maxW + 1.2, blockH + .2, .2, 3, .1), panelMat);
      panel.position.set(0, -(rows.length - 1) * rowH / 2 + .85, -.65); root.add(panel);
      shelf.position.set(0, 0, 0);
      // lever beside (wide) or below (narrow)
      if (wide) { lever.position.set(maxW / 2 + 2.6, -(rows.length - 1) * rowH / 2 - .2, 0); }
      else { lever.position.set(0, -(rows.length - 1) * rowH - 4.6, 0); }
      root.position.set(0, 0, 0);
      const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      root.position.sub(c);
      const tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const d = Math.max((size.y / 2 + .6) / tf, (size.x / 2 + .6) / (tf * aspect));
      camera.position.set(0, d * .1, d + 1); camera.lookAt(0, 0, 0);
      for (const l of lights) l.position.set(0, 1.5, d * .35);
      key.position.set(2, d * .5, d);
      back.position.z = -9; back.scale.setScalar(Math.max(1, d / 14));
    }

    // ---- interaction ----
    const ray = new THREE.Raycaster(), m = new THREE.Vector2(), v = new THREE.Vector3();
    const setM = e => { const r = dom.getBoundingClientRect(); m.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(m, camera); };
    const onHit = e => { setM(e); return ray.intersectObjects(hit, false).length > 0; };
    let lastX = 0, lastY = 0;
    dom.addEventListener('pointerdown', e => { if (!onHit(e)) return; dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; dom.setPointerCapture(e.pointerId); });
    dom.addEventListener('pointermove', e => {
      const r = dom.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width * 2 - 1; mouse.y = (e.clientY - r.top) / r.height * 2 - 1;
      if (!dragging) { dom.style.cursor = onHit(e) ? 'grab' : 'default'; return; }
      dom.style.cursor = 'grabbing'; moved += Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY); lastX = e.clientX; lastY = e.clientY;
      arm.getWorldPosition(v); v.project(camera);
      const px = r.left + (v.x + 1) / 2 * r.width, py = r.top + (1 - v.y) / 2 * r.height;
      armAngle = THREE.MathUtils.clamp(-Math.atan2(e.clientX - px, -(e.clientY - py)), ON, OFF); armVel = 0;
    });
    const release = () => { if (!dragging) return; dragging = false; flip(moved > 6 ? armAngle < 0 : !power); };
    dom.addEventListener('pointerup', release); dom.addEventListener('pointercancel', release);
    function flip(on) { setPower(on); onToggle?.(on); }

    function setPower(on) {
      if (on === power && !dragging) { armTarget = on ? ON : OFF; return; }
      power = on; armTarget = on ? ON : OFF;
      if (on) { powerOnAt = stage.time; spark = 1; }
    }

    // ---- per-frame ----
    function frame(dt, t) {
      // gentle parallax
      if (!reduced) { mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3); root.rotation.y = mouse.sx * .12; root.rotation.x = mouse.sy * .06; }
      // lever spring
      if (!dragging) { armVel += ((armTarget - armAngle) * 90 - armVel * 11) * dt; armAngle += armVel * dt; }
      arm.rotation.z = armAngle; hub.rotation.y = armAngle * 3;
      // room + tubes
      const e = t - powerOnAt;
      const room = power ? (reduced ? 1 : stutter(e / 1.5)) : 0;
      hemi.intensity = .15 + .55 * room; key.intensity = 1.6 * room; stage.scene.environmentIntensity = .25 + .35 * room;
      let sum = 0;
      for (const tb of tubes) {
        let v;
        if (power) {
          const el = e - tb.delay;
          v = reduced ? 1 : stutter(el / 1.1);
          if (!reduced && el > 1.2 && t > tb.nextDip && tb.dipAt < 0) { tb.dipAt = t; tb.nextDip = t + 6 + Math.random() * 10; }
          if (tb.dipAt >= 0) { const i = Math.floor((t - tb.dipAt) / .075); if (i < 4) v = DIP[i]; else tb.dipAt = -9; }
        } else v = 0;
        tb.k = power ? v : tb.k * Math.exp(-dt * 9);
        tb.lm.color.copy(warm).multiplyScalar(.1 + 2.7 * tb.k);
        tb.hm.color.copy(hot).multiplyScalar(.85 * tb.k);
        sum += tb.k;
      }
      const avg = sum / Math.max(1, tubes.length);
      lights.forEach((l, i) => { l.intensity = 28 * avg; l.position.x = (i - 1) * 3; });
      // lever lamp, knob and spark
      knobMat.emissiveIntensity += ((power ? .9 : 0) - knobMat.emissiveIntensity) * Math.min(1, dt * 6);
      lamp.material.emissiveIntensity = power ? 2.5 * Math.max(room, .3) : 0;
      spark = Math.max(0, spark - dt * 2.2); sparkMat.color.setRGB(.5, .8, 1).multiplyScalar(spark * spark * 2.5);
    }

    ready = true; fit(host.clientWidth / Math.max(1, host.clientHeight));
    return { setPower, dispose() { stage.dispose(); } };
  }
}
