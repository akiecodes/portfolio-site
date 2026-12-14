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

// Light oak: warm base, soft tonal bands, wavy grain lines and pores, grain along x.
export function drawOak(g, w, h, seed = 7) {
  const rnd = seededRandom(seed);
  g.fillStyle = '#c48f52';
  g.fillRect(0, 0, w, h);

  for (let i = 0; i < 46; i++) {
    const y = rnd() * h;
    const bh = 8 + rnd() * 90;
    const light = rnd() > 0.5;
    g.fillStyle = light
      ? `rgba(230,190,135,${0.06 + rnd() * 0.1})`
      : `rgba(150,95,50,${0.05 + rnd() * 0.08})`;
    g.fillRect(0, y, w, bh);
  }

  for (let i = 0; i < 1100; i++) {
    const y0 = rnd() * h;
    const amp = 1 + rnd() * 9;
    const freq = 0.0015 + rnd() * 0.004;
    const phase = rnd() * Math.PI * 2;
    g.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const y = y0 + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 3.3 + phase) * amp * 0.25;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokeStyle = `rgba(${105 + rnd() * 30},${60 + rnd() * 20},${28},${0.03 + rnd() * 0.11})`;
    g.lineWidth = 0.4 + rnd() * 1.6;
    g.stroke();
  }

  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(95,55,25,${0.08 + rnd() * 0.18})`;
    g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 7, 0.8);
  }
}

export function makeWood({ rotate = false, repeat = [1, 1], seed = 7 } = {}) {
  const map = canvasTexture(1024, 512, (g, w, h) => drawOak(g, w, h, seed));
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
