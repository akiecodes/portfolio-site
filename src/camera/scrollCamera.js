import * as THREE from 'three';
import { TABLE } from '../scene/table.js';

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const { clamp, lerp, degToRad } = THREE.MathUtils;

// Scroll progress 0..1 drives the camera from a low side view of the table to
// directly overhead. The camera always looks at the table's centre.
export function createScrollCamera(camera) {
  // Aim above the table at the start so it sits in the lower-middle, below the title.
  const startTarget = new THREE.Vector3(0, 1.05, 0);
  const endTarget = new THREE.Vector3(0, TABLE.height, 0);
  const target = new THREE.Vector3();
  const sph = new THREE.Spherical();

  function distances() {
    const tv = Math.tan(degToRad(camera.fov / 2));
    const a = camera.aspect;
    // Start: table small and centred, plenty of white around it.
    const start = Math.max(5.2, (TABLE.width * 1.9) / (2 * tv * a));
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
      const polar = lerp(degToRad(83), 0.0015, t);
      // Radius eases faster at the end so the top-down view lands on the tabletop.
      const radius = lerp(start, end, Math.pow(t, 0.8));
      // Start a little to the right so the window wall is in view, swing further
      // on the way up, and end square to the front at the top.
      const azimuth = 0.32 * (1 - t) + Math.sin(Math.PI * t) * 0.3;
      sph.set(radius, polar, azimuth);
      camera.position.setFromSpherical(sph).add(target);
      camera.lookAt(target);
    },
  };
}
