import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// Lens finish applied after tone mapping: a soft vignette and fine film grain,
// so the render reads as a photograph rather than flat vector art.
const LensShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    vignette: { value: 0.0 },
    grain: { value: 0.02 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float time, vignette, grain;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5;
      float v = smoothstep(0.85, 0.2, length(d * vec2(1.1, 1.0)));
      c.rgb *= mix(1.0 - vignette, 1.0, v);
      float n = hash(vUv * 1000.0 + fract(time) * 37.0) - 0.5;
      c.rgb += n * grain * c.a; // canvas is transparent: grain only where something is drawn
      gl_FragColor = c;
    }
  `,
};

export function createPost(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  composer.addPass(new RenderPass(scene, camera));

  // Ambient occlusion: contact darkening where objects meet the desk, floor and walls.
  const ao = new GTAOPass(scene, camera, size.x, size.y);
  ao.blendIntensity = 0.85;
  ao.updateGtaoMaterial({ radius: 0.18, distanceExponent: 1.6, thickness: 1.2, scale: 1.0, samples: 16 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  // Transparent surfaces (glass, curtain, light beam) must not occlude in the AO pass.
  const hideBase = ao._overrideVisibility.bind(ao);
  ao._overrideVisibility = function () {
    hideBase();
    scene.traverse((o) => {
      if (o.isMesh && o.visible && o.userData.noAO) {
        o.visible = false;
        this._visibilityCache.push(o);
      }
    });
  };
  composer.addPass(ao);

  composer.addPass(new OutputPass());
  const lens = new ShaderPass(LensShader);
  composer.addPass(lens);

  return {
    composer,
    render(t) {
      lens.uniforms.time.value = t;
      composer.render();
    },
    setSize(w, h) {
      composer.setSize(w, h);
      ao.setSize(w, h);
    },
  };
}
