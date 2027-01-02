// Shared three.js setup: renderer, oil-paint filter, resize, and a render loop that
// pauses off screen and lowers its own resolution on slower computers.
import * as THREE from 'three';
import './paint.js';

const QUAD = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// Kuwahara filter: every pixel takes the colour of its calmest neighbourhood, which looks like dabs of paint
const OIL = /* glsl */`
uniform sampler2D tex; uniform vec2 px; varying vec2 v;
void main(){
  vec3 best = vec3(0.); float low = 1e9;
  for (int q = 0; q < 4; q++) {
    vec2 d = vec2(q == 0 || q == 2 ? -1. : 1., q < 2 ? -1. : 1.); vec3 m = vec3(0.), s = vec3(0.);
    for (int i = 0; i <= R; i++) for (int j = 0; j <= R; j++) { vec3 c = textureLod(tex, v + vec2(float(i), float(j)) * d * px, 0.).rgb; m += c; s += c * c; }
    float n = float((R + 1) * (R + 1)); m /= n; s = abs(s / n - m * m); float k = s.r + s.g + s.b; if (k < low) { low = k; best = m; }
  }
  gl_FragColor = vec4(best, 1.);
}`;
// Canvas grain, a little extra colour and a violet vignette
const FINISH = /* glsl */`
uniform sampler2D tex; uniform vec2 size; uniform float vig; varying vec2 v;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float n(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + 1.), f.x), f.y); }
void main(){
  vec3 c = texture2D(tex, v).rgb; vec2 p = v * size;
  float g = n(p * vec2(.05, .6)) * .5 + n(p * vec2(.5, .07) + 30.) * .5;
  c *= .95 + .1 * g; float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.12);
  float e = smoothstep(.45, 1.1, length((v - .5) * vec2(1.15, 1.25)) * 1.25); c = mix(c, c * vec3(.42, .3, .62), e * vig);
  gl_FragColor = vec4(c, 1.);
}`;

export function createStage(host, { fov = 35, oil = 3, vignette = 1, maxPixels = 1.9e6, maxRatio = 1.5, background = 0x1a0f33, onResize, onFrame } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  const dom = renderer.domElement; dom.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y'; host.appendChild(dom);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(background);
  const camera = new THREE.PerspectiveCamera(fov, 1, .1, 400);

  const rtA = new THREE.WebGLRenderTarget(2, 2, { samples: 4 }), rtB = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false });
  const pass = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
  const oilMat = pass(OIL, { tex: { value: rtA.texture }, px: { value: new THREE.Vector2() } }, { R: Math.max(1, oil) });
  const endMat = pass(FINISH, { tex: { value: (oil ? rtB : rtA).texture }, size: { value: new THREE.Vector2() }, vig: { value: vignette } });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), endMat); quad.frustumCulled = false;
  const qScene = new THREE.Scene(), qCam = new THREE.Camera(); qScene.add(quad);

  let quality = 1, W = 1, H = 1;
  function resize() {
    const box = host.getBoundingClientRect(); W = box.width || 300; H = box.height || 300; // real on-screen size, page scale included
    const r = Math.min(devicePixelRatio || 1, maxRatio, Math.sqrt(maxPixels / (W * H))) * quality, w = Math.max(2, Math.round(W * r)), h = Math.max(2, Math.round(H * r));
    renderer.setSize(w, h, false); rtA.setSize(w, h); rtB.setSize(w, h);
    oilMat.uniforms.px.value.set(1 / w, 1 / h); endMat.uniforms.size.value.set(W, H);
    camera.aspect = W / H; camera.updateProjectionMatrix(); onResize?.(W, H);
  }
  function render() {
    renderer.setRenderTarget(rtA); renderer.render(scene, camera);
    if (oil) { quad.material = oilMat; renderer.setRenderTarget(rtB); renderer.render(qScene, qCam); }
    quad.material = endMat; renderer.setRenderTarget(null); renderer.render(qScene, qCam);
  }
  const ro = new ResizeObserver(() => { resize(); render(); }); ro.observe(host); resize();
  const onWin = () => { resize(); render(); }; addEventListener('resize', onWin);

  let vis = true, raf = 0, last = performance.now(), time = 0, slow = 0, count = 0;
  const api = { scene, camera, renderer, dom, fps: 60, get time() { return time; }, get quality() { return quality; }, dispose };
  const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }); io.observe(host);
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const gap = now - last; if (gap < 1000 / api.fps - 4) return; last = now;
    if (!vis || document.hidden) return;
    const dt = Math.min(.05, gap / 1000); time += dt; onFrame?.(dt, time); render();
    // about a second of slow frames: drop the resolution a step (the paint filter hides it well)
    if (api.fps >= 60 && gap < 400) { count++; if (gap > 26) slow++; if (count >= 60) { if (slow > 40 && quality > .55) { quality *= .8; resize(); } count = slow = 0; } }
  }
  raf = requestAnimationFrame(loop);

  function dispose() {
    cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('resize', onWin); io.disconnect();
    scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); });
    rtA.dispose(); rtB.dispose(); oilMat.dispose(); endMat.dispose(); quad.geometry.dispose(); renderer.dispose(); dom.remove();
  }
  return api;
}
