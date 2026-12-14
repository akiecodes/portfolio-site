import * as THREE from 'three';
import { TABLE } from '../scene/table.js';

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const { clamp, lerp, degToRad } = THREE.MathUtils;

// Scroll progress 0..1 drives the camera from a low side view of the table to
// directly overhead. The camera always looks at the table's centre.
export function createScrollCamera(camera) {
  // Aim above the table at the start so it sits in the lower-middle, below the title.
  const startTarget = new THREE.Vector3(0, 0.66, 0);
  const endTarget = new THREE.Vector3(0, TABLE.height, 0);
  const target = new THREE.Vector3();
  const sph = new THREE.Spherical();

  function distances() {
    const tv = Math.tan(degToRad(camera.fov / 2));
    const a = camera.aspect;
    // Start: a product shot. The table spans a little under half the width,
    // with the lamp's height comfortably inside the frame.
    const start = Math.max(3.0, TABLE.width / (0.46 * 2 * tv * a), 1.3 / (0.62 * 2 * tv));
    // End: the tabletop fills the frame with a small margin.
    const end = Math.max((TABLE.depth * 1.22) / (2 * tv), (TABLE.width * 1.1) / (2 * tv * a));
    return { start, end };
  }

  return {
    // p: smoothed scroll progress 0..1
    update(p) {
      const t = easeInOutCubic(clamp(p, 0, 1));
      const { start, end } = distances();
      target.lerpVectors(startTarget, endTarget, t);
      const polar = lerp(degToRad(80), 0.0015, t);
      // Radius eases faster at the end so the top-down view lands on the tabletop.
      const radius = lerp(start, end, Math.pow(t, 0.8));
      // Nearly frontal at the start, a slow swing on the way up, square at the top.
      const azimuth = 0.1 * (1 - t) + Math.sin(Math.PI * t) * 0.35;
      sph.set(radius, polar, azimuth);
      camera.position.setFromSpherical(sph).add(target);
      camera.lookAt(target);
    },
  };
}
