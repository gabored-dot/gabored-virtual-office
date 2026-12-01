import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

const HOME = { pos: new THREE.Vector3(70, 44, 60), target: new THREE.Vector3(25, 0, 9) };

export function createWorld(canvas, labelRoot, stage) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const css = new CSS2DRenderer({ element: labelRoot });
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0b0d12');
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 400);
  camera.position.copy(HOME.pos);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(HOME.target); controls.enableDamping = true; controls.maxPolarAngle = Math.PI / 2.1;
  controls.minDistance = 8; controls.maxDistance = 160;

  scene.add(new THREE.HemisphereLight('#dfe9ff', '#3b3328', 0.9));
  const sun = new THREE.DirectionalLight('#fff1d6', 2.1);
  sun.position.set(45, 70, 50); sun.target.position.set(24, 0, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 32, bottom: -32, near: 1, far: 200 });
  scene.add(sun, sun.target);

  let tween = null, followObj = null, active = true; const hooks = [];
  const clock = new THREE.Clock();

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); css.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage); resize();

  function flyTo(target, pos, ms = 900) {
    tween = { start: performance.now(), ms, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone() };
  }
  controls.addEventListener('start', () => { tween = null; });

  function loop() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (tween) {
      const k = Math.min((performance.now() - tween.start) / tween.ms, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.t0, tween.t1, e);
      if (k >= 1) tween = null;
    } else if (followObj) {
      const goal = followObj.position.clone().setY(1);
      const d = goal.sub(controls.target).multiplyScalar(0.08);
      controls.target.add(d); camera.position.add(d);
    }
    hooks.forEach(fn => fn(dt, t));
    if (active) { controls.update(); renderer.render(scene, camera); css.render(scene, camera); }
    requestAnimationFrame(loop);
  }
  loop();

  return {
    scene, camera, controls, canvas,
    onFrame: fn => hooks.push(fn),
    reset() { followObj = null; flyTo(HOME.target, HOME.pos); },
    focusRoom(r) {
      followObj = null;
      const c = new THREE.Vector3((r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2), span = Math.max(r.x1 - r.x0, r.z1 - r.z0);
      flyTo(c, c.clone().add(new THREE.Vector3(0.7, 0.8, 0.9).multiplyScalar(span * 1.6 + 8)));
    },
    follow(obj) {
      followObj = obj; if (!obj) return;
      const g = obj.position.clone();
      flyTo(g.clone().setY(1), g.clone().add(new THREE.Vector3(6.5, 6, 8.5)), 800);
    },
    stopFollow() { followObj = null; },
    setActive(b) { active = b; if (b) resize(); },
    setQuality(q) { renderer.setPixelRatio(q === 'low' ? 1 : q === 'med' ? Math.min(devicePixelRatio, 1.5) : Math.min(devicePixelRatio, 2)); sun.castShadow = q !== 'low'; resize(); },
  };
}
