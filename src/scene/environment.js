import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { canvasTexture, seededRandom } from './textures.js';

export const ROOM_COLOR = '#0b0a09';

// Dark room: near-black background, a dark floor that fades into it with fog,
// very low ambient light and a faint cool fill so the desk lamp does the work.
export function createEnvironment(scene, renderer) {
  scene.background = new THREE.Color(ROOM_COLOR);
  scene.fog = new THREE.Fog(ROOM_COLOR, 3.5, 11);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.07;

  // Subtle concrete-like floor so the lamp's light pool on the ground reads as a real surface.
  const floorTex = canvasTexture(1024, 1024, (g, w, h) => {
    const rnd = seededRandom(19);
    g.fillStyle = '#3a3733';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40000; i++) {
      const v = rnd() > 0.5 ? 255 : 0;
      g.fillStyle = `rgba(${v},${v},${v},${rnd() * 0.05})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
    }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(10, 10);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const hemi = new THREE.HemisphereLight('#7f8db0', '#1a1612', 0.22);
  scene.add(hemi);

  // Faint cool moonlight from behind, giving the table a rim and a soft floor shadow.
  const key = new THREE.DirectionalLight('#9fb2d9', 0.35);
  key.position.set(-1.5, 4.5, -2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -2.2;
  key.shadow.camera.right = 2.2;
  key.shadow.camera.top = 2.2;
  key.shadow.camera.bottom = -2.2;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 10;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  scene.add(key);

  return { floor, key, hemi };
}
