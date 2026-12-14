import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// White studio: white background, an invisible floor that only shows shadows,
// soft image-based light plus a key light that casts the table's shadow.
export function createEnvironment(scene, renderer) {
  scene.background = new THREE.Color('#ffffff');

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  // Shadow-only floor. It ignores the desk lamp's spot shadow, otherwise the
  // tabletop would throw a huge shadow from the lamp onto the floor.
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.12 });
  floorMat.onBeforeCompile = (shader) => {
    const chunk = THREE.ShaderChunk.shadowmask_pars_fragment.replaceAll('#if NUM_SPOT_LIGHT_SHADOWS > 0', '#if 0');
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmask_pars_fragment>', chunk);
  };
  floorMat.customProgramCacheKey = () => 'floor-dir-shadow-only';
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const hemi = new THREE.HemisphereLight('#ffffff', '#e9e4dc', 0.9);
  scene.add(hemi);

  const key = new THREE.DirectionalLight('#fffaf2', 2.2);
  key.position.set(1.0, 5.5, 1.4);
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
  key.shadow.radius = 6;
  key.shadow.blurSamples = 16;
  scene.add(key);

  return { floor, key, hemi };
}
