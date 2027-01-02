// The "painted" look shared by every 3D scene on the site:
//   paint()  brushy, hard-edged light and shadow (3D shapes that read as a 2D painting)
//   ink()    dark hand-inked outline around a shape
//   Kit      builds lots of coloured shapes and merges them into one fast mesh
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Colours here are picked by eye, so skip three's linear conversion and use them exactly as written.
THREE.ColorManagement.enabled = false;

export const NOISE = /* glsl */`
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
`;

// Lighting shared by all painted materials in one scene
export function createLight() {
  return {
    uSun: { value: new THREE.Vector3(-.45, .6, .65).normalize() },
    uLight: { value: new THREE.Color(0xffe0a8) },
    uShade: { value: new THREE.Color(0x6a4fb0) },
    uRim: { value: new THREE.Color(0xff6fa8) },
    uFog: { value: new THREE.Color(0xc65a98) },
    uFogR: { value: new THREE.Vector2(1e4, 2e4) },
    uPower: { value: 1 }
  };
}

const VERT = /* glsl */`
#ifdef UNI
uniform vec3 uCol; uniform float uGlow;
#else
attribute vec3 aCol; attribute float aGlow;
#endif
varying vec3 vC, vN, vW, vL; varying float vG;
void main(){
  #ifdef UNI
  vC = uCol; vG = uGlow;
  #else
  vC = aCol; vG = aGlow;
  #endif
  vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */`
uniform vec3 uSun, uLight, uShade, uRim, uFog; uniform vec2 uFogR; uniform float uPower, uBrush;
varying vec3 vC, vN, vW, vL; varying float vG;
${NOISE}
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 E = cameraPosition - vW; float dist = length(E); E /= dist;
  // long dry-brush strokes wobble the edge between light and shadow
  float b = noise(vL * vec3(1.1, 5., 1.1) * uBrush) * .6 + noise(vL * vec3(6., 1.6, 6.) * uBrush + 9.) * .4;
  float l = dot(N, uSun) * .5 + .5 + (b - .5) * .3;
  vec3 dark = vC * uShade, mid = vC, hi = mix(vC * 1.12, uLight, .34);
  vec3 c = mix(dark, mid, smoothstep(.44, .49, l)); c = mix(c, hi, smoothstep(.76, .8, l));
  c *= .9 + .22 * b;
  float rim = pow(1. - max(dot(N, E), 0.), 3.);
  c = mix(c, uRim, smoothstep(.4, .5, rim + (b - .5) * .2) * .5);
  // glow: 0..1 follows the power lever, above 1 is always lit
  float lit = vG > 1.01 ? 1. : vG * uPower;
  c = mix(c, mix(vC, vec3(1.), .25) * 1.12, lit);
  c = mix(c, uFog, smoothstep(uFogR.x, uFogR.y, dist) * .72 * (1. - lit * .6));
  gl_FragColor = vec4(c, 1.);
}`;

// color given: the whole shape is that colour. Left out: colours come from the geometry (see Kit).
export function paint(light, { color, glow = 0, brush = 1 } = {}) {
  const uni = color !== undefined;
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, defines: uni ? { UNI: 1 } : {},
    uniforms: { ...light, uBrush: { value: brush }, uCol: { value: new THREE.Color(color ?? 0xffffff) }, uGlow: { value: glow } }
  });
  m.set = (c, g) => { if (c !== undefined) m.uniforms.uCol.value.set(c); if (g !== undefined) m.uniforms.uGlow.value = g; };
  return m;
}

export function inkMat(light, width = .04, color = 0x1a0f33) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { ...light, uW: { value: width }, uInk: { value: new THREE.Color(color) } },
    vertexShader: /* glsl */`uniform float uW; varying float vD;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); vD = distance(w.xyz, cameraPosition);
        w.xyz += normalize(mat3(modelMatrix) * normal) * uW * clamp(vD * .05, .5, 1.8);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform vec3 uInk, uFog; uniform vec2 uFogR; varying float vD;
      void main(){ gl_FragColor = vec4(mix(uInk, uFog, smoothstep(uFogR.x, uFogR.y, vD) * .6), 1.); }`
  });
}

// Outline geometry needs one shared normal per corner, otherwise the ink splits at hard edges
const inkCache = new WeakMap();
export function inkGeo(geo) {
  if (inkCache.has(geo)) return inkCache.get(geo);
  let g = new THREE.BufferGeometry(); g.setAttribute('position', geo.attributes.position.clone()); if (geo.index) g.setIndex(geo.index.clone());
  g = mergeVertices(g, 1e-3); g.computeVertexNormals(); inkCache.set(geo, g); return g;
}
export function inked(geo, mat, ink) {
  const m = new THREE.Mesh(geo, mat); if (ink) m.add(new THREE.Mesh(inkGeo(geo), ink)); return m;
}

// ---- shape library (unit sized, scaled when used) ----
const memo = new Map();
const shape = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const flat = pts => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: .06, bevelEnabled: false });
export const S = {
  box: () => shape('box', () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: (t = 1, n = 18) => shape(`cyl${t},${n}`, () => new THREE.CylinderGeometry(.5 * t, .5, 1, n)),
  cone: (n = 14) => shape(`cone${n}`, () => new THREE.ConeGeometry(.5, 1, n)),
  ball: (n = 18) => shape(`ball${n}`, () => new THREE.SphereGeometry(.5, n, Math.ceil(n * .7))),
  dome: () => shape('dome', () => new THREE.SphereGeometry(.5, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
  ring: (t = .08, n = 30) => shape(`ring${t},${n}`, () => new THREE.TorusGeometry(.5, t, 8, n)),
  arc: (t = .08, a = Math.PI) => shape(`arc${t},${a}`, () => new THREE.TorusGeometry(.5, t, 8, 18, a)),
  rock: () => shape('rock', () => new THREE.DodecahedronGeometry(.5, 0)),
  sign: () => shape('sign', () => flat([[0, .5], [.52, -.4], [-.52, -.4]])),
  bolt: () => shape('bolt', () => flat([[.1, .5], [-.27, -.07], [-.03, -.07], [-.12, -.5], [.27, .1], [.03, .1]])),
  gear: (n = 12, hole = .2) => shape(`gear${n},${hole}`, () => {
    const s = new THREE.Shape(), st = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) for (const [a, r] of [[-.3, .4], [-.18, .5], [.18, .5], [.3, .4]]) {
      const x = Math.cos((i + a) * st) * r, y = Math.sin((i + a) * st) * r; (i || a !== -.3) ? s.lineTo(x, y) : s.moveTo(x, y);
    }
    s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -.07); return g;
  })
};

export class Kit {
  constructor() { this.parts = []; this.inks = []; this.stack = [new THREE.Matrix4()]; }
  static mat(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    return new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
  }
  // Everything added inside fn is moved/turned/scaled together
  at(p, r, s, fn) { this.stack.push(this.stack.at(-1).clone().multiply(Kit.mat(p, r, s))); fn(); this.stack.pop(); return this; }
  add(src, color, { p, r, s, glow = 0, ink = true, grad = .3 } = {}) {
    const g = src.index ? src.toNonIndexed() : src.clone(), n = g.attributes.position.count;
    const m = this.stack.at(-1).clone().multiply(Kit.mat(p, r, s));
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = Math.max(1e-4, g.boundingBox.max.y - y0);
    const own = g.attributes.aCol, col = new Float32Array(n * 3), c = new THREE.Color(color ?? 0xffffff), pos = g.attributes.position;
    for (let i = 0; i < n; i++) { // painters darken the foot of a shape and lift its top
      const k = glow ? 1 : 1 - grad + grad * 1.25 * (pos.getY(i) - y0) / yh;
      col[i * 3] = (own ? own.getX(i) : c.r) * k; col[i * 3 + 1] = (own ? own.getY(i) : c.g) * k; col[i * 3 + 2] = (own ? own.getZ(i) : c.b) * k;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position); out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); out.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1));
    out.applyMatrix4(m); this.parts.push(out);
    if (ink) this.inks.push(inkGeo(src).clone().applyMatrix4(m));
    return this;
  }
  build(light, { ink = .05, brush = 1 } = {}) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(mergeGeometries(this.parts), paint(light, { brush })));
    if (this.inks.length && ink) g.add(new THREE.Mesh(mergeGeometries(this.inks), inkMat(light, ink)));
    this.parts = this.inks = null; return g;
  }
}

// Small helper: draw on a canvas and use it as a texture
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
export const haloTexture = () => canvasTexture(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
