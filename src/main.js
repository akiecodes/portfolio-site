import * as THREE from 'three';
import './style.css';
import { createEnvironment } from './scene/environment.js';
import { createTable, TABLE } from './scene/table.js';
import { createLamp } from './scene/lamp.js';
import { createProps } from './scene/props.js';
import { createScrollCamera } from './camera/scrollCamera.js';
import { createPicker } from './interaction/picker.js';
import { createPanel } from './ui/panel.js';
import { profile } from './content/resume.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.02, 60);

createEnvironment(scene, renderer);
scene.add(createTable());

const lamp = createLamp();
lamp.group.position.set(-0.55, TABLE.height, -0.25);
lamp.lookAtXZ(-0.1, 0.05);
scene.add(lamp.group);

const props = createProps();
scene.add(props.group);

// Bloom so the bulb glows in the dark room; only very bright pixels bloom.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.45, 0.5, 1.2);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const rig = createScrollCamera(camera);
const panel = createPanel();
const picker = createPicker(camera, canvas, props.interactive, {
  onHover: (g, e) => panel.tooltip(g?.userData.section, e),
  onSelect: (key) => {
    panel.open(key);
    panel.tooltip(null);
  },
});

document.querySelector('.name').textContent = profile.name;
document.querySelector('.headline').textContent = profile.headline;

// --- scroll progress ---------------------------------------------------------
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const intro = document.querySelector('.intro');
const hintScroll = document.querySelector('.hint-scroll');
const hintClick = document.querySelector('.hint-click');
let target = 0;
let progress = 0;

function readScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  target = max > 0 ? THREE.MathUtils.clamp(window.scrollY / max, 0, 1) : 0;
}
window.addEventListener('scroll', readScroll, { passive: true });
readScroll();
progress = target;

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  readScroll();
}
window.addEventListener('resize', onResize);

// --- loop ---------------------------------------------------------------------
const clock = new THREE.Clock();
let lampOn = 0; // lamp switches on with a quick flicker right after load
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (t < 0.5) lampOn = 0;
  else if (t < 0.62) lampOn = 0.6;
  else if (t < 0.7) lampOn = 0.15;
  else lampOn = Math.min(1, lampOn + dt * 4);
  // Damped follow of the scroll position: slow, cinematic camera motion.
  progress += (target - progress) * (1 - Math.exp(-dt * (reduceMotion ? 12 : 3.2)));

  rig.update(progress);
  lamp.setGlow(reduceMotion ? 1 : lampOn);

  const atTop = progress > 0.93;
  picker.setEnabled(atTop);
  if (!atTop && panel.isOpen) panel.hide();
  picker.update(dt);

  intro.style.opacity = String(1 - THREE.MathUtils.smoothstep(progress, 0.02, 0.18));
  hintScroll.style.opacity = String(1 - THREE.MathUtils.smoothstep(progress, 0.0, 0.08));
  hintClick.classList.toggle('show', atTop && !panel.isOpen);

  composer.render();
});

// Exposed for quick checks in the browser console.
window.__desk = { scene, camera, renderer, setProgress: (p) => (progress = target = p) };
