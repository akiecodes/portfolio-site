import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

function rod(a, b, r, mat) {
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
  return m;
}

// Architect-style desk lamp built in its own local space: the arm reaches along +x.
// Place it with `position` and face it with `lookAtXZ`.
export function createLamp() {
  const group = new THREE.Group();

  const body = new THREE.MeshPhysicalMaterial({
    color: '#1c1c1e',
    metalness: 0.55,
    roughness: 0.38,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
  });
  const brass = new THREE.MeshStandardMaterial({ color: '#c9a25a', metalness: 1, roughness: 0.28 });
  const inner = new THREE.MeshStandardMaterial({
    color: '#fff7ea',
    roughness: 0.6,
    side: THREE.BackSide,
    emissive: '#ffd9a0',
    emissiveIntensity: 0.15,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.016, 48), body);
  base.position.y = 0.008;
  group.add(base);
  const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.014, 32), brass);
  baseCap.position.y = 0.023;
  group.add(baseCap);

  const A = new THREE.Vector3(0, 0.03, 0);
  const B = new THREE.Vector3(-0.07, 0.36, 0);
  const C = new THREE.Vector3(0.2, 0.44, 0);
  group.add(rod(A, B, 0.0065, body));
  group.add(rod(B, C, 0.0065, body));
  // A thin parallel spring rod makes it read as an architect lamp.
  group.add(rod(A.clone().add(new THREE.Vector3(0.012, 0.02, 0.008)), B.clone().add(new THREE.Vector3(0.012, -0.02, 0.008)), 0.0022, brass));

  for (const p of [A, B, C]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.024, 24), brass);
    knob.rotation.x = Math.PI / 2;
    knob.position.copy(p);
    group.add(knob);
  }

  // Head: shade opens along +z of the head group, which is turned to aim at the desk.
  const head = new THREE.Group();
  head.position.copy(C);
  const aim = new THREE.Vector3(0.36, 0.0, 0).sub(C).normalize();
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), aim);
  group.add(head);

  const shadeGeo = new THREE.CylinderGeometry(0.082, 0.026, 0.12, 64, 1, true);
  shadeGeo.rotateX(Math.PI / 2);
  shadeGeo.translate(0, 0, 0.065);
  const shadeOuter = new THREE.Mesh(shadeGeo, body);
  const shadeInner = new THREE.Mesh(shadeGeo, inner);
  head.add(shadeOuter, shadeInner);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.03, 24), body);
  neck.rotation.x = Math.PI / 2;
  neck.position.z = 0;
  head.add(neck);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.0025, 12, 64), brass);
  rim.position.z = 0.125;
  head.add(rim);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff3d6',
    emissive: '#ffd79a',
    emissiveIntensity: 2.5,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.024, 32, 16), bulbMat);
  bulb.position.z = 0.075;
  head.add(bulb);

  // Warm spot light from the bulb towards the desk, plus a faint glow point light.
  const spot = new THREE.SpotLight('#ffcf8f', 4, 4, THREE.MathUtils.degToRad(52), 0.6, 1.6);
  spot.position.set(0, 0, 0.06);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0006;
  spot.shadow.normalBias = 0.01;
  spot.shadow.camera.near = 0.03;
  spot.shadow.radius = 4;
  head.add(spot);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, 0, 1);
  head.add(spotTarget);
  spot.target = spotTarget;

  // Light that escapes the shade and spills warmly into the room.
  const spill = new THREE.PointLight('#ffbf73', 0.35, 3.5, 1.6);
  spill.position.set(0, 0, 0.09);
  head.add(spill);

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o !== bulb;
      o.receiveShadow = true;
    }
  });

  return {
    group,
    spot,
    bulbMat,
    // 0 = off, 1 = fully on.
    setGlow(t) {
      spot.intensity = 1.5 * t;
      spill.intensity = 0.18 * t;
      bulbMat.emissiveIntensity = 0.05 + 6 * t;
      inner.emissiveIntensity = 0.02 + 0.5 * t;
    },
    // Rotate about y so the arm (+x local) points towards (x, z).
    lookAtXZ(x, z) {
      const dx = x - group.position.x;
      const dz = z - group.position.z;
      group.rotation.y = -Math.atan2(dz, dx);
    },
  };
}
