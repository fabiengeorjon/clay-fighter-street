import * as THREE from 'three';

let sharedClayBump: THREE.CanvasTexture | null = null;
let sharedClayRough: THREE.CanvasTexture | null = null;
let sharedClayGrain: THREE.CanvasTexture | null = null;

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.07;
    amp *= 0.5;
  }
  return v;
}

/**
 * Generates shared procedural clay bump + roughness textures with
 * hand-pressed thumbprint swirls and organic plasticine pitting.
 */
export function getClayTextures(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  grainMap: THREE.CanvasTexture;
} {
  if (sharedClayBump && sharedClayRough && sharedClayGrain) {
    return { bumpMap: sharedClayBump, roughnessMap: sharedClayRough, grainMap: sharedClayGrain };
  }

  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = size;
  grainCanvas.height = size;
  const gCtx = grainCanvas.getContext('2d')!;
  const gImg = gCtx.createImageData(size, size);

  // Create subtle thumbprint whorl centers
  const whorls = [
    { x: 0.25, y: 0.3, r: 0.25 },
    { x: 0.72, y: 0.65, r: 0.28 },
    { x: 0.5, y: 0.15, r: 0.22 },
    { x: 0.18, y: 0.82, r: 0.24 },
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;

      const n1 = fbm2D(u * 9.0, v * 9.0);
      const n2 = fbm2D(u * 26.0 + 3.1, v * 26.0 + 7.4);

      let ridge = 0;
      for (const w of whorls) {
        const dx = u - w.x;
        const dy = v - w.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < w.r) {
          const falloff = 1 - dist / w.r;
          const wave = Math.sin(dist * 155 + n1 * 5.0) * 0.5 + 0.5;
          ridge += wave * falloff * falloff * 0.35;
        }
      }

      const bumpVal = Math.max(0, Math.min(255, Math.floor((n1 * 0.5 + n2 * 0.25 + ridge) * 255)));
      const roughVal = Math.max(165, Math.min(245, Math.floor((0.72 + n2 * 0.24 - ridge * 0.16) * 255)));
      // Subtle hand-kneaded clay mottling (218..255) so colors have rich organic warmth
      const grainVal = Math.max(208, Math.min(255, Math.floor((0.83 + n1 * 0.14 + n2 * 0.06 - ridge * 0.04) * 255)));

      const idx = (y * size + x) * 4;
      bImg.data[idx] = bumpVal;
      bImg.data[idx + 1] = bumpVal;
      bImg.data[idx + 2] = bumpVal;
      bImg.data[idx + 3] = 255;

      rImg.data[idx] = roughVal;
      rImg.data[idx + 1] = roughVal;
      rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;

      gImg.data[idx] = grainVal;
      gImg.data[idx + 1] = Math.max(200, grainVal - 3);
      gImg.data[idx + 2] = Math.max(195, grainVal - 8);
      gImg.data[idx + 3] = 255;
    }
  }

  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  gCtx.putImageData(gImg, 0, 0);

  sharedClayBump = new THREE.CanvasTexture(bumpCanvas);
  sharedClayBump.wrapS = THREE.RepeatWrapping;
  sharedClayBump.wrapT = THREE.RepeatWrapping;
  sharedClayBump.repeat.set(2.5, 2.5);

  sharedClayRough = new THREE.CanvasTexture(roughCanvas);
  sharedClayRough.wrapS = THREE.RepeatWrapping;
  sharedClayRough.wrapT = THREE.RepeatWrapping;
  sharedClayRough.repeat.set(2.5, 2.5);

  sharedClayGrain = new THREE.CanvasTexture(grainCanvas);
  sharedClayGrain.wrapS = THREE.RepeatWrapping;
  sharedClayGrain.wrapT = THREE.RepeatWrapping;
  sharedClayGrain.repeat.set(2.5, 2.5);
  sharedClayGrain.colorSpace = THREE.SRGBColorSpace;

  return { bumpMap: sharedClayBump, roughnessMap: sharedClayRough, grainMap: sharedClayGrain };
}

export interface ClayMaterialOptions {
  color: number | string;
  roughness?: number;
  bumpScale?: number;
  metalness?: number;
  emissive?: number | string;
  emissiveIntensity?: number;
  clearcoat?: number;
  sheen?: number;
}

/**
 * Creates a plasticine / modeling-clay MeshPhysicalMaterial with subtle warm sheen,
 * organic thumbprint bump, and matte-satin roughness.
 */
export function makeClayMaterial(opts: ClayMaterialOptions): THREE.MeshPhysicalMaterial {
  const { bumpMap, roughnessMap, grainMap } = getClayTextures();
  return new THREE.MeshPhysicalMaterial({
    color: opts.color,
    map: grainMap,
    roughness: opts.roughness ?? 0.84,
    metalness: opts.metalness ?? 0.02,
    bumpMap,
    bumpScale: (opts.bumpScale ?? 0.024) * 2.8,
    roughnessMap,
    sheen: opts.sheen ?? 0.34,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(0xffe6c4),
    clearcoat: opts.clearcoat ?? 0.05,
    clearcoatRoughness: 0.6,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

/**
 * Displaces vertices smoothly along their normals so geometry looks hand-sculpted
 * out of organic clay rather than sterile geometric primitives.
 */
export function sculptGeometry<T extends THREE.BufferGeometry>(
  geom: T,
  amplitude = 0.03,
  frequency = 3.2,
  seed = 1.0
): T {
  const pos = geom.attributes.position;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  // Compute normals first if missing
  if (!geom.attributes.normal) {
    geom.computeVertexNormals();
  }
  const norm = geom.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(norm, i);

    const p = v.clone().multiplyScalar(frequency);
    const wave1 =
      Math.sin(p.x + seed * 1.7) * Math.cos(p.y * 1.13 + seed * 2.3) * Math.sin(p.z * 0.91 + seed);
    const wave2 =
      Math.sin(p.x * 2.3 - p.z * 1.9 + seed * 3.1) * Math.cos(p.y * 2.1 + seed * 0.7) * 0.45;
    const disp = (wave1 + wave2) * amplitude;

    v.addScaledVector(n, disp);
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a hand-sculpted clay sphere/blob with optional non-uniform scale.
 */
export function makeClayBlob(
  radius: number,
  detail = 14,
  lumpAmp = 0.045,
  freq = 3.6,
  seed = 1
): THREE.SphereGeometry {
  const g = new THREE.SphereGeometry(radius, detail, Math.max(8, Math.floor(detail * 0.75)));
  return sculptGeometry(g, radius * lumpAmp, freq / Math.max(0.2, radius), seed);
}

/**
 * Creates a hand-sculpted clay capsule (limbs, torso, fingers).
 */
export function makeClayCapsule(
  radius: number,
  length: number,
  lumpAmp = 0.05,
  seed = 1
): THREE.CapsuleGeometry {
  const g = new THREE.CapsuleGeometry(radius, length, 6, 12);
  return sculptGeometry(g, radius * lumpAmp, 3.2 / Math.max(0.2, radius), seed);
}
