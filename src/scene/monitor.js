import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// A studio-style display: brushed aluminium shell, one bent-sheet stand, and a
// glass front whose screen shows the name. The screen is emissive so it reads
// as lit, and glossy so it still catches the room's reflections.
const W = 0.56, H = 0.33, D = 0.016;
const TILT = THREE.MathUtils.degToRad(7);

function drawScreen(canvas, name, line) {
  const g = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const bezel = Math.round(w * 0.016);

  g.fillStyle = '#050505';
  g.fillRect(0, 0, w, h);

  // Screen: deep warm charcoal with a soft light pool, like a dimmed desktop.
  const sx = bezel, sy = bezel, sw = w - 2 * bezel, sh = h - 2 * bezel;
  const bg = g.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.5, sw * 0.7);
  bg.addColorStop(0, '#2a241e');
  bg.addColorStop(0.55, '#171310');
  bg.addColorStop(1, '#0c0a08');
  g.fillStyle = bg;
  g.fillRect(sx, sy, sw, sh);

  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#f4ede2';
  let size = sh * 0.2;
  g.font = `400 ${size}px Newsreader, Georgia, serif`;
  const tw = g.measureText(name).width;
  if (tw > sw * 0.78) {
    size *= (sw * 0.78) / tw;
    g.font = `400 ${size}px Newsreader, Georgia, serif`;
  }
  g.fillText(name, w / 2, h * 0.52);

  g.fillStyle = 'rgba(244, 237, 226, 0.55)';
  g.font = `500 ${sh * 0.042}px "Inter Tight", system-ui, sans-serif`;
  g.letterSpacing = `${sh * 0.004}px`;
  g.fillText(line, w / 2, h * 0.52 + sh * 0.13);
  g.letterSpacing = '0px';

  // A hairline rule between the two lines.
  g.fillStyle = 'rgba(201, 160, 102, 0.7)';
  g.fillRect(w / 2 - sw * 0.03, h * 0.52 + sh * 0.055, sw * 0.06, Math.max(2, sh * 0.003));
}

export function createMonitor({ name, line }) {
  const group = new THREE.Group();

  const aluminium = new THREE.MeshPhysicalMaterial({
    color: '#cfcfd1',
    metalness: 1,
    roughness: 0.32,
    clearcoat: 0.2,
    clearcoatRoughness: 0.4,
  });

  // Foot: a thin rounded plate.
  const footW = 0.2, footD = 0.16, footT = 0.006;
  const foot = new THREE.Mesh(new RoundedBoxGeometry(footW, footT, footD, 4, 0.0029), aluminium);
  foot.position.set(0, footT / 2, 0.01);
  group.add(foot);

  // Arm: the same sheet bent up and leaning back.
  const armH = 0.3, armT = 0.009;
  const arm = new THREE.Mesh(new RoundedBoxGeometry(0.15, armH, armT, 4, 0.0044), aluminium);
  arm.position.set(0, footT + (armH / 2) * Math.cos(TILT), -0.055 - (armH / 2) * Math.sin(TILT));
  arm.rotation.x = -TILT;
  group.add(arm);

  // Display, tilted with the arm and hung in front of it.
  const display = new THREE.Group();
  display.position.set(0, footT + 0.095 + H / 2, -0.06);
  display.rotation.x = -TILT;
  group.add(display);

  const shell = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 5, 0.006), aluminium);
  shell.position.z = -0.002;
  display.add(shell);

  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = Math.round((2048 * H) / W);
  drawScreen(canvas, name, line);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const glass = new THREE.MeshPhysicalMaterial({
    color: '#000000',
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: 1.2,
    // Anti-glare glass: a faint, tight reflection so the screen stays deep.
    roughness: 0.25,
    metalness: 0,
    specularIntensity: 0.25,
    envMapIntensity: 0.12,
    clearcoat: 0.15,
    clearcoatRoughness: 0.08,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.004, H - 0.004), glass);
  front.position.z = D / 2 - 0.0015;
  display.add(front);

  // Redraw once the web fonts are in, so the screen uses Newsreader, not a fallback.
  Promise.all([
    document.fonts.load('400 120px Newsreader'),
    document.fonts.load('500 40px "Inter Tight"'),
  ]).then(() => {
    drawScreen(canvas, name, line);
    tex.needsUpdate = true;
  });

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  front.castShadow = false;

  return group;
}
