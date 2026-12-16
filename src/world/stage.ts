import * as THREE from 'three';
import { makeClayBlob, makeClayMaterial, sculptGeometry } from '../art/clayMaterial';

export interface RollingOrange {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
}

export interface BreakableCrate {
  mesh: THREE.Mesh;
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  broken: boolean;
}

export interface StageController {
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  ambientLight: THREE.HemisphereLight;
  superSpot: THREE.SpotLight;
  lanternLights: THREE.PointLight[];
  lanternMeshes: THREE.Object3D[];
  oranges: RollingOrange[];
  crates: BreakableCrate[];
  update: (dt: number, time: number, superDarkness: number, superFocusX: number) => void;
  nudgeOranges: (impactX: number, strength: number) => void;
  smashCrates: (impactX: number, strength: number) => void;
  resetProps: () => void;
  setQuality: (high: boolean) => void;
}

export function createClayMarketStage(scene: THREE.Scene): StageController {
  const group = new THREE.Group();
  scene.add(group);

  // Warm clay sunlit background color + subtle atmospheric fog
  scene.background = new THREE.Color(0xc59a6e);
  scene.fog = new THREE.FogExp2(0xc49263, 0.032);

  // === LIGHTING RIG (Warm Miniature Studio Diorama) ===
  const ambientLight = new THREE.HemisphereLight(0xffebd0, 0x6b4528, 1.05);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffe1b0, 2.55);
  keyLight.position.set(-5.5, 9.5, 7.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.radius = 3.5;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xffb978, 0.75);
  fillLight.position.set(6.5, 4.0, 5.5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0x9bd6ff, 0.85);
  rimLight.position.set(0.5, 5.5, -7.0);
  scene.add(rimLight);

  // Super Art cyan dramatic spotlight (activates during Super Combos!)
  const superSpot = new THREE.SpotLight(0x38e8ff, 0, 26, Math.PI * 0.34, 0.65, 1.1);
  superSpot.position.set(0, 7.5, 6.5);
  superSpot.target.position.set(0, 1.5, 0);
  scene.add(superSpot);
  scene.add(superSpot.target);

  // === MATERIALS ===
  const matStreet = makeClayMaterial({ color: 0xd6a76c, roughness: 0.88, bumpScale: 0.035 });
  const matCurb = makeClayMaterial({ color: 0xc08d55, roughness: 0.86, bumpScale: 0.03 });
  const matPlaster = makeClayMaterial({ color: 0xe6d2b1, roughness: 0.85, bumpScale: 0.025 });
  const matPlasterDark = makeClayMaterial({ color: 0xc2ab88, roughness: 0.88 });
  const matWood = makeClayMaterial({ color: 0x7b4728, roughness: 0.84, bumpScale: 0.03 });
  const matWoodDark = makeClayMaterial({ color: 0x522d18, roughness: 0.86 });
  const matRoofTile = makeClayMaterial({ color: 0x6c7c59, roughness: 0.78, bumpScale: 0.025 });
  const matGreenTrim = makeClayMaterial({ color: 0x4b6b4c, roughness: 0.82 });
  const matRedFrame = makeClayMaterial({ color: 0x9e2b20, roughness: 0.78 });
  const matLantern = makeClayMaterial({
    color: 0xe23222,
    roughness: 0.65,
    emissive: 0xff3b18,
    emissiveIntensity: 0.65,
  });
  const matGold = makeClayMaterial({ color: 0xe8b63a, roughness: 0.65 });
  const matBannerCream = makeClayMaterial({ color: 0xe9d9bc, roughness: 0.88 });
  const matBannerRed = makeClayMaterial({ color: 0xc42b24, roughness: 0.82 });
  const matCrate = makeClayMaterial({ color: 0x9c6438, roughness: 0.86, bumpScale: 0.032 });
  const matOrange = makeClayMaterial({ color: 0xf47a16, roughness: 0.68, bumpScale: 0.015 });
  const matLeaf = makeClayMaterial({ color: 0x4e8537, roughness: 0.78 });
  const matPot = makeClayMaterial({ color: 0x87543b, roughness: 0.82 });

  // === SCULPTED COBBLESTONE CLAY STREET ===
  const floorGeom = new THREE.BoxGeometry(28, 0.8, 18, 48, 2, 24);
  const fPos = floorGeom.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const y = fPos.getY(i);
    const z = fPos.getZ(i);
    if (y > 0.2) {
      // Sculpted horizontal clay paver ridges like in the reference video!
      const ridge = Math.sin(x * 4.2 + Math.sin(z * 1.6) * 0.45) * 0.055;
      const cross = Math.cos(z * 3.1 + x * 0.45) * 0.028;
      fPos.setY(i, y + ridge + cross);
    }
  }
  floorGeom.computeVertexNormals();
  const floor = new THREE.Mesh(floorGeom, matStreet);
  floor.position.set(0, -0.4, -2.5);
  floor.receiveShadow = true;
  group.add(floor);

  // Raised clay curbs flanking the market street
  for (const side of [-1, 1]) {
    const curbG = sculptGeometry(new THREE.BoxGeometry(8.5, 0.28, 3.2, 12, 2, 6), 0.03, 2.5, side * 3);
    const curb = new THREE.Mesh(curbG, matCurb);
    curb.position.set(side * 6.0, 0.12, -3.7);
    curb.receiveShadow = true;
    curb.castShadow = true;
    group.add(curb);
  }

  // Helper to build a curved Chinese clay tiled roof overhang
  function buildClayRoof(width: number, depth: number, tilesX: number): THREE.Group {
    const roof = new THREE.Group();
    const baseG = sculptGeometry(new THREE.BoxGeometry(width, 0.22, depth, 10, 2, 4), 0.03, 2.2, 4.1);
    const base = new THREE.Mesh(baseG, matWoodDark);
    base.castShadow = true;
    base.receiveShadow = true;
    roof.add(base);

    const tileSpacing = width / tilesX;
    for (let i = 0; i < tilesX; i++) {
      const tx = -width / 2 + tileSpacing * (i + 0.5);
      const tileG = sculptGeometry(
        new THREE.CylinderGeometry(tileSpacing * 0.42, tileSpacing * 0.48, depth * 1.06, 8),
        0.02,
        4.0,
        i * 0.7
      );
      const tile = new THREE.Mesh(tileG, matRoofTile);
      tile.rotation.x = Math.PI / 2 + 0.26;
      tile.position.set(tx, 0.16, 0.08);
      tile.castShadow = true;
      tile.receiveShadow = true;
      roof.add(tile);
    }

    // Upturned clay corner ornaments
    for (const sx of [-1, 1]) {
      const hornG = sculptGeometry(new THREE.ConeGeometry(0.16, 0.72, 8), 0.02, 4, sx * 2);
      const horn = new THREE.Mesh(hornG, matRoofTile);
      horn.position.set(sx * (width / 2 + 0.12), 0.32, depth * 0.48);
      horn.rotation.z = -sx * 0.65;
      horn.rotation.x = 0.25;
      roof.add(horn);
    }
    return roof;
  }

  // Helper for hanging red clay lantern
  const lanternLights: THREE.PointLight[] = [];
  const lanternMeshes: THREE.Object3D[] = [];

  function addLantern(x: number, y: number, z: number, scale = 1, withLight = false) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6), matWoodDark);
    cord.position.y = -0.17;
    pivot.add(cord);

    const bodyG = makeClayBlob(0.32 * scale, 12, 0.05, 4.5, x * 1.3 + z);
    bodyG.scale(1.0, 0.92, 1.0);
    const body = new THREE.Mesh(bodyG, matLantern);
    body.position.y = -0.45 * scale;
    body.castShadow = true;
    pivot.add(body);

    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.16 * scale, 0.08 * scale, 8), matGold);
    capTop.position.y = -0.18 * scale;
    pivot.add(capTop);

    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.11 * scale, 0.07 * scale, 8), matGold);
    capBot.position.y = -0.73 * scale;
    pivot.add(capBot);

    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * scale, 0.05 * scale, 0.26 * scale, 6), matGold);
    tassel.position.y = -0.88 * scale;
    pivot.add(tassel);

    if (withLight) {
      const pl = new THREE.PointLight(0xff4a1c, 1.8, 6.5, 1.8);
      pl.position.y = -0.45 * scale;
      pivot.add(pl);
      lanternLights.push(pl);
    }

    group.add(pivot);
    lanternMeshes.push(pivot);
  }

  // === LEFT BUILDING: CHINESE MARKET STALL ===
  const leftShop = new THREE.Group();
  leftShop.position.set(-5.7, 0, -4.4);
  group.add(leftShop);

  const leftWallG = sculptGeometry(new THREE.BoxGeometry(6.8, 5.2, 3.0, 8, 6, 4), 0.04, 1.6, 1.2);
  const leftWall = new THREE.Mesh(leftWallG, matPlaster);
  leftWall.position.set(0, 2.6, -1.0);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  leftShop.add(leftWall);

  // Dark shop interior alcove
  const alcove = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.0, 0.8), matWoodDark);
  alcove.position.set(0.1, 1.8, 0.15);
  leftShop.add(alcove);

  // Wooden market counter with red lucky diamonds
  const counterG = sculptGeometry(new THREE.BoxGeometry(4.4, 1.25, 1.15, 8, 4, 4), 0.03, 2.5, 2.4);
  const counter = new THREE.Mesh(counterG, matWood);
  counter.position.set(0.1, 0.65, 0.65);
  counter.castShadow = true;
  counter.receiveShadow = true;
  leftShop.add(counter);

  for (const dx of [-1.2, 0.1, 1.4]) {
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.06), matBannerRed);
    diamond.position.set(dx, 0.68, 1.23);
    diamond.rotation.z = Math.PI / 4;
    leftShop.add(diamond);
  }

  // Produce piles on counter (colorful clay fruit/veg)
  const produceColors = [0xe84828, 0xf2a522, 0x589438, 0xe8d050];
  for (let i = 0; i < 16; i++) {
    const pMat = makeClayMaterial({ color: produceColors[i % produceColors.length], roughness: 0.72 });
    const p = new THREE.Mesh(makeClayBlob(0.16, 8, 0.08, 4, i * 2.1), pMat);
    p.position.set(-1.6 + (i % 8) * 0.45 + (Math.sin(i) * 0.06), 1.38 + Math.floor(i / 8) * 0.12, 0.55 + (i % 2) * 0.25);
    leftShop.add(p);
  }

  // Hanging paper banners under eaves
  for (let i = 0; i < 6; i++) {
    const flag = new THREE.Mesh(
      sculptGeometry(new THREE.BoxGeometry(0.55, 0.85, 0.04, 3, 4, 1), 0.015, 3, i),
      i % 2 === 0 ? matBannerCream : matBannerRed
    );
    flag.position.set(-2.0 + i * 0.78, 2.95, 0.95);
    leftShop.add(flag);
  }

  // Left curved clay tile roof
  const leftRoof = buildClayRoof(7.6, 2.6, 15);
  leftRoof.position.set(0.1, 3.85, 0.45);
  leftShop.add(leftRoof);

  // Upper balcony railing
  const balcony = new THREE.Mesh(sculptGeometry(new THREE.BoxGeometry(5.2, 0.9, 0.18, 6, 2, 1), 0.02, 3, 7), matWood);
  balcony.position.set(-0.2, 4.75, 0.15);
  leftShop.add(balcony);

  // === RIGHT BUILDING: GREEN-TRIMMED CHINESE TEAHOUSE ===
  const rightShop = new THREE.Group();
  rightShop.position.set(5.9, 0, -4.3);
  group.add(rightShop);

  const rightWall = new THREE.Mesh(
    sculptGeometry(new THREE.BoxGeometry(6.6, 5.4, 3.0, 8, 6, 4), 0.04, 1.5, 5.5),
    matPlaster
  );
  rightWall.position.set(0, 2.7, -0.9);
  rightWall.receiveShadow = true;
  rightWall.castShadow = true;
  rightShop.add(rightWall);

  // Green trim beams
  const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.5, 0.35), matGreenTrim);
  rightFrame.position.set(-0.2, 1.8, 0.52);
  rightShop.add(rightFrame);

  // Red lattice window doors
  for (const wx of [-1.2, 0.8]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.4, 0.14), matRedFrame);
    win.position.set(wx, 1.75, 0.72);
    rightShop.add(win);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.1, 0.16), matWoodDark);
    inner.position.set(wx, 1.75, 0.73);
    rightShop.add(inner);
  }

  // Red horizontal signboard
  const signBoard = new THREE.Mesh(sculptGeometry(new THREE.BoxGeometry(2.6, 0.62, 0.12, 4, 2, 1), 0.015, 3, 9), matBannerRed);
  signBoard.position.set(-0.2, 3.35, 0.85);
  rightShop.add(signBoard);

  // Right curved clay tile roof
  const rightRoof = buildClayRoof(7.4, 2.5, 14);
  rightRoof.position.set(-0.15, 4.05, 0.55);
  rightShop.add(rightRoof);

  // Potted clay plant on right sidewalk
  const pot = new THREE.Mesh(sculptGeometry(new THREE.CylinderGeometry(0.32, 0.24, 0.45, 10), 0.02, 4, 3), matPot);
  pot.position.set(-2.3, 0.48, 1.15);
  pot.castShadow = true;
  rightShop.add(pot);
  for (let i = 0; i < 5; i++) {
    const bush = new THREE.Mesh(makeClayBlob(0.22, 8, 0.1, 5, i + 10), matLeaf);
    bush.position.set(-2.3 + Math.cos(i * 1.3) * 0.16, 0.78 + (i % 2) * 0.12, 1.15 + Math.sin(i * 1.3) * 0.14);
    rightShop.add(bush);
  }

  // === CENTER RECEDING ALLEYWAY (Depth & Warm Atmospheric Vista) ===
  const alleyGroup = new THREE.Group();
  alleyGroup.position.set(0, 0, -9.8);
  group.add(alleyGroup);

  const farBuilding = new THREE.Mesh(
    sculptGeometry(new THREE.BoxGeometry(7.2, 6.8, 2.4, 6, 6, 3), 0.05, 1.4, 8.2),
    matPlasterDark
  );
  farBuilding.position.set(0, 3.4, -1.0);
  alleyGroup.add(farBuilding);

  const farDoor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.5, 0.3), matWoodDark);
  farDoor.position.set(0, 1.25, 0.18);
  alleyGroup.add(farDoor);

  const farRoof = buildClayRoof(6.6, 1.8, 12);
  farRoof.position.set(0, 4.4, 0.35);
  alleyGroup.add(farRoof);

  // Vertical hanging alley calligraphy banners
  const bannerSpecs = [
    { x: -2.5, y: 3.1, z: -5.4, h: 1.9, mat: matBannerRed },
    { x: -1.85, y: 3.7, z: -6.8, h: 2.2, mat: matBannerCream },
    { x: 2.1, y: 3.6, z: -6.4, h: 2.1, mat: matBannerRed },
    { x: 2.65, y: 2.9, z: -5.2, h: 1.6, mat: matBannerCream },
  ];
  for (const b of bannerSpecs) {
    const bm = new THREE.Mesh(
      sculptGeometry(new THREE.BoxGeometry(0.55, b.h, 0.05, 3, 5, 1), 0.02, 2.4, b.x),
      b.mat
    );
    bm.position.set(b.x, b.y, b.z);
    group.add(bm);
  }

  // Hanging red clay lanterns across the stage (key visual signature!)
  addLantern(-2.6, 3.85, -3.1, 1.05, true);
  addLantern(-6.8, 3.75, -3.0, 0.9, false);
  addLantern(2.9, 4.05, -2.9, 1.15, true);
  addLantern(6.5, 3.9, -3.0, 0.95, false);
  addLantern(-1.1, 3.3, -8.5, 0.72, false);
  addLantern(1.1, 3.3, -8.5, 0.72, false);

  // === INTERACTIVE DESTRUCTIBLE CLAY CRATES (Left Corner, like Frame 16!) ===
  const crates: BreakableCrate[] = [];
  const cratePositions = [
    new THREE.Vector3(-6.4, 0.45, -1.65),
    new THREE.Vector3(-5.55, 0.45, -1.65),
    new THREE.Vector3(-6.3, 1.32, -1.65),
    new THREE.Vector3(-5.5, 1.32, -1.65),
    new THREE.Vector3(-6.15, 2.18, -1.65),
  ];
  for (let i = 0; i < cratePositions.length; i++) {
    const cg = sculptGeometry(new THREE.BoxGeometry(0.84, 0.84, 0.84, 5, 5, 5), 0.026, 3.2, i * 2.3);
    const cm = new THREE.Mesh(cg, matCrate);
    cm.position.copy(cratePositions[i]);
    cm.castShadow = true;
    cm.receiveShadow = true;
    group.add(cm);
    crates.push({
      mesh: cm,
      homePos: cratePositions[i].clone(),
      pos: cratePositions[i].clone(),
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      broken: false,
    });
  }

  // === INTERACTIVE ROLLING CLAY ORANGES ON THE STREET FLOOR ===
  const oranges: RollingOrange[] = [];
  const orangeHomes = [
    { x: 0.75, z: 0.95 },
    { x: 2.35, z: -0.65 },
    { x: -1.8, z: -1.25 },
  ];
  for (let i = 0; i < orangeHomes.length; i++) {
    const og = makeClayBlob(0.15, 10, 0.06, 5.5, i * 4.1);
    const om = new THREE.Mesh(og, matOrange);
    om.position.set(orangeHomes[i].x, 0.15, orangeHomes[i].z);
    om.castShadow = true;
    om.receiveShadow = true;
    group.add(om);
    oranges.push({
      mesh: om,
      x: orangeHomes[i].x,
      z: orangeHomes[i].z,
      vx: 0,
      vz: 0,
      radius: 0.15,
    });
  }

  const normalBg = new THREE.Color(0xc59a6e);
  const superBg = new THREE.Color(0x0b2030);
  const normalFog = new THREE.Color(0xc49263);
  const superFog = new THREE.Color(0x081a28);
  const tmpColor = new THREE.Color();

  function update(dt: number, time: number, superDarkness: number, superFocusX: number) {
    const s = Math.max(0, Math.min(1, superDarkness));

    // Smooth Super Combo Noir lighting transition (exact match to frames 19-20!)
    tmpColor.copy(normalBg).lerp(superBg, s);
    (scene.background as THREE.Color).copy(tmpColor);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(normalFog).lerp(superFog, s);
    }

    ambientLight.intensity = THREE.MathUtils.lerp(1.05, 0.22, s);
    keyLight.intensity = THREE.MathUtils.lerp(2.55, 0.35, s);
    fillLight.intensity = THREE.MathUtils.lerp(0.75, 0.12, s);
    rimLight.intensity = THREE.MathUtils.lerp(0.85, 2.4, s);
    rimLight.color.setHex(s > 0.15 ? 0x3ceeff : 0x9bd6ff);

    superSpot.intensity = s * 14.0;
    superSpot.position.x = THREE.MathUtils.lerp(superSpot.position.x, superFocusX, 0.18);
    superSpot.target.position.x = superSpot.position.x;

    // Lanterns glow brighter red in Super darkness!
    for (let i = 0; i < lanternLights.length; i++) {
      lanternLights[i].intensity = THREE.MathUtils.lerp(1.6, 3.8, s) + Math.sin(time * 4.5 + i) * 0.2;
    }
    for (let i = 0; i < lanternMeshes.length; i++) {
      lanternMeshes[i].rotation.z = Math.sin(time * 1.4 + i * 1.2) * 0.045;
    }

    // Update rolling clay oranges
    for (const o of oranges) {
      o.x += o.vx * dt;
      o.z += o.vz * dt;
      o.vx *= Math.pow(0.18, dt);
      o.vz *= Math.pow(0.18, dt);

      if (o.x < -6.8) {
        o.x = -6.8;
        o.vx = Math.abs(o.vx) * 0.6;
      } else if (o.x > 6.8) {
        o.x = 6.8;
        o.vx = -Math.abs(o.vx) * 0.6;
      }
      if (o.z < -2.0) {
        o.z = -2.0;
        o.vz = Math.abs(o.vz) * 0.6;
      } else if (o.z > 2.2) {
        o.z = 2.2;
        o.vz = -Math.abs(o.vz) * 0.6;
      }

      o.mesh.position.set(o.x, o.radius, o.z);
      o.mesh.rotation.z -= (o.vx * dt) / o.radius;
      o.mesh.rotation.x += (o.vz * dt) / o.radius;
    }

    // Update tumbling clay crates
    for (const c of crates) {
      if (!c.broken) continue;
      c.vel.y -= 18 * dt;
      c.pos.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rotVel.x * dt;
      c.mesh.rotation.y += c.rotVel.y * dt;
      c.mesh.rotation.z += c.rotVel.z * dt;
      if (c.pos.y < 0.42) {
        c.pos.y = 0.42;
        c.vel.y = Math.abs(c.vel.y) * 0.28;
        c.vel.x *= 0.68;
        c.vel.z *= 0.68;
        c.rotVel.multiplyScalar(0.6);
      }
      c.mesh.position.copy(c.pos);
    }
  }

  function nudgeOranges(impactX: number, strength: number) {
    for (const o of oranges) {
      const dx = o.x - impactX;
      if (Math.abs(dx) < 3.6) {
        const dir = dx >= 0 ? 1 : -1;
        const factor = (1 - Math.abs(dx) / 3.6) * strength;
        o.vx += dir * (1.8 + factor * 2.8);
        o.vz += (Math.sin(impactX * 7 + o.x * 3) * 0.9) * factor;
      }
    }
  }

  function smashCrates(impactX: number, strength: number) {
    if (impactX > -4.3) return;
    for (let i = 0; i < crates.length; i++) {
      const c = crates[i];
      if (!c.broken) {
        c.broken = true;
        c.vel.set(
          (Math.sin(i * 3.1) * 1.4 - 0.6) * strength,
          (2.2 + (i % 3) * 1.1) * strength,
          (0.6 + (i % 2) * 0.7) * strength
        );
        c.rotVel.set(2.8 + i, -2.1 + i * 0.5, 3.2 - i);
      }
    }
  }

  function resetProps() {
    for (let i = 0; i < oranges.length; i++) {
      oranges[i].x = orangeHomes[i].x;
      oranges[i].z = orangeHomes[i].z;
      oranges[i].vx = 0;
      oranges[i].vz = 0;
      oranges[i].mesh.position.set(oranges[i].x, oranges[i].radius, oranges[i].z);
    }
    for (const c of crates) {
      c.broken = false;
      c.pos.copy(c.homePos);
      c.vel.set(0, 0, 0);
      c.rotVel.set(0, 0, 0);
      c.mesh.position.copy(c.homePos);
      c.mesh.rotation.set(0, 0, 0);
    }
  }

  function setQuality(high: boolean) {
    keyLight.castShadow = high;
    for (const pl of lanternLights) {
      pl.visible = high;
    }
  }

  return {
    group,
    keyLight,
    fillLight,
    rimLight,
    ambientLight,
    superSpot,
    lanternLights,
    lanternMeshes,
    oranges,
    crates,
    update,
    nudgeOranges,
    smashCrates,
    resetProps,
    setQuality,
  };
}
