// The painted power island behind every page: a cracked-egg lab whose flame feeds the whole grid. One scene, with a camera spot for each page (see SPOTS).
import * as THREE from 'three';
import { createStage } from './stage.js';
import { NOISE, createLight, paint, inkMat, inkGeo, S, Kit, canvasTexture, haloTexture } from './paint.js';

// Where the camera stands (p) and looks (t) on each page. `tall` is used on phones.
export const SPOTS = {
  home:     { p: [0, 4.6, 25], t: [0, 5.6, 0], tall: { p: [5.6, 6.2, 33], t: [5.6, 9.4, 0] } },
  projects: { p: [-3, 9.5, 3], t: [3, 10.5, -24], tall: { p: [2, 10, 3], t: [8, 13, -24] } },
  game:     { p: [1.5, 14, -3], t: [3.5, 16.5, -24], tall: { p: [5, 14, 0], t: [9, 16.5, -24] } },
  contact:  { p: [-25, 3.1, 20], t: [-25.3, 2.7, 8], tall: { p: [-20.9, 5, 25], t: [-20.9, .2, 8] } }
};

// Sky colours from horizon to top: power off (violet dusk) and power on (golden hour)
const DUSK = [0xff7fa0, 0xb04fb4, 0x5b3fae, 0x2a2f86], GOLD = [0xffdf86, 0xff9a5a, 0xe8608f, 0x2f9fb8];

function rng(a) { return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const C = { stone: 0xe9cfa4, rose: 0xd98a86, teal: 0x1fa79a, deep: 0x17616f, gold: 0xf2b134, brick: 0xb5483f, plum: 0x6c4699, iron: 0x4d5585, copper: 0xd9793d, win: 0xffd765, cyan: 0x63e8ff, shell: 0xfff2dc, mint: 0x7fd8c4, pink: 0xf58fa8, lemon: 0xffd166, sky: 0x7fb4ea, ceramic: 0xa8482f, wood: 0x9a5a35, woodD: 0x6e3c33, cream: 0xfff0cf, red: 0xe2402f };

export function createWorld(host, { reduced = false, route = 'home', power = false } = {}) {
  let cam = null, cur = route, aspect = 1;
  const stage = createStage(host, { fov: 38, background: 0x5b3fae, onResize: (w, h) => { aspect = w / h; if (cam) place(reduced); }, onFrame: (dt, t) => frame(dt, t) });
  const { scene, camera } = stage, light = createLight(), rand = rng(11);
  light.uFogR.value.set(30, 105);
  const uP = { value: power ? 1 : 0 }, uT = { value: 0 }, haloTex = haloTexture(), halos = [], spin = [];
  const uF = { value: power ? 1 : 0 }; // the flame; lights first, then the grid (uP) follows
  light.uPower = uP;
  const cols = a => a.map(c => new THREE.Color(c));

  // ---------- sky ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uP, uT, uA: { value: cols(DUSK) }, uB: { value: cols(GOLD) } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); }',
    fragmentShader: /* glsl */`uniform float uP, uT; uniform vec3 uA[4], uB[4]; varying vec3 vD; ${NOISE}
      vec3 ramp(vec3 a, vec3 b, vec3 c, vec3 d, float h){ vec3 r = mix(a, b, smoothstep(.02, .13, h)); r = mix(r, c, smoothstep(.15, .3, h)); return mix(r, d, smoothstep(.34, .62, h)); }
      void main(){
        vec3 d = normalize(vD); float az = atan(d.x, -d.z), h = d.y;
        float st = fbm(vec3(az * 3., h * 26., 1.)) - .47; // wide horizontal brush strokes
        float hb = h + st * .13;
        vec3 c = mix(ramp(uA[0], uA[1], uA[2], uA[3], hb), ramp(uB[0], uB[1], uB[2], uB[3], hb), uP);
        // sun with painted rings
        vec2 sp = vec2(az + .1, h - mix(.1, .17, uP)); float r = length(sp) + st * .016;
        vec3 sun = mix(vec3(1., .82, .84), vec3(1., .97, .8), uP), ringC = mix(vec3(1., .5, .66), vec3(1., .78, .36), uP);
        c = mix(c, ringC, .3 * (1. - smoothstep(.3, .315, r))); c = mix(c, ringC, .42 * (1. - smoothstep(.2, .21, r))); c = mix(c, sun, 1. - smoothstep(.118, .124, r));
        // stars at dusk
        vec3 g = vec3(floor(vec2(az, h) * 70.), 3.); vec2 f = fract(vec2(az, h) * 70.) - .5;
        c += step(.965, hash(g)) * (1. - smoothstep(.06, .13, length(f))) * (1. - uP) * smoothstep(.2, .4, h) * vec3(1., .9, .8);
        // heaped clouds in three flat tones, lit from the sun side
        vec3 q = vec3(az * 3.2 + uT * .006, h * 7.5, 4.); q.x += fbm(q * 1.4) * .5;
        float cl = fbm(q), cs = fbm(q + vec3(-sp.x * .5, -.2, 0.)), m = smoothstep(.53, .545, cl - abs(h - .22) * .32);
        float s = (cl - cs) * 2.6 + .5 + st * .4;
        vec3 lo = mix(vec3(.42, .25, .62), vec3(.82, .38, .55), uP), mi = mix(vec3(.82, .4, .68), vec3(1., .66, .52), uP), hi = mix(vec3(1., .7, .76), vec3(1., .93, .74), uP);
        vec3 cc = mix(lo, mi, smoothstep(.4, .44, s)); cc = mix(cc, hi, smoothstep(.6, .64, s));
        c = mix(c, cc, m * .92 * smoothstep(-.02, .05, h));
        gl_FragColor = vec4(c, 1.); }`
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---------- sea ----------
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.ShaderMaterial({
    uniforms: { uP, uT, uShip: { value: new THREE.Vector4(0, 0, 6.2, 1.9) }, uYaw: { value: 0 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */`uniform float uP, uT, uYaw; uniform vec4 uShip; varying vec3 w; ${NOISE}
      void main(){
        vec3 e = w - cameraPosition; float dist = length(e), az = atan(e.x, -e.z), far = smoothstep(14., 110., dist);
        float a = noise(vec3(w.x * .32, w.z * 1.2, uT * .35)), b = noise(vec3(w.x * .9 + 5., w.z * 2.6, uT * .5)), k = a * .65 + b * .35;
        vec3 deep = mix(vec3(.13, .16, .44), vec3(.05, .42, .5), uP), mid = mix(vec3(.25, .28, .62), vec3(.08, .6, .62), uP), lit = mix(vec3(.72, .42, .72), vec3(.55, .87, .74), uP);
        vec3 c = mix(deep, mid, smoothstep(.43, .47, k)); c = mix(c, lit, smoothstep(.69, .71, k));
        c = mix(c, mix(vec3(.86, .42, .66), vec3(1., .74, .48), uP), far * .8);
        float path = 1. - smoothstep(.03, .2, abs(az + .1) + (k - .5) * .12); // sun glitter
        c = mix(c, mix(vec3(1., .72, .8), vec3(1., .95, .7), uP), step(.52, k) * path * smoothstep(8., 30., dist) * .9);
        // foam round the ship
        vec2 s = w.xz - uShip.xy; float cs = cos(uYaw), sn = sin(uYaw); s = vec2(cs * s.x - sn * s.y, sn * s.x + cs * s.y) / uShip.zw;
        float r = length(s) + (b - .5) * .35; float foam = (1. - smoothstep(1.06, 1.1, r)) + smoothstep(1.24, 1.27, r) * (1. - smoothstep(1.33, 1.36, r));
        c = mix(c, vec3(1., .97, .9), foam * .9);
        gl_FragColor = vec4(c, 1.); }`
  }));
  sea.rotation.x = -Math.PI / 2; scene.add(sea);

  // ---------- helpers ----------
  const inkS = inkMat(light, .045);
  function halo(parent, p, size, color, flame = false) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
    m.position.set(...p); m.scale.setScalar(size); parent.add(m); halos.push({ m, c: new THREE.Color(color), flame, ph: rand() * 9 }); return m;
  }
  const kitAdd = (k, parent, ink = .05) => { const g = k.build(light, { ink }); (parent ?? scene).add(g); return g; };
  const turning = (parent, p, size, teeth, color, speed, rx = 0, ry = 0) => {
    const o = new THREE.Group(); o.position.set(...p); o.rotation.set(rx, ry, 0); const k = new Kit();
    k.add(S.gear(teeth), color, { s: [size, size, size * .8] }); k.add(S.gear(8, .1), C.copper, { s: [size * .42, size * .42, size] });
    for (let i = 0; i < 3; i++) k.add(S.box(), color, { r: [0, 0, i * Math.PI / 3], s: [size * .5, size * .06, size * .07] });
    const g = k.build(light); o.add(g); parent.add(o); spin.push({ o: g, axis: 'z', v: speed }); return o;
  };
  const wins = (k, w, d, y, rows, n, gap = 1, col = C.win) => {
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const u = (i + .5) / n - .5, g = rand() < .8 ? 1 : 0, c = g ? col : 0x4a3c7c, ws = Math.min(.42, w / n * .5);
      k.add(S.box(), c, { p: [u * w * .86, y + r * gap, d / 2], s: [ws, gap * .52, .1], glow: g, ink: false });
      if (i < Math.ceil(n * .7)) for (const sx of [-1, 1]) k.add(S.box(), c, { p: [sx * w / 2, y + r * gap, ((i + .5) / Math.ceil(n * .7) - .5) * d * .8], s: [.1, gap * .52, ws], glow: g, ink: false });
    }
  };

  // ---------- buildings ----------
  const walls = [C.shell, C.mint, C.pink, C.lemon, C.sky, C.shell], roofs = [C.teal, C.pink, C.sky, C.lemon];
  const pick = a => a[Math.floor(rand() * a.length)];
  const ringWins = (k, w, y, n, size = .5) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; k.add(S.ball(10), C.win, { p: [Math.sin(a) * w / 2, y, Math.cos(a) * w / 2], s: [size, size, size], glow: rand() < .85 ? 1 : .01, ink: false }); } };
  function pod(k, h, w) { // capsule tower with a saucer deck and a lightning rod
    const c = pick(walls), rf = pick(roofs), y = h * .74;
    k.add(S.cyl(1, 20), c, { p: [0, h / 2, 0], s: [w * .78, h, w * .78] }); k.add(S.dome(), rf, { p: [0, h, 0], s: [w * .78, w * .95, w * .78] });
    k.add(S.ball(22), C.shell, { p: [0, y, 0], s: [w * 1.55, w * .5, w * 1.55] }); k.add(S.cyl(1, 22), C.gold, { p: [0, y, 0], s: [w * 1.58, .16, w * 1.58] }); ringWins(k, w * 1.42, y + w * .1, 12, .34);
    for (let r = 1; r < y - w * .4; r += 1.25) ringWins(k, w * .76, r, 7, .46);
    k.add(S.cyl(1, 20), C.gold, { p: [0, h, 0], s: [w * .84, .2, w * .84] }); k.add(S.cyl(.4, 6), C.iron, { p: [0, h + w * .5 + .8, 0], s: [.13, 1.8, .13] }); k.add(S.ball(8), C.red, { p: [0, h + w * .5 + 1.7, 0], s: .32, glow: 1 });
  }
  function eggPod(k, h, w) { // small egg-shaped lab on a brass collar
    const c = pick([C.shell, C.pink, C.mint, C.lemon]), H = h * 1.35;
    k.add(S.ball(24), c, { p: [0, H * .46, 0], s: [w, H, w] }); k.add(S.cyl(1.15, 20), C.iron, { p: [0, .35, 0], s: [w * .8, .9, w * .8] }); k.add(S.ring(.035, 30), C.gold, { p: [0, H * .46, 0], r: [Math.PI / 2, 0, 0], s: [w * 1.02, w * 1.02, w] });
    k.add(S.cyl(1, 18), C.gold, { p: [0, H * .62, w * .47], r: [Math.PI / 2 - .2, 0, 0], s: [w * .36, .3, w * .36] }); k.add(S.cyl(1, 18), C.win, { p: [0, H * .62, w * .5], r: [Math.PI / 2 - .2, 0, 0], s: [w * .27, .32, w * .27], glow: 1, ink: false }); ringWins(k, w * .96, H * .32, 11, .42);
  }
  const stacks = [];
  function works(k, h, w, at) { // factory: brick, chimneys, pipes
    k.add(S.box(), C.brick, { p: [0, h / 2, 0], s: [w, h, w * .8] }); k.add(S.box(), C.iron, { p: [0, h, 0], s: [w + .25, .26, w * .8 + .25] }); wins(k, w, w * .8, .9, Math.max(1, Math.floor(h / 1.5)), Math.round(w / .9), 1.4, 0xffa04a);
    for (let i = 0; i < 2; i++) { const x = (i - .5) * w * .5, hh = 2.6 + rand() * 1.6;
      k.add(S.cyl(.75, 12), C.plum, { p: [x, h + hh / 2, -w * .1], s: [.85, hh, .85] }); k.add(S.cyl(1, 12), C.copper, { p: [x, h + hh, -w * .1], s: [.9, .3, .9] }); if (at) stacks.push([at[0] + x, at[1] + h + hh + .3, at[2] - w * .1]); }
    k.add(S.cyl(1, 8), C.copper, { p: [w * .5 + .22, h * .5, .3], s: [.34, h * .9, .34] }); k.add(S.arc(.13, Math.PI / 2), C.copper, { p: [w * .5 - .28, h * .95, .3], s: [1, 1, 1] });
  }

  const coolGeo = new THREE.LatheGeometry([[.5, 0], [.43, .2], [.35, .45], [.31, .68], [.32, .85], [.36, 1], [.31, 1], [.28, .8]].map(a => new THREE.Vector2(...a)), 24);
  function cooling(k, h, w, at) { // cooling tower, the steam comes from the puffs below
    k.add(coolGeo, C.shell, { s: [w * 1.25, h * 1.5, w * 1.25] }); for (const [y, r] of [[.9, .69], [.8, .655]]) k.add(S.ring(.03, 30), C.red, { p: [0, h * 1.5 * y, 0], r: [Math.PI / 2, 0, 0], s: [w * 1.25 * r, w * 1.25 * r, w * 1.3], ink: false }); stacks.push([at[0], at[1] + h * 1.5 + .2, at[2]]);
  }
  // stacked ceramic discs, as on real high-voltage equipment
  const insulator = (k, x, y, z, h, w, n = 5, col = C.ceramic) => { k.add(S.cyl(1, 8), C.iron, { p: [x, y + h / 2, z], s: [w * .35, h, w * .35], ink: false }); for (let i = 0; i < n; i++) k.add(S.cyl(.6, 14), col, { p: [x, y + h * (i + .5) / n, z], s: [w * (1 - i * .05), h / n * .6, w * (1 - i * .05)] }); k.add(S.ball(10), C.gold, { p: [x, y + h + w * .15, z], s: w * .55 }); };

  // ---------- the city on its rock ----------
  const city = new Kit();
  const rock = (x, y, z, s, c = 0x7a5a93) => city.add(S.rock(), c, { p: [x, y, z], r: [rand() * 3, rand() * 3, rand()], s });
  for (let i = 0; i < 20; i++) rock(-7 + i * 1.9 + rand(), -.3, -14 - rand() * 2 + Math.abs(i - 10) * -.3, [4.4, 3 + rand() * 2.4, 4], i % 3 ? 0x7a5a93 : 0x4f5f99);
  const lay = [ // [kind, x, ground height, z, height, width]
    ['w', -5, 1, -17, 3, 3.4], ['p', -1.4, 1.2, -18, 5.6, 2.3], ['e', 2.4, 1.4, -17, 3.2, 3.6], ['c', 6.4, 1.3, -17, 2.9, 3.6], ['e', 10.4, 1.4, -17, 2.6, 3.2], ['w', 14.6, 1.5, -17.5, 3, 4], ['c', 19.2, 1.3, -17, 3.2, 4], ['p', 23.4, 1.2, -18, 7, 2.5], ['e', 27.4, 1, -18, 3.2, 4],
    ['p', .2, 4.2, -25, 8, 2.6], ['p', 16.6, 5, -25, 10.5, 3], ['e', 21, 5, -26, 7, 5], ['p', 25.4, 4.6, -26, 9, 2.8], ['e', -4.2, 3.6, -26, 5, 4], ['c', 29.4, 4, -26, 4.4, 4.6]
  ];
  city.add(S.box(), 0xb9b4d6, { p: [11, 2, -26], s: [40, 5, 10] }); city.add(S.box(), C.gold, { p: [11, 4.55, -20.9], s: [40.2, .26, .3] });
  for (let i = 0; i < 13; i++) { city.add(S.box(), C.cream, { p: [-7.5 + i * 3.1, 2.6, -20.95], s: [.5, 3.8, .4], ink: false }); city.add(S.cyl(1, 12), 0x3c2f70, { p: [-6 + i * 3.1, 2.4, -20.95], r: [Math.PI / 2, 0, 0], s: [1.7, .12, 2.6], ink: false }); }
  for (const [t, x, y, z, h, w] of lay) city.at([x, y, z], [0, (rand() - .5) * .3, 0], 1, () => ({ p: pod, e: eggPod, c: cooling, w: works })[t](city, h, w, [x, y, z]));
  // the great egg stands here: plinth, pipes and a bank of insulators
  const EGG = [9.2, 12.4, -24];
  city.at([EGG[0], 4, EGG[2]], [0, 0, 0], 1, () => {
    city.add(S.cyl(.72, 12), C.iron, { p: [0, 1.9, 0], s: [8, 3.8, 8] }); for (const [y, w] of [[3.8, 6.4], [.6, 8.2]]) city.add(S.cyl(1, 24), C.gold, { p: [0, y, 0], s: [w, .36, w] });
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; city.add(S.cyl(1, 8), C.copper, { p: [Math.sin(a) * 3.5, 2.8, Math.cos(a) * 3.5], r: [Math.cos(a) * -.2, 0, Math.sin(a) * .2], s: [.42, 5, .42] }); }
    for (const s of [-1, 1]) insulator(city, s * 4.6, 1.4, 2.6, 3.4, 1.1, 6);
  });
  // banks of cloud round the upper lab
  const cloudGeo = new THREE.IcosahedronGeometry(.5, 2);
  for (let i = 0; i < 34; i++) { const a = i / 33, s = 1.7 + rand() * 1.9; city.add(cloudGeo, 0xffeef2, { p: [-9 + a * 41 + rand(), 4.7 + rand() * .9 - s * .15, -20.6 + rand() * 1.2], s: [s * 1.5, s * .85, s], ink: false, grad: .22 }); }
  // far shores
  for (const [x0, n, z] of [[-62, 9, -62], [30, 12, -58], [-30, 6, -88]]) for (let i = 0; i < n; i++) {
    const x = x0 + i * 3.6, h = 3 + rand() * 8, w = 2.4 + rand() * 1.6; city.add(S.cyl(1, 12), C.plum, { p: [x, h / 2, z], s: [w, h, 3], ink: false }); city.add(S.dome(), C.sky, { p: [x, h, z], s: [w, w * 1.3, 3], ink: false });
    for (let r = 1; r < h - 1; r += 1.5) city.add(S.box(), C.win, { p: [x + (rand() - .5) * w * .6, r, z + 1.55], s: [.4, .6, .1], glow: 1, ink: false }); }
  // transmission line marching out to sea
  const PYL = [[-9.5, -15], [-20, -19], [-32, -25], [-47, -33]], ARMS = [[8.4, 2.5], [10.2, 1.9]], pylonAt = ([x, z]) => city.at([x, .5, z], [0, .5, 0], 1, () => {
    const bar = (a, b, w = .17, c = C.iron) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); city.add(S.box(), c, { p: A.clone().add(B).multiplyScalar(.5).toArray(), r: [e.x, e.y, e.z], s: [w, d.length(), w], grad: .1 }); };
    const W = y => 1.35 - y * .1, L4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of L4) bar([a * W(0), 0, b * W(0)], [a * W(11.4), 11.4, b * W(11.4)], .22);
    for (let y = 0; y < 11; y += 2.75) for (let i = 0; i < 4; i++) { const [a, b] = L4[i], [c, d] = L4[(i + 1) % 4], u = W(y), v = W(y + 2.75); bar([a * u, y, b * u], [c * v, y + 2.75, d * v], .11); bar([a * v, y + 2.75, b * v], [c * v, y + 2.75, d * v], .12); }
    for (const [y, r] of ARMS) { bar([-r, y, 0], [r, y, 0], .2); for (const s of [-1, 1]) { bar([s * r, y, 0], [0, y + 1, 0], .12); insulator(city, s * r, y - 1, 0, .9, .44, 3, C.mint); } }
    city.add(S.ball(8), C.red, { p: [0, 11.8, 0], s: .5, glow: 1 });
  });
  for (const q of PYL) { pylonAt(q); city.add(S.rock(), 0x7a5a93, { p: [q[0], 0, q[1]], r: [1, rand() * 3, .4], s: [5, 1.8, 4.4] }); }
  // offshore wind farm
  const TURB = [[-15, -48, 13], [-27, -60, 15], [-43, -58, 14], [-4, -66, 14]]; for (const [x, z, h] of TURB) { city.add(S.cyl(.55, 10), C.shell, { p: [x, h / 2, z], s: [.9, h, .9] }); city.add(S.cyl(1, 12), C.lemon, { p: [x, .4, z], s: [1.6, 1.6, 1.6] }); city.add(S.ball(12), C.shell, { p: [x, h, z - .2], s: [1.1, 1.1, 2] }); }
  kitAdd(city, scene, .06);
  for (const [x, z, h] of TURB) { const o = new THREE.Group(), k = new Kit(); for (let i = 0; i < 3; i++) k.at([0, 0, 0], [0, 0, i * Math.PI * 2 / 3], 1, () => k.add(S.cone(6), C.shell, { p: [0, 2.9, 0], s: [.75, 5.6, .24], grad: .1 })); k.add(S.ball(10), C.red, { s: .8 }); o.add(k.build(light)); o.position.set(x, h, z + 1); o.rotation.z = rand() * 2; scene.add(o); spin.push({ o, axis: 'z', v: -.8 - rand() * .3 }); }
  turning(scene, [6.6, 4, -15.3], 3.2, 14, C.gold, .3); turning(scene, [8.9, 2.9, -15.2], 2, 10, C.copper, -.43); turning(scene, [19.4, 3.6, -15.2], 3, 14, C.gold, -.26); 

  // the egg: a cracked shell whose cap lifts when the flame is lit
  const egg = new THREE.Group(); egg.position.set(...EGG); scene.add(egg);
  const crack = i => [0, .62, .12, .78, -.1, .5, .2, .9][i % 8] * .16;
  const shellGeo = (a, b, edge) => { const g = new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, a, b), q = g.attributes.position; for (let i = 0; i <= 32; i++) { const k = edge * 33 + i; q.setY(k, q.getY(k) + crack(i % 32)); } g.computeVertexNormals(); return g; };
  const SH = [4.5, 5.8, 4.5], base = new Kit(); base.add(shellGeo(Math.PI * .44, Math.PI * .56, 0), C.shell, { s: SH, grad: .25 });
  for (const y of [-.62, -.34]) { const r = Math.sqrt(1 - y * y) * 9.06; base.add(S.ring(.02, 40), y < -.5 ? C.teal : C.gold, { p: [0, y * 5.8, 0], r: [Math.PI / 2, 0, 0], s: [r, r, 5] }); }
  for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; base.add(S.ball(12), C.win, { p: [Math.sin(a) * 4.42, -.95, Math.cos(a) * 4.42], s: .8, glow: 1 }); }
  base.add(S.cyl(.8, 20), C.copper, { p: [0, .1, 0], s: [4, 1.2, 4] }); egg.add(base.build(light, { ink: .07 }));
  const cap = new THREE.Group(); { const k = new Kit(); k.add(shellGeo(0, Math.PI * .44, 14), C.shell, { s: SH, grad: .12 }); k.add(S.cyl(.5, 10), C.gold, { p: [0, 5.9, 0], s: [1, .8, 1] }); k.add(S.ring(.025, 36), C.teal, { p: [0, 4, 0], r: [Math.PI / 2, 0, 0], s: [6.6, 6.6, 5] }); cap.add(k.build(light, { ink: .07 })); } egg.add(cap);
  halo(egg, [0, 4.6, -5], 26, 0xc8401a, true);
  // the flame itself: one painted card that always faces the camera
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(9, 8.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uF, uT },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`uniform float uF, uT; varying vec2 v; ${NOISE}
      float body(float x, float y, float w){ return y > 1. ? -1. : w * 1.5 * pow(max(y, 0.) + .03, .28) * pow(1. - y, 1.05) - abs(x); }
      void main(){
        if (uF < .02) discard;
        float y = v.y / (.25 + .75 * uF), x = (v.x - .5) * 2.; if (y > 1.) discard;
        x += (fbm(vec3(y * 2.1 - uT * 1.1, 1., uT * .25)) - .47) * .95 * y * y; // the tip sways, the root stays put
        float lick = (fbm(vec3(x * 3.4, y * 3. - uT * 2.3, 5.)) - .47) * .5 * (.15 + y);
        float d = body(x, y, .6) + lick; // one tall tongue with two shorter ones beside it
        d = max(d, body(x + .34 - y * .12, y / (.6 + .1 * sin(uT * 2.1)), .36) + lick * .8); d = max(d, body(x - .36 + y * .14, y / (.52 + .1 * sin(uT * 1.7 + 2.)), .34) + lick * .8);
        d -= smoothstep(.82, 1., y) * .3; if (d < 0.) discard;
        float core = d - y * .2;
        vec3 c = vec3(.5, .07, .2); c = mix(c, vec3(.93, .2, .13), step(.03, d)); c = mix(c, vec3(1., .47, .1), step(.13, core + .02)); c = mix(c, vec3(1., .77, .2), step(.25, core + .01)); c = mix(c, vec3(1., .97, .8), step(.37, core));
        gl_FragColor = vec4(c, 1.); }` }));
  flame.position.set(0, 4.6, 0); flame.renderOrder = 2; egg.add(flame);

  // live cables: pulses of power race along them from the egg outwards
  const wireMat = new THREE.ShaderMaterial({ uniforms: { uP, uT, uN: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uP, uT; varying vec2 v; void main(){ float k = fract(v.x * 2. - uT * .9); vec3 hot = mix(vec3(1., .62, .15), vec3(1., .98, .8), smoothstep(.7, .95, k)); gl_FragColor = vec4(mix(vec3(.16, .1, .3), hot, uP * (.65 + .35 * smoothstep(.45, .6, k))), 1.); }' });
  const wire = (a, b, sag = 1.6, r = .075) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), M = A.clone().add(B).multiplyScalar(.5); M.y -= sag * 2; scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, M, B), 26, r, 5), wireMat)); };
  const arm = ([x, z], y, r) => [x + Math.cos(.5) * r, y - .6, z - Math.sin(.5) * r];
  for (const [y, r] of ARMS) for (const s of [-1, 1]) { wire([EGG[0] + (s < 0 ? -4.6 : -3.4), 9.4, -21.4], arm(PYL[0], y, s * r), 1.3); for (let i = 0; i < 3; i++) wire(arm(PYL[i], y, s * r), arm(PYL[i + 1], y, s * r)); }

  // ---------- the ship ----------
  const ship = new THREE.Group(), SHIP = { x: 6.7, z: 4, yaw: .3, s: .86 }; ship.position.set(SHIP.x, 0, SHIP.z); ship.rotation.y = SHIP.yaw; ship.scale.setScalar(SHIP.s); scene.add(ship);
  sea.material.uniforms.uShip.value.set(SHIP.x, SHIP.z, 5.4, 1.75); sea.material.uniforms.uYaw.value = SHIP.yaw;
  const L = 11.5, topY = u => 1.5 + 1.9 * Math.pow(Math.abs(u - .46) * 1.9, 2.2), half = u => 1.75 * Math.pow(Math.sin(Math.PI * Math.min(1, .07 + u * .8)), .62);
  function hull() {
    const nu = 26, nv = 9, pos = [], col = [], idx = [], c = new THREE.Color(), id = (s, i, j) => s * (nu + 1) * (nv + 1) + i * (nv + 1) + j;
    for (let s = 0; s < 2; s++) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, y = -.9 + v * (topY(u) + .9), rake = (1 - u) * -(v * 1.1) + u * v * .5;
      pos.push((u - .5) * L * .9 + rake, y, (s ? -1 : 1) * half(u) * Math.pow(v, .42)); c.set(v > .93 ? C.gold : v > .68 ? 0x1c8f93 : v > .6 ? C.cream : C.brick); col.push(c.r, c.g, c.b); }
    for (let s = 0; s < 2; s++) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = id(s, i, j), b = id(s, i + 1, j), d = id(s, i, j + 1), e = id(s, i + 1, j + 1); s ? idx.push(a, d, b, b, d, e) : idx.push(a, b, d, b, e, d); }
    for (const i of [0, nu]) for (let j = 0; j < nv; j++) { const a = id(0, i, j), b = id(1, i, j), d = id(0, i, j + 1), e = id(1, i, j + 1); i ? idx.push(a, b, d, b, e, d) : idx.push(a, d, b, b, d, e); } // bow and stern
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const sk = new Kit(); sk.add(hull(), null, { grad: .35 });
  for (let i = 0; i < 12; i++) { const u = .05 + i * .075; sk.add(S.box(), i % 2 ? C.wood : 0xb06e40, { p: [(u - .47) * L * .92, 1.18 + Math.max(0, topY(u) - 1.9) * .8, 0], s: [L * .078, .12, half(u) * 1.85], ink: false }); }
  for (let i = 0; i < 6; i++) { const u = .2 + i * .105, x = (u - .5) * L * .93, z = half(u) * .93; for (const s of [-1, 1]) { sk.add(S.cyl(1, 14), C.gold, { p: [x, .78, s * z], r: [Math.PI / 2, 0, 0], s: [.5, .2, .5] }); sk.add(S.cyl(1, 14), C.win, { p: [x, .78, s * (z + .06)], r: [Math.PI / 2, 0, 0], s: [.32, .16, .32], glow: 1, ink: false }); } }
  // stern cabin
  sk.at([4.1, 1.5, 0], [0, 0, 0], 1, () => { sk.add(S.box(), C.cream, { p: [0, .9, 0], s: [2.3, 1.9, 2.5] }); wins(sk, 2.3, 2.5, .95, 1, 3, 1.3); sk.add(S.box(), C.red, { p: [0, 1.95, 0], s: [2.8, .22, 2.9] }); sk.add(S.box(), C.wood, { p: [0, 2.5, -.2], s: [1.5, 1, 1.6] }); sk.add(S.dome(), C.teal, { p: [0, 3, -.2], s: [1.7, 1.3, 1.8] }); sk.add(S.ball(8), C.gold, { p: [0, 3.72, -.2], s: .3 }); });
  // high-voltage stack, cable drum, pipes, masts
  sk.add(S.cyl(.9, 16), C.iron, { p: [1.9, 1.7, 0], s: [1.5, 1, 1.5] }); insulator(sk, 1.9, 2.1, 0, 2.5, 1.15, 6, C.red); sk.add(S.arc(.1, Math.PI), C.copper, { p: [2.7, 1.9, .5], s: [1.1, 1.5, 1.1] });
  sk.at([-1.9, 2.1, .75], [0, .2, 0], 1, () => { sk.add(S.cyl(1, 18), C.ceramic, { r: [Math.PI / 2, 0, 0], s: [1.15, .8, 1.15] }); for (const z of [-.45, .45]) sk.add(S.gear(14, .08), C.lemon, { p: [0, 0, z], s: [1.7, 1.7, .9] }); for (const r of [.7, .95, 1.1]) sk.add(S.ring(.02, 20), C.copper, { p: [0, 0, .53], s: r, ink: false }); });
  sk.add(S.cyl(.6, 10), C.wood, { p: [-.4, 5.6, 0], s: [.36, 9, .36] }); sk.add(S.cyl(.6, 10), C.wood, { p: [-3.3, 4.6, 0], s: [.3, 6.4, .3] });
  sk.add(S.cyl(.8, 12), C.gold, { p: [-.4, 8.75, 0], s: [1, .65, 1] }); // crow's nest
  sk.add(S.cyl(.5, 8), C.wood, { p: [-6.4, 3.9, 0], r: [0, 0, 1.15], s: [.26, 3.2, .26] });
  const YAW = -.95, sail = (w, h, bulge) => { const g = new THREE.BoxGeometry(w, h, .07, 10, 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w * 2, b = p.getY(i) / h * 2; p.setZ(i, p.getZ(i) + bulge * (1 - a * a * .8) * (1 - b * b * .7)); p.setX(i, p.getX(i) * (1 - b * .1)); } g.computeVertexNormals(); return g; };
  const stripe = (g, w, a, b) => { const n = g.attributes.position.count, col = [], c = new THREE.Color(); for (let i = 0; i < n; i++) { c.set(Math.round((g.attributes.uv.getX(i)) * 10) % 4 < 2 ? a : b); col.push(c.r, c.g, c.b); } g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); return g; };
  const sails = [[-.4, 6, 4.6, 3.7, .75, 0], [-3.3, 5.1, 3.3, 2.7, .55, 1]];
  for (const [x, y, w, h, b, st] of sails) sk.at([x, y, 0], [0, YAW + Math.PI / 2 - .25, 0], 1, () => {
    const g = sail(w, h, b); sk.add(st ? stripe(g, w, C.red, C.cream) : g, st ? null : C.cream, { p: [0, 0, .15], grad: .18 });
    sk.add(S.cyl(1, 8), C.woodD, { p: [0, h / 2 + .05, .1], r: [0, 0, Math.PI / 2], s: [.2, w * .98, .2] }); sk.add(S.cyl(1, 8), C.woodD, { p: [0, -h / 2 - .05, .1], r: [0, 0, Math.PI / 2], s: [.2, w * 1.12, .2] });
  });
  const rope = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); sk.add(S.cyl(1, 5), 0x3a2357, { p: A.add(B).multiplyScalar(.5).toArray(), r: [e.x, e.y, e.z], s: [.05, d.length(), .05], ink: false }); };
  rope([-7.7, 4.5, 0], [-3.3, 7.6, 0]); rope([-3.3, 7.6, 0], [-.4, 9.6, 0]); rope([-.4, 9.6, 0], [5.2, 2.9, 1]); rope([-.4, 9.6, 0], [5.2, 2.9, -1]); rope([-.4, 8.3, 0], [.9, 1.6, 1.5]); rope([-3.3, 7, 0], [-2.2, 1.8, 1.5]);
  // generator rotor on the bow
  sk.at([-6.55, 3.35, 0], [0, -Math.PI / 2 + .5, 0], 1, () => { sk.add(S.gear(12, .01), C.gold, { s: [2.2, 2.2, 2] }); sk.add(S.cyl(1, 20), C.iron, { p: [0, 0, .22], r: [Math.PI / 2, 0, 0], s: [1.4, .2, 1.4] }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; sk.add(S.cyl(1, 10), C.copper, { p: [Math.cos(a) * .44, Math.sin(a) * .44, .34], r: [Math.PI / 2, 0, 0], s: [.32, .2, .32] }); } sk.add(S.ball(12), C.lemon, { p: [0, 0, .36], s: .42, glow: 1 }); });
  // someone left a hat on the crow's nest
  sk.at([-.72, 9.12, .42], [.12, 0, .2], .62, () => { sk.add(S.cyl(1, 18), 0xf7c04a, { s: [1.25, .07, 1.25] }); sk.add(S.cyl(.96, 16), C.red, { p: [0, .09, 0], s: [.7, .14, .7] }); sk.add(S.dome(), 0xf7c04a, { p: [0, .15, 0], s: [.67, .66, .67] }); });
  kitAdd(sk, ship, .05);
  const wheel = new THREE.Group(); wheel.position.set(1.4, .75, 1.95); { const k = new Kit(); k.add(S.ring(.05, 26), C.gold, { s: 2.5 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.add(S.box(), C.red, { p: [Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0], r: [0, 0, a], s: [.5, .12, .7] }); k.add(S.box(), C.copper, { p: [Math.cos(a) * .6, Math.sin(a) * .6, 0], r: [0, 0, a], s: [1.1, .1, .1], ink: false }); } k.add(S.ball(10), C.gold, { s: .55 }); wheel.add(k.build(light)); } ship.add(wheel); spin.push({ o: wheel, axis: 'z', v: 1.1 });
  halo(ship, [4.1, 2.6, 1.6], 4, 0xffa23c); halo(ship, [-5.9, 2.2, .6], 2.4, 0xffa23c);

  // sail and flag emblem: a lightning bolt inside a gear
  const emblem = bg => canvasTexture(512, 400, (g, w, h) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.translate(w / 2, h / 2); g.lineJoin = 'round'; g.strokeStyle = '#1a0f33';
    const shape = (fill, lw, f) => { g.beginPath(); f(); g.lineWidth = lw; g.stroke(); g.fillStyle = fill; g.fill(); };
    shape('#17a598', 18, () => { for (let i = 0; i < 12; i++) for (const [a, r] of [[-.3, 142], [-.18, 172], [.18, 172], [.3, 142]]) g.lineTo(Math.cos((i + a) * Math.PI / 6) * r, Math.sin((i + a) * Math.PI / 6) * r); g.closePath(); });
    shape('#2a1a52', 12, () => g.arc(0, 0, 112, 0, 7)); shape('#ffc83d', 16, () => { [[26, -128], [-62, 18], [-8, 18], [-30, 128], [64, -30], [8, -30]].forEach(p => g.lineTo(...p)); g.closePath(); });
  });
  { const [x, y, w, h, b] = sails[0], g = new THREE.PlaneGeometry(w * .78, w * .61, 10, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w * 2, q = p.getY(i) / h * 2; p.setZ(i, b * (1 - a * a * .8) * (1 - q * q * .7) + .08); }
    const e = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: emblem(), transparent: true, side: THREE.DoubleSide })), o = new THREE.Group(); o.position.set(x, y, 0); o.rotation.y = YAW + Math.PI / 2 - .25; e.position.z = .15; o.add(e); ship.add(o); }
  const flagGeo = new THREE.PlaneGeometry(2, 1.5, 12, 4); flagGeo.translate(1, 0, 0);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ map: emblem('#2a1a52'), side: THREE.DoubleSide })); flag.position.set(-.35, 10.4, 0); ship.add(flag); { const k = new Kit(); k.add(S.cyl(1, 6), C.woodD, { p: [-.4, 10.4, 0], s: [.14, 1.9, .14] }); kitAdd(k, ship, .03); }

  // ---------- airship ----------
  const air = new THREE.Group(); air.scale.setScalar(1.25); scene.add(air);
  { const k = new Kit(); k.add(S.ball(24), 0xf0684f, { s: [8, 3.1, 3.1], grad: .4 }); for (const x of [-2.4, -.8, .8, 2.4]) { const r = Math.sqrt(1 - (x / 4) ** 2) * 3.16; k.add(S.ring(.02, 30), C.gold, { p: [x, 0, 0], r: [0, Math.PI / 2, 0], s: [r, r, 4], ink: false }); }
    for (const [ry, rx] of [[0, 0], [0, Math.PI / 2], [0, Math.PI], [0, -Math.PI / 2]]) k.at([3.5, 0, 0], [rx, ry, 0], 1, () => k.add(S.box(), C.teal, { p: [.3, 1.1, 0], r: [0, 0, -.35], s: [1.3, 1.5, .12] }));
    k.add(S.box(), C.wood, { p: [-.2, -2.3, 0], s: [3, .8, 1.1] }); k.add(S.box(), C.gold, { p: [-.2, -1.9, 0], s: [3.2, .14, 1.3] }); wins(k, 2.6, 1.1, -2.25, 1, 4, .7); for (const x of [-1.3, .9]) k.add(S.cyl(1, 6), C.gold, { p: [x, -1.6, 0], s: [.1, .8, .1], ink: false }); k.add(S.cone(12), C.gold, { p: [-4.05, 0, 0], r: [0, 0, Math.PI / 2], s: [.8, .6, .8] }); kitAdd(k, air, .05); }
  const prop = new THREE.Group(); prop.position.set(1.5, -2.3, 0); { const k = new Kit(); for (let i = 0; i < 3; i++) k.at([.1, 0, 0], [i * Math.PI * 2 / 3, 0, 0], 1, () => k.add(S.box(), C.cream, { p: [0, .5, 0], s: [.08, .9, .26] })); prop.add(k.build(light)); } air.add(prop); spin.push({ o: prop, axis: 'x', v: 7 });

  // ---------- the dock with its snail phone (contact page) ----------
  const dk = new Kit();
  dk.at([-25, 0, 8], [0, 0, 0], 1, () => {
    for (let i = 0; i < 13; i++) dk.add(S.box(), i % 2 ? C.wood : 0xb06e40, { p: [-7.5 + i * 1.25, .9 + rand() * .05, 0], s: [1.18, .26, 7] }); for (const x of [-7, -2.4, 2.4, 7]) for (const z of [-3, 3.1]) dk.add(S.cyl(1, 10), C.woodD, { p: [x, .6, z], s: [.5, 2.2, .5] });
    dk.at([5.9, 1.05, -.4], [0, .3, 0], 1, () => { dk.add(S.box(), 0xc98046, { p: [0, .7, 0], s: [1.6, 1.4, 1.5] }); for (const y of [.12, 1.28]) dk.add(S.box(), C.gold, { p: [0, y, 0], s: [1.7, .16, 1.6], ink: false });
      dk.at([0, 1.42, .1], [0, -.5, 0], .4, () => { // a small snail, napping on the crate
        dk.add(S.ball(18), 0xffc98f, { p: [.1, .28, 0], s: [3.2, .62, 1.3] }); dk.add(S.ball(14), 0xffc98f, { p: [-1.25, .7, 0], s: [.95, 1.3, .95] }); dk.add(S.ball(20), 0xe2506b, { p: [.5, 1.3, 0], s: [2.2, 2.1, 1.45] }); for (const r of [1.3, .7]) dk.add(S.ring(.09, 22), C.cream, { p: [.5, 1.3, .64], s: [r, r, .9], ink: false });
        for (const z of [-.26, .26]) { dk.add(S.cyl(1, 8), 0xffc98f, { p: [-1.4, 1.5, z], s: [.18, .9, .18] }); dk.add(S.ball(12), 0xffdcb0, { p: [-1.42, 2, z * 1.2], s: .54 }); dk.add(S.box(), 0x3a2357, { p: [-1.5, 1.98, z * 1.2 + .25], s: [.4, .08, .08], ink: false }); } }); });
    dk.at([-5.4, 1.05, -1.2], [0, 0, 0], 1, () => { dk.add(S.cyl(1, 16), C.wood, { p: [0, .8, 0], s: [1.3, 1.6, 1.3] }); for (const y of [.3, 1.3]) dk.add(S.ring(.05, 20), C.iron, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], s: [1.32, 1.32, 1.6], ink: false }); });
    dk.add(S.cyl(.8, 8), C.iron, { p: [-7.1, 3.2, -2.4], s: [.24, 4.6, .24] }); dk.add(S.ball(12), C.win, { p: [-7.1, 5.8, -2.4], s: .9, glow: 1 }); dk.add(S.cone(8), C.gold, { p: [-7.1, 6.4, -2.4], s: [1, .6, 1] });
    dk.at([2.9, 1.05, .7], [0, 0, 0], 1.12, () => { // pole-to-sea transformer
      dk.add(S.box(), C.teal, { p: [0, 1.1, 0], s: [2.9, 1.7, 1.5] }); dk.add(S.box(), C.iron, { p: [0, .13, 0], s: [3.3, .26, 1.9] }); dk.add(S.box(), C.gold, { p: [0, 2, 0], s: [3.1, .16, 1.7] });
      for (let i = 0; i < 7; i++) dk.add(S.box(), C.mint, { p: [-1.1 + i * .22, 1.05, .9], s: [.11, 1.3, .36] }); // warning sign: black bolt on a yellow triangle
      dk.add(S.sign(), C.lemon, { p: [.9, 1.12, .78], s: [1.05, 1, 1], grad: .05 }); dk.add(S.bolt(), 0x1a0f33, { p: [.9, 1.05, .86], s: [.52, .52, 1], ink: false, grad: 0 });
      for (let i = 0; i < 3; i++) insulator(dk, (i - 1) * .95, 2.05, .1, 1.35, .62, 5); dk.add(S.cyl(1, 14), C.copper, { p: [-.3, 2.75, -.95], r: [0, 0, Math.PI / 2], s: [.7, 2.2, .7] });
      for (const x of [-1, .4]) dk.add(S.cyl(1, 8), C.iron, { p: [x, 2.3, -.85], s: [.16, .8, .16], ink: false });
    });
  });
  for (let i = 0; i < 3; i++) wire([-22.1 + (i - 1) * 1.06, 5, 8.8], arm(PYL[1], ARMS[i ? 0 : 1][0], i === 1 ? 2.5 : -2), .8, .05);
  kitAdd(dk, scene, .035); halo(scene, [-32.1, 5.8, 5.8], 4.5, 0xffb347);

  // ---------- smoke and gulls ----------
  const puffs = [], vents = stacks.slice(0, 9);
  const puffGeo = new THREE.IcosahedronGeometry(.5, 2), puffMat = paint(light, { color: 0xfde6e6 });
  vents.forEach((v, j) => { for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(puffGeo, puffMat); scene.add(m); puffs.push({ m, v, t: (i + rand() * .6) / 4, x: rand() - .5, r: rand() * 6, big: 1.6 }); } });
  const vent = new THREE.Vector3();
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xfff6e4, side: THREE.DoubleSide }), wing = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.14, 0, 0, .16, s * .9, .1, .14], 3)); return g; };
  const wL = wing(-1), wR = wing(1), gulls = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(), a = new THREE.Mesh(wL, gullMat), b = new THREE.Mesh(wR, gullMat); g.add(a, b); g.scale.setScalar(.7 + rand() * .4); scene.add(g); return { g, a, b, r: 6 + rand() * 9, h: 7 + rand() * 6, o: i * .9, v: .1 + rand() * .08 }; });

  // ---------- camera ----------
  const want = { p: new THREE.Vector3(), t: new THREE.Vector3() }, mouse = { x: 0, y: 0, sx: 0, sy: 0 }; let scroll = 0, sScroll = 0, flight = 0;
  cam = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  function place(snap) { const s = SPOTS[cur] ?? SPOTS.home, q = aspect < .95 ? s.tall : s; want.p.fromArray(q.p); want.t.fromArray(q.t); camera.fov = aspect < .95 ? 46 : aspect < 1.4 ? 43 : 38; camera.updateProjectionMatrix(); if (snap) { cam.p.copy(want.p); cam.t.copy(want.t); } }
  const onMove = e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; }, onScroll = () => { scroll = Math.min(1.5, scrollY / innerHeight); };
  addEventListener('pointermove', onMove, { passive: true }); addEventListener('scroll', onScroll, { passive: true });
  const look = new THREE.Vector3();

  let on = power, level = uP.value, since = 99;
  const show = { p: new THREE.Vector3(.5, 11.5, 9), t: new THREE.Vector3(8, 13.2, -24) }; // the look at the flame as it ignites
  const tint = (u, a, b) => u.value.set(a).lerp(new THREE.Color(b), level);
  function frame(dt, time) {
    const t = reduced ? 3 : time; uT.value = t;
    since += dt; uF.value += ((on ? 1 : 0) - uF.value) * (reduced ? 1 : 1 - Math.exp(-dt * (on ? 2.6 : 4)));
    level += ((on && (reduced || since > 1) ? 1 : 0) - level) * (reduced ? 1 : 1 - Math.exp(-dt * 2.2)); uP.value = level;
    tint(light.uLight, 0xffb7c4, 0xffe9b0); tint(light.uShade, 0x5b50b8, 0x8b5fa8); tint(light.uRim, 0xff6fb0, 0xffc46b); tint(light.uFog, 0xb455ac, 0xffa873);
    for (const h of halos) { const k = (h.flame ? uF.value * .8 : level) * (reduced ? 1 : .88 + .12 * Math.sin(t * 2.3 + h.ph)); h.m.material.color.copy(h.c).multiplyScalar(k * .6); h.m.visible = k > .01; }
    const go = reduced ? 0 : dt * (.25 + level * .9); for (const s of spin) s.o.rotation[s.axis] += s.v * go;
    { const f = uF.value; // hinges open to the right like a boiled egg
      cap.position.set(4.9 * f, .9 * f + Math.sin(t * .9) * .1 * f, -2.2 * f); cap.rotation.set(-.12 * f, 0, -1.02 * f); flame.visible = f > .02; flame.rotation.y = Math.atan2(camera.position.x - EGG[0], camera.position.z - EGG[2]); }
    ship.position.y = Math.sin(t * .9) * .12; ship.rotation.z = Math.sin(t * .7) * .018; ship.rotation.x = Math.sin(t * .55 + 1) * .022;
    air.position.set(-3 + Math.sin(t * .05) * 2, 20.5 + Math.sin(t * .4) * .3, -32); air.rotation.y = .35 + Math.sin(t * .05) * .1;
    { const p = flagGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 3.2 - t * 5) * .16 * x); } p.needsUpdate = true; flag.rotation.y = -.25; }
    for (const p of puffs) { const k = (t * .11 + p.t) % 1; vent.fromArray(p.v); p.m.position.set(vent.x + k * k * 3.4 + p.x * k, vent.y + k * 4.2, vent.z); p.m.scale.setScalar(p.big * (.35 + k * 1.5) * Math.min(1, (1 - k) * 3.2) * Math.min(1, k * 8 + .1)); p.m.rotation.set(p.r, t * .2 + p.r, 0); }
    for (const b of gulls) { const a = b.o + t * b.v; b.g.position.set(-3 + Math.cos(a) * b.r, b.h + Math.sin(a * 2.3) * .6, -18 + Math.sin(a) * b.r * .3); b.g.rotation.y = -a; const f = Math.sin(t * 6 + b.o * 3) * .5; b.a.rotation.z = -f; b.b.rotation.z = f; }
    const w = on && since < 3 && cur === 'home' && !reduced ? show : want, e = reduced ? 1 : 1 - Math.exp(-dt * 2.4); cam.p.lerp(w.p, e); cam.t.lerp(w.t, e);
    if (!reduced) { mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3); sScroll += (scroll - sScroll) * Math.min(1, dt * 5); }
    camera.position.copy(cam.p); camera.position.x += mouse.sx * .7; camera.position.y = Math.max(1, camera.position.y - mouse.sy * .35 + sScroll * 1.2); look.copy(cam.t); look.y += sScroll * 1.2; camera.lookAt(look);
    flight = Math.max(0, flight - dt); stage.fps = cur === 'home' || flight > 0 ? 60 : 30;
  }
  place(true); onScroll(); frame(.016, 0);
  return {
    setRoute(r) { cur = r; flight = 2.5; place(reduced); }, setPower(v) { if (v !== on) { since = 0; flight = 6; } on = v; },
    dispose() { removeEventListener('pointermove', onMove); removeEventListener('scroll', onScroll); haloTex.dispose(); stage.dispose(); }
  };
}
