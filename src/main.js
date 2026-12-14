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
import { createPost } from './scene/post.js';

const canvas = document.querySelector('#scene');
// Transparent canvas: the page colour and the big name show through around the table.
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
lamp.group.position.set(-0.55, TABLE.height, -0.25);
lamp.lookAtXZ(-0.1, 0.05);
scene.add(lamp.group);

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

const nameEl = document.querySelector('.name');
nameEl.textContent = profile.name;

// Size the name so it spans most of the viewport, like a poster headline.
function fitName() {
  nameEl.style.fontSize = '100px';
  const w = nameEl.scrollWidth;
  nameEl.style.fontSize = `${(100 * window.innerWidth * 0.9) / w}px`;
}
document.fonts.ready.then(fitName);
fitName();

// --- scroll progress ---------------------------------------------------------
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const backdrop = document.querySelector('.backdrop');
const heroUi = document.querySelector('.hero-ui');
const hintClick = document.querySelector('.hint-click');
let target = 0;
let progress = 0;
// The name's baseline rests on the back edge of the tabletop, so the table sits
// in front of the foot of the letters.
const nameAnchor = new THREE.Vector3(0, TABLE.height, -TABLE.depth / 2);
const nameScreen = new THREE.Vector3();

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
  fitName();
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
  nameScreen.copy(nameAnchor).project(camera);
  const ny = (-nameScreen.y * 0.5 + 0.5) * window.innerHeight;
  nameEl.style.transform = `translate(-50%, ${ny}px) translate(0, -100%)`;
  hintClick.classList.toggle('show', atTop && !panel.isOpen);

  post.render(clock.elapsedTime);
});

// Exposed for quick checks in the browser console.
window.__desk = { scene, camera, renderer, setProgress: (p) => (progress = target = p) };
