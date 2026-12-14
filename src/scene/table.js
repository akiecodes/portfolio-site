import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeWood, radialShadow } from './textures.js';

export const TABLE = { width: 1.4, depth: 0.8, height: 0.75, top: 0.035 };

function woodMaterial(opts) {
  const { map, bump } = makeWood(opts);
  return new THREE.MeshPhysicalMaterial({
    map,
    bumpMap: bump,
    bumpScale: 0.8,
    roughness: 0.62,
    clearcoat: 0.18,
    clearcoatRoughness: 0.5,
    sheen: 0.15,
    sheenColor: new THREE.Color('#e8b47a'),
  });
}

// A square tapered leg: a 4-sided cylinder turned 45 degrees, flat shaded.
function legGeometry(h, topSide, bottomSide) {
  const geo = new THREE.CylinderGeometry(topSide / Math.SQRT2, bottomSide / Math.SQRT2, h, 4, 1);
  geo.rotateY(Math.PI / 4);
  const flat = geo.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

export function createTable() {
  const { width, depth, height, top } = TABLE;
  const group = new THREE.Group();

  const topMat = woodMaterial({ seed: 11, planks: 4, size: [2048, 1024] });
  const legMat = woodMaterial({ seed: 23, rotate: true, repeat: [0.25, 1] });
  const apronMat = woodMaterial({ seed: 31, repeat: [0.5, 0.2] });

  const tabletop = new THREE.Mesh(new RoundedBoxGeometry(width, top, depth, 4, 0.006), topMat);
  tabletop.position.y = height - top / 2;
  group.add(tabletop);

  const legH = height - top;
  const inset = 0.065;
  const legTop = 0.052;
  const legGeo = legGeometry(legH, legTop, 0.034);
  const lx = width / 2 - inset;
  const lz = depth / 2 - inset;
  for (const [x, z] of [[lx, lz], [-lx, lz], [lx, -lz], [-lx, -lz]]) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(x, legH / 2, z);
    group.add(leg);
  }

  // Apron rails between the legs, set just in from the legs' outer faces.
  const apronH = 0.085;
  const apronT = 0.02;
  const ay = height - top - apronH / 2;
  const outer = legTop / 2 - apronT / 2 - 0.004;
  const long = new RoundedBoxGeometry(2 * lx, apronH, apronT, 2, 0.003);
  const short = new RoundedBoxGeometry(apronT, apronH, 2 * lz, 2, 0.003);
  for (const s of [1, -1]) {
    const a = new THREE.Mesh(long, apronMat);
    a.position.set(0, ay, s * (lz + outer));
    group.add(a);
    const b = new THREE.Mesh(short, apronMat);
    b.position.set(s * (lx + outer), ay, 0);
    group.add(b);
  }

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // Soft ambient-occlusion pads under each foot to ground the table on the white floor.
  const padMat = new THREE.MeshBasicMaterial({
    map: radialShadow(0, 0.5),
    transparent: true,
    depthWrite: false,
  });
  for (const [x, z] of [[lx, lz], [-lx, lz], [lx, -lz], [-lx, -lz]]) {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.0095, z); // just above the rug
    group.add(pad);
  }
  const under = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.25, depth * 1.35),
    new THREE.MeshBasicMaterial({ map: radialShadow(0.1, 0.12), transparent: true, depthWrite: false }),
  );
  under.rotation.x = -Math.PI / 2;
  under.position.y = 0.009;
  group.add(under);

  return group;
}
