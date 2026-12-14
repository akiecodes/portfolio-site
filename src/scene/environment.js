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
    g.fillStyle = '#fdfbf4'; // near-white ivory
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
      g.fillStyle = rnd() > 0.5 ? `rgba(255,252,245,${rnd() * 0.035})` : `rgba(140,125,108,${rnd() * 0.025})`;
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
  // Natural jute: thousands of short irregular fibres in two directions, a soft
  // tonal drift, and a tight woven border. No repeating checker.
  return canvasTexture(2048, 1440, (g, w, h) => {
    const rnd = seededRandom(33);
    g.fillStyle = '#bba585';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = rnd() > 0.5 ? `rgba(225,205,170,${rnd() * 0.08})` : `rgba(120,95,60,${rnd() * 0.06})`;
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, 150 + rnd() * 400, 80 + rnd() * 200, rnd() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    // Weave rows: each row of short bumps, alternate rows offset.
    const row = 7;
    for (let y = 0; y < h; y += row) {
      const off = (y / row) % 2 ? row : 0;
      for (let x = -row + off; x < w; x += row * 2) {
        const l = 0.35 + rnd() * 0.3;
        g.fillStyle = `rgba(${215 + rnd() * 25},${190 + rnd() * 25},${150 + rnd() * 25},${l})`;
        g.beginPath();
        g.ellipse(x + row, y + row / 2, row * 0.95, row * 0.42, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = `rgba(70,52,30,${0.15 + rnd() * 0.15})`;
        g.fillRect(x + row * 1.9, y, 1.2, row);
      }
    }
    // Stray fibres.
    for (let i = 0; i < 6000; i++) {
      const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI, l = 4 + rnd() * 12;
      g.strokeStyle = rnd() > 0.5 ? 'rgba(240,225,195,0.35)' : 'rgba(80,60,35,0.25)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    // Woven border band, slightly darker, no hard graphic stroke.
    const b = 70;
    g.fillStyle = 'rgba(90,70,45,0.22)';
    g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h);
  });
}

function skyTexture() {
  // Outside the window: hazy bright sky, distant pale trees, nearer darker
  // foliage, all out of focus as a camera would see it from inside.
  return canvasTexture(1600, 1200, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#c9dbea');
    sky.addColorStop(0.45, '#eef1ee');
    sky.addColorStop(1, '#f7f1e3');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const rnd = seededRandom(5);
    const layer = (count, yMin, yMax, rMin, rMax, col, blur) => {
      g.filter = `blur(${blur}px)`;
      for (let i = 0; i < count; i++) {
        const [r, gg, b, a] = col(rnd);
        g.fillStyle = `rgba(${r},${gg},${b},${a})`;
        g.beginPath();
        g.arc(rnd() * w, h * (yMin + rnd() * (yMax - yMin)), rMin + rnd() * (rMax - rMin), 0, Math.PI * 2);
        g.fill();
      }
    };
    layer(90, 0.48, 0.75, 30, 90, (r) => [150 + r() * 30, 170 + r() * 25, 150 + r() * 20, 0.35], 22);
    layer(70, 0.6, 1.0, 50, 140, (r) => [70 + r() * 40, 105 + r() * 45, 60 + r() * 25, 0.6], 26);
    layer(40, 0.75, 1.1, 80, 200, (r) => [45 + r() * 25, 70 + r() * 30, 40 + r() * 20, 0.55], 34);
    // Sun haze.
    g.filter = 'blur(60px)';
    g.fillStyle = 'rgba(255,248,230,0.55)';
    g.beginPath();
    g.arc(w * 0.3, h * 0.25, 260, 0, Math.PI * 2);
    g.fill();
    g.filter = 'none';
  });
}

function artTexture() {
  // A muted, hand-made looking abstract: layered washes on cotton paper.
  return canvasTexture(900, 1200, (g, w, h) => {
    const rnd = seededRandom(3);
    g.fillStyle = '#efe9dd';
    g.fillRect(0, 0, w, h);
    const wash = (x, y, rx, ry, rgb, a, blur) => {
      g.filter = `blur(${blur}px)`;
      for (let i = 0; i < 18; i++) {
        g.fillStyle = `rgba(${rgb},${a * (0.4 + rnd() * 0.6)})`;
        g.beginPath();
        g.ellipse(x + (rnd() - 0.5) * rx * 0.4, y + (rnd() - 0.5) * ry * 0.4, rx * (0.6 + rnd() * 0.4), ry * (0.6 + rnd() * 0.4), rnd() * 0.4, 0, Math.PI * 2);
        g.fill();
      }
    };
    wash(w * 0.5, h * 0.36, 230, 200, '176,122,92', 0.14, 6);
    wash(w * 0.44, h * 0.62, 300, 90, '92,104,88', 0.12, 4);
    wash(w * 0.6, h * 0.74, 160, 60, '196,170,120', 0.16, 5);
    g.filter = 'none';
    // A single fine pencil horizon.
    g.strokeStyle = 'rgba(60,50,40,0.35)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(w * 0.12, h * 0.55);
    for (let x = w * 0.12; x < w * 0.88; x += 6) g.lineTo(x, h * 0.55 + Math.sin(x * 0.03) * 2 + (rnd() - 0.5) * 1.5);
    g.stroke();
    // Paper tooth.
    for (let i = 0; i < 30000; i++) {
      g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${rnd() * 0.08})` : `rgba(90,75,60,${rnd() * 0.05})`;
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
    // Lifted above 1 so the ivory still reads light where only indirect light reaches.
    color: new THREE.Color(1.42, 1.41, 1.37),
    roughness: 0.95,
  });
  return box(w, h, d, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

// --- room --------------------------------------------------------------------
export function createEnvironment(scene, renderer) {
  const { backZ, leftX, height, far, wall, window: win } = ROOM;
  scene.background = new THREE.Color('#fdfbf4');

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const room = new THREE.Group();
  scene.add(room);
  const plaster = plasterTexture();

  // Floor.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(far - leftX, far - backZ),
    new THREE.MeshStandardMaterial({ map: tiled(floorTexture(), 3, 3), roughness: 0.65 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((leftX + far) / 2, 0, (backZ + far) / 2);
  floor.receiveShadow = true;
  room.add(floor);

  // Ceiling.
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(far - leftX, far - backZ),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(1.35, 1.34, 1.3), roughness: 1 }),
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
  const skirt = new THREE.MeshStandardMaterial({ color: '#fefcf6', roughness: 0.45 });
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
  glass.userData.noAO = true;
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
  art.add(box(0.66, 0.86, 0.028, new THREE.MeshStandardMaterial({ color: '#8a6440', roughness: 0.55 }), 0, 0, 0));
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82), new THREE.MeshStandardMaterial({ color: '#f5f2ec', roughness: 0.95 }));
  mat.position.z = 0.0145;
  art.add(mat);
  const print = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.62), new THREE.MeshStandardMaterial({ map: artTexture(), roughness: 0.9 }));
  print.position.z = 0.0152;
  art.add(print);
  art.position.set(1.35, 1.6, backZ + 0.02);
  room.add(art);

  room.add(createCurtain(win, leftX));

  // --- lights ---
  const hemi = new THREE.HemisphereLight('#eef0f2', '#c4b5a0', 0.5);
  scene.add(hemi);

  // Sunlight coming in low through the window, warm and fairly sharp.
  const sun = new THREE.DirectionalLight('#ffe6c2', 5.0);
  const sunDir = new THREE.Vector3(-0.88, 0.44, -0.32).normalize();
  sun.target.position.set(0, 0.6, 0.2);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const s = 4.5;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 25 });
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 9;
  sun.shadow.blurSamples = 16;
  scene.add(sun, sun.target);

  // Soft bounce from the sunlit patch so the room is not too contrasty.
  const bounce = new THREE.PointLight('#ffe9cc', 0.6, 6, 2);
  bounce.position.set(-0.8, 0.4, 0.3);
  scene.add(bounce);

  room.add(createLightShaft(win, leftX, sunDir));

  return { floor, sun, hemi, room };
}

// Sheer linen curtain gathered at the window edge; light glows through it.
function createCurtain(win, leftX) {
  const w = 0.75, h = win.top - 0.02 + 0.25;
  const geo = new THREE.PlaneGeometry(w, h, 60, 30);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const u = x / w + 0.5;
    // Folds deepen towards the gathered edge; a slight sway at the hem.
    const fold = Math.sin(u * Math.PI * 9) * (0.025 + 0.02 * (1 - u)) + Math.sin(u * Math.PI * 23) * 0.006;
    p.setZ(i, fold + (y < -h * 0.3 ? Math.sin(u * 7) * 0.01 : 0));
  }
  geo.computeVertexNormals();
  const tex = canvasTexture(512, 512, (g, W, H) => {
    const rnd = seededRandom(71);
    g.fillStyle = '#f7f3ea';
    g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) {
      g.fillStyle = `rgba(190,180,160,${rnd() * 0.12})`;
      g.fillRect(0, y, W, 1);
    }
    for (let x = 0; x < W; x += 2) {
      g.fillStyle = `rgba(190,180,160,${rnd() * 0.1})`;
      g.fillRect(x, 0, 1, H);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    color: '#fbf8f1',
    roughness: 0.95,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    emissive: '#fff3dc',
    emissiveIntensity: 0.12,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.y = Math.PI / 2;
  m.position.set(leftX + 0.09, h / 2 + 0.02, win.zMax + w / 2 - 0.22);
  m.castShadow = false;
  m.userData.noAO = true;
  return m;
}

// A faint volume of sunlit air from the window into the room. Brightest near
// the window and fading with distance, soft at its edges.
function createLightShaft(win, leftX, sunDir) {
  const travel = sunDir.clone().negate(); // direction the light travels
  const len = 3.4;
  const corners = [
    [win.zMin + 0.05, win.sill + 0.04],
    [win.zMax - 0.05, win.sill + 0.04],
    [win.zMax - 0.05, win.top - 0.04],
    [win.zMin + 0.05, win.top - 0.04],
  ];
  const pos = [], uvs = [];
  const near = corners.map(([z, y]) => new THREE.Vector3(leftX - 0.05, y, z));
  const far = near.map((v) => v.clone().addScaledVector(travel, len));
  // Four side quads of the prism; uv.x across, uv.y along the beam.
  for (let i = 0; i < 4; i++) {
    const a = near[i], b = near[(i + 1) % 4], c = far[(i + 1) % 4], d = far[i];
    for (const [v, uv] of [[a, [0, 0]], [b, [1, 0]], [c, [1, 1]], [a, [0, 0]], [c, [1, 1]], [d, [0, 1]]]) {
      pos.push(v.x, v.y, v.z);
      uvs.push(...uv);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color('#ffe7c4') }, strength: { value: 0.05 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 color; uniform float strength; varying vec2 vUv;
      void main(){
        float along = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.6);
        float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        gl_FragColor = vec4(color * strength * along * edge, 1.0);
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 2;
  m.userData.noAO = true;
  return m;
}
