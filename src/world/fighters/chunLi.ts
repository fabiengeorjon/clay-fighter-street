import * as THREE from 'three';
import { makeClayBlob, makeClayCapsule, makeClayMaterial, sculptGeometry } from '../../art/clayMaterial';
import { FighterRuntime } from '../../game/types';
import { FighterRig } from './types';

export function createChunLiRig(): FighterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Materials matching the reference video palette
  const matSkin = makeClayMaterial({ color: 0xdf9e74, roughness: 0.78, bumpScale: 0.016 });
  const matBlue = makeClayMaterial({ color: 0x26598f, roughness: 0.8, bumpScale: 0.022 });
  const matGold = makeClayMaterial({ color: 0xdfb245, roughness: 0.62, bumpScale: 0.015 });
  const matWhite = makeClayMaterial({ color: 0xeae2d2, roughness: 0.82, bumpScale: 0.02 });
  const matTights = makeClayMaterial({ color: 0x6b3b28, roughness: 0.84, bumpScale: 0.018 });
  const matHair = makeClayMaterial({ color: 0x231a18, roughness: 0.85, bumpScale: 0.024 });
  const matSpikes = makeClayMaterial({ color: 0x2c292b, roughness: 0.7 });
  const matSilver = makeClayMaterial({ color: 0xc8c0b4, roughness: 0.55, metalness: 0.15 });
  const matEyeWhite = makeClayMaterial({ color: 0xf6f2ea, roughness: 0.5 });
  const matMouth = makeClayMaterial({ color: 0x99352f, roughness: 0.7 });
  const matShock = new THREE.MeshBasicMaterial({ color: 0xfff85a });

  const originalMaterials = new Map<THREE.Mesh, THREE.Material>();

  function registerMesh(m: THREE.Mesh): THREE.Mesh {
    m.castShadow = true;
    m.receiveShadow = true;
    originalMaterials.set(m, m.material as THREE.Material);
    return m;
  }

  // Ground contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x2b170a,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.72, 16), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // === PELVIS / HIPS ===
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.06, 0);
  bodyGroup.add(pelvis);

  const hipMesh = registerMesh(new THREE.Mesh(makeClayBlob(0.24, 12, 0.05, 4, 1.1), matBlue));
  hipMesh.scale.set(1.05, 0.85, 0.95);
  pelvis.add(hipMesh);

  // White waist sash
  const sash = registerMesh(
    new THREE.Mesh(sculptGeometry(new THREE.CylinderGeometry(0.22, 0.24, 0.17, 12), 0.015, 5, 2), matWhite)
  );
  sash.position.y = 0.15;
  pelvis.add(sash);

  // Front & back blue qipao flaps with gold trim
  const frontFlap = new THREE.Group();
  frontFlap.position.set(0, 0.06, 0.17);
  pelvis.add(frontFlap);
  const fFlapMesh = registerMesh(
    new THREE.Mesh(sculptGeometry(new THREE.BoxGeometry(0.32, 0.52, 0.05, 4, 5, 1), 0.015, 4, 3), matBlue)
  );
  fFlapMesh.position.y = -0.25;
  frontFlap.add(fFlapMesh);
  const fTrim = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.06), matGold));
  fTrim.position.y = -0.5;
  frontFlap.add(fTrim);

  const backFlap = new THREE.Group();
  backFlap.position.set(0, 0.06, -0.17);
  pelvis.add(backFlap);
  const bFlapMesh = registerMesh(
    new THREE.Mesh(sculptGeometry(new THREE.BoxGeometry(0.34, 0.54, 0.05, 4, 5, 1), 0.015, 4, 4), matBlue)
  );
  bFlapMesh.position.y = -0.26;
  backFlap.add(bFlapMesh);

  // === TORSO / CHEST ===
  const torso = new THREE.Group();
  torso.position.set(0, 0.2, 0);
  pelvis.add(torso);

  const chestG = makeClayCapsule(0.22, 0.34, 0.045, 2.2);
  chestG.scale(1.08, 1.0, 0.88);
  const chest = registerMesh(new THREE.Mesh(chestG, matBlue));
  chest.position.y = 0.26;
  torso.add(chest);

  // Sculpted gold qipao chest trim & collar
  const collar = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 14), matGold));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.52;
  torso.add(collar);

  const goldLoopL = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 12), matGold));
  goldLoopL.position.set(-0.09, 0.34, 0.19);
  torso.add(goldLoopL);
  const goldLoopR = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 12), matGold));
  goldLoopR.position.set(0.09, 0.34, 0.19);
  torso.add(goldLoopR);

  // === HEAD ===
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.02);
  torso.add(head);

  const neck = registerMesh(new THREE.Mesh(makeClayCapsule(0.08, 0.12, 0.04, 3), matSkin));
  neck.position.y = 0.05;
  head.add(neck);

  const cranium = registerMesh(new THREE.Mesh(makeClayBlob(0.24, 14, 0.035, 4.5, 5.1), matSkin));
  cranium.scale.set(0.96, 1.06, 1.0);
  cranium.position.y = 0.26;
  head.add(cranium);

  // Nose & expressive brows/eyes/mouth
  const nose = registerMesh(new THREE.Mesh(makeClayBlob(0.038, 8, 0.06, 5, 6), matSkin));
  nose.position.set(0, 0.24, 0.23);
  head.add(nose);

  for (const sx of [-1, 1]) {
    const eyeW = registerMesh(new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), matEyeWhite));
    eyeW.position.set(sx * 0.085, 0.29, 0.195);
    eyeW.scale.set(1.1, 0.85, 0.6);
    head.add(eyeW);

    const pupil = registerMesh(new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), matHair));
    pupil.position.set(sx * 0.088, 0.29, 0.22);
    head.add(pupil);

    const brow = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.024, 0.03), matHair));
    brow.position.set(sx * 0.085, 0.35, 0.21);
    brow.rotation.z = -sx * 0.18;
    head.add(brow);
  }

  const mouth = registerMesh(new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), matMouth));
  mouth.position.set(0, 0.16, 0.21);
  mouth.scale.set(1.2, 0.45, 0.5);
  head.add(mouth);

  // Sculpted clay hair cap + bangs
  const hairCap = registerMesh(new THREE.Mesh(makeClayBlob(0.255, 14, 0.05, 5.2, 7.3), matHair));
  hairCap.position.set(0, 0.31, -0.03);
  hairCap.scale.set(1.02, 0.96, 1.02);
  head.add(hairCap);

  // Dual White Ox-Horn Buns + Flowing Curved Clay Ribbons!
  const ribbons: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const bun = registerMesh(new THREE.Mesh(makeClayBlob(0.14, 14, 0.06, 5, sx * 3), matWhite));
    bun.position.set(sx * 0.23, 0.43, -0.04);
    head.add(bun);

    const bunRing = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.025, 8, 16), matGold));
    bunRing.position.set(sx * 0.2, 0.41, -0.04);
    bunRing.rotation.y = Math.PI / 2;
    head.add(bunRing);

    const ribbonPivot = new THREE.Group();
    ribbonPivot.position.set(sx * 0.26, 0.37, -0.08);
    head.add(ribbonPivot);
    // Two flowing sculpted clay ribbon tails per bun!
    for (let r = 0; r < 2; r++) {
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sx * (0.07 + r * 0.04), -0.14, -0.09 - r * 0.05),
        new THREE.Vector3(sx * (0.12 + r * 0.06), -0.32, -0.18 - r * 0.06),
        new THREE.Vector3(sx * (0.06 + r * 0.08), -0.46, -0.28 - r * 0.04),
      ]);
      const rib = registerMesh(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 10, 0.024, 6, false), matWhite));
      ribbonPivot.add(rib);
    }
    ribbons.push(ribbonPivot);
  }

  // Sculpted side bangs framing Chun-Li's face
  for (const sx of [-1, 1]) {
    const bang = registerMesh(new THREE.Mesh(makeClayCapsule(0.045, 0.14, 0.06, sx * 9), matHair));
    bang.position.set(sx * 0.17, 0.29, 0.12);
    bang.rotation.z = sx * 0.22;
    head.add(bang);
  }

  // === ARMS (with puffed blue sleeves + spiked bracelets!) ===
  function buildArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 0.46, 0);
    torso.add(shoulder);

    // Puffed qipao sleeve
    const puff = registerMesh(new THREE.Mesh(makeClayBlob(0.145, 10, 0.07, 4.5, side * 4), matBlue));
    puff.scale.set(1.15, 0.95, 1.05);
    shoulder.add(puff);

    const upperArm = registerMesh(new THREE.Mesh(makeClayCapsule(0.075, 0.24, 0.05, side * 2), matSkin));
    upperArm.position.y = -0.18;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.32, 0);
    shoulder.add(elbow);

    const forearm = registerMesh(new THREE.Mesh(makeClayCapsule(0.068, 0.24, 0.05, side * 5), matSkin));
    forearm.position.y = -0.14;
    elbow.add(forearm);

    // Spiked bracelet!
    const bracelet = registerMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.085, 0.1, 10), matSpikes));
    bracelet.position.y = -0.22;
    elbow.add(bracelet);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const spike = registerMesh(new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.07, 6), matSilver));
      spike.position.set(Math.cos(a) * 0.1, -0.22, Math.sin(a) * 0.1);
      spike.rotation.z = -Math.PI / 2;
      spike.rotation.y = -a;
      elbow.add(spike);
    }

    const fist = registerMesh(new THREE.Mesh(makeClayBlob(0.085, 10, 0.07, 5, side * 7), matSkin));
    fist.position.y = -0.31;
    elbow.add(fist);

    return { shoulder, elbow };
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);

  // === LEGS (Muscular brown tights + White Laced Combat Boots!) ===
  function buildLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15, -0.05, 0);
    pelvis.add(hip);

    // Chun-Li's signature strong sculpted clay thighs
    const thigh = registerMesh(new THREE.Mesh(makeClayCapsule(0.135, 0.36, 0.055, side * 8), matTights));
    thigh.scale.set(1.06, 1.0, 1.12);
    thigh.position.y = -0.24;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.48, 0);
    hip.add(knee);

    // White combat boot
    const bootShaft = registerMesh(new THREE.Mesh(makeClayCapsule(0.102, 0.34, 0.05, side * 9), matWhite));
    bootShaft.position.y = -0.22;
    knee.add(bootShaft);

    const bootCuff = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.03, 6, 12), matWhite));
    bootCuff.rotation.x = Math.PI / 2;
    bootCuff.position.y = -0.05;
    knee.add(bootCuff);

    const foot = registerMesh(new THREE.Mesh(makeClayBlob(0.11, 10, 0.05, 4, side * 11), matWhite));
    foot.scale.set(0.9, 0.65, 1.48);
    foot.position.set(0, -0.45, 0.08);
    knee.add(foot);

    return { hip, knee };
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // Spinning Bird Kick clay motion-blur ring (only visible during special2!)
  const spinRingGroup = new THREE.Group();
  spinRingGroup.visible = false;
  bodyGroup.add(spinRingGroup);
  const matSpinWhite = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.72 });
  const matSpinCyan = new THREE.MeshBasicMaterial({ color: 0x3ceeff, transparent: true, opacity: 0.65 });
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.85 + i * 0.22, 0.045, 6, 20), i === 1 ? matSpinCyan : matSpinWhite);
    r.rotation.x = Math.PI / 2;
    r.position.y = 1.15 + (i - 1) * 0.14;
    spinRingGroup.add(r);
  }

  let isElectrified = false;

  function setElectrified(intensity: number) {
    const on = intensity > 0.05;
    if (on === isElectrified) return;
    isElectrified = on;
    for (const [mesh, orig] of originalMaterials) {
      mesh.material = on ? matShock : orig;
    }
  }

  function setHitFlash(intensity: number) {
    if (isElectrified) return;
    for (const [, orig] of originalMaterials) {
      const m = orig as THREE.MeshPhysicalMaterial;
      if (m.emissive) {
        m.emissive.setHex(0xffffff);
        m.emissiveIntensity = intensity * 0.55;
      }
    }
  }

  function updatePose(f: FighterRuntime, animTime: number, stopMotionFps: number) {
    // Quantize animation time for authentic stop-motion claymation charm!
    const t = stopMotionFps > 0 ? Math.floor(animTime * stopMotionFps) / stopMotionFps : animTime;
    const st = f.stateTick / 60;

    root.position.set(f.x, 0, 0);
    bodyGroup.position.set(0, f.y, 0);
    // Face +X (facing=1) or -X (facing=-1)
    bodyGroup.rotation.set(0, f.facing === 1 ? Math.PI / 2 : -Math.PI / 2, 0);

    // Contact shadow shrinks slightly as fighter jumps higher
    const shadowScale = Math.max(0.35, 1 - f.y * 0.18);
    contactShadow.scale.set(shadowScale, shadowScale, 1);

    // Reset base transforms
    pelvis.position.set(0, 1.03, 0);
    pelvis.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    frontFlap.rotation.set(-0.08, 0, 0);
    backFlap.rotation.set(0.08, 0, 0);
    armL.shoulder.rotation.set(0, 0, 0);
    armL.elbow.rotation.set(0, 0, 0);
    armR.shoulder.rotation.set(0, 0, 0);
    armR.elbow.rotation.set(0, 0, 0);
    legL.hip.rotation.set(0, 0, 0);
    legL.knee.rotation.set(0, 0, 0);
    legR.hip.rotation.set(0, 0, 0);
    legR.knee.rotation.set(0, 0, 0);
    mouth.scale.set(1.2, 0.42, 0.5);
    spinRingGroup.visible = false;

    // Animated clay ribbons
    const ribWave = Math.sin(t * 9.5) * 0.25;
    ribbons[0].rotation.set(0.35 + ribWave, 0, -0.2);
    ribbons[1].rotation.set(0.35 - ribWave, 0, 0.2);

    switch (f.state) {
      case 'idle': {
        const b = Math.sin(t * 7.2);
        pelvis.position.y = 0.99 + b * 0.035;
        pelvis.rotation.y = -0.32;
        torso.rotation.x = 0.1;
        torso.rotation.y = 0.22;
        head.rotation.y = 0.1;
        // Classic Chun-Li wide martial arts stance (matching Frame 1!)
        legL.hip.rotation.set(-0.38, 0, -0.18);
        legL.knee.rotation.x = 0.42;
        legR.hip.rotation.set(0.45, 0, 0.18);
        legR.knee.rotation.x = 0.26;
        armL.shoulder.rotation.set(-0.95 + b * 0.08, 0, -0.35);
        armL.elbow.rotation.x = -1.25;
        armR.shoulder.rotation.set(-0.55 - b * 0.08, 0, 0.45);
        armR.elbow.rotation.x = -1.45;
        break;
      }

      case 'walk_fwd':
      case 'walk_back': {
        const dir = f.state === 'walk_fwd' ? 1 : -1;
        const w = Math.sin(t * 11.5 * dir);
        pelvis.position.y = 0.98 + Math.abs(w) * 0.04;
        torso.rotation.x = dir > 0 ? 0.16 : -0.05;
        legL.hip.rotation.x = w * 0.65;
        legL.knee.rotation.x = Math.max(0, -w * 0.7) + 0.18;
        legR.hip.rotation.x = -w * 0.65;
        legR.knee.rotation.x = Math.max(0, w * 0.7) + 0.18;
        armL.shoulder.rotation.set(-0.8 - w * 0.35, 0, -0.28);
        armL.elbow.rotation.x = -1.2;
        armR.shoulder.rotation.set(-0.7 + w * 0.35, 0, 0.28);
        armR.elbow.rotation.x = -1.2;
        break;
      }

      case 'crouch':
      case 'crouch_block': {
        pelvis.position.y = 0.62;
        torso.rotation.x = 0.32;
        legL.hip.rotation.x = -1.15;
        legL.knee.rotation.x = 1.65;
        legR.hip.rotation.x = -0.75;
        legR.knee.rotation.x = 1.35;
        if (f.state === 'crouch_block') {
          armL.shoulder.rotation.set(-1.35, 0.3, -0.2);
          armL.elbow.rotation.x = -1.45;
          armR.shoulder.rotation.set(-1.35, -0.3, 0.2);
          armR.elbow.rotation.x = -1.45;
        } else {
          armL.shoulder.rotation.set(-0.7, 0, -0.35);
          armL.elbow.rotation.x = -1.2;
          armR.shoulder.rotation.set(-0.7, 0, 0.35);
          armR.elbow.rotation.x = -1.2;
        }
        break;
      }

      case 'block': {
        pelvis.position.y = 0.92;
        torso.rotation.x = -0.14;
        legL.hip.rotation.x = -0.35;
        legL.knee.rotation.x = 0.55;
        legR.hip.rotation.x = 0.4;
        legR.knee.rotation.x = 0.3;
        // Crossed arms guard pose (matching Frame 3!)
        armL.shoulder.rotation.set(-1.35, 0.45, -0.15);
        armL.elbow.rotation.x = -1.5;
        armR.shoulder.rotation.set(-1.35, -0.45, 0.15);
        armR.elbow.rotation.x = -1.5;
        break;
      }

      case 'jump': {
        pelvis.position.y = 1.02;
        torso.rotation.x = 0.18;
        legL.hip.rotation.x = -0.95;
        legL.knee.rotation.x = 1.25;
        legR.hip.rotation.x = -0.45;
        legR.knee.rotation.x = 0.85;
        armL.shoulder.rotation.set(-1.1, 0, -0.4);
        armL.elbow.rotation.x = -1.0;
        armR.shoulder.rotation.set(-0.6, 0, 0.45);
        armR.elbow.rotation.x = -1.1;
        break;
      }

      case 'air_kick': {
        // Dynamic flying jump kick (matching Frame 2!)
        pelvis.position.y = 1.0;
        pelvis.rotation.y = -0.3;
        torso.rotation.x = -0.15;
        legR.hip.rotation.set(-1.35, 0, 0.1);
        legR.knee.rotation.x = 0.08;
        legL.hip.rotation.x = -0.8;
        legL.knee.rotation.x = 1.45;
        armL.shoulder.rotation.set(-0.5, 0, -0.8);
        armR.shoulder.rotation.set(-0.8, 0, 0.7);
        mouth.scale.set(1.3, 1.0, 0.6);
        break;
      }

      case 'punch': {
        const p = Math.sin(Math.min(1, st * 4.5) * Math.PI);
        pelvis.position.y = 0.96;
        torso.rotation.y = -0.45 * p;
        torso.rotation.x = 0.15;
        armR.shoulder.rotation.set(-1.55 * p - 0.3, 0, 0.15);
        armR.elbow.rotation.x = -0.15;
        armL.shoulder.rotation.set(-0.6, 0, -0.4);
        armL.elbow.rotation.x = -1.4;
        legL.hip.rotation.x = -0.4;
        legL.knee.rotation.x = 0.45;
        legR.hip.rotation.x = 0.45;
        break;
      }

      case 'kick': {
        const p = Math.sin(Math.min(1, st * 3.2) * Math.PI);
        pelvis.position.y = 0.98;
        torso.rotation.x = -0.25 * p;
        pelvis.rotation.y = -0.5 * p;
        legR.hip.rotation.set(-1.65 * p, 0, 0.2);
        legR.knee.rotation.x = 0.1;
        legL.hip.rotation.x = 0.1;
        legL.knee.rotation.x = 0.15;
        armL.shoulder.rotation.set(-0.8, 0, -0.6);
        armR.shoulder.rotation.set(-0.4, 0, 0.7);
        frontFlap.rotation.x = -0.95 * p;
        mouth.scale.set(1.2, 0.9, 0.5);
        break;
      }

      case 'crouch_kick': {
        const p = Math.sin(Math.min(1, st * 3.0) * Math.PI);
        pelvis.position.y = 0.48;
        torso.rotation.x = -0.2;
        legR.hip.rotation.set(-1.45 * p, 0, 0.25);
        legR.knee.rotation.x = 0.08;
        legL.hip.rotation.x = -1.1;
        legL.knee.rotation.x = 1.65;
        armL.shoulder.rotation.set(0.4, 0, -0.7);
        armR.shoulder.rotation.set(-0.6, 0, 0.6);
        break;
      }

      case 'special1': {
        // LIGHTNING LEGS (Hyakuretsukyaku — Frame 5 & 6!)
        const rapid = Math.sin(t * 48);
        pelvis.position.y = 1.02;
        torso.rotation.x = -0.22;
        pelvis.rotation.y = -0.35;
        legL.hip.rotation.x = 0.08;
        legL.knee.rotation.x = 0.1;
        // Rapid alternating high/mid/low kick thrusts!
        legR.hip.rotation.set(-1.55 + rapid * 0.42, rapid * 0.28, 0.15);
        legR.knee.rotation.x = Math.max(0, -rapid * 0.9);
        frontFlap.rotation.x = -1.0;
        armL.shoulder.rotation.set(-0.9, 0, -0.55);
        armL.elbow.rotation.x = -1.3;
        armR.shoulder.rotation.set(-0.6, 0, 0.55);
        armR.elbow.rotation.x = -1.2;
        mouth.scale.set(1.3, 1.0, 0.6);
        break;
      }

      case 'special2': {
        // SPINNING BIRD KICK (Upside-down helicopter splits — Frame 11!)
        pelvis.position.y = 1.12;
        pelvis.rotation.z = Math.PI; // Upside down!
        pelvis.rotation.y = t * 26;
        legL.hip.rotation.set(0, 0, -1.42);
        legR.hip.rotation.set(0, 0, 1.42);
        armL.shoulder.rotation.set(-0.4, 0, -0.9);
        armR.shoulder.rotation.set(-0.4, 0, 0.9);
        spinRingGroup.visible = true;
        spinRingGroup.rotation.y = -t * 18;
        mouth.scale.set(1.3, 0.95, 0.6);
        break;
      }

      case 'special3': {
        // KIKOKEN (Double palm forward energy blast — Frame 13!)
        const p = Math.min(1, st * 4.2);
        pelvis.position.y = 0.94;
        torso.rotation.x = 0.24;
        legL.hip.rotation.x = -0.5;
        legL.knee.rotation.x = 0.55;
        legR.hip.rotation.x = 0.55;
        legR.knee.rotation.x = 0.2;
        armL.shoulder.rotation.set(-1.45 * p, 0.25, -0.1);
        armL.elbow.rotation.x = -0.15;
        armR.shoulder.rotation.set(-1.45 * p, -0.25, 0.1);
        armR.elbow.rotation.x = -0.15;
        mouth.scale.set(1.35, 1.05, 0.6);
        break;
      }

      case 'super': {
        // HOYOKUSEN (Rapid rush kicks into Frame 20 high split finisher!)
        if (f.stateTick < 48) {
          const rapid = Math.sin(t * 54);
          pelvis.position.y = 1.02;
          torso.rotation.x = -0.18;
          legR.hip.rotation.set(-1.6 + rapid * 0.45, rapid * 0.3, 0.2);
          legR.knee.rotation.x = Math.max(0, -rapid * 0.8);
          legL.hip.rotation.x = 0.15;
          frontFlap.rotation.x = -1.1;
          armL.shoulder.rotation.set(-1.0, 0, -0.7);
          armR.shoulder.rotation.set(-1.0, 0, 0.7);
        } else {
          // Dramatic rising high kick finisher (Frame 20!)
          pelvis.position.y = 1.38;
          torso.rotation.x = -0.32;
          legR.hip.rotation.set(-2.35, 0, 0.22);
          legR.knee.rotation.x = 0.05;
          legL.hip.rotation.x = 0.15;
          armL.shoulder.rotation.set(-0.6, 0, -0.95);
          armR.shoulder.rotation.set(-0.9, 0, 0.85);
          frontFlap.rotation.x = -1.25;
        }
        mouth.scale.set(1.5, 1.3, 0.7);
        break;
      }

      case 'hitstun': {
        pelvis.position.y = 0.96;
        torso.rotation.x = -0.35;
        head.rotation.x = -0.35;
        armL.shoulder.rotation.set(-0.4, 0, -0.75);
        armR.shoulder.rotation.set(-0.4, 0, 0.75);
        legL.hip.rotation.x = -0.25;
        legR.hip.rotation.x = 0.35;
        mouth.scale.set(1.4, 1.2, 0.6);
        break;
      }

      case 'shockstun': {
        // Electric Thunder shock pose (Frame 8!)
        const j = Math.sin(t * 60) * 0.08;
        pelvis.position.set(j, 1.02, 0);
        torso.rotation.x = -0.12 + j;
        armL.shoulder.rotation.set(-1.2, 0, -0.85);
        armL.elbow.rotation.x = -0.35;
        armR.shoulder.rotation.set(-1.2, 0, 0.85);
        armR.elbow.rotation.x = -0.35;
        legL.hip.rotation.set(-0.2, 0, -0.25);
        legR.hip.rotation.set(0.25, 0, 0.25);
        mouth.scale.set(1.5, 1.35, 0.7);
        break;
      }

      case 'knockdown':
      case 'ko': {
        pelvis.position.y = 0.26;
        pelvis.rotation.x = -Math.PI / 2 + 0.12;
        armL.shoulder.rotation.set(-0.3, 0, -0.95);
        armR.shoulder.rotation.set(-0.2, 0, 0.85);
        legL.hip.rotation.x = 0.15;
        legR.hip.rotation.x = -0.15;
        break;
      }

      case 'wakeup': {
        const p = Math.min(1, st * 2.5);
        pelvis.position.y = THREE.MathUtils.lerp(0.32, 0.98, p);
        pelvis.rotation.x = THREE.MathUtils.lerp(-1.2, 0, p);
        break;
      }

      case 'victory': {
        // Exact Frame 22 & 23 Victory Pose: Martial arts bow -> cheerful raised fist!
        bodyGroup.rotation.y = 0; // Face camera!
        pelvis.position.y = 1.02;
        if (st < 1.35) {
          // Hands pressed together in cheerful bow (Frame 22!)
          armL.shoulder.rotation.set(-0.85, 0.55, -0.25);
          armL.elbow.rotation.x = -1.4;
          armR.shoulder.rotation.set(-0.85, -0.55, 0.25);
          armR.elbow.rotation.x = -1.4;
          torso.rotation.x = 0.12;
        } else {
          // Raised victory fist (Frame 23!)
          armR.shoulder.rotation.set(-2.75, 0, 0.25);
          armR.elbow.rotation.x = -0.15;
          armL.shoulder.rotation.set(-0.2, 0, -0.45);
          armL.elbow.rotation.x = -0.6;
        }
        mouth.scale.set(1.5, 0.95, 0.6);
        break;
      }
    }
  }

  return {
    root,
    bodyGroup,
    headAnchor: head,
    updatePose,
    setElectrified,
    setHitFlash,
  };
}
