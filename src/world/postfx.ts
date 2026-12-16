import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const ClayFilmShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uSuperDark: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uSuperDark;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      // Subtle macro tilt-shift blur on upper/lower periphery (keeps fighter band razor-sharp!)
      float distFromBand = abs(vUv.y - 0.44);
      float blurAmt = smoothstep(0.24, 0.56, distFromBand) * 2.1;
      vec2 texel = blurAmt / uResolution;

      vec3 col = texture2D(tDiffuse, vUv).rgb;
      if (blurAmt > 0.05) {
        vec3 s1 = texture2D(tDiffuse, vUv + vec2(texel.x, texel.y)).rgb;
        vec3 s2 = texture2D(tDiffuse, vUv + vec2(-texel.x, texel.y)).rgb;
        vec3 s3 = texture2D(tDiffuse, vUv + vec2(texel.x, -texel.y)).rgb;
        vec3 s4 = texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y)).rgb;
        col = col * 0.4 + (s1 + s2 + s3 + s4) * 0.15;
      }

      // Warm golden-studio filmic grading (shifts cool cyan during Super Art!)
      vec3 warmTint = mix(vec3(1.045, 1.005, 0.945), vec3(0.92, 1.03, 1.08), uSuperDark);
      col *= warmTint;

      // Filmic S-curve contrast boost for rich plasticine depth
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.16);

      // Soft miniature lens vignette
      vec2 centered = (vUv - 0.5) * vec2(1.25, 1.15);
      float vig = 1.0 - dot(centered, centered) * 0.42;
      col *= clamp(vig, 0.58, 1.0);

      // Subtle 24fps stop-motion camera grain
      float grain = (hash12(vUv * uResolution + floor(uTime * 24.0) * 17.3) - 0.5) * 0.024;
      col += grain;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

export interface PostFxPipeline {
  render: (time: number, superDarkness: number, enabled: boolean) => void;
  resize: (width: number, height: number) => void;
}

export function createPostFx(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera
): PostFxPipeline {
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.34, // gentle glow on lanterns, sparks, Kikoken, and lightning
    0.55,
    0.82
  );
  composer.addPass(bloomPass);

  const clayFilmPass = new ShaderPass(ClayFilmShader);
  clayFilmPass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
  composer.addPass(clayFilmPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    render(time: number, superDarkness: number, enabled: boolean) {
      if (!enabled) {
        renderer.render(scene, camera);
        return;
      }
      clayFilmPass.uniforms.uTime.value = time;
      clayFilmPass.uniforms.uSuperDark.value = superDarkness;
      composer.render();
    },
    resize(width: number, height: number) {
      composer.setSize(width, height);
      bloomPass.setSize(width, height);
      clayFilmPass.uniforms.uResolution.value.set(width, height);
    },
  };
}
