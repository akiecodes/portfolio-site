import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Seamless studio: the page colour shows through a transparent canvas, so the
// only thing drawn around the table is its shadow. Lighting is a product shoot:
// one large soft key, a gentle fill, and a rim light that draws the edges.
export function createEnvironment(scene, renderer) {
  scene.background = null;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.4;

  // Shadow-only floor. It ignores the desk lamp's spot shadow, otherwise the
  // tabletop would throw a hard secondary shadow from the lamp.
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.38, color: '#2a2118' });
  floorMat.onBeforeCompile = (shader) => {
    const chunk = THREE.ShaderChunk.shadowmask_pars_fragment.replaceAll('#if NUM_SPOT_LIGHT_SHADOWS > 0', '#if 0');
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmask_pars_fragment>', chunk);
  };
  floorMat.customProgramCacheKey = () => 'floor-dir-shadow-only';
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.noAO = true;
  scene.add(floor);

  const hemi = new THREE.HemisphereLight('#fffaf2', '#d9cfc2', 0.4);
  scene.add(hemi);

  // Key: high, front-left, very soft. Throws the shadow back and to the right.
  const key = new THREE.DirectionalLight('#fff2e2', 2.1);
  key.position.set(-1.1, 6, 1.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); // coarse map + wide filter = soft studio penumbra
  Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 1, far: 14 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 14;
  key.shadow.blurSamples = 24;
  scene.add(key);

  // Fill from the right, no shadow, keeps the leg facing away from the key readable.
  const fill = new THREE.DirectionalLight('#f3ecff', 0.6);
  fill.position.set(3, 2, 1.5);
  scene.add(fill);

  // Rim from behind: a thin highlight along the tabletop edge and the leg tapers.
  const rim = new THREE.DirectionalLight('#ffffff', 1.4);
  rim.position.set(0.5, 2.2, -4);
  scene.add(rim);

  return { floor, key, hemi };
}
