// Shared three.js setup: renderer, glow (bloom), reflections, resize, and a render loop
// that pauses when the canvas is off screen.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function createStage(host, { fov = 35, bloom = .8, radius = .55, threshold = .85, onResize, onFrame } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const dom = renderer.domElement;
  dom.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y';
  host.appendChild(dom);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0d0f);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = .3;
  const camera = new THREE.PerspectiveCamera(fov, 1, .1, 200);

  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), bloom, radius, threshold);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  function resize() {
    const w = host.clientWidth || 300, h = host.clientHeight || 300;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    onResize?.(w, h);
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  let vis = true, raf = 0, last = performance.now(), time = 0;
  const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }); io.observe(host);
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!vis || document.hidden) return;
    time += dt; onFrame?.(dt, time); composer.render(dt);
  }
  raf = requestAnimationFrame(frame);

  return {
    THREE, scene, camera, renderer, dom, bloomPass, get time() { return time; },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      scene.traverse(o => {
        o.geometry?.dispose();
        [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); });
      });
      composer.dispose?.(); rt.dispose(); pm.dispose(); renderer.dispose(); dom.remove();
    }
  };
}

// Small helper: draw text on a canvas and use it as a texture
export function textTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
