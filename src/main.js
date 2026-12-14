import * as THREE from 'three';
import './style.css';
import { createEnvironment } from './scene/environment.js';
import { createTable, TABLE } from './scene/table.js';
import { createLamp } from './scene/lamp.js';
import { createMonitor } from './scene/monitor.js';
import { createProps } from './scene/props.js';
import { createScrollCamera } from './camera/scrollCamera.js';
import { createPicker } from './interaction/picker.js';
import { createPanel } from './ui/panel.js';
import { profile } from './content/resume.js';
import { createPost } from './scene/post.js';

const canvas = document.querySelector('#scene');
// Transparent canvas: the studio backdrop shows through around the table.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Neutral tone mapping keeps colours true and highlights soft, closer to a photo than ACES.
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
// VSM blurs the shadow map itself, so wide studio penumbras stay smooth, not speckled.
renderer.shadowMap.type = THREE.VSMShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.02, 60);

createEnvironment(scene, renderer);
scene.add(createTable());

const lamp = createLamp();
lamp.group.position.set(-0.6, TABLE.height, -0.2);
lamp.lookAtXZ(-0.25, 0.12);
scene.add(lamp.group);

// The monitor carries the name: back centre of the desk, facing the viewer.
const monitor = createMonitor({ name: profile.name, line: 'JAVA DEVELOPER  ·  SOFTWARE DEVELOPER AT IBM' });
monitor.position.set(0, TABLE.height, -0.24);
scene.add(monitor);

const props = createProps();
scene.add(props.group);

const post = createPost(renderer, scene, camera);
const rig = createScrollCamera(camera);
const panel = createPanel();
const picker = createPicker(camera, canvas, props.interactive, {
  onHover: (g, e) => panel.tooltip(g?.userData.section, e),
  onSelect: (key) => {
    panel.open(key);
    panel.tooltip(null);
  },
});


// --- scroll progress ---------------------------------------------------------
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const backdrop = document.querySelector('.backdrop');
const heroUi = document.querySelector('.hero-ui');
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
  post.setSize(window.innerWidth, window.innerHeight);
  readScroll();
}
window.addEventListener('resize', onResize);

document.querySelector('.explore').addEventListener('click', () => {
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
});

// --- loop ---------------------------------------------------------------------
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  // Damped follow of the scroll position: slow, cinematic camera motion.
  progress += (target - progress) * (1 - Math.exp(-dt * (reduceMotion ? 12 : 3.2)));

  rig.update(progress);
  lamp.setGlow(THREE.MathUtils.smoothstep(progress, 0.2, 0.9));

  const atTop = progress > 0.93;
  picker.setEnabled(atTop);
  if (!atTop && panel.isOpen) panel.hide();
  picker.update(dt);

  const fade = 1 - THREE.MathUtils.smoothstep(progress, 0.02, 0.2);
  backdrop.style.opacity = String(fade);
  heroUi.style.opacity = String(1 - THREE.MathUtils.smoothstep(progress, 0.0, 0.1));
  heroUi.style.pointerEvents = progress < 0.05 ? '' : 'none';
  hintClick.classList.toggle('show', atTop && !panel.isOpen);

  post.render(clock.elapsedTime);
});

// Exposed for quick checks in the browser console.
window.__desk = { scene, camera, renderer, setProgress: (p) => (progress = target = p) };
