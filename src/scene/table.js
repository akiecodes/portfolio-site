import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeWood, radialShadow } from './textures.js';

export const TABLE = { width: 1.5, depth: 0.82, height: 0.75, top: 0.032 };

// Oiled solid oak: satin clearcoat, a faint anisotropic sheen along the grain.
function oak(opts, extra = {}) {
  const { map, bump } = makeWood(opts);
  return new THREE.MeshPhysicalMaterial({
    map,
    bumpMap: bump,
    bumpScale: 0.9,
    roughness: 0.56,
    // Hand-rubbed oil rather than lacquer: a low, soft coat and restrained
    // reflections, so the grain stays deep even at grazing angles.
    clearcoat: 0.12,
    clearcoatRoughness: 0.45,
    specularIntensity: 0.45,
    envMapIntensity: 0.55,
    sheen: 0.12,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#b9773d'),
    anisotropy: 0.25,
    ...extra,
  });
}

// Tabletop: a rounded-corner slab with eased edges, UVs projected from above so
// the grain runs the length of the top and wraps naturally over its edges.
function topGeometry(w, d, t) {
  const bevel = 0.007;
  const r = 0.035;
  const W = w - 2 * bevel, D = d - 2 * bevel;
  const s = new THREE.Shape();
  s.moveTo(-W / 2 + r, -D / 2);
  s.lineTo(W / 2 - r, -D / 2);
  s.quadraticCurveTo(W / 2, -D / 2, W / 2, -D / 2 + r);
  s.lineTo(W / 2, D / 2 - r);
  s.quadraticCurveTo(W / 2, D / 2, W / 2 - r, D / 2);
  s.lineTo(-W / 2 + r, D / 2);
  s.quadraticCurveTo(-W / 2, D / 2, -W / 2, D / 2 - r);
  s.lineTo(-W / 2, -D / 2 + r);
  s.quadraticCurveTo(-W / 2, -D / 2, -W / 2 + r, -D / 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: t - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 6,
    curveSegments: 18,
  });
  geo.translate(0, 0, -(t - 2 * bevel) / 2);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, 1 - (p.getZ(i) + d / 2) / d);
  geo.computeVertexNormals();
  return geo;
}

export function createTable() {
  const { width, depth, height, top } = TABLE;
  const group = new THREE.Group();

  const topMat = oak({ seed: 11, planks: 3, size: [2048, 1024] });
  const legMat = oak({ seed: 23, rotate: true, repeat: [0.35, 1] });
  const railMat = oak({ seed: 31, repeat: [0.6, 0.18] });
  const brass = new THREE.MeshPhysicalMaterial({ color: '#c8a066', metalness: 1, roughness: 0.26, clearcoat: 0.3 });

  const slab = new THREE.Mesh(topGeometry(width, depth, top), topMat);
  slab.position.y = height - top / 2;
  group.add(slab);

  // Frame sits 8 mm below the top: a thin shadow reveal makes the top appear to float.
  const reveal = 0.008;
  const railH = 0.07, railT = 0.022;
  const railTop = height - top - reveal;
  const inset = 0.095;
  const lx = width / 2 - inset, lz = depth / 2 - inset;
  const railY = railTop - railH / 2;
  const longRail = new RoundedBoxGeometry(2 * lx, railH, railT, 3, 0.004);
  const shortRail = new RoundedBoxGeometry(railT, railH, 2 * lz, 3, 0.004);
  for (const s of [1, -1]) {
    const a = new THREE.Mesh(longRail, railMat);
    a.position.set(0, railY, s * lz);
    group.add(a);
    const b = new THREE.Mesh(shortRail, railMat);
    b.position.set(s * lx, railY, 0);
    group.add(b);
  }
  // Hidden cleats carry the top over the reveal.
  const cleat = new THREE.Mesh(new THREE.BoxGeometry(2 * lx - 0.1, reveal, 2 * lz - 0.1), railMat);
  cleat.position.y = railTop + reveal / 2;
  group.add(cleat);

  // Round tapered legs, splayed a few degrees outwards, with brass sabots.
  const splay = THREE.MathUtils.degToRad(5);
  const rTop = 0.027, rBot = 0.0165, sabot = 0.04;
  const feet = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const attach = new THREE.Vector3(sx * lx, railTop, sz * lz);
    const dir = new THREE.Vector3(sx * Math.tan(splay), -1, sz * Math.tan(splay) * 0.6).normalize();
    const len = railTop / -dir.y;
    const legGeo = new THREE.CylinderGeometry(rTop, rBot, len, 40, 1);
    legGeo.translate(0, -len / 2, 0);
    const leg = new THREE.Group();
    leg.position.copy(attach);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    leg.add(new THREE.Mesh(legGeo, legMat));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rBot + 0.0012, rBot + 0.0008, sabot, 40), brass);
    cap.position.y = -len + sabot / 2;
    leg.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rBot + 0.0017, 0.0012, 10, 40), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -len + sabot;
    leg.add(ring);
    group.add(leg);
    feet.push(attach.clone().addScaledVector(dir, len));
  }

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // Contact shadows: dark and tight under each foot; a broad soft pool under the table.
  const footMat = new THREE.MeshBasicMaterial({ map: radialShadow(0, 0.75), transparent: true, depthWrite: false });
  for (const f of feet) {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), footMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(f.x, 0.001, f.z);
    pad.userData.noAO = true;
    group.add(pad);
  }
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.3, depth * 1.6),
    new THREE.MeshBasicMaterial({ map: radialShadow(0.05, 0.22), transparent: true, depthWrite: false }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.0006;
  pool.userData.noAO = true;
  group.add(pool);

  return group;
}
