import * as THREE from 'three';

// Deterministic random so the desk looks the same on every load.
export function seededRandom(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTexture(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Medium brown oak. Grain runs along x. With `planks` > 1 the area is split into
// glued boards (bands along y), each with its own tone, cathedral figure and a hairline seam.
export function drawOak(g, w, h, seed = 7, planks = 1) {
  const rnd = seededRandom(seed);
  const boardH = h / planks;

  for (let b = 0; b < planks; b++) {
    const y0 = b * boardH;
    g.save();
    g.beginPath();
    g.rect(0, y0, w, boardH);
    g.clip();

    // Each board a slightly different brown.
    const tone = rnd();
    const r = Math.round(150 + tone * 22);
    const gg = Math.round(92 + tone * 16);
    const bb = Math.round(48 + tone * 10);
    g.fillStyle = `rgb(${r},${gg},${bb})`;
    g.fillRect(0, y0, w, boardH);

    // Soft tonal streaks.
    for (let i = 0; i < 30; i++) {
      const y = y0 + rnd() * boardH;
      const bh = 4 + rnd() * boardH * 0.35;
      g.fillStyle = rnd() > 0.5
        ? `rgba(205,150,92,${0.05 + rnd() * 0.1})`
        : `rgba(92,52,24,${0.05 + rnd() * 0.1})`;
      g.fillRect(0, y, w, bh);
    }

    // Cathedral figure: nested half-ellipses opening along the grain.
    const cathedrals = 1 + Math.floor(rnd() * 2);
    for (let c = 0; c < cathedrals; c++) {
      const xc = w * (0.15 + rnd() * 0.7);
      const yc = y0 + boardH * (0.35 + rnd() * 0.3);
      const dir = rnd() > 0.5 ? 1 : -1;
      for (let k = 1; k < 14; k++) {
        g.beginPath();
        const rx = k * (18 + rnd() * 10) + 40;
        const ry = k * (boardH * 0.035);
        g.ellipse(xc, yc, rx, ry, 0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, dir > 0 ? (3 * Math.PI) / 2 : Math.PI / 2);
        g.lineTo(dir > 0 ? w : 0, yc + ry);
        g.moveTo(xc, yc - ry);
        g.lineTo(dir > 0 ? w : 0, yc - ry);
        g.strokeStyle = `rgba(70,38,16,${0.08 + rnd() * 0.12})`;
        g.lineWidth = 1 + rnd() * 2.2;
        g.stroke();
      }
    }

    // Straight-ish grain lines.
    const lines = Math.round(900 / planks) + 120;
    for (let i = 0; i < lines; i++) {
      const ly = y0 + rnd() * boardH;
      const amp = 0.5 + rnd() * 5;
      const freq = 0.0015 + rnd() * 0.004;
      const phase = rnd() * Math.PI * 2;
      g.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const y = ly + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 3.3 + phase) * amp * 0.25;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokeStyle = `rgba(${62 + rnd() * 30},${34 + rnd() * 16},16,${0.04 + rnd() * 0.12})`;
      g.lineWidth = 0.4 + rnd() * 1.4;
      g.stroke();
    }

    // Open pores and medullary flecks typical of oak.
    for (let i = 0; i < 12000 / planks; i++) {
      g.fillStyle = `rgba(55,30,12,${0.1 + rnd() * 0.2})`;
      g.fillRect(rnd() * w, y0 + rnd() * boardH, 2 + rnd() * 8, 0.8);
    }
    for (let i = 0; i < 160 / planks; i++) {
      g.fillStyle = `rgba(215,170,115,${0.15 + rnd() * 0.2})`;
      g.fillRect(rnd() * w, y0 + rnd() * boardH, 6 + rnd() * 18, 1.2 + rnd() * 1.5);
    }
    g.restore();

    if (b > 0) {
      g.fillStyle = 'rgba(40,20,8,0.55)';
      g.fillRect(0, y0 - 0.75, w, 1.5);
    }
  }
}

export function makeWood({ rotate = false, repeat = [1, 1], seed = 7, planks = 1, size = [1024, 512] } = {}) {
  const map = canvasTexture(size[0], size[1], (g, w, h) => drawOak(g, w, h, seed, planks));
  const bump = new THREE.CanvasTexture(map.image);
  bump.anisotropy = 8;
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
    if (rotate) {
      t.center.set(0.5, 0.5);
      t.rotation = Math.PI / 2;
    }
  }
  return { map, bump };
}

// Paper with a faint fibre noise.
export function paperNoise(g, w, h, base = '#f7f3ea', seed = 3) {
  const rnd = seededRandom(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 60; i++) {
    g.fillStyle = `rgba(120,100,70,${rnd() * 0.035})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1);
  }
}

export function centerText(g, text, y, font, color, w) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, y);
}

// Soft radial blob used as a contact shadow under objects.
export function radialShadow(inner = 0.0, alpha = 0.55) {
  return canvasTexture(
    256,
    256,
    (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, w * inner, w / 2, h / 2, w / 2);
      grd.addColorStop(0, `rgba(0,0,0,${alpha})`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    },
    { srgb: false },
  );
}
