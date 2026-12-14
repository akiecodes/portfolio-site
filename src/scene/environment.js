import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { canvasTexture, seededRandom } from './textures.js';

// Room layout (metres). The table sits at the origin.
export const ROOM = {
  backZ: -2.2, // inner face of the back wall
  leftX: -2.8, // inner face of the left (window) wall
  height: 3.0,
  far: 8, // how far the room extends to the right and towards the camera
  wall: 0.15,
  window: { zMin: -1.95, zMax: -0.15, sill: 0.85, top: 2.45 },
};

// --- textures -----------------------------------------------------------------
function plasterTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const rnd = seededRandom(14);
    g.fillStyle = '#efebe4';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const r = 20 + rnd() * 120;
      g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${rnd() * 0.03})` : `rgba(150,135,115,${rnd() * 0.02})`;
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, r, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 30000; i++) {
      g.fillStyle = `rgba(120,105,90,${rnd() * 0.04})`;
      g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
    }
  });
}

function floorTexture() {
  // Pale warm microcement with soft trowel clouds.
  return canvasTexture(1024, 1024, (g, w, h) => {
    const rnd = seededRandom(27);
    g.fillStyle = '#d7d0c6';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = rnd() > 0.5 ? `rgba(255,252,245,${rnd() * 0.08})` : `rgba(140,125,108,${rnd() * 0.06})`;
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 160, 20 + rnd() * 80, rnd() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 40000; i++) {
      g.fillStyle = `rgba(90,80,70,${rnd() * 0.05})`;
      g.fillRect(rnd() * w, rnd() * h, 1.2, 1.2);
    }
  });
}

function rugTexture() {
  // Natural jute weave with a darker border band.
  return canvasTexture(1024, 720, (g, w, h) => {
    const rnd = seededRandom(33);
    g.fillStyle = '#c9b48f';
    g.fillRect(0, 0, w, h);
    const cell = 8;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const over = ((x / cell + y / cell) & 1) === 0;
        const v = rnd() * 0.12;
        g.fillStyle = over ? `rgba(255,240,205,${0.12 + v})` : `rgba(90,70,40,${0.1 + v})`;
        g.fillRect(x, y, over ? cell : cell - 1, over ? cell - 1 : cell);
      }
    }
    g.strokeStyle = 'rgba(95,72,45,0.55)';
    g.lineWidth = 18;
    g.strokeRect(46, 46, w - 92, h - 92);
    g.strokeStyle = 'rgba(95,72,45,0.3)';
    g.lineWidth = 4;
    g.strokeRect(72, 72, w - 144, h - 144);
  });
}

function skyTexture() {
  // What is outside the window: bright soft sky over blurred greenery.
  return canvasTexture(1024, 768, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#bcd6ee');
    sky.addColorStop(0.55, '#eef3f2');
    sky.addColorStop(1, '#fbf5e6');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const rnd = seededRandom(5);
    g.filter = 'blur(18px)';
    for (let i = 0; i < 70; i++) {
      const x = rnd() * w;
      const y = h * (0.45 + rnd() * 0.55);
      const r = 40 + rnd() * 110;
      const gr = 110 + rnd() * 60;
      g.fillStyle = `rgba(${60 + rnd() * 40},${gr},${50 + rnd() * 30},${0.55 + rnd() * 0.35})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.filter = 'blur(30px)';
    g.fillStyle = 'rgba(255,250,235,0.5)';
    g.fillRect(0, h * 0.35, w, h * 0.1);
    g.filter = 'none';
  });
}

function artTexture() {
  // A calm abstract print for the back wall.
  return canvasTexture(600, 800, (g, w, h) => {
    g.fillStyle = '#f4efe6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c96f45';
    g.beginPath();
    g.arc(w * 0.42, h * 0.38, 150, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2f4a3e';
    g.fillRect(w * 0.18, h * 0.58, w * 0.64, h * 0.08);
    g.fillStyle = '#d9b26a';
    g.beginPath();
    g.ellipse(w * 0.62, h * 0.74, 120, 60, 0, 0, Math.PI * 2);
    g.fill();
    const rnd = seededRandom(3);
    for (let i = 0; i < 8000; i++) {
      g.fillStyle = `rgba(80,60,40,${rnd() * 0.05})`;
      g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
    }
  });
}

// --- helpers --------------------------------------------------------------------
function tiled(base, rx, ry) {
  const t = base.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// A box spanning [x0,x1] x [y0,y1] x [z0,z1], with plaster tiled at about 1.6 m.
function wallPiece(plaster, x0, x1, y0, y1, z0, z1) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const mat = new THREE.MeshStandardMaterial({
    map: tiled(plaster, Math.max(w, d) / 1.6, h / 1.6),
    roughness: 0.95,
  });
  return box(w, h, d, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

// --- room --------------------------------------------------------------------
export function createEnvironment(scene, renderer) {
  const { backZ, leftX, height, far, wall, window: win } = ROOM;
  scene.background = new THREE.Color('#efebe4');

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const room = new THREE.Group();
  scene.add(room);
  const plaster = plasterTexture();

  // Floor.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(far - leftX, far - backZ),
    new THREE.MeshStandardMaterial({ map: tiled(floorTexture(), 4, 4), roughness: 0.7 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((leftX + far) / 2, 0, (backZ + far) / 2);
  floor.receiveShadow = true;
  room.add(floor);

  // Ceiling.
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(far - leftX, far - backZ),
    new THREE.MeshStandardMaterial({ color: '#f3f0ea', roughness: 1 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set((leftX + far) / 2, height, (backZ + far) / 2);
  ceiling.castShadow = true;
  ceiling.receiveShadow = true;
  room.add(ceiling);

  // Back wall.
  room.add(wallPiece(plaster, leftX - wall, far, 0, height, backZ - wall, backZ));

  // Left wall, built around the window opening so sunlight only comes through it.
  const lx0 = leftX - wall, lx1 = leftX;
  room.add(wallPiece(plaster, lx0, lx1, 0, win.sill, backZ, far));
  room.add(wallPiece(plaster, lx0, lx1, win.top, height, backZ, far));
  room.add(wallPiece(plaster, lx0, lx1, win.sill, win.top, backZ, win.zMin));
  room.add(wallPiece(plaster, lx0, lx1, win.sill, win.top, win.zMax, far));

  // Skirting boards.
  const skirt = new THREE.MeshStandardMaterial({ color: '#f6f3ee', roughness: 0.45 });
  room.add(box(far - leftX, 0.09, 0.016, skirt, (leftX + far) / 2, 0.045, backZ + 0.008));
  room.add(box(0.016, 0.09, far - backZ, skirt, leftX + 0.008, 0.045, (backZ + far) / 2));

  // Window: slim black steel frame with a 3 x 2 grid, glass, and a deep sill.
  const steel = new THREE.MeshStandardMaterial({ color: '#232323', roughness: 0.45, metalness: 0.6 });
  const fx = leftX - wall * 0.45;
  const fw = 0.045;
  const wz = (win.zMin + win.zMax) / 2, wd = win.zMax - win.zMin;
  const wy = (win.sill + win.top) / 2, wh = win.top - win.sill;
  const frame = new THREE.Group();
  frame.add(box(0.05, fw, wd, steel, fx, win.top - fw / 2, wz));
  frame.add(box(0.05, fw, wd, steel, fx, win.sill + fw / 2, wz));
  frame.add(box(0.05, wh, fw, steel, fx, wy, win.zMin + fw / 2));
  frame.add(box(0.05, wh, fw, steel, fx, wy, win.zMax - fw / 2));
  for (const k of [1, 2]) frame.add(box(0.035, wh, 0.022, steel, fx, wy, win.zMin + (wd * k) / 3));
  frame.add(box(0.035, 0.022, wd, steel, fx, win.sill + wh * 0.62, wz));
  room.add(frame);

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(wd, wh),
    new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.08, depthWrite: false }),
  );
  glass.rotation.y = Math.PI / 2;
  glass.position.set(fx, wy, wz);
  room.add(glass);

  room.add(box(0.2, 0.025, wd + 0.12, new THREE.MeshStandardMaterial({ color: '#f4f1ec', roughness: 0.5 }), leftX + 0.1 - wall * 0.5, win.sill - 0.0125, wz));

  // Outside view.
  const outside = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 8),
    new THREE.MeshBasicMaterial({ map: skyTexture(), toneMapped: false }),
  );
  outside.rotation.y = Math.PI / 2;
  outside.position.set(leftX - 5, 2.2, wz);
  room.add(outside);

  // Jute rug under the table.
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.008, 1.6),
    new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }),
  );
  rug.position.set(0, 0.004, 0.05);
  rug.receiveShadow = true;
  room.add(rug);

  // Framed print on the back wall.
  const art = new THREE.Group();
  art.add(box(0.62, 0.82, 0.03, new THREE.MeshStandardMaterial({ color: '#2a2520', roughness: 0.5 }), 0, 0, 0));
  const print = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.74), new THREE.MeshStandardMaterial({ map: artTexture(), roughness: 0.85 }));
  print.position.z = 0.0155;
  art.add(print);
  art.position.set(1.35, 1.6, backZ + 0.02);
  room.add(art);

  // --- lights ---
  const hemi = new THREE.HemisphereLight('#f6f2ea', '#cbbfae', 0.55);
  scene.add(hemi);

  // Sunlight coming in low through the window, warm and fairly sharp.
  const sun = new THREE.DirectionalLight('#ffe3b8', 5.5);
  const sunDir = new THREE.Vector3(-0.88, 0.44, -0.32).normalize();
  sun.target.position.set(0, 0.6, 0.2);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const s = 4.5;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 25 });
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // Soft bounce from the sunlit patch so the room is not too contrasty.
  const bounce = new THREE.PointLight('#ffe9cc', 0.6, 6, 2);
  bounce.position.set(-0.8, 0.4, 0.3);
  scene.add(bounce);

  return { floor, sun, hemi, room };
}
