import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture, paperNoise, centerText, seededRandom } from './textures.js';
import { TABLE } from './table.js';

const Y = TABLE.height; // tabletop surface

// --- shared materials -------------------------------------------------------
const paperMat = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, color: '#ffffff' });
const plain = (color, roughness = 0.85, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

// Box with its own texture on the top face only (BoxGeometry face order: +x,-x,+y,-y,+z,-z).
function topTexturedBox(w, h, d, topMap, side, radius = 0) {
  const geo = radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d);
  const top = paperMat(topMap);
  const mats = radius ? top : [side, side, top, side, side, side];
  const m = new THREE.Mesh(geo, mats);
  return m;
}

function place(obj, x, z, rotY = 0, lift = 0) {
  obj.position.set(x, Y + lift, z);
  obj.rotation.y = rotY;
  return obj;
}

function section(group, key) {
  group.userData.section = key;
  return group;
}

// --- Education: framed degree certificate + rolled scroll -------------------
function degree() {
  const g = new THREE.Group();
  const w = 0.3, d = 0.22, h = 0.01;

  const frameMat = new THREE.MeshPhysicalMaterial({ color: '#3b2516', roughness: 0.35, clearcoat: 0.8 });
  const frame = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.003), frameMat);
  frame.position.y = h / 2;
  g.add(frame);

  const cert = canvasTexture(1024, 750, (c, W, H) => {
    paperNoise(c, W, H, '#fbf6e8', 5);
    c.strokeStyle = '#a8874a';
    c.lineWidth = 6;
    c.strokeRect(30, 30, W - 60, H - 60);
    c.lineWidth = 2;
    c.strokeRect(46, 46, W - 92, H - 92);
    centerText(c, 'The LNM Institute of Information Technology', 120, 'italic 600 40px Georgia, serif', '#3a2a18', W);
    centerText(c, 'This is to certify that', 205, 'italic 28px Georgia, serif', '#5b4a35', W);
    centerText(c, 'Aakanksha Singh', 285, '600 68px "Snell Roundhand", "Apple Chancery", cursive', '#1f2d4a', W);
    centerText(c, 'has been awarded the degree of', 365, 'italic 28px Georgia, serif', '#5b4a35', W);
    centerText(c, 'Bachelor of Technology', 435, '700 52px Georgia, serif', '#2b1d10', W);
    centerText(c, 'Communication and Computer Science', 498, '32px Georgia, serif', '#3a2a18', W);
    centerText(c, '2021 – 2025', 560, '28px Georgia, serif', '#5b4a35', W);
    // seal
    c.fillStyle = '#b22d2d';
    c.beginPath();
    c.arc(W - 170, H - 140, 58, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#e7c46b';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(W - 170, H - 140, 44, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#3a2a18';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(130, H - 120);
    c.lineTo(380, H - 120);
    c.stroke();
    centerText(c, 'Registrar', H - 95, 'italic 22px Georgia, serif', '#5b4a35', 510);
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.028, d - 0.028), paperMat(cert));
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = h + 0.0006;
  g.add(sheet);

  // Glass over the certificate.
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.02, d - 0.02),
    new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, transmission: 0, transparent: true, opacity: 0.12, clearcoat: 1 }),
  );
  glass.rotation.x = -Math.PI / 2;
  glass.position.y = h + 0.0016;
  g.add(glass);
  return g;
}

function scroll() {
  const g = new THREE.Group();
  const paper = canvasTexture(512, 256, (c, W, H) => {
    paperNoise(c, W, H, '#f4ecd6', 9);
    c.strokeStyle = 'rgba(120,90,50,0.25)';
    for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.moveTo(0, i * 32 + 10);
      c.lineTo(W, i * 32 + 10);
      c.stroke();
    }
  });
  const r = 0.016, len = 0.2;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 40), paperMat(paper));
  tube.rotation.z = Math.PI / 2;
  tube.position.y = r;
  g.add(tube);
  const endMat = plain('#e8dcc0', 0.9);
  for (const s of [1, -1]) {
    const end = new THREE.Mesh(new THREE.RingGeometry(0.003, r, 40), endMat);
    end.rotation.y = (s * Math.PI) / 2;
    end.position.set((s * len) / 2 + s * 0.0002, r, 0);
    g.add(end);
  }
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(r + 0.0012, 0.0024, 12, 48), plain('#7d2a2c', 0.6));
  ribbon.rotation.y = Math.PI / 2;
  ribbon.position.set(0.02, r, 0);
  g.add(ribbon);
  for (const a of [0.5, -0.4]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0008, 0.05), plain('#7d2a2c', 0.6));
    tail.position.set(0.02 + a * 0.02, 0.0005, 0.03);
    tail.rotation.y = a;
    g.add(tail);
  }
  return g;
}

// --- Experience: IBM folder with papers, and an ID badge on a lanyard -------
function ibmFolder() {
  const g = new THREE.Group();
  const w = 0.24, d = 0.31;
  const manila = new THREE.MeshStandardMaterial({ color: '#dcbc82', roughness: 0.85 });

  const back = new THREE.Mesh(new THREE.BoxGeometry(w, 0.0015, d), manila);
  back.position.y = 0.00075;
  g.add(back);

  const rnd = seededRandom(4);
  for (let i = 0; i < 3; i++) {
    const page = canvasTexture(512, 660, (c, W, H) => {
      paperNoise(c, W, H, '#fdfdfb', 20 + i);
      c.fillStyle = '#c9ccd3';
      for (let l = 0; l < 22; l++) c.fillRect(50, 90 + l * 24, 120 + rnd() * 300, 7);
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, d - 0.025), paperMat(page));
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = (rnd() - 0.5) * 0.08;
    p.position.set(0.006 * i, 0.0018 + i * 0.0004, -0.012 - i * 0.008);
    g.add(p);
  }

  const label = canvasTexture(768, 990, (c, W, H) => {
    c.fillStyle = '#dcbc82';
    c.fillRect(0, 0, W, H);
    const rr = seededRandom(12);
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = `rgba(120,85,40,${rr() * 0.05})`;
      c.fillRect(rr() * W, rr() * H, 2, 1);
    }
    c.fillStyle = '#fbfaf5';
    c.fillRect(120, 150, W - 240, 250);
    c.strokeStyle = '#8c6c3a';
    c.lineWidth = 3;
    c.strokeRect(120, 150, W - 240, 250);
    centerText(c, 'IBM', 220, '800 76px "Helvetica Neue", Arial, sans-serif', '#2c4a7a', W);
    centerText(c, 'Software Developer', 300, '600 40px "Helvetica Neue", Arial, sans-serif', '#222', W);
    centerText(c, 'Jan 2026 – Present', 355, '30px "Helvetica Neue", Arial, sans-serif', '#555', W);
    c.font = '26px "Courier New", monospace';
    c.fillStyle = 'rgba(60,40,20,0.55)';
    c.textAlign = 'left';
    c.fillText('CONFIDENTIAL · WORK FILE', 130, H - 80);
  });
  const cover = new THREE.Mesh(new THREE.BoxGeometry(w, 0.0015, d - 0.03), [manila, manila, paperMat(label), manila, manila, manila]);
  cover.position.set(0.004, 0.0042, 0.015);
  cover.rotation.y = -0.03;
  g.add(cover);

  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.0015, 0.025), manila);
  tab.position.set(-0.05, 0.00075, -d / 2 - 0.012);
  g.add(tab);
  return g;
}

function idBadge() {
  const g = new THREE.Group();
  const face = canvasTexture(340, 540, (c, W, H) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#34588f';
    c.fillRect(0, 0, W, 130);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.fillRect(40, 30 + i * 9, 120, 4);
    }
    centerText(c, 'IBM', 75, '800 64px "Helvetica Neue", Arial, sans-serif', '#ffffff', W + 120);
    c.fillStyle = '#d9dde6';
    c.fillRect(95, 170, 150, 170);
    c.fillStyle = '#aab2c2';
    c.beginPath();
    c.arc(170, 235, 38, 0, Math.PI * 2);
    c.fill();
    c.fillRect(120, 285, 100, 55);
    centerText(c, 'Aakanksha Singh', 390, '600 30px "Helvetica Neue", Arial, sans-serif', '#111', W);
    centerText(c, 'Software Developer', 430, '24px "Helvetica Neue", Arial, sans-serif', '#444', W);
    c.fillStyle = '#34588f';
    c.fillRect(0, H - 40, W, 40);
  });
  const card = topTexturedBox(0.054, 0.0018, 0.086, face, plain('#f2f2f2', 0.4), 0.0008);
  card.position.y = 0.0009;
  g.add(card);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.003, 0.012), plain('#b9bcc2', 0.3, 1));
  clip.position.set(0, 0.0025, -0.047);
  g.add(clip);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.002, -0.052),
    new THREE.Vector3(0.01, 0.002, -0.1),
    new THREE.Vector3(0.06, 0.002, -0.14),
    new THREE.Vector3(0.13, 0.002, -0.12),
    new THREE.Vector3(0.15, 0.002, -0.05),
    new THREE.Vector3(0.11, 0.002, 0.01),
  ]);
  const lanyard = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.0035, 6), plain('#2b3a55', 0.85));
  lanyard.scale.y = 0.4;
  g.add(lanyard);
  return g;
}

// --- Awards: gold trophy for Sarvam Buildathon --------------------------------
function trophy() {
  const g = new THREE.Group();
  const gold = new THREE.MeshPhysicalMaterial({ color: '#c9a04f', metalness: 1, roughness: 0.32, clearcoat: 0.2 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.03, 0.075, 3, 0.004), new THREE.MeshPhysicalMaterial({ color: '#141414', roughness: 0.3, clearcoat: 1 }));
  base.position.y = 0.015;
  g.add(base);

  const plaque = canvasTexture(512, 160, (c, W, H) => {
    const grd = c.createLinearGradient(0, 0, W, H);
    grd.addColorStop(0, '#e9c86f');
    grd.addColorStop(1, '#b8892f');
    c.fillStyle = grd;
    c.fillRect(0, 0, W, H);
    centerText(c, 'SARVAM BUILDATHON 2026', 58, '700 38px Georgia, serif', '#3a2a0a', W);
    centerText(c, '3RD PLACE', 112, '700 40px Georgia, serif', '#3a2a0a', W);
  });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.019), new THREE.MeshStandardMaterial({ map: plaque, metalness: 0.8, roughness: 0.35 }));
  pl.position.set(0, 0.015, 0.0376);
  g.add(pl);

  const pts = [
    [0.0, 0.0], [0.022, 0.0], [0.02, 0.004], [0.008, 0.01], [0.006, 0.04], [0.009, 0.05],
    [0.012, 0.055], [0.03, 0.065], [0.038, 0.09], [0.04, 0.115], [0.041, 0.125], [0.038, 0.125],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), gold);
  cup.material.side = THREE.DoubleSide;
  cup.position.y = 0.03;
  g.add(cup);
  for (const s of [1, -1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0028, 12, 32, Math.PI * 1.1), gold);
    handle.position.set(s * 0.039, 0.135, 0);
    handle.rotation.z = s > 0 ? -Math.PI * 0.55 : Math.PI * 0.45;
    if (s < 0) handle.rotation.y = Math.PI;
    g.add(handle);
  }
  const star = new THREE.Mesh(new THREE.CircleGeometry(0.012, 5), gold);
  star.position.set(0, 0.125, 0.0395);
  star.rotation.x = -0.25;
  g.add(star);
  return g;
}

// --- Google AI Builder Cup: envelope with Singapore stamps, boarding pass ----
function stampTexture(bg, accent, label, seed) {
  return canvasTexture(240, 290, (c, W, H) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, W, H);
    // perforations
    c.fillStyle = '#ece8df';
    for (let x = 0; x <= W; x += 20) {
      c.beginPath(); c.arc(x, 0, 8, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(x, H, 8, 0, Math.PI * 2); c.fill();
    }
    for (let y = 0; y <= H; y += 20) {
      c.beginPath(); c.arc(0, y, 8, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(W, y, 8, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = bg;
    c.fillRect(22, 22, W - 44, H - 44);
    const rnd = seededRandom(seed);
    c.fillStyle = accent;
    c.beginPath();
    c.arc(W / 2, H / 2 - 10, 50 + rnd() * 10, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fillRect(40, H / 2 + 20, W - 80, 6);
    centerText(c, label, H - 50, '700 26px "Helvetica Neue", Arial, sans-serif', '#ffffff', W);
  });
}

function envelope() {
  const g = new THREE.Group();
  const w = 0.22, d = 0.115;
  const tex = canvasTexture(1100, 575, (c, W, H) => {
    paperNoise(c, W, H, '#f3ede0', 31);
    c.strokeStyle = 'rgba(0,0,0,0.08)';
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(W / 2, H * 0.55); c.lineTo(W, 0); c.stroke();
    c.font = 'italic 38px "Bradley Hand", "Marker Felt", cursive';
    c.fillStyle = '#2a2f6b';
    c.textAlign = 'left';
    c.fillText('Aakanksha Singh', 330, 360);
    c.fillText('Grand Finale, Google AI Builder Cup', 330, 410);
    c.fillText('Singapore', 330, 460);
    // postmark
    c.strokeStyle = 'rgba(40,40,60,0.6)';
    c.lineWidth = 4;
    c.beginPath(); c.arc(760, 120, 70, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(760, 120, 52, 0, Math.PI * 2); c.stroke();
    centerText(c, 'SINGAPORE', 112, '700 18px "Courier New", monospace', 'rgba(40,40,60,0.7)', 1520);
    centerText(c, '2026', 140, '700 22px "Courier New", monospace', 'rgba(40,40,60,0.7)', 1520);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      for (let x = 840; x < 1080; x += 10) c.lineTo(x, 85 + i * 20 + Math.sin(x * 0.06) * 6);
      c.stroke();
    }
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.003, d), [plain('#efe8da'), plain('#efe8da'), paperMat(tex), plain('#efe8da'), plain('#efe8da'), plain('#efe8da')]);
  body.position.y = 0.0015;
  g.add(body);

  const stamps = [
    ['#a85a45', '#e3c690', 'SINGAPORE', 41, 0.077, -0.03, 0.06],
    ['#4d6b88', '#c4d3d8', '2026', 42, 0.047, -0.031, -0.05],
  ];
  for (const [bg, acc, label, seed, x, z, r] of stamps) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.026, 0.031), paperMat(stampTexture(bg, acc, label, seed)));
    s.rotation.x = -Math.PI / 2;
    s.rotation.z = r;
    s.position.set(x, 0.0032, z);
    g.add(s);
  }
  return g;
}

function looseStamps() {
  const g = new THREE.Group();
  const list = [
    ['#5b7a5c', '#e2d9a8', 'AI', 51, 0, 0, 0.4],
    ['#7a5a72', '#e3c3c6', 'SG', 52, 0.034, 0.012, -0.25],
    ['#b98445', '#f1e2bf', 'BUILD', 53, 0.012, 0.042, 0.9],
  ];
  for (const [bg, acc, label, seed, x, z, r] of list) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.0006, 0.031), [plain('#fff'), plain('#fff'), paperMat(stampTexture(bg, acc, label, seed)), plain('#fff'), plain('#fff'), plain('#fff')]);
    s.rotation.y = r;
    s.position.set(x, 0.0003 + x * 0.01, z);
    g.add(s);
  }
  return g;
}

function boardingPass() {
  const tex = canvasTexture(1000, 400, (c, W, H) => {
    c.fillStyle = '#fbfbf8';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#3d5a80';
    c.fillRect(0, 0, W, 70);
    centerText(c, 'BOARDING PASS', 36, '700 34px "Helvetica Neue", Arial, sans-serif', '#ffffff', W - 260);
    c.textAlign = 'left';
    c.fillStyle = '#111';
    c.font = '700 88px "Helvetica Neue", Arial, sans-serif';
    c.fillText('→ SIN', 60, 190);
    c.font = '24px "Helvetica Neue", Arial, sans-serif';
    c.fillStyle = '#555';
    c.fillText('PASSENGER', 60, 250);
    c.fillText('EVENT', 60, 320);
    c.fillStyle = '#111';
    c.font = '600 30px "Helvetica Neue", Arial, sans-serif';
    c.fillText('SINGH / AAKANKSHA', 60, 285);
    c.fillText('Google AI Builder Cup 2026 · Grand Finale', 60, 355);
    c.setLineDash([10, 10]);
    c.strokeStyle = '#bbb';
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(740, 70); c.lineTo(740, H); c.stroke();
    c.setLineDash([]);
    const rnd = seededRandom(77);
    for (let x = 790; x < 960; x += 4) {
      c.fillStyle = '#111';
      if (rnd() > 0.45) c.fillRect(x, 130, rnd() > 0.5 ? 3 : 2, 200);
    }
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.0008, 0.08), [plain('#fff'), plain('#fff'), paperMat(tex), plain('#fff'), plain('#fff'), plain('#fff')]);
  m.position.y = 0.0004;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

// --- Skills: Java mug on a cork coaster ---------------------------------------
function javaMug() {
  const g = new THREE.Group();
  const coasterTex = canvasTexture(512, 512, (c, W, H) => {
    const rnd = seededRandom(61);
    c.fillStyle = '#b88a5a';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(90,55,25,0.25)' : 'rgba(230,195,150,0.25)';
      c.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 3, 2 + rnd() * 3);
    }
    centerText(c, '{ Java }', 455, '700 46px Menlo, monospace', 'rgba(60,30,10,0.85)', W);
  });
  const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 64), [plain('#a77c4f', 0.95), paperMat(coasterTex), plain('#a77c4f')]);
  coaster.position.y = 0.002;
  g.add(coaster);

  const label = canvasTexture(1024, 256, (c, W, H) => {
    const rr = seededRandom(66);
    c.fillStyle = '#e6dfd3';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = `rgba(70,55,40,${0.2 + rr() * 0.4})`;
      c.fillRect(rr() * W, rr() * H, 1 + rr() * 1.5, 1 + rr() * 1.5);
    }
    // Darker dipped rim band.
    c.fillStyle = '#7a5a45';
    c.fillRect(0, 0, W, 22);
    centerText(c, 'Java', 140, 'italic 600 64px Georgia, serif', 'rgba(70,45,30,0.85)', W * 0.5);
  });
  const ceramic = new THREE.MeshPhysicalMaterial({ color: '#e6dfd3', roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const r = 0.036, h = 0.085;
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r * 0.95, h, 64, 1, true),
    new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3, side: THREE.DoubleSide }),
  );
  body.position.y = 0.004 + h / 2;
  body.rotation.y = Math.PI * 0.5;
  g.add(body);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(r * 0.95, 64), ceramic);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = 0.006;
  g.add(bottom);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(r - 0.0015, 0.0018, 12, 64), ceramic);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.004 + h;
  g.add(lip);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.003, r * 0.93, h - 0.01, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: '#f4efe8', roughness: 0.2, clearcoat: 1, side: THREE.BackSide }));
  inner.position.y = 0.009 + (h - 0.01) / 2;
  g.add(inner);

  const coffee = canvasTexture(256, 256, (c, W, H) => {
    const grd = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2);
    grd.addColorStop(0, '#c99868');
    grd.addColorStop(0.35, '#8a5a34');
    grd.addColorStop(1, '#3b2214');
    c.fillStyle = grd;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(245,225,195,0.8)';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(W / 2, 70);
    c.bezierCurveTo(60, 110, 90, 190, W / 2, 200);
    c.bezierCurveTo(166, 190, 196, 110, W / 2, 70);
    c.stroke();
  });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(r - 0.003, 64), new THREE.MeshPhysicalMaterial({ map: coffee, roughness: 0.15, clearcoat: 1 }));
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.004 + h - 0.012;
  g.add(surface);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 16, 40, Math.PI), ceramic);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(r + 0.001, 0.004 + h / 2, 0);
  g.add(handle);
  return g;
}

// --- About: notebook with elastic band and a pen ------------------------------
function notebook() {
  const g = new THREE.Group();
  const w = 0.15, d = 0.21;
  const coverTex = canvasTexture(600, 840, (c, W, H) => {
    const rnd = seededRandom(81);
    c.fillStyle = '#545a45';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = rnd() > 0.5 ? `rgba(0,0,0,${rnd() * 0.09})` : `rgba(255,250,230,${rnd() * 0.05})`;
      c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    // Worn corners.
    c.fillStyle = 'rgba(200,190,160,0.12)';
    for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) { c.beginPath(); c.arc(x, y, 60, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#efe6cf';
    c.fillRect(150, 300, 300, 150);
    centerText(c, 'about me', 360, 'italic 44px Georgia, serif', '#2f2a20', W);
    centerText(c, 'A. Singh', 415, '28px Georgia, serif', '#5a5040', W);
  });
  const pages = new THREE.Mesh(new THREE.BoxGeometry(w - 0.004, 0.012, d - 0.004), plain('#f6f1e4', 0.95));
  pages.position.set(0.002, 0.007, 0);
  g.add(pages);
  const cover = topTexturedBox(w, 0.0022, d, coverTex, plain('#4a4f3d', 0.8), 0.001);
  cover.position.y = 0.0145;
  g.add(cover);
  const backCover = new THREE.Mesh(new RoundedBoxGeometry(w, 0.0022, d, 2, 0.001), plain('#4a4f3d', 0.8));
  backCover.position.y = 0.0011;
  g.add(backCover);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0172, d + 0.002), plain('#1b1b1b', 0.6));
  band.position.set(w / 2 - 0.022, 0.0085, 0);
  g.add(band);
  const bookmark = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0006, 0.05), plain('#8e3b33', 0.75));
  bookmark.position.set(-0.03, 0.0003, d / 2 + 0.022);
  bookmark.rotation.y = 0.2;
  g.add(bookmark);
  return g;
}

function pen() {
  const g = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.12, 24), new THREE.MeshPhysicalMaterial({ color: '#101114', roughness: 0.2, clearcoat: 1 }));
  barrel.rotation.z = Math.PI / 2;
  g.add(barrel);
  const chrome = new THREE.MeshStandardMaterial({ color: '#d9d9de', metalness: 1, roughness: 0.15 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.006, 24), chrome);
  band.rotation.z = Math.PI / 2;
  band.position.x = 0.02;
  g.add(band);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.018, 24), chrome);
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = 0.069;
  g.add(tip);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.0016, 0.0025), chrome);
  clip.position.set(-0.035, 0.006, 0);
  g.add(clip);
  g.position.y = 0.0055;
  const wrap = new THREE.Group();
  wrap.add(g);
  return wrap;
}

// --- Contact: stack of business cards -----------------------------------------
function businessCards() {
  const g = new THREE.Group();
  const face = canvasTexture(850, 550, (c, W, H) => {
    paperNoise(c, W, H, '#fcfbf7', 91);
    c.fillStyle = '#1b1b1b';
    c.fillRect(0, H - 22, W, 22);
    c.textAlign = 'left';
    c.fillStyle = '#111';
    c.font = '600 64px Georgia, serif';
    c.fillText('Aakanksha Singh', 60, 160);
    c.font = '30px "Helvetica Neue", Arial, sans-serif';
    c.fillStyle = '#555';
    c.fillText('Software Developer · Java', 62, 215);
    c.fillStyle = '#222';
    c.font = '28px "Helvetica Neue", Arial, sans-serif';
    c.fillText('singhaakanksha065@gmail.com', 62, 400);
    c.fillText('github.com/akiecodes', 62, 445);
  });
  const rnd = seededRandom(5);
  for (let i = 0; i < 6; i++) {
    const card = topTexturedBox(0.085, 0.0004, 0.055, face, plain('#f6f4ee', 0.8));
    card.position.set((rnd() - 0.5) * 0.004, 0.0002 + i * 0.00045, (rnd() - 0.5) * 0.004);
    card.rotation.y = (rnd() - 0.5) * 0.08;
    g.add(card);
  }
  const loose = topTexturedBox(0.085, 0.0004, 0.055, face, plain('#f6f4ee', 0.8));
  loose.position.set(0.05, 0.0002, 0.035);
  loose.rotation.y = 0.5;
  g.add(loose);
  return g;
}

// --- Decorative stationery (not clickable) ------------------------------------
function pencil() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.15, 6), plain('#d3a442', 0.55));
  body.rotation.z = Math.PI / 2;
  g.add(body);
  const wood = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.018, 6), plain('#e4c08a', 0.8));
  wood.rotation.z = -Math.PI / 2;
  wood.position.x = 0.084;
  g.add(wood);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.0013, 0.005, 12), plain('#333', 0.4));
  lead.rotation.z = -Math.PI / 2;
  lead.position.x = 0.0935;
  g.add(lead);
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.0047, 0.0047, 0.01, 16), plain('#c7c7c7', 0.3, 1));
  ferrule.rotation.z = Math.PI / 2;
  ferrule.position.x = -0.08;
  g.add(ferrule);
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.01, 16), plain('#c99088', 0.9));
  eraser.rotation.z = Math.PI / 2;
  eraser.position.x = -0.09;
  g.add(eraser);
  g.position.y = 0.0045;
  const wrap = new THREE.Group();
  wrap.add(g);
  return wrap;
}

function paperClip() {
  const pts = [
    [0, 0], [0.03, 0], [0.034, 0.004], [0.03, 0.008], [0.004, 0.008], [0.0, 0.004],
    [0.004, 0.0015], [0.026, 0.0015], [0.028, 0.004], [0.026, 0.006], [0.008, 0.006],
  ].map(([x, z]) => new THREE.Vector3(x, 0.0008, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.0007, 8), plain('#c4c7cc', 0.25, 1));
}

function ruler() {
  const tex = canvasTexture(1200, 120, (c, W, H) => {
    c.fillStyle = '#f2f6f7';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#333';
    for (let i = 0; i <= 200; i++) {
      const x = 20 + i * 5.8;
      const len = i % 10 === 0 ? 40 : i % 5 === 0 ? 28 : 16;
      c.fillRect(x, 0, 1.5, len);
      if (i % 10 === 0) {
        c.font = '16px Arial';
        c.fillText(String(i / 10), x - 4, 60);
      }
    }
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.002, 0.03), [plain('#e9eef0', 0.3), plain('#e9eef0', 0.3), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.25, clearcoat: 0.6 }), plain('#e9eef0'), plain('#e9eef0'), plain('#e9eef0')]);
  m.position.y = 0.001;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

// ----------------------------------------------------------------------------
export function createProps() {
  const all = new THREE.Group();
  const interactive = [];

  const add = (obj, key) => {
    if (key) {
      section(obj, key);
      interactive.push(obj);
    }
    all.add(obj);
    return obj;
  };

  add(place(degree(), -0.31, -0.08, 0.14), 'education');
  add(place(scroll(), -0.17, 0.08, 0.5), 'education');
  add(place(ibmFolder(), 0.33, -0.1, -0.22), 'experience');
  add(place(idBadge(), 0.13, 0.03, 0.45), 'experience');
  add(place(trophy(), 0.56, -0.26, -0.35), 'sarvam');
  add(place(envelope(), -0.43, 0.22, -0.22), 'google');
  add(place(looseStamps(), -0.27, 0.29, 0.2), 'google');
  add(place(boardingPass(), -0.58, 0.06, 0.38), 'google');
  add(place(javaMug(), 0.52, 0.13, 0.3), 'skills');
  add(place(notebook(), -0.06, 0.21, 0.07), 'about');
  add(place(pen(), -0.05, 0.2, -0.55, 0.0167), 'about');
  add(place(businessCards(), 0.26, 0.27, -0.28), 'contact');

  add(place(pencil(), -0.05, -0.08, 1.35));
  add(place(paperClip(), 0.62, -0.06, 0.8));
  add(place(paperClip(), 0.65, -0.03, -0.3));
  add(place(ruler(), 0.27, 0.16, 0.08));

  all.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  for (const obj of interactive) obj.userData.baseY = obj.position.y;

  return { group: all, interactive };
}
