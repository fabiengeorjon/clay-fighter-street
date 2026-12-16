import * as THREE from 'three';
import {
  makeBannerTexture,
  makeClayBlob,
  makeClayMaterial,
  makeCobbleStreetTexture,
  makeWoodClayTexture,
  sculptGeometry,
} from '../art/clayMaterial';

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

  // Warm golden sunlit diorama atmosphere
  scene.background = new THREE.Color(0xb98552);
  scene.fog = new THREE.FogExp2(0xb6804d, 0.036);

  // === CINEMATIC MINIATURE STUDIO LIGHTING RIG ===
  // Deeper shadow contrast + warm tabletop lamp key + golden bounce + cool rim
  const ambientLight = new THREE.HemisphereLight(0xffe1b8, 0x4a2a14, 0.62);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffd79b, 3.15);
  keyLight.position.set(-5.2, 9.2, 7.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.camera.left = -10.5;
  keyLight.shadow.camera.right = 10.5;
  keyLight.shadow.camera.top = 8.5;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.00045;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 3.8;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xff9e54, 0.65);
  fillLight.position.set(7.0, 3.5, 5.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xaad8ff, 1.15);
  rimLight.position.set(0.5, 5.2, -7.2);
  scene.add(rimLight);

  // Warm golden alley sunbeam backlight from the center street gap
  const alleyGlow = new THREE.PointLight(0xffb45c, 4.2, 16, 1.4);
  alleyGlow.position.set(0, 3.8, -7.8);
  scene.add(alleyGlow);

  // Super Art cyan dramatic spotlight (activates during Super Combos!)
  const superSpot = new THREE.SpotLight(0x38eeff, 0, 28, Math.PI * 0.36, 0.62, 1.05);
  superSpot.position.set(0, 7.8, 6.8);
  superSpot.target.position.set(0, 1.5, 0);
  scene.add(superSpot);
  scene.add(superSpot.target);

  // === TEXTURED CLAY MATERIALS ===
  const cobbleTex = makeCobbleStreetTexture();
  const woodTex = makeWoodClayTexture('#8b522c');
  const crateTex = makeWoodClayTexture('#a46a3a');
  const bannerRedTex1 = makeBannerTexture('#b82820', '#2b0d09', 1.2);
  const bannerCreamTex1 = makeBannerTexture('#e8d5b3', '#3e2718', 2.4);
  const bannerCreamTex2 = makeBannerTexture('#dfd0ae', '#4a2b18', 3.7);

  const matStreet = makeClayMaterial({ color: 0xdfb27c, map: cobbleTex, roughness: 0.88, normalScale: 1.05 });
  const matCurb = makeClayMaterial({ color: 0xb9844e, roughness: 0.86, normalScale: 0.9 });
  const matPlaster = makeClayMaterial({ color: 0xe2cca7, roughness: 0.85, normalScale: 0.78 });
  const matPlasterDark = makeClayMaterial({ color: 0xbaa07c, roughness: 0.88, normalScale: 0.75 });
  const matWood = makeClayMaterial({ color: 0x9b623b, map: woodTex, roughness: 0.84, normalScale: 0.95 });
  const matWoodDark = makeClayMaterial({ color: 0x422211, roughness: 0.9, normalScale: 0.75 });
  const matRoofTile = makeClayMaterial({ color: 0x62734e, roughness: 0.76, normalScale: 0.88 });
  const matGreenTrim = makeClayMaterial({ color: 0x3e5e40, roughness: 0.82, normalScale: 0.8 });
  const matRedFrame = makeClayMaterial({ color: 0x9b241b, roughness: 0.78, normalScale: 0.78 });
  const matLantern = makeClayMaterial({
    color: 0xe62d1b,
    roughness: 0.58,
    emissive: 0xff3b14,
    emissiveIntensity: 1.05,
    normalScale: 0.65,
  });
  const matGold = makeClayMaterial({ color: 0xe8b63a, roughness: 0.58, normalScale: 0.5 });
  const matBannerRed = makeClayMaterial({ color: 0xffffff, map: bannerRedTex1, roughness: 0.84, normalScale: 0.55 });
  const matBannerCream1 = makeClayMaterial({ color: 0xffffff, map: bannerCreamTex1, roughness: 0.88, normalScale: 0.55 });
  const matBannerCream2 = makeClayMaterial({ color: 0xffffff, map: bannerCreamTex2, roughness: 0.88, normalScale: 0.55 });
  const matCrate = makeClayMaterial({ color: 0xc08652, map: crateTex, roughness: 0.86, normalScale: 0.95 });
  const matOrange = makeClayMaterial({ color: 0xf77812, roughness: 0.62, normalScale: 0.55 });
  const matLeaf = makeClayMaterial({ color: 0x4a8234, roughness: 0.78, normalScale: 0.75 });
  const matPot = makeClayMaterial({ color: 0x8a5136, roughness: 0.82, normalScale: 0.8 });

  // === SCULPTED COBBLESTONE CLAY STREET ===
  const floorGeom = new THREE.BoxGeometry(30, 0.8, 18, 60, 2, 28);
  const fPos = floorGeom.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const y = fPos.getY(i);
    const z = fPos.getZ(i);
    if (y > 0.2) {
      const ridge = Math.sin(x * 4.4 + Math.sin(z * 1.5) * 0.45) * 0.052;
      const cross = Math.cos(z * 3.2 + x * 0.4) * 0.025;
      fPos.setY(i, y + ridge + cross);
    }
  }
  floorGeom.computeVertexNormals();
  const floor = new THREE.Mesh(floorGeom, matStreet);
  floor.position.set(0, -0.4, -2.5);
  floor.receiveShadow = true;
  group.add(floor);

  // Raised sculpted clay curbs flanking the market street
  for (const side of [-1, 1]) {
    const curbG = sculptGeometry(new THREE.BoxGeometry(8.8, 0.3, 3.2, 14, 2, 6), 0.032, 2.5, side * 3);
    const curb = new THREE.Mesh(curbG, matCurb);
    curb.position.set(side * 6.0, 0.13, -3.7);
    curb.receiveShadow = true;
    curb.castShadow = true;
    group.add(curb);
  }

  // === OVERLAPPING CURVED CHINESE CLAY TILED ROOF ===
  function buildClayRoof(width: number, depth: number, tilesX: number): THREE.Group {
    const roof = new THREE.Group();
    const baseG = sculptGeometry(new THREE.BoxGeometry(width, 0.2, depth, 10, 2, 4), 0.028, 2.2, 4.1);
    const base = new THREE.Mesh(baseG, matWoodDark);
    base.rotation.x = 0.24;
    base.castShadow = true;
    base.receiveShadow = true;
    roof.add(base);

    const tileSpacing = width / tilesX;
    for (let i = 0; i < tilesX; i++) {
      const tx = -width / 2 + tileSpacing * (i + 0.5);
      // Sloped overlapping clay half-cylinder ribs running down the roof!
      const ribG = sculptGeometry(
        new THREE.CylinderGeometry(tileSpacing * 0.34, tileSpacing * 0.4, depth * 1.04, 10, 4),
        0.018,
        4.2,
        i * 0.8
      );
      const rib = new THREE.Mesh(ribG, matRoofTile);
      rib.rotation.x = Math.PI / 2 + 0.28;
      rib.position.set(tx, 0.16, 0.04);
      rib.castShadow = true;
      rib.receiveShadow = true;
      roof.add(rib);

      // Rounded clay eaves cap facing the street (classic Chinese roof silhouette!)
      const cap = new THREE.Mesh(makeClayBlob(tileSpacing * 0.38, 10, 0.06, 5, i), matRoofTile);
      cap.scale.set(1.0, 0.95, 0.55);
      cap.position.set(tx, -0.08, depth * 0.52);
      roof.add(cap);
    }

    // Sweeping upturned clay dragon-horn eaves
    for (const sx of [-1, 1]) {
      const hornG = sculptGeometry(new THREE.ConeGeometry(0.18, 0.86, 10, 4), 0.03, 4, sx * 2);
      const horn = new THREE.Mesh(hornG, matRoofTile);
      horn.position.set(sx * (width / 2 + 0.16), 0.26, depth * 0.48);
      horn.rotation.z = -sx * 0.68;
      horn.rotation.x = 0.28;
      roof.add(horn);
    }
    return roof;
  }

  // === RIBBED GLOWING RED CLAY LANTERNS ===
  const lanternLights: THREE.PointLight[] = [];
  const lanternMeshes: THREE.Object3D[] = [];

  function addLantern(x: number, y: number, z: number, scale = 1, withLight = false) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6), matWoodDark);
    cord.position.y = -0.18;
    pivot.add(cord);

    // Ribbed clay lantern body
    const bodyG = new THREE.SphereGeometry(0.34 * scale, 16, 12);
    const bp = bodyG.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const vx = bp.getX(i);
      const vy = bp.getY(i);
      const vz = bp.getZ(i);
      const ang = Math.atan2(vz, vx);
      const rib = 1 + Math.sin(ang * 10) * 0.055;
      bp.setXYZ(i, vx * rib, vy * 0.9, vz * rib);
    }
    bodyG.computeVertexNormals();
    const body = new THREE.Mesh(bodyG, matLantern);
    body.position.y = -0.46 * scale;
    body.castShadow = true;
    pivot.add(body);

    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.17 * scale, 0.08 * scale, 10), matGold);
    capTop.position.y = -0.17 * scale;
    pivot.add(capTop);

    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.11 * scale, 0.08 * scale, 10), matGold);
    capBot.position.y = -0.76 * scale;
    pivot.add(capBot);

    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * scale, 0.055 * scale, 0.3 * scale, 8), matGold);
    tassel.position.y = -0.92 * scale;
    pivot.add(tassel);

    if (withLight) {
      const pl = new THREE.PointLight(0xff4c1a, 2.6, 7.5, 1.7);
      pl.position.y = -0.46 * scale;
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

  const leftWall = new THREE.Mesh(
    sculptGeometry(new THREE.BoxGeometry(7.0, 5.4, 3.0, 10, 6, 4), 0.045, 1.6, 1.2),
    matPlaster
  );
  leftWall.position.set(0, 2.7, -1.0);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  leftShop.add(leftWall);

  // Dark cozy interior shop alcove + warm interior lamp
  const alcove = new THREE.Mesh(new THREE.BoxGeometry(4.9, 3.1, 0.8), matWoodDark);
  alcove.position.set(0.1, 1.85, 0.15);
  leftShop.add(alcove);

  // Wooden pillars framing the market stall
  for (const px of [-2.35, 2.55]) {
    const pillar = new THREE.Mesh(sculptGeometry(new THREE.CylinderGeometry(0.14, 0.16, 3.7, 10), 0.02, 3, px), matWood);
    pillar.position.set(px, 1.85, 0.85);
    pillar.castShadow = true;
    leftShop.add(pillar);
  }

  // Wooden market counter with red lucky diamonds
  const counter = new THREE.Mesh(
    sculptGeometry(new THREE.BoxGeometry(4.5, 1.28, 1.18, 8, 4, 4), 0.032, 2.5, 2.4),
    matWood
  );
  counter.position.set(0.1, 0.65, 0.65);
  counter.castShadow = true;
  counter.receiveShadow = true;
  leftShop.add(counter);

  for (const dx of [-1.25, 0.1, 1.45]) {
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.06), matBannerRed);
    diamond.position.set(dx, 0.68, 1.25);
    diamond.rotation.z = Math.PI / 4;
    leftShop.add(diamond);
  }

  // Sculpted clay produce mounds & baskets on the counter
  const produceColors = [0xe84828, 0xf2a522, 0x589438, 0xe8d050, 0xd8324a];
  for (let i = 0; i < 22; i++) {
    const pMat = makeClayMaterial({ color: produceColors[i % produceColors.length], roughness: 0.7 });
    const p = new THREE.Mesh(makeClayBlob(0.15, 9, 0.09, 4.5, i * 2.1), pMat);
    p.position.set(
      -1.7 + (i % 11) * 0.34 + Math.sin(i * 2.3) * 0.05,
      1.38 + Math.floor(i / 11) * 0.14,
      0.48 + (i % 3) * 0.18
    );
    p.castShadow = true;
    leftShop.add(p);
  }

  // Hanging painted paper banners under eaves
  for (let i = 0; i < 6; i++) {
    const flag = new THREE.Mesh(
      sculptGeometry(new THREE.BoxGeometry(0.56, 0.9, 0.04, 3, 4, 1), 0.016, 3, i),
      i % 2 === 0 ? matBannerCream1 : matBannerRed
    );
    flag.position.set(-1.95 + i * 0.78, 2.98, 0.98);
    leftShop.add(flag);
  }

  const leftRoof = buildClayRoof(7.8, 2.7, 16);
  leftRoof.position.set(0.1, 3.92, 0.48);
  leftShop.add(leftRoof);

  // Upper wooden balcony railing
  const balcony = new THREE.Mesh(sculptGeometry(new THREE.BoxGeometry(5.4, 0.88, 0.18, 6, 2, 1), 0.02, 3, 7), matWood);
  balcony.position.set(-0.2, 4.82, 0.15);
  leftShop.add(balcony);

  // === RIGHT BUILDING: GREEN-TRIMMED CHINESE TEAHOUSE ===
  const rightShop = new THREE.Group();
  rightShop.position.set(5.9, 0, -4.3);
  group.add(rightShop);

  const rightWall = new THREE.Mesh(
    sculptGeometry(new THREE.BoxGeometry(6.8, 5.5, 3.0, 10, 6, 4), 0.045, 1.5, 5.5),
    matPlaster
  );
  rightWall.position.set(0, 2.75, -0.9);
  rightWall.receiveShadow = true;
  rightWall.castShadow = true;
  rightShop.add(rightWall);

  const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.6, 0.36), matGreenTrim);
  rightFrame.position.set(-0.2, 1.85, 0.52);
  rightShop.add(rightFrame);

  // Detailed red Chinese lattice window doors
  for (const wx of [-1.25, 0.85]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.48, 0.14), matRedFrame);
    win.position.set(wx, 1.78, 0.72);
    rightShop.add(win);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.18, 0.16), matWoodDark);
    inner.position.set(wx, 1.78, 0.73);
    rightShop.add(inner);

    // Lattice crossbars!
    for (let bar = -1; bar <= 1; bar++) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.18), matRedFrame);
      hBar.position.set(wx, 1.78 + bar * 0.55, 0.75);
      rightShop.add(hBar);
    }
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.2, 0.18), matRedFrame);
    vBar.position.set(wx, 1.78, 0.75);
    rightShop.add(vBar);
  }

  // Red horizontal signboard with gold border
  const signBoard = new THREE.Mesh(
    sculptGeometry(new THREE.BoxGeometry(2.75, 0.66, 0.14, 4, 2, 1), 0.016, 3, 9),
    matBannerRed
  );
  signBoard.position.set(-0.2, 3.38, 0.86);
  rightShop.add(signBoard);

  const rightRoof = buildClayRoof(7.6, 2.6, 15);
  rightRoof.position.set(-0.15, 4.12, 0.58);
  rightShop.add(rightRoof);

  // Potted clay plant & wooden barrel on right sidewalk
  const pot = new THREE.Mesh(sculptGeometry(new THREE.CylinderGeometry(0.34, 0.25, 0.48, 12), 0.022, 4, 3), matPot);
  pot.position.set(-2.35, 0.48, 1.15);
  pot.castShadow = true;
  rightShop.add(pot);
  for (let i = 0; i < 7; i++) {
    const bush = new THREE.Mesh(makeClayBlob(0.21, 9, 0.12, 5, i + 10), matLeaf);
    bush.position.set(-2.35 + Math.cos(i * 1.1) * 0.18, 0.8 + (i % 3) * 0.1, 1.15 + Math.sin(i * 1.1) * 0.15);
    bush.castShadow = true;
    rightShop.add(bush);
  }

  // === CENTER RECEDING ALLEYWAY ===
  const alleyGroup = new THREE.Group();
  alleyGroup.position.set(0, 0, -9.8);
  group.add(alleyGroup);

  const farBuilding = new THREE.Mesh(
    sculptGeometry(new THREE.BoxGeometry(7.6, 7.0, 2.4, 8, 6, 3), 0.055, 1.4, 8.2),
    matPlasterDark
  );
  farBuilding.position.set(0, 3.5, -1.0);
  alleyGroup.add(farBuilding);

  const farDoor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.55, 0.3), matWoodDark);
  farDoor.position.set(0, 1.28, 0.18);
  alleyGroup.add(farDoor);

  const farRoof = buildClayRoof(6.8, 1.9, 13);
  farRoof.position.set(0, 4.45, 0.35);
  alleyGroup.add(farRoof);

  // Vertical hanging calligraphy alley banners
  const bannerSpecs = [
    { x: -2.45, y: 3.1, z: -5.2, h: 2.0, mat: matBannerRed },
    { x: -1.78, y: 3.7, z: -6.7, h: 2.3, mat: matBannerCream1 },
    { x: 2.05, y: 3.6, z: -6.3, h: 2.2, mat: matBannerRed },
    { x: 2.68, y: 2.95, z: -5.1, h: 1.75, mat: matBannerCream2 },
  ];
  for (const b of bannerSpecs) {
    const bm = new THREE.Mesh(
      sculptGeometry(new THREE.BoxGeometry(0.58, b.h, 0.05, 3, 5, 1), 0.022, 2.4, b.x),
      b.mat
    );
    bm.position.set(b.x, b.y, b.z);
    group.add(bm);
  }

  // Hanging red clay lanterns across the diorama
  addLantern(-2.6, 3.85, -3.1, 1.08, true);
  addLantern(-6.8, 3.75, -3.0, 0.92, false);
  addLantern(2.9, 4.05, -2.9, 1.18, true);
  addLantern(6.5, 3.9, -3.0, 0.95, false);
  addLantern(-1.1, 3.3, -8.4, 0.76, false);
  addLantern(1.1, 3.3, -8.4, 0.76, false);

  // === DESTRUCTIBLE CLAY CRATES (Left Corner) ===
  const crates: BreakableCrate[] = [];
  const cratePositions = [
    new THREE.Vector3(-6.4, 0.45, -1.65),
    new THREE.Vector3(-5.55, 0.45, -1.65),
    new THREE.Vector3(-6.3, 1.32, -1.65),
    new THREE.Vector3(-5.5, 1.32, -1.65),
    new THREE.Vector3(-6.15, 2.18, -1.65),
  ];
  for (let i = 0; i < cratePositions.length; i++) {
    const cg = sculptGeometry(new THREE.BoxGeometry(0.84, 0.84, 0.84, 5, 5, 5), 0.028, 3.2, i * 2.3);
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

  // === INTERACTIVE ROLLING CLAY ORANGES ===
  const oranges: RollingOrange[] = [];
  const orangeHomes = [
    { x: 0.75, z: 0.95 },
    { x: 2.35, z: -0.65 },
    { x: -1.8, z: -1.25 },
  ];
  for (let i = 0; i < orangeHomes.length; i++) {
    const og = makeClayBlob(0.15, 12, 0.06, 5.5, i * 4.1);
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

  const normalBg = new THREE.Color(0xb98552);
  const superBg = new THREE.Color(0x071a28);
  const normalFog = new THREE.Color(0xb6804d);
  const superFog = new THREE.Color(0x061522);
  const tmpColor = new THREE.Color();

  function update(dt: number, time: number, superDarkness: number, superFocusX: number) {
    const s = Math.max(0, Math.min(1, superDarkness));

    tmpColor.copy(normalBg).lerp(superBg, s);
    (scene.background as THREE.Color).copy(tmpColor);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(normalFog).lerp(superFog, s);
    }

    ambientLight.intensity = THREE.MathUtils.lerp(0.62, 0.16, s);
    keyLight.intensity = THREE.MathUtils.lerp(3.15, 0.32, s);
    fillLight.intensity = THREE.MathUtils.lerp(0.65, 0.1, s);
    alleyGlow.intensity = THREE.MathUtils.lerp(4.2, 0.2, s);
    rimLight.intensity = THREE.MathUtils.lerp(1.15, 2.8, s);
    rimLight.color.setHex(s > 0.15 ? 0x3ceeff : 0xaad8ff);

    superSpot.intensity = s * 16.0;
    superSpot.position.x = THREE.MathUtils.lerp(superSpot.position.x, superFocusX, 0.18);
    superSpot.target.position.x = superSpot.position.x;

    for (let i = 0; i < lanternLights.length; i++) {
      lanternLights[i].intensity = THREE.MathUtils.lerp(2.5, 5.2, s) + Math.sin(time * 4.5 + i) * 0.25;
    }
    for (let i = 0; i < lanternMeshes.length; i++) {
      lanternMeshes[i].rotation.z = Math.sin(time * 1.4 + i * 1.2) * 0.045;
    }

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
        o.vz += Math.sin(impactX * 7 + o.x * 3) * 0.9 * factor;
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
