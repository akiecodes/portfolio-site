import * as THREE from 'three';
import { canvasTexture, seededRandom } from './textures.js';

// Leaves are bent planes with a cut-out leaf texture (alphaTest), so they cast
// leaf-shaped shadows and can droop and fold like real foliage.

// --- leaf textures ---------------------------------------------------------------
function leafTexture({ shape, base, light, dark, veins = true, seed = 1, bands = false, edge = null }) {
  return canvasTexture(256, 512, (g, w, h) => {
    const rnd = seededRandom(seed);
    // Outline: half-width profile along the leaf, tip at the top of the canvas.
    g.beginPath();
    const steps = 60;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const v = i / steps; // 0 at base, 1 at tip
      pts.push([v, shape(v) * (w / 2 - 4)]);
    }
    pts.forEach(([v, hw], i) => {
      const y = h - v * h;
      if (i === 0) g.moveTo(w / 2 + hw, y);
      else g.lineTo(w / 2 + hw, y);
    });
    for (let i = pts.length - 1; i >= 0; i--) {
      const [v, hw] = pts[i];
      g.lineTo(w / 2 - hw, h - v * h);
    }
    g.closePath();
    g.save();
    g.clip();

    const grd = g.createLinearGradient(0, h, 0, 0);
    grd.addColorStop(0, dark);
    grd.addColorStop(0.5, base);
    grd.addColorStop(1, light);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);

    if (bands) {
      // Snake-plant cross bands.
      for (let y = 0; y < h; y += 10 + rnd() * 14) {
        g.beginPath();
        for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.08 + y) * 4);
        g.strokeStyle = rnd() > 0.5 ? 'rgba(190,205,160,0.35)' : 'rgba(20,45,25,0.45)';
        g.lineWidth = 3 + rnd() * 5;
        g.stroke();
      }
    }

    if (veins) {
      g.strokeStyle = 'rgba(215,230,175,0.32)';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(w / 2, h);
      g.lineTo(w / 2, 6);
      g.stroke();
      g.lineWidth = 1.6;
      g.strokeStyle = 'rgba(215,230,170,0.16)';
      for (let v = 0.08; v < 0.92; v += 0.07 + rnd() * 0.03) {
        const y = h - v * h;
        for (const s of [1, -1]) {
          g.beginPath();
          g.moveTo(w / 2, y);
          g.quadraticCurveTo(w / 2 + s * w * 0.18, y - 20, w / 2 + s * w * 0.45, y - 55);
          g.stroke();
        }
      }
    }

    // Leaf surface mottling.
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,220,0.04)' : 'rgba(0,20,0,0.05)';
      g.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
    g.restore();

    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 5;
      g.stroke();
    }
  });
}

const figShape = (v) => Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.98)), 0.75) * (0.55 + 0.45 * v) * (v > 0.9 ? 1 - (v - 0.9) * 4 : 1);
const snakeShape = (v) => Math.pow(Math.sin(Math.PI * Math.min(v * 0.92 + 0.04, 1)), 0.5) * (1 - v * 0.4);
const pothosShape = (v) => Math.pow(Math.sin(Math.PI * v), 0.7) * (1.1 - v * 0.5);

// --- geometry ---------------------------------------------------------------------
// A leaf: a grid pinched to the leaf's outline (real geometry, no cut-out), base
// at origin, extending +y, face normal +z. droop pushes the tip towards +z, fold
// raises the edges (towards -z), twist rotates along the length.
function leafGeometry(len, width, { shape, droop = 0.2, fold = 0.3, twist = 0 } = {}) {
  const geo = new THREE.PlaneGeometry(width, len, 8, 18);
  geo.translate(0, len / 2, 0);
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  const inset = 0.5 - 4 / 256; // matches the outline drawn in leafTexture
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) / len;
    const s = Math.max(shape(Math.min(Math.max(v, 0), 1)), 0.015);
    const xn = p.getX(i) / (width / 2); // -1..1 across
    const x = xn * s * (width / 2);
    uv.setXY(i, 0.5 + xn * s * inset, v);
    let z = droop * len * v * v - fold * Math.abs(x);
    let nx = x;
    if (twist) {
      const a = twist * v;
      nx = x * Math.cos(a) - z * Math.sin(a);
      z = x * Math.sin(a) + z * Math.cos(a);
    }
    p.setXYZ(i, nx, p.getY(i), z);
  }
  geo.computeVertexNormals();
  return geo;
}

function leafMaterial(map, color = '#ffffff', gloss = 0.5) {
  return new THREE.MeshPhysicalMaterial({
    map,
    color,
    side: THREE.DoubleSide,
    roughness: gloss,
    clearcoat: 0.15,
    clearcoatRoughness: 0.5,
    sheen: 0.15,
    sheenColor: new THREE.Color('#cfe3a8'),
  });
}

// A spread of natural tints so no two leaves read as stamped copies.
function leafTints(rnd, n, hue = 0.25) {
  return Array.from({ length: n }, () => {
    const c = new THREE.Color().setHSL(hue + (rnd() - 0.5) * 0.06, 0.15 + rnd() * 0.25, 0.72 + rnd() * 0.28);
    return '#' + c.getHexString();
  });
}

function pot({ r = 0.2, h = 0.38, color = '#cfc8bd', roughness = 0.9, flare = 1.1 } = {}) {
  const g = new THREE.Group();
  const pts = [
    [0, 0], [r * 0.82, 0], [r * 0.86, 0.01], [r * 0.98 * flare, h * 0.85], [r * flare, h - 0.012],
    [r * flare + 0.006, h], [r * flare - 0.012, h], [r * flare - 0.018, h - 0.02],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const mat = new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 64), mat));

  const soilTex = canvasTexture(256, 256, (c, w, hh) => {
    const rnd = seededRandom(9);
    c.fillStyle = '#3b2a1e';
    c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(110,85,60,0.5)' : 'rgba(15,10,5,0.5)';
      c.fillRect(rnd() * w, rnd() * hh, 2 + rnd() * 3, 2 + rnd() * 3);
    }
  });
  const soil = new THREE.Mesh(new THREE.CircleGeometry(r * flare - 0.02, 48), new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 }));
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = h - 0.035;
  g.add(soil);
  g.userData.soilY = h - 0.035;
  return g;
}

function stem(points, radius, color = '#5f6b3a') {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
}

// Place a leaf at `at`, heading out at `yaw`, tilted `pitch` from vertical.
function placeLeaf(geo, mat, at, yaw, pitch, roll = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(at);
  m.rotation.order = 'YXZ';
  m.rotation.set(pitch, yaw, roll);
  return m;
}

// --- plants -----------------------------------------------------------------------
// Fiddle-leaf fig: a slim trunk with big glossy violin-shaped leaves.
export function fiddleLeafFig(seed = 1) {
  const rnd = seededRandom(seed);
  const g = new THREE.Group();
  const p = pot({ r: 0.2, h: 0.4, color: '#d8d2c8' });
  g.add(p);
  const soilY = p.userData.soilY;

  const trunkPts = [[0, soilY - 0.05, 0], [0.02, 0.8, 0.01], [-0.01, 1.3, 0.03], [0.03, 1.85, 0]];
  g.add(stem(trunkPts, 0.016, '#7a6a55'));
  const trunk = new THREE.CatmullRomCurve3(trunkPts.map((q) => new THREE.Vector3(...q)));

  const textures = [1, 2, 3].map((s) => leafTexture({ shape: figShape, base: '#33552a', light: '#4f7236', dark: '#243f1e', seed: s + seed * 7 }));
  const mats = leafTints(rnd, 9).map((tint, i) => leafMaterial(textures[i % 3], tint, 0.42));

  const count = 44;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const t = 0.32 + (i / count) * 0.68;
    const at = trunk.getPoint(t);
    const len = 0.2 + Math.sin(Math.PI * (0.25 + t * 0.6)) * 0.12 + rnd() * 0.05;
    const geo = leafGeometry(len, len * 0.72, { shape: figShape, droop: 0.3 + rnd() * 0.35, fold: 0.2 + rnd() * 0.25, twist: (rnd() - 0.5) * 0.6 });
    const yaw = i * golden + rnd() * 0.3;
    const pitch = THREE.MathUtils.lerp(1.15, 0.45, t) + (rnd() - 0.5) * 0.3;
    g.add(placeLeaf(geo, mats[Math.floor(rnd() * mats.length)], at, yaw, pitch, (rnd() - 0.5) * 0.5));
  }
  return g;
}

// Snake plant: upright sword leaves with banding and yellow margins.
export function snakePlant(seed = 2) {
  const rnd = seededRandom(seed);
  const g = new THREE.Group();
  const p = pot({ r: 0.15, h: 0.3, color: '#3a3836', roughness: 0.6, flare: 1.0 });
  g.add(p);
  const soilY = p.userData.soilY;
  const tex = leafTexture({ shape: snakeShape, base: '#2f5235', light: '#3e5f3c', dark: '#213a26', veins: false, bands: true, seed: 40, edge: 'rgba(196,184,104,0.9)' });
  const snakeMats = leafTints(rnd, 5, 0.3).map((t) => leafMaterial(tex, t, 0.55));
  for (let i = 0; i < 17; i++) {
    const a = rnd() * Math.PI * 2;
    const rr = rnd() * 0.08;
    const at = new THREE.Vector3(Math.cos(a) * rr, soilY - 0.01, Math.sin(a) * rr);
    const len = 0.45 + rnd() * 0.45;
    const geo = leafGeometry(len, 0.075 + rnd() * 0.03, { shape: snakeShape, droop: 0.03 + rnd() * 0.06, fold: 0.35, twist: (rnd() - 0.5) * 1.6 });
    g.add(placeLeaf(geo, snakeMats[i % snakeMats.length], at, a + Math.PI / 2 + (rnd() - 0.5), 0.05 + rr * 2 + rnd() * 0.12));
  }
  return g;
}

// Small trailing pothos for the window sill.
export function pothos(seed = 3) {
  const rnd = seededRandom(seed);
  const g = new THREE.Group();
  const p = pot({ r: 0.06, h: 0.085, color: '#b9653f', roughness: 0.95, flare: 1.08 });
  g.add(p);
  const soilY = p.userData.soilY;
  const tex = leafTexture({ shape: pothosShape, base: '#4d6f30', light: '#7a9446', dark: '#344f22', seed: 70 });
  const potMats = leafTints(rnd, 4, 0.24).map((t) => leafMaterial(tex, t, 0.45));
  for (let vine = 0; vine < 5; vine++) {
    const a = (vine / 5) * Math.PI * 2 + rnd();
    const dirX = Math.cos(a), dirZ = Math.sin(a);
    const reach = 0.1 + rnd() * 0.12;
    const drop = vine < 2 ? 0.18 + rnd() * 0.15 : 0.02 + rnd() * 0.06;
    const pts = [
      [0, soilY, 0],
      [dirX * 0.05, soilY + 0.05, dirZ * 0.05],
      [dirX * reach * 0.8, soilY + 0.02, dirZ * reach * 0.8],
      [dirX * reach, soilY - drop, dirZ * reach],
    ];
    g.add(stem(pts, 0.0025, '#6f8a3a'));
    const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
    for (let k = 1; k <= 4; k++) {
      const at = curve.getPoint(k / 4.5);
      const len = 0.05 + rnd() * 0.035;
      const geo = leafGeometry(len, len * 0.85, { shape: pothosShape, droop: 0.3, fold: 0.2 });
      g.add(placeLeaf(geo, potMats[k % potMats.length], at, a + (rnd() - 0.5) * 1.4, 0.9 + rnd() * 0.5));
    }
  }
  return g;
}

export function createPlants(room) {
  const g = new THREE.Group();
  const shadowAll = (o) => o.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  const fig = fiddleLeafFig(4);
  fig.position.set(room.leftX + 0.5, 0, room.window.zMax + 0.55);
  fig.rotation.y = 0.4;
  g.add(fig);

  const snake = snakePlant(5);
  snake.position.set(2.15, 0, room.backZ + 0.45);
  g.add(snake);

  const sill = pothos(6);
  sill.position.set(room.leftX + 0.06, room.window.sill, room.window.zMax - 0.25);
  g.add(sill);

  shadowAll(g);
  return g;
}
