import * as THREE from 'three';
import { makeClayBlob, makeClayMaterial, makeWoodClayTexture, sculptGeometry } from '../art/clayMaterial';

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
  oranges: RollingOrange[];
  crates: BreakableCrate[];
  update: (dt: number, time: number, superDarkness: number, superFocusX: number, camX?: number) => void;
  nudgeOranges: (impactX: number, strength: number) => void;
  smashCrates: (impactX: number, strength: number) => void;
  resetProps: () => void;
  setQuality: (high: boolean) => void;
}

export function createClayMarketStage(scene: THREE.Scene): StageController {
  const group = new THREE.Group();
  scene.add(group);

  scene.background = new THREE.Color(0x2a1b10);
  scene.fog = null;

  // === CINEMATIC STOP-MOTION STUDIO LIGHTING RIG (Matched to stage-bg.jpg) ===
  const ambientLight = new THREE.HemisphereLight(0xffe4bc, 0x5c361a, 0.82);
  scene.add(ambientLight);

  // Upper-left warm tabletop lamp key light (exact match to diorama shadows)
  const keyLight = new THREE.DirectionalLight(0xffdca3, 3.25);
  keyLight.position.set(-4.8, 9.0, 6.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 28;
  keyLight.shadow.camera.left = -9.5;
  keyLight.shadow.camera.right = 9.5;
  keyLight.shadow.camera.top = 7.5;
  keyLight.shadow.camera.bottom = -3.5;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 4.2;
  scene.add(keyLight);

  // Warm right-side lantern bounce fill
  const fillLight = new THREE.DirectionalLight(0xff9c4d, 0.9);
  fillLight.position.set(6.5, 3.2, 5.0);
  scene.add(fillLight);

  // Cool sky/alley rim separation light
  const rimLight = new THREE.DirectionalLight(0xaee0ff, 1.35);
  rimLight.position.set(0.4, 4.8, -6.5);
  scene.add(rimLight);

  // Warm lantern point accents on left & right shopfronts
  const leftLanternLight = new THREE.PointLight(0xff5220, 2.2, 9.0, 1.6);
  leftLanternLight.position.set(-3.8, 3.4, -1.8);
  scene.add(leftLanternLight);

  const rightLanternLight = new THREE.PointLight(0xff4a18, 2.2, 9.0, 1.6);
  rightLanternLight.position.set(3.8, 3.5, -1.8);
  scene.add(rightLanternLight);

  // Super Art cyan dramatic spotlight (activates during Super Combos!)
  const superSpot = new THREE.SpotLight(0x38eeff, 0, 26, Math.PI * 0.36, 0.62, 1.0);
  superSpot.position.set(0, 7.2, 6.2);
  superSpot.target.position.set(0, 1.4, 0);
  scene.add(superSpot);
  scene.add(superSpot.target);

  // === PHOTOREALISTIC STOP-MOTION CLAY DIORAMA BACKDROP (Parallax Plane) ===
  const texLoader = new THREE.TextureLoader();
  const stageTex = texLoader.load('./assets/stage-bg.jpg');
  stageTex.colorSpace = THREE.SRGBColorSpace;
  stageTex.anisotropy = 8;

  // Slightly curved cyclorama plane so camera pan feels like a real miniature film set!
  const bgGeom = new THREE.PlaneGeometry(21.6, 11.4, 24, 1);
  const bgPos = bgGeom.attributes.position;
  for (let i = 0; i < bgPos.count; i++) {
    const x = bgPos.getX(i);
    // Gentle inward curve at far left/right edges
    const curveZ = -0.012 * x * x;
    bgPos.setZ(i, curveZ);
  }
  bgGeom.computeVertexNormals();

  const bgMat = new THREE.MeshBasicMaterial({
    map: stageTex,
    color: new THREE.Color(0xffffff),
    toneMapped: true,
  });
  const bgMesh = new THREE.Mesh(bgGeom, bgMat);
  bgMesh.position.set(0, 2.75, -5.2);
  group.add(bgMesh);

  // === TRANSPARENT 3D SHADOW-CATCHING COBBLESTONE FLOOR ===
  // Aligned with the foreground street of stage-bg.jpg so 3D fighters cast real soft shadows!
  const shadowFloorMat = new THREE.ShadowMaterial({
    color: new THREE.Color(0x2d1607),
    opacity: 0.44,
  });
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), shadowFloorMat);
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.set(0, 0.0, 0.0);
  shadowFloor.receiveShadow = true;
  group.add(shadowFloor);

  // === FOREGROUND INTERACTIVE DESTRUCTIBLE CLAY CRATES (Left Corner) ===
  const crateTex = makeWoodClayTexture('#9e6234');
  const matCrate = makeClayMaterial({ color: 0xbd814d, map: crateTex, roughness: 0.85, normalScale: 0.95 });
  const matOrange = makeClayMaterial({ color: 0xf67612, roughness: 0.58, normalScale: 0.55 });

  const crates: BreakableCrate[] = [];
  const cratePositions = [
    new THREE.Vector3(-6.15, 0.42, -0.75),
    new THREE.Vector3(-5.32, 0.42, -0.82),
    new THREE.Vector3(-6.05, 1.24, -0.78),
  ];
  for (let i = 0; i < cratePositions.length; i++) {
    const cg = sculptGeometry(new THREE.BoxGeometry(0.8, 0.8, 0.8, 6, 6, 6), 0.028, 3.2, i * 2.3);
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

  // === FOREGROUND INTERACTIVE ROLLING CLAY ORANGES ===
  const oranges: RollingOrange[] = [];
  const orangeHomes = [
    { x: 0.65, z: 0.72 },
    { x: 2.2, z: -0.55 },
    { x: -1.75, z: -0.85 },
  ];
  for (let i = 0; i < orangeHomes.length; i++) {
    const og = makeClayBlob(0.14, 14, 0.06, 5.5, i * 4.1);
    const om = new THREE.Mesh(og, matOrange);
    om.position.set(orangeHomes[i].x, 0.14, orangeHomes[i].z);
    om.castShadow = true;
    om.receiveShadow = true;
    group.add(om);
    oranges.push({
      mesh: om,
      x: orangeHomes[i].x,
      z: orangeHomes[i].z,
      vx: 0,
      vz: 0,
      radius: 0.14,
    });
  }

  const normalTint = new THREE.Color(0xffffff);
  const superTint = new THREE.Color(0x16445f);

  function update(dt: number, time: number, superDarkness: number, superFocusX: number, camX = 0) {
    const s = Math.max(0, Math.min(1, superDarkness));

    // Smooth Super Combo Noir lighting transition (matches Frames 19–20!)
    bgMat.color.copy(normalTint).lerp(superTint, s);
    // Subtle diorama parallax tracking camera X
    bgMesh.position.x = camX * 0.42;

    ambientLight.intensity = THREE.MathUtils.lerp(0.82, 0.22, s);
    keyLight.intensity = THREE.MathUtils.lerp(3.25, 0.36, s);
    fillLight.intensity = THREE.MathUtils.lerp(0.9, 0.14, s);
    rimLight.intensity = THREE.MathUtils.lerp(1.35, 3.2, s);
    rimLight.color.setHex(s > 0.15 ? 0x3ceeff : 0xaee0ff);

    leftLanternLight.intensity = THREE.MathUtils.lerp(2.2, 4.5, s) + Math.sin(time * 4.2) * 0.2;
    rightLanternLight.intensity = THREE.MathUtils.lerp(2.2, 4.5, s) + Math.cos(time * 3.8) * 0.2;

    superSpot.intensity = s * 16.0;
    superSpot.position.x = THREE.MathUtils.lerp(superSpot.position.x, superFocusX, 0.18);
    superSpot.target.position.x = superSpot.position.x;

    // Update rolling clay oranges
    for (const o of oranges) {
      o.x += o.vx * dt;
      o.z += o.vz * dt;
      o.vx *= Math.pow(0.18, dt);
      o.vz *= Math.pow(0.18, dt);

      if (o.x < -6.4) {
        o.x = -6.4;
        o.vx = Math.abs(o.vx) * 0.6;
      } else if (o.x > 6.4) {
        o.x = 6.4;
        o.vx = -Math.abs(o.vx) * 0.6;
      }
      if (o.z < -1.4) {
        o.z = -1.4;
        o.vz = Math.abs(o.vz) * 0.6;
      } else if (o.z > 1.4) {
        o.z = 1.4;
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
      if (c.pos.y < 0.4) {
        c.pos.y = 0.4;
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
    if (impactX > -4.2) return;
    for (let i = 0; i < crates.length; i++) {
      const c = crates[i];
      if (!c.broken) {
        c.broken = true;
        c.vel.set(
          (Math.sin(i * 3.1) * 1.4 - 0.5) * strength,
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
    leftLanternLight.visible = high;
    rightLanternLight.visible = high;
  }

  return {
    group,
    keyLight,
    fillLight,
    rimLight,
    ambientLight,
    superSpot,
    oranges,
    crates,
    update,
    nudgeOranges,
    smashCrates,
    resetProps,
    setQuality,
  };
}
