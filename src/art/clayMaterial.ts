import * as THREE from 'three';

let sharedNormalMap: THREE.CanvasTexture | null = null;
let sharedRoughMap: THREE.CanvasTexture | null = null;
let sharedGrainMap: THREE.CanvasTexture | null = null;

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
  for (let i = 0; i < 5; i++) {
    v += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return v;
}

/**
 * Generates high-detail 512x512 plasticine clay tangent-space normal map,
 * roughness map, and warm hand-kneaded color grain map with realistic thumbprint whorls.
 */
export function getClayTextures(): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  grainMap: THREE.CanvasTexture;
} {
  if (sharedNormalMap && sharedRoughMap && sharedGrainMap) {
    return { normalMap: sharedNormalMap, roughnessMap: sharedRoughMap, grainMap: sharedGrainMap };
  }

  const size = 512;
  const heightField = new Float32Array(size * size);

  const whorls = [
    { x: 0.22, y: 0.28, r: 0.24 },
    { x: 0.74, y: 0.64, r: 0.27 },
    { x: 0.52, y: 0.16, r: 0.2 },
    { x: 0.18, y: 0.8, r: 0.23 },
    { x: 0.82, y: 0.22, r: 0.19 },
  ];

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

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;

      // Multi-scale organic hand-kneaded lumps + clay tool marks
      const macro = fbm2D(u * 7.0, v * 7.0);
      const mid = fbm2D(u * 19.0 + 4.2, v * 19.0 + 9.1);
      const micro = valueNoise2D(u * 64.0, v * 64.0);

      let ridge = 0;
      for (const w of whorls) {
        const dx = u - w.x;
        const dy = v - w.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < w.r) {
          const falloff = 1 - dist / w.r;
          const wave = Math.sin(dist * 175 + macro * 5.2) * 0.5 + 0.5;
          ridge += wave * falloff * falloff * 0.32;
        }
      }

      const h = macro * 0.55 + mid * 0.28 + micro * 0.08 + ridge;
      heightField[y * size + x] = h;

      // Matte plasticine roughness (0.64..0.92), slightly glossier on pressed thumbprints
      const roughVal = Math.max(155, Math.min(244, Math.floor((0.72 + mid * 0.22 - ridge * 0.22) * 255)));
      // Subtle warm mottled clay value variation (crevices slightly darker & warmer)
      const grainVal = Math.max(198, Math.min(255, Math.floor((0.79 + macro * 0.17 + mid * 0.06 - ridge * 0.04) * 255)));

      const idx = (y * size + x) * 4;
      rImg.data[idx] = roughVal;
      rImg.data[idx + 1] = roughVal;
      rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;

      gImg.data[idx] = grainVal;
      gImg.data[idx + 1] = Math.max(188, grainVal - 4);
      gImg.data[idx + 2] = Math.max(180, grainVal - 9);
      gImg.data[idx + 3] = 255;
    }
  }

  // Convert heightfield to crisp tangent-space normal map
  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const nCtx = normCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);
  const strength = 4.6;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heightField[y * size + xp] - heightField[y * size + xm]) * strength;
      const dY = (heightField[yp * size + x] - heightField[ym * size + x]) * strength;
      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);

      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.floor(((nx / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.floor(((ny / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.floor(((nz / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  gCtx.putImageData(gImg, 0, 0);

  sharedNormalMap = new THREE.CanvasTexture(normCanvas);
  sharedNormalMap.wrapS = THREE.RepeatWrapping;
  sharedNormalMap.wrapT = THREE.RepeatWrapping;
  sharedNormalMap.repeat.set(2, 2);

  sharedRoughMap = new THREE.CanvasTexture(roughCanvas);
  sharedRoughMap.wrapS = THREE.RepeatWrapping;
  sharedRoughMap.wrapT = THREE.RepeatWrapping;
  sharedRoughMap.repeat.set(2, 2);

  sharedGrainMap = new THREE.CanvasTexture(grainCanvas);
  sharedGrainMap.wrapS = THREE.RepeatWrapping;
  sharedGrainMap.wrapT = THREE.RepeatWrapping;
  sharedGrainMap.repeat.set(2, 2);
  sharedGrainMap.colorSpace = THREE.SRGBColorSpace;

  return { normalMap: sharedNormalMap, roughnessMap: sharedRoughMap, grainMap: sharedGrainMap };
}

/**
 * Generates a painted Chinese calligraphy clay banner texture.
 */
export function makeBannerTexture(bgHex: string, inkHex: string, seed = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle clay border & weathering
  ctx.strokeStyle = inkHex;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  // Brush-stroke stylized calligraphy glyphs
  ctx.globalAlpha = 0.78;
  ctx.strokeStyle = inkHex;
  ctx.lineCap = 'round';
  for (let row = 0; row < 4; row++) {
    const cy = 62 + row * 84;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(32, cy - 18);
    ctx.lineTo(96, cy - 14 + Math.sin(seed + row) * 6);
    ctx.moveTo(64, cy - 28);
    ctx.lineTo(62 + Math.cos(seed + row) * 6, cy + 28);
    ctx.moveTo(36, cy + 4);
    ctx.lineTo(92, cy + 2);
    ctx.moveTo(42, cy + 22);
    ctx.quadraticCurveTo(64, cy + 6, 88, cy + 26);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a sculpted warm cobblestone clay street diffuse texture with mortar lines.
 */
export function makeCobbleStreetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c89558';
  ctx.fillRect(0, 0, 512, 512);

  // Hand-pressed clay stone rows
  const rows = 16;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 8;
    const colW = 512 / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      const shade = 0.92 + hash2(col * 3.1, r * 5.7) * 0.16;
      const R = Math.min(255, Math.floor(216 * shade));
      const G = Math.min(255, Math.floor(168 * shade));
      const B = Math.min(255, Math.floor(108 * shade));
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, colW - 4, rowH - 4, 6);
      ctx.fill();

      // Subtle warm crevice shadow
      ctx.strokeStyle = 'rgba(105, 62, 28, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a painted wood-slat clay texture for market counters and wooden crates.
 */
export function makeWoodClayTexture(baseHex = '#8c532d'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6; i++) {
    const y = i * (256 / 6);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,215,170,0.08)' : 'rgba(40,18,8,0.12)';
    ctx.fillRect(0, y, 256, 256 / 6);
    ctx.fillStyle = 'rgba(45,20,8,0.42)';
    ctx.fillRect(0, y, 256, 3);
  }

  // Border framing planks (makes crates look like real wooden crates!)
  ctx.strokeStyle = 'rgba(45,20,8,0.5)';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface ClayMaterialOptions {
  color: number | string;
  map?: THREE.Texture;
  roughness?: number;
  normalScale?: number;
  bumpScale?: number;
  metalness?: number;
  emissive?: number | string;
  emissiveIntensity?: number;
  clearcoat?: number;
  sheen?: number;
}

/**
 * Creates a rich hand-sculpted plasticine clay material using a 512x512 tangent-space normal map,
 * warm subsurface-like wrap sheen, and mottled roughness.
 */
export function makeClayMaterial(opts: ClayMaterialOptions): THREE.MeshPhysicalMaterial {
  const { normalMap, roughnessMap, grainMap } = getClayTextures();
  const nScale = opts.normalScale ?? (opts.bumpScale ? opts.bumpScale * 28 : 0.92);
  const mat = new THREE.MeshPhysicalMaterial({
    color: opts.color,
    map: opts.map ?? grainMap,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.01,
    normalMap,
    normalScale: new THREE.Vector2(nScale, nScale),
    roughnessMap,
    sheen: opts.sheen ?? 0.62,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffdfa8),
    clearcoat: opts.clearcoat ?? 0.08,
    clearcoatRoughness: 0.52,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });

  // Inject subtle warm plasticine subsurface wrap & cavity darkening for authentic stop-motion clay look!
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      // Warm subsurface bounce lift in mid-shadows (prevents harsh CG black shadows on clay)
      vec3 clayLift = diffuseColor.rgb * vec3(0.14, 0.09, 0.05);
      gl_FragColor.rgb += clayLift * (1.0 - clamp(dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)), 0.0, 1.0));
      #include <dithering_fragment>
      `
    );
  };

  return mat;
}

/**
 * Displaces vertices with domain-warped hand-pinched clay lumps & organic ridges
 * so character muscles, hair, and clothing look genuinely sculpted from plasticine.
 */
export function sculptGeometry<T extends THREE.BufferGeometry>(
  geom: T,
  amplitude = 0.035,
  frequency = 3.4,
  seed = 1.0
): T {
  const pos = geom.attributes.position;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  if (!geom.attributes.normal) {
    geom.computeVertexNormals();
  }
  const norm = geom.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(norm, i);

    // Domain warp coordinates for organic hand-kneaded asymmetry
    const px = v.x * frequency;
    const py = v.y * frequency;
    const pz = v.z * frequency;
    const wx = px + Math.sin(py * 1.3 + seed) * 0.45;
    const wy = py + Math.cos(pz * 1.4 - seed * 0.7) * 0.45;
    const wz = pz + Math.sin(px * 1.2 + seed * 1.9) * 0.45;

    const lump = Math.sin(wx + seed * 1.7) * Math.cos(wy * 1.13 + seed * 2.3) * Math.sin(wz * 0.91 + seed);
    // Ridge/pinch crease octave (creates realistic sculpted finger dents & muscle folds!)
    const ridge = 1.0 - Math.abs(Math.sin(wx * 2.1 - wz * 1.8 + seed * 3.1) * Math.cos(wy * 2.2 + seed * 0.7));
    const micro = Math.sin(wx * 4.5 + wy * 3.8 - wz * 4.1) * 0.18;
    const disp = (lump * 0.65 + (ridge - 0.5) * 0.48 + micro) * amplitude;

    v.addScaledVector(n, disp);
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

export function makeClayBlob(
  radius: number,
  detail = 22,
  lumpAmp = 0.068,
  freq = 4.0,
  seed = 1
): THREE.SphereGeometry {
  const g = new THREE.SphereGeometry(radius, detail, Math.max(14, Math.floor(detail * 0.8)));
  return sculptGeometry(g, radius * lumpAmp, freq / Math.max(0.2, radius), seed);
}

export function makeClayCapsule(
  radius: number,
  length: number,
  lumpAmp = 0.072,
  seed = 1
): THREE.CapsuleGeometry {
  const g = new THREE.CapsuleGeometry(radius, length, 10, 18);
  return sculptGeometry(g, radius * lumpAmp, 3.6 / Math.max(0.2, radius), seed);
}
