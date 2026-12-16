import * as THREE from 'three';
import { makeClayBlob, makeClayCapsule, makeClayMaterial, sculptGeometry } from '../../art/clayMaterial';
import { FighterRuntime } from '../../game/types';
import { applyClaySquash, quantizeStopMotion, sampleKeyframes } from './keyframeAnim';
import { FighterRig } from './types';

export function createChunLiRig(): FighterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Materials matched closely to the reference stop-motion clay Chun-Li
  const matSkin = makeClayMaterial({ color: 0xe3a077, roughness: 0.76, normalScale: 0.58 });
  const matBlush = makeClayMaterial({ color: 0xd97d64, roughness: 0.82, normalScale: 0.4 });
  const matBlue = makeClayMaterial({ color: 0x265991, roughness: 0.78, normalScale: 0.82 });
  const matGold = makeClayMaterial({ color: 0xe5b842, roughness: 0.56, normalScale: 0.55 });
  const matWhite = makeClayMaterial({ color: 0xeee5d5, roughness: 0.8, normalScale: 0.75 });
  const matTights = makeClayMaterial({ color: 0x6b3a27, roughness: 0.82, normalScale: 0.72 });
  const matHair = makeClayMaterial({ color: 0x201715, roughness: 0.84, normalScale: 0.85 });
  const matSpikes = makeClayMaterial({ color: 0x282528, roughness: 0.68, normalScale: 0.6 });
  const matSilver = makeClayMaterial({ color: 0xcbc3b6, roughness: 0.5, metalness: 0.18, normalScale: 0.4 });
  const matEyeWhite = makeClayMaterial({ color: 0xf8f4ec, roughness: 0.45, normalScale: 0.2 });
  const matMouth = makeClayMaterial({ color: 0x9e342d, roughness: 0.68, normalScale: 0.3 });
  const matShock = new THREE.MeshBasicMaterial({ color: 0xfff854 });

  const originalMaterials = new Map<THREE.Mesh, THREE.Material>();

  function registerMesh(m: THREE.Mesh): THREE.Mesh {
    m.castShadow = true;
    m.receiveShadow = true;
    originalMaterials.set(m, m.material as THREE.Material);
    return m;
  }

  // Soft grounded contact shadow disc
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.74, 20),
    new THREE.MeshBasicMaterial({ color: 0x2a1407, transparent: true, opacity: 0.32, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  // === PELVIS / HIPS ===
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.05, 0);
  bodyGroup.add(pelvis);

  const hipMesh = registerMesh(new THREE.Mesh(makeClayBlob(0.24, 18, 0.05, 4.2, 1.1), matBlue));
  hipMesh.scale.set(1.08, 0.84, 0.96);
  pelvis.add(hipMesh);

  // White waist sash with soft clay fold
  const sash = registerMesh(
    new THREE.Mesh(sculptGeometry(new THREE.CylinderGeometry(0.215, 0.24, 0.175, 16, 3), 0.016, 5, 2), matWhite)
  );
  sash.position.y = 0.15;
  pelvis.add(sash);

  // Front & back qipao skirt flaps with raised golden piping
  const frontFlap = new THREE.Group();
  frontFlap.position.set(0, 0.06, 0.175);
  pelvis.add(frontFlap);
  const fFlapMesh = registerMesh(
    new THREE.Mesh(sculptGeometry(new THREE.BoxGeometry(0.32, 0.54, 0.048, 5, 6, 2), 0.016, 4.2, 3), matBlue)
  );
  fFlapMesh.position.y = -0.26;
  frontFlap.add(fFlapMesh);
  const fTrimBot = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.058), matGold));
  fTrimBot.position.y = -0.52;
  frontFlap.add(fTrimBot);
  for (const sx of [-1, 1]) {
    const sideTrim = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.54, 0.058), matGold));
    sideTrim.position.set(sx * 0.158, -0.26, 0);
    frontFlap.add(sideTrim);
  }

  const backFlap = new THREE.Group();
  backFlap.position.set(0, 0.06, -0.175);
  pelvis.add(backFlap);
  const bFlapMesh = registerMesh(
    new THREE.Mesh(sculptGeometry(new THREE.BoxGeometry(0.35, 0.55, 0.048, 5, 6, 2), 0.016, 4.2, 4), matBlue)
  );
  bFlapMesh.position.y = -0.27;
  backFlap.add(bFlapMesh);
  const bTrimBot = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.045, 0.058), matGold));
  bTrimBot.position.y = -0.53;
  backFlap.add(bTrimBot);

  // === TORSO / CONTOURED QIPAO CHEST ===
  const torso = new THREE.Group();
  torso.position.set(0, 0.2, 0);
  pelvis.add(torso);

  const chestG = makeClayCapsule(0.22, 0.34, 0.05, 2.2);
  chestG.scale(1.08, 1.0, 0.9);
  const chest = registerMesh(new THREE.Mesh(chestG, matBlue));
  chest.position.y = 0.26;
  torso.add(chest);

  // Mandarin collar & raised golden qipao embroidery loops
  const collar = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.034, 10, 18), matGold));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.51;
  torso.add(collar);

  const goldLoopL = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 16), matGold));
  goldLoopL.position.set(-0.095, 0.35, 0.195);
  torso.add(goldLoopL);
  const goldLoopR = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 16), matGold));
  goldLoopR.position.set(0.095, 0.35, 0.195);
  torso.add(goldLoopR);
  const goldCenter = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.04), matGold));
  goldCenter.position.set(0, 0.41, 0.205);
  torso.add(goldCenter);

  // === SCULPTED CLAY HEAD ===
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.02);
  torso.add(head);

  const neck = registerMesh(new THREE.Mesh(makeClayCapsule(0.08, 0.12, 0.04, 3), matSkin));
  neck.position.y = 0.05;
  head.add(neck);

  const cranium = registerMesh(new THREE.Mesh(makeClayBlob(0.245, 22, 0.036, 4.5, 5.1), matSkin));
  cranium.scale.set(0.95, 1.08, 1.02);
  cranium.position.y = 0.26;
  head.add(cranium);

  // Soft sculpted cheeks + delicate chin
  const chin = registerMesh(new THREE.Mesh(makeClayBlob(0.09, 12, 0.04, 5, 5.8), matSkin));
  chin.position.set(0, 0.11, 0.15);
  chin.scale.set(1.1, 0.72, 0.85);
  head.add(chin);

  const nose = registerMesh(new THREE.Mesh(makeClayBlob(0.038, 10, 0.05, 5, 6), matSkin));
  nose.position.set(0, 0.24, 0.238);
  head.add(nose);

  for (const sx of [-1, 1]) {
    const cheek = registerMesh(new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), matBlush));
    cheek.position.set(sx * 0.115, 0.21, 0.19);
    cheek.scale.set(1.1, 0.65, 0.35);
    head.add(cheek);

    const eyeW = registerMesh(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), matEyeWhite));
    eyeW.position.set(sx * 0.086, 0.29, 0.2);
    eyeW.scale.set(1.12, 0.88, 0.62);
    head.add(eyeW);

    const pupil = registerMesh(new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), matHair));
    pupil.position.set(sx * 0.088, 0.29, 0.228);
    head.add(pupil);

    const brow = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.026, 0.032), matHair));
    brow.position.set(sx * 0.086, 0.352, 0.214);
    brow.rotation.z = -sx * 0.2;
    head.add(brow);
  }

  const mouth = registerMesh(new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), matMouth));
  mouth.position.set(0, 0.16, 0.215);
  mouth.scale.set(1.2, 0.45, 0.5);
  head.add(mouth);

  // Sculpted dark clay hair cap + swept layered bangs
  const hairCap = registerMesh(new THREE.Mesh(makeClayBlob(0.26, 20, 0.055, 5.2, 7.3), matHair));
  hairCap.position.set(0, 0.31, -0.03);
  hairCap.scale.set(1.03, 0.96, 1.03);
  head.add(hairCap);

  for (let b = -2; b <= 2; b++) {
    const bang = registerMesh(new THREE.Mesh(makeClayCapsule(0.038, 0.12, 0.06, b + 8), matHair));
    bang.position.set(b * 0.065, 0.38 - Math.abs(b) * 0.025, 0.175 - Math.abs(b) * 0.025);
    bang.rotation.set(0.35, 0, b * 0.24);
    head.add(bang);
  }

  // Dual White Ox-Horn Buns + Flowing Curved Dual Clay Ribbons!
  const ribbons: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const bun = registerMesh(new THREE.Mesh(makeClayBlob(0.145, 16, 0.065, 5, sx * 3), matWhite));
    bun.position.set(sx * 0.235, 0.43, -0.04);
    head.add(bun);

    const bunRing = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.026, 8, 16), matGold));
    bunRing.position.set(sx * 0.205, 0.41, -0.04);
    bunRing.rotation.y = Math.PI / 2;
    head.add(bunRing);

    const ribbonPivot = new THREE.Group();
    ribbonPivot.position.set(sx * 0.265, 0.37, -0.08);
    head.add(ribbonPivot);
    for (let r = 0; r < 2; r++) {
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sx * (0.07 + r * 0.04), -0.15, -0.1 - r * 0.05),
        new THREE.Vector3(sx * (0.12 + r * 0.06), -0.34, -0.2 - r * 0.06),
        new THREE.Vector3(sx * (0.06 + r * 0.08), -0.48, -0.3 - r * 0.04),
      ]);
      const rib = registerMesh(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 12, 0.026, 7, false), matWhite));
      ribbonPivot.add(rib);
    }
    ribbons.push(ribbonPivot);
  }

  // === ARMS (Puffed pleated sleeves + Spiked bracelets!) ===
  function buildArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.3, 0.46, 0);
    torso.add(shoulder);

    const puff = registerMesh(new THREE.Mesh(makeClayBlob(0.155, 16, 0.08, 4.8, side * 4), matBlue));
    puff.scale.set(1.18, 0.96, 1.08);
    shoulder.add(puff);
    const sleeveCuff = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 14), matGold));
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.12;
    shoulder.add(sleeveCuff);

    const upperArm = registerMesh(new THREE.Mesh(makeClayCapsule(0.078, 0.24, 0.05, side * 2), matSkin));
    upperArm.position.y = -0.19;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.33, 0);
    shoulder.add(elbow);

    const forearm = registerMesh(new THREE.Mesh(makeClayCapsule(0.07, 0.24, 0.05, side * 5), matSkin));
    forearm.position.y = -0.14;
    elbow.add(forearm);

    const bracelet = registerMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.088, 0.105, 12), matSpikes));
    bracelet.position.y = -0.22;
    elbow.add(bracelet);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const spike = registerMesh(new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.078, 6), matSilver));
      spike.position.set(Math.cos(a) * 0.102, -0.22, Math.sin(a) * 0.102);
      spike.rotation.z = -Math.PI / 2;
      spike.rotation.y = -a;
      elbow.add(spike);
    }

    const fist = registerMesh(new THREE.Mesh(makeClayBlob(0.088, 12, 0.07, 5, side * 7), matSkin));
    fist.position.y = -0.32;
    elbow.add(fist);

    return { shoulder, elbow };
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);

  // === LEGS (Sculpted muscular brown tights + White Laced Combat Boots!) ===
  function buildLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.155, -0.05, 0);
    pelvis.add(hip);

    const thigh = registerMesh(new THREE.Mesh(makeClayCapsule(0.142, 0.36, 0.065, side * 8), matTights));
    thigh.scale.set(1.08, 1.0, 1.16);
    thigh.position.y = -0.24;
    hip.add(thigh);

    // Sculpted quad muscle lump
    const quad = registerMesh(new THREE.Mesh(makeClayBlob(0.125, 14, 0.06, 4.5, side * 8.4), matTights));
    quad.position.set(0, -0.22, 0.055);
    quad.scale.set(0.95, 1.35, 0.85);
    hip.add(quad);

    const knee = new THREE.Group();
    knee.position.set(0, -0.48, 0);
    hip.add(knee);

    const bootShaft = registerMesh(new THREE.Mesh(makeClayCapsule(0.106, 0.34, 0.055, side * 9), matWhite));
    bootShaft.position.y = -0.22;
    knee.add(bootShaft);

    const bootCuff = registerMesh(new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.032, 8, 14), matWhite));
    bootCuff.rotation.x = Math.PI / 2;
    bootCuff.position.y = -0.045;
    knee.add(bootCuff);

    // Sculpted boot lace ridges
    for (let l = 0; l < 4; l++) {
      const lace = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.03), matWhite));
      lace.position.set(0, -0.13 - l * 0.065, 0.102);
      knee.add(lace);
    }

    const foot = registerMesh(new THREE.Mesh(makeClayBlob(0.115, 12, 0.05, 4, side * 11), matWhite));
    foot.scale.set(0.92, 0.66, 1.52);
    foot.position.set(0, -0.45, 0.085);
    knee.add(foot);

    return { hip, knee };
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // === CLAY SMEAR GROUPS (Exact Matches to Video Frames 2, 5-6, 11!) ===
  // 1. Lightning Legs multi-leg clay motion-blur smears (Frames 5 & 6!)
  const lightningSmearGroup = new THREE.Group();
  lightningSmearGroup.visible = false;
  pelvis.add(lightningSmearGroup);
  const matSmearTights = new THREE.MeshBasicMaterial({ color: 0x7c4530, transparent: true, opacity: 0.55 });
  const matSmearBoot = new THREE.MeshBasicMaterial({ color: 0xf7f1e6, transparent: true, opacity: 0.62 });
  const smearAngles = [-1.92, -1.52, -1.12];
  for (let i = 0; i < smearAngles.length; i++) {
    const sg = new THREE.Group();
    sg.position.set(0.14, -0.04, 0.06);
    sg.rotation.set(smearAngles[i], (i - 1) * 0.12, 0.14);
    const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.36, 4, 8), matSmearTights);
    st.position.y = -0.24;
    sg.add(st);
    const sb = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.36, 4, 8), matSmearBoot);
    sb.position.y = -0.68;
    sg.add(sb);
    lightningSmearGroup.add(sg);
  }

  // 2. Jump Kick cyan clay motion-trail ribbons (Frame 2!)
  const jumpStreakGroup = new THREE.Group();
  jumpStreakGroup.visible = false;
  bodyGroup.add(jumpStreakGroup);
  const matCyanStreak = new THREE.MeshBasicMaterial({ color: 0x45f2ff, transparent: true, opacity: 0.78 });
  for (let i = 0; i < 3; i++) {
    const sc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05 * (i - 1), 1.05 + i * 0.12, 0.55),
      new THREE.Vector3(0.08 * (i - 1), 1.15 + i * 0.15, 1.15),
      new THREE.Vector3(0.04 * (i - 1), 1.28 + i * 0.18, 1.75),
    ]);
    const st = new THREE.Mesh(new THREE.TubeGeometry(sc, 8, 0.028 - i * 0.004, 5, false), matCyanStreak);
    jumpStreakGroup.add(st);
  }

  // 3. Spinning Bird Kick layered white + cyan clay blur rings (Frame 11!)
  const spinRingGroup = new THREE.Group();
  spinRingGroup.visible = false;
  bodyGroup.add(spinRingGroup);
  const matSpinWhite = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.72 });
  const matSpinCyan = new THREE.MeshBasicMaterial({ color: 0x3ceeff, transparent: true, opacity: 0.68 });
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(0.82 + i * 0.2, 0.048, 6, 22, Math.PI * 1.55),
      i % 2 === 1 ? matSpinCyan : matSpinWhite
    );
    r.rotation.x = Math.PI / 2;
    r.rotation.z = i * 1.4;
    r.position.y = 1.08 + (i - 1.5) * 0.11;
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
    const t = quantizeStopMotion(animTime, stopMotionFps);
    const st = f.stateTick / 60;

    root.position.set(f.x, 0, 0);
    bodyGroup.position.set(0, f.y, 0);
    bodyGroup.rotation.set(0, f.facing === 1 ? Math.PI / 2 : -Math.PI / 2, 0);
    applyClaySquash(bodyGroup, 1.0);

    const shadowScale = Math.max(0.35, 1 - f.y * 0.18);
    contactShadow.scale.set(shadowScale, shadowScale, 1);

    // Reset bone defaults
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
    lightningSmearGroup.visible = false;
    jumpStreakGroup.visible = false;
    spinRingGroup.visible = false;

    // Secondary clay ribbon flow
    const ribWave = Math.sin(t * 9.5) * 0.28 + Math.abs(f.vx) * 0.08;
    ribbons[0].rotation.set(0.35 + ribWave, 0, -0.2);
    ribbons[1].rotation.set(0.35 - ribWave * 0.8, 0, 0.2);

    switch (f.state) {
      case 'idle': {
        // Exact Frame 1 & User Screenshot martial arts bounce stance!
        const b = Math.sin(t * 7.4);
        pelvis.position.y = 0.96 + b * 0.038;
        pelvis.rotation.y = -0.35;
        torso.rotation.x = 0.12;
        torso.rotation.y = 0.26;
        head.rotation.y = 0.08;
        legL.hip.rotation.set(-0.44, 0, -0.22);
        legL.knee.rotation.x = 0.48;
        legR.hip.rotation.set(0.5, 0, 0.22);
        legR.knee.rotation.x = 0.28;
        armL.shoulder.rotation.set(-1.02 + b * 0.08, 0.12, -0.32);
        armL.elbow.rotation.x = -1.35;
        armR.shoulder.rotation.set(-0.62 - b * 0.08, -0.1, 0.45);
        armR.elbow.rotation.x = -1.5;
        applyClaySquash(bodyGroup, 1.0 + b * 0.02);
        break;
      }

      case 'walk_fwd':
      case 'walk_back': {
        const dir = f.state === 'walk_fwd' ? 1 : -1;
        const w = Math.sin(t * 12.0 * dir);
        pelvis.position.y = 0.96 + Math.abs(w) * 0.045;
        torso.rotation.x = dir > 0 ? 0.18 : -0.06;
        legL.hip.rotation.x = w * 0.72;
        legL.knee.rotation.x = Math.max(0, -w * 0.78) + 0.2;
        legR.hip.rotation.x = -w * 0.72;
        legR.knee.rotation.x = Math.max(0, w * 0.78) + 0.2;
        armL.shoulder.rotation.set(-0.85 - w * 0.4, 0, -0.28);
        armL.elbow.rotation.x = -1.25;
        armR.shoulder.rotation.set(-0.75 + w * 0.4, 0, 0.28);
        armR.elbow.rotation.x = -1.25;
        frontFlap.rotation.x = -0.15 - Math.abs(w) * 0.22;
        break;
      }

      case 'crouch':
      case 'crouch_block': {
        pelvis.position.y = 0.58;
        torso.rotation.x = 0.34;
        legL.hip.rotation.x = -1.2;
        legL.knee.rotation.x = 1.72;
        legR.hip.rotation.x = -0.78;
        legR.knee.rotation.x = 1.4;
        applyClaySquash(bodyGroup, 0.93);
        if (f.state === 'crouch_block') {
          armL.shoulder.rotation.set(-1.38, 0.35, -0.18);
          armL.elbow.rotation.x = -1.5;
          armR.shoulder.rotation.set(-1.38, -0.35, 0.18);
          armR.elbow.rotation.x = -1.5;
        } else {
          armL.shoulder.rotation.set(-0.72, 0, -0.35);
          armL.elbow.rotation.x = -1.2;
          armR.shoulder.rotation.set(-0.72, 0, 0.35);
          armR.elbow.rotation.x = -1.2;
        }
        break;
      }

      case 'block': {
        // Braced guard lean (Frame 3!)
        pelvis.position.y = 0.88;
        torso.rotation.x = -0.18;
        legL.hip.rotation.x = -0.4;
        legL.knee.rotation.x = 0.62;
        legR.hip.rotation.x = 0.48;
        legR.knee.rotation.x = 0.32;
        armL.shoulder.rotation.set(-1.42, 0.48, -0.15);
        armL.elbow.rotation.x = -1.55;
        armR.shoulder.rotation.set(-1.42, -0.48, 0.15);
        armR.elbow.rotation.x = -1.55;
        applyClaySquash(bodyGroup, 0.92);
        break;
      }

      case 'jump': {
        pelvis.position.y = 1.02;
        torso.rotation.x = 0.2;
        legL.hip.rotation.x = -1.0;
        legL.knee.rotation.x = 1.32;
        legR.hip.rotation.x = -0.48;
        legR.knee.rotation.x = 0.9;
        armL.shoulder.rotation.set(-1.15, 0, -0.42);
        armL.elbow.rotation.x = -1.0;
        armR.shoulder.rotation.set(-0.62, 0, 0.48);
        armR.elbow.rotation.x = -1.1;
        applyClaySquash(bodyGroup, f.vy > 2 ? 1.12 : 0.96);
        break;
      }

      case 'air_kick': {
        // Exact Frame 2: Dynamic flying jump kick + cyan clay streak trails!
        const norm = Math.min(1, f.stateTick / 24);
        const ext = sampleKeyframes([[0, 0.2], [0.22, 1.0], [0.8, 1.0], [1, 0.4]], norm);
        pelvis.position.y = 1.02;
        pelvis.rotation.y = -0.35 * ext;
        torso.rotation.x = -0.22 * ext;
        legR.hip.rotation.set(-1.48 * ext, 0, 0.14);
        legR.knee.rotation.x = 0.06;
        legL.hip.rotation.x = -0.85;
        legL.knee.rotation.x = 1.5;
        armL.shoulder.rotation.set(-0.55, 0, -0.85);
        armR.shoulder.rotation.set(-0.9, 0, 0.72);
        frontFlap.rotation.x = -0.95 * ext;
        jumpStreakGroup.visible = ext > 0.75;
        mouth.scale.set(1.35, 1.05, 0.6);
        break;
      }

      case 'punch': {
        // Multi-phase: coil anticipation -> explosive palm strike -> recoil
        const norm = Math.min(1, f.stateTick / 21);
        const ext = sampleKeyframes([[0, -0.25], [0.24, 1.05], [0.55, 0.95], [1, 0]], norm);
        pelvis.position.y = 0.94;
        torso.rotation.y = -0.55 * ext;
        torso.rotation.x = 0.18 * ext;
        armR.shoulder.rotation.set(-1.62 * ext - 0.25, 0, 0.15);
        armR.elbow.rotation.x = ext > 0.5 ? -0.1 : -1.2;
        armL.shoulder.rotation.set(-0.6, 0, -0.42);
        armL.elbow.rotation.x = -1.45;
        legL.hip.rotation.x = -0.42;
        legL.knee.rotation.x = 0.48;
        legR.hip.rotation.x = 0.48;
        break;
      }

      case 'kick': {
        // Multi-phase: knee chamber -> explosive high snap kick -> follow-through
        const norm = Math.min(1, f.stateTick / 31);
        const ext = sampleKeyframes([[0, 0], [0.24, 0.45], [0.4, 1.08], [0.68, 1.0], [1, 0]], norm);
        pelvis.position.y = 0.98;
        torso.rotation.x = -0.28 * ext;
        pelvis.rotation.y = -0.52 * ext;
        legR.hip.rotation.set(-1.75 * ext, 0, 0.22);
        legR.knee.rotation.x = norm < 0.26 ? 1.2 : 0.08;
        legL.hip.rotation.x = 0.1;
        legL.knee.rotation.x = 0.15;
        armL.shoulder.rotation.set(-0.85, 0, -0.65);
        armR.shoulder.rotation.set(-0.45, 0, 0.75);
        frontFlap.rotation.x = -1.1 * ext;
        mouth.scale.set(1.25, 0.95, 0.55);
        break;
      }

      case 'crouch_kick': {
        const norm = Math.min(1, f.stateTick / 34);
        const ext = sampleKeyframes([[0, 0], [0.25, 1.05], [0.62, 0.95], [1, 0]], norm);
        pelvis.position.y = 0.46;
        torso.rotation.x = -0.22 * ext;
        legR.hip.rotation.set(-1.52 * ext, 0, 0.26);
        legR.knee.rotation.x = 0.06;
        legL.hip.rotation.x = -1.15;
        legL.knee.rotation.x = 1.7;
        armL.shoulder.rotation.set(0.45, 0, -0.75);
        armR.shoulder.rotation.set(-0.65, 0, 0.62);
        applyClaySquash(bodyGroup, 0.92);
        break;
      }

      case 'special1': {
        // EXACT FRAMES 5 & 6: LIGHTNING LEGS with multi-angle clay smear legs!
        const norm = Math.min(1, f.stateTick / 59);
        const inFlurry = norm > 0.1 && norm < 0.82;
        const rapid = Math.sin(t * 52);
        pelvis.position.y = 1.01;
        torso.rotation.x = -0.28;
        pelvis.rotation.y = -0.38;
        legL.hip.rotation.x = 0.08;
        legL.knee.rotation.x = 0.12;
        legR.hip.rotation.set(-1.58 + rapid * 0.48, rapid * 0.28, 0.16);
        legR.knee.rotation.x = Math.max(0, -rapid * 0.85);
        frontFlap.rotation.x = -1.15;
        armL.shoulder.rotation.set(-0.95, 0, -0.58);
        armL.elbow.rotation.x = -1.35;
        armR.shoulder.rotation.set(-0.62, 0, 0.58);
        armR.elbow.rotation.x = -1.25;
        lightningSmearGroup.visible = inFlurry;
        lightningSmearGroup.rotation.x = rapid * 0.18;
        mouth.scale.set(1.38, 1.1, 0.62);
        break;
      }

      case 'special2': {
        // EXACT FRAME 11: SPINNING BIRD KICK (flip-in -> inverted splits + blur streaks -> flip-out!)
        const norm = Math.min(1, f.stateTick / 62);
        const flip = sampleKeyframes([[0, 0], [0.15, Math.PI], [0.85, Math.PI], [1, Math.PI * 2]], norm);
        const split = sampleKeyframes([[0, 0.2], [0.16, 1.48], [0.84, 1.48], [1, 0.2]], norm);
        pelvis.position.y = 1.14;
        pelvis.rotation.z = flip;
        pelvis.rotation.y = norm > 0.12 && norm < 0.88 ? t * 28 : 0;
        legL.hip.rotation.set(0, 0, -split);
        legR.hip.rotation.set(0, 0, split);
        armL.shoulder.rotation.set(-0.4, 0, -0.95);
        armR.shoulder.rotation.set(-0.4, 0, 0.95);
        spinRingGroup.visible = norm > 0.15 && norm < 0.85;
        spinRingGroup.rotation.y = -t * 20;
        mouth.scale.set(1.35, 1.0, 0.6);
        break;
      }

      case 'special3': {
        // EXACT FRAME 13: KIKOKEN (coiled gather -> double-palm thrust!)
        const norm = Math.min(1, f.stateTick / 39);
        const thrust = sampleKeyframes([[0, -0.2], [0.28, 0.15], [0.42, 1.08], [0.78, 1.0], [1, 0]], norm);
        pelvis.position.y = 0.9;
        torso.rotation.x = 0.26 * thrust;
        legL.hip.rotation.x = -0.52;
        legL.knee.rotation.x = 0.58;
        legR.hip.rotation.x = 0.58;
        legR.knee.rotation.x = 0.22;
        armL.shoulder.rotation.set(-1.52 * thrust - 0.2, 0.28, -0.1);
        armL.elbow.rotation.x = thrust > 0.4 ? -0.12 : -1.4;
        armR.shoulder.rotation.set(-1.52 * thrust - 0.2, -0.28, 0.1);
        armR.elbow.rotation.x = thrust > 0.4 ? -0.12 : -1.4;
        applyClaySquash(bodyGroup, thrust > 0.4 ? 1.05 : 0.94);
        mouth.scale.set(1.4, 1.1, 0.62);
        break;
      }

      case 'super': {
        // EXACT FRAMES 19–20: HOYOKUSEN (rushing multi-leg barrage -> rising vertical split finisher!)
        if (f.stateTick < 46) {
          const rapid = Math.sin(t * 58);
          pelvis.position.y = 1.02;
          torso.rotation.x = -0.22;
          legR.hip.rotation.set(-1.62 + rapid * 0.48, rapid * 0.3, 0.2);
          legR.knee.rotation.x = Math.max(0, -rapid * 0.8);
          legL.hip.rotation.x = 0.15;
          frontFlap.rotation.x = -1.15;
          armL.shoulder.rotation.set(-1.05, 0, -0.72);
          armR.shoulder.rotation.set(-1.05, 0, 0.72);
          lightningSmearGroup.visible = f.stateTick > 12;
        } else {
          // Dramatic rising vertical split high kick (Frame 20!)
          pelvis.position.y = 1.42;
          torso.rotation.x = -0.34;
          legR.hip.rotation.set(-2.42, 0, 0.2);
          legR.knee.rotation.x = 0.04;
          legL.hip.rotation.x = 0.12;
          armL.shoulder.rotation.set(-0.55, 0, -0.98);
          armR.shoulder.rotation.set(-0.95, 0, 0.88);
          frontFlap.rotation.x = -1.3;
          applyClaySquash(bodyGroup, 1.16);
        }
        mouth.scale.set(1.55, 1.35, 0.7);
        break;
      }

      case 'hitstun': {
        pelvis.position.y = 0.95;
        torso.rotation.x = -0.38;
        head.rotation.x = -0.38;
        armL.shoulder.rotation.set(-0.4, 0, -0.82);
        armR.shoulder.rotation.set(-0.4, 0, 0.82);
        legL.hip.rotation.x = -0.28;
        legR.hip.rotation.x = 0.38;
        applyClaySquash(bodyGroup, 0.92);
        mouth.scale.set(1.42, 1.22, 0.62);
        break;
      }

      case 'shockstun': {
        // EXACT FRAME 8: Glowing yellow electrocution shock pose + spiky standing ribbons!
        const j = Math.sin(t * 64) * 0.085;
        pelvis.position.set(j, 1.04, 0);
        torso.rotation.x = -0.14 + j;
        armL.shoulder.rotation.set(-1.28, 0, -0.92);
        armL.elbow.rotation.x = -0.3;
        armR.shoulder.rotation.set(-1.28, 0, 0.92);
        armR.elbow.rotation.x = -0.3;
        legL.hip.rotation.set(-0.22, 0, -0.28);
        legR.hip.rotation.set(0.28, 0, 0.28);
        ribbons[0].rotation.set(-2.4, 0, -0.5);
        ribbons[1].rotation.set(-2.4, 0, 0.5);
        mouth.scale.set(1.55, 1.4, 0.72);
        break;
      }

      case 'knockdown':
      case 'ko': {
        pelvis.position.y = 0.25;
        pelvis.rotation.x = -Math.PI / 2 + 0.12;
        armL.shoulder.rotation.set(-0.3, 0, -0.95);
        armR.shoulder.rotation.set(-0.2, 0, 0.85);
        legL.hip.rotation.x = 0.15;
        legR.hip.rotation.x = -0.15;
        break;
      }

      case 'wakeup': {
        const p = Math.min(1, st * 2.5);
        pelvis.position.y = THREE.MathUtils.lerp(0.3, 0.98, p);
        pelvis.rotation.x = THREE.MathUtils.lerp(-1.25, 0, p);
        break;
      }

      case 'victory': {
        // EXACT FRAMES 22–23: Cheerful hands-pressed bow -> hand-on-hip raised-hand salute!
        bodyGroup.rotation.y = 0;
        pelvis.position.y = 1.02;
        if (st < 1.35) {
          armL.shoulder.rotation.set(-0.9, 0.58, -0.26);
          armL.elbow.rotation.x = -1.45;
          armR.shoulder.rotation.set(-0.9, -0.58, 0.26);
          armR.elbow.rotation.x = -1.45;
          torso.rotation.x = 0.14;
        } else {
          // Hand on hip + triumphant raised left arm salute (Frame 23!)
          armR.shoulder.rotation.set(-2.85, 0, 0.18);
          armR.elbow.rotation.x = -0.1;
          armL.shoulder.rotation.set(-0.25, 0, -0.58);
          armL.elbow.rotation.x = -1.15;
          pelvis.rotation.z = 0.06;
        }
        mouth.scale.set(1.55, 0.98, 0.62);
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
