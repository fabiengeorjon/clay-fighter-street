import * as THREE from 'three';
import { makeClayBlob, makeClayCapsule, makeClayMaterial, sculptGeometry } from '../../art/clayMaterial';
import { FighterRuntime } from '../../game/types';
import { applyClaySquash, quantizeStopMotion, sampleKeyframes } from './keyframeAnim';
import { FighterRig } from './types';

export function createBlankaRig(): FighterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Materials matched to the hand-sculpted mossy-green & fiery-orange clay Blanka
  const matSkin = makeClayMaterial({ color: 0x5d8d35, roughness: 0.82, normalScale: 1.08 });
  const matSkinDark = makeClayMaterial({ color: 0x436924, roughness: 0.86, normalScale: 1.05 });
  const matMane = makeClayMaterial({ color: 0xee551b, roughness: 0.78, normalScale: 0.95 });
  const matShorts = makeClayMaterial({ color: 0x7b4528, roughness: 0.88, normalScale: 0.95 });
  const matBone = makeClayMaterial({ color: 0xead9b8, roughness: 0.62, normalScale: 0.45 });
  const matMouth = makeClayMaterial({ color: 0x6f1a16, roughness: 0.7, normalScale: 0.35 });
  const matTongue = makeClayMaterial({ color: 0xc24844, roughness: 0.65, normalScale: 0.3 });
  const matEye = makeClayMaterial({ color: 0xfff0b2, roughness: 0.4, emissive: 0xfff08a, emissiveIntensity: 0.25 });
  const matShock = new THREE.MeshBasicMaterial({ color: 0xfff854 });

  const originalMaterials = new Map<THREE.Mesh, THREE.Material>();

  function registerMesh(m: THREE.Mesh): THREE.Mesh {
    m.castShadow = true;
    m.receiveShadow = true;
    originalMaterials.set(m, m.material as THREE.Material);
    return m;
  }

  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.08, 20),
    new THREE.MeshBasicMaterial({ color: 0x2a1407, transparent: true, opacity: 0.36, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  const normalGroup = new THREE.Group();
  bodyGroup.add(normalGroup);

  // === PELVIS / TATTERED RAGGED CLAY SHORTS ===
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  normalGroup.add(pelvis);

  const shortsMesh = registerMesh(new THREE.Mesh(makeClayBlob(0.47, 18, 0.095, 3.8, 1.5), matShorts));
  shortsMesh.scale.set(1.2, 0.76, 1.06);
  pelvis.add(shortsMesh);

  // Ragged torn brown clay shorts strips around waist
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const strip = registerMesh(
      new THREE.Mesh(sculptGeometry(new THREE.ConeGeometry(0.12, 0.38, 6), 0.028, 5, i), matShorts)
    );
    strip.position.set(Math.cos(a) * 0.48, -0.22, Math.sin(a) * 0.44);
    strip.rotation.x = Math.PI + (Math.sin(i * 2) * 0.18);
    pelvis.add(strip);
  }

  // === MASSIVE HUNCHED MUSCULAR CLAY TORSO ===
  const torso = new THREE.Group();
  torso.position.set(0, 0.24, 0.08);
  pelvis.add(torso);

  const belly = registerMesh(new THREE.Mesh(makeClayBlob(0.49, 20, 0.09, 3.6, 2.2), matSkin));
  belly.scale.set(1.14, 0.95, 0.96);
  belly.position.set(0, 0.28, 0.04);
  torso.add(belly);

  const upperBack = registerMesh(new THREE.Mesh(makeClayBlob(0.6, 22, 0.105, 3.4, 3.3), matSkin));
  upperBack.scale.set(1.3, 1.02, 1.1);
  upperBack.position.set(0, 0.74, 0.06);
  torso.add(upperBack);

  // Layered knotted clay muscle clusters (pecs, traps, lats)
  for (const sx of [-1, 1]) {
    const pec = registerMesh(new THREE.Mesh(makeClayBlob(0.3, 16, 0.09, 4.2, sx * 2.7), matSkin));
    pec.position.set(sx * 0.3, 0.74, 0.45);
    pec.scale.set(1.12, 0.86, 0.76);
    torso.add(pec);

    const trap = registerMesh(new THREE.Mesh(makeClayBlob(0.34, 16, 0.11, 3.8, sx * 6.2), matSkin));
    trap.position.set(sx * 0.38, 1.06, -0.04);
    trap.scale.set(1.18, 0.86, 1.12);
    torso.add(trap);

    const lat = registerMesh(new THREE.Mesh(makeClayBlob(0.28, 14, 0.1, 4.0, sx * 8.1), matSkinDark));
    lat.position.set(sx * 0.48, 0.56, -0.1);
    torso.add(lat);
  }

  // Fiery orange chest fur cluster
  for (let i = 0; i < 6; i++) {
    const tuft = registerMesh(
      new THREE.Mesh(sculptGeometry(new THREE.ConeGeometry(0.11, 0.36, 7), 0.028, 5, i), matMane)
    );
    tuft.position.set((i - 2.5) * 0.075, 0.54 - Math.abs(i - 2.5) * 0.035, 0.58);
    tuft.rotation.x = 0.58;
    tuft.rotation.z = (i - 2.5) * 0.22;
    torso.add(tuft);
  }

  // === FIERCE SCULPTED BEAST HEAD + 32 DENSE CURVED ORANGE CLAY MANE LOCKS ===
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.42);
  torso.add(head);

  const skull = registerMesh(new THREE.Mesh(makeClayBlob(0.37, 22, 0.095, 4.2, 4.4), matSkin));
  skull.scale.set(1.04, 0.98, 1.14);
  head.add(skull);

  // Heavy pinched scowling brow ridge + nostrils
  const brow = registerMesh(
    new THREE.Mesh(sculptGeometry(new THREE.BoxGeometry(0.56, 0.15, 0.26, 6, 3, 3), 0.036, 4.2, 5), matSkinDark)
  );
  brow.position.set(0, 0.13, 0.29);
  head.add(brow);

  const snout = registerMesh(new THREE.Mesh(makeClayBlob(0.14, 12, 0.08, 5, 5.5), matSkinDark));
  snout.position.set(0, -0.02, 0.37);
  snout.scale.set(1.25, 0.72, 0.75);
  head.add(snout);

  for (const sx of [-1, 1]) {
    const eye = registerMesh(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), matEye));
    eye.position.set(sx * 0.145, 0.055, 0.34);
    head.add(eye);
  }

  // Roaring jaw + upper & lower bone fangs + sculpted clay tongue
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.18, 0.18);
  head.add(jawGroup);

  const jaw = registerMesh(new THREE.Mesh(makeClayBlob(0.25, 14, 0.08, 4.5, 6), matSkin));
  jaw.scale.set(1.14, 0.66, 1.08);
  jawGroup.add(jaw);

  const mouthInner = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.14), matMouth));
  mouthInner.position.set(0, 0.04, 0.17);
  jawGroup.add(mouthInner);

  const tongue = registerMesh(new THREE.Mesh(makeClayBlob(0.09, 10, 0.06, 5, 6.2), matTongue));
  tongue.position.set(0, 0.0, 0.2);
  tongue.scale.set(1.2, 0.45, 1.1);
  jawGroup.add(tongue);

  for (let i = 0; i < 5; i++) {
    const uFang = registerMesh(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), matBone));
    uFang.position.set(-0.14 + i * 0.07, -0.09, 0.4);
    uFang.rotation.x = Math.PI;
    head.add(uFang);

    const lFang = registerMesh(new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), matBone));
    lFang.position.set(-0.12 + i * 0.06, 0.07, 0.21);
    jawGroup.add(lFang);
  }

  // 32 Dense overlapping curved hand-rolled fiery-orange clay mane locks!
  const manePivot = new THREE.Group();
  head.add(manePivot);
  for (let i = 0; i < 32; i++) {
    const row = Math.floor(i / 8);
    const col = (i % 8) - 3.5;
    const spreadX = col * 0.12;
    const startY = 0.3 - row * 0.075 + Math.cos(col * 0.45) * 0.05;
    const startZ = 0.17 - row * 0.14;
    const wave = Math.sin(i * 1.9) * 0.13;
    const len = 0.96 + (row === 0 ? 0.24 : 0.1) + (Math.abs(col) < 2 ? 0.16 : 0);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(spreadX * 0.68, startY, startZ),
      new THREE.Vector3(spreadX * 1.05 + wave * 0.4, startY + 0.3 - row * 0.05, startZ - len * 0.35),
      new THREE.Vector3(spreadX * 1.28 - wave * 0.5, startY + 0.1 - row * 0.16, startZ - len * 0.74),
      new THREE.Vector3(spreadX * 1.38 + wave * 0.6, startY - 0.22 - row * 0.22, startZ - len),
    ]);
    const tubeG = sculptGeometry(new THREE.TubeGeometry(curve, 10, 0.096 - row * 0.01, 7, false), 0.024, 5.2, i * 1.3);
    const lock = registerMesh(new THREE.Mesh(tubeG, matMane));
    manePivot.add(lock);
  }

  // === HUGE MUSCULAR ARMS + LAYERED ORANGE FUR + CLAWED HANDS ===
  function buildArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.68, 0.84, 0.12);
    torso.add(shoulder);

    const delt = registerMesh(new THREE.Mesh(makeClayBlob(0.34, 18, 0.105, 3.8, side * 3.1), matSkin));
    shoulder.add(delt);

    const upperArm = registerMesh(new THREE.Mesh(makeClayCapsule(0.23, 0.36, 0.09, side * 4.2), matSkin));
    upperArm.position.y = -0.32;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.56, 0);
    shoulder.add(elbow);

    const forearm = registerMesh(new THREE.Mesh(makeClayCapsule(0.25, 0.42, 0.1, side * 5.3), matSkin));
    forearm.position.y = -0.26;
    elbow.add(forearm);

    // Shaggy layered orange forearm clay fur clumps
    for (let f = 0; f < 5; f++) {
      const fur = registerMesh(
        new THREE.Mesh(sculptGeometry(new THREE.ConeGeometry(0.11, 0.4, 7), 0.032, 4.5, f + side), matMane)
      );
      fur.position.set(side * 0.23, -0.08 - f * 0.1, -0.08 + (f % 2) * 0.06);
      fur.rotation.z = -side * 0.92;
      fur.rotation.x = -0.35;
      elbow.add(fur);
    }

    const palm = registerMesh(new THREE.Mesh(makeClayBlob(0.23, 14, 0.09, 4.2, side * 6.4), matSkin));
    palm.position.set(0, -0.58, 0.04);
    elbow.add(palm);

    for (let c = 0; c < 4; c++) {
      const a = (c - 1.5) * 0.32;
      const finger = registerMesh(new THREE.Mesh(makeClayCapsule(0.058, 0.14, 0.07, c), matSkin));
      finger.position.set(Math.sin(a) * 0.165, -0.74, 0.1 + Math.cos(a) * 0.06);
      finger.rotation.x = 0.48;
      elbow.add(finger);

      const claw = registerMesh(new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.18, 6), matBone));
      claw.position.set(Math.sin(a) * 0.175, -0.85, 0.19 + Math.cos(a) * 0.05);
      claw.rotation.x = 1.98;
      elbow.add(claw);
    }

    return { shoulder, elbow };
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);

  // === THICK BEAST LEGS + CLAWED FEET ===
  function buildLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.35, -0.05, 0);
    pelvis.add(hip);

    const thigh = registerMesh(new THREE.Mesh(makeClayCapsule(0.25, 0.32, 0.09, side * 7.1), matSkin));
    thigh.position.y = -0.22;
    hip.add(thigh);

    const cuff = registerMesh(new THREE.Mesh(makeClayBlob(0.27, 14, 0.11, 4.5, side * 7.8), matShorts));
    cuff.scale.set(1.06, 0.62, 1.06);
    cuff.position.y = -0.14;
    hip.add(cuff);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    const shin = registerMesh(new THREE.Mesh(makeClayCapsule(0.21, 0.3, 0.09, side * 8.2), matSkin));
    shin.position.y = -0.2;
    knee.add(shin);

    const wrap = registerMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.15, 12), matShorts));
    wrap.position.y = -0.34;
    knee.add(wrap);

    const foot = registerMesh(new THREE.Mesh(makeClayBlob(0.24, 14, 0.08, 4, side * 9.1), matSkin));
    foot.scale.set(1.08, 0.58, 1.58);
    foot.position.set(0, -0.44, 0.16);
    knee.add(foot);

    for (let t = 0; t < 4; t++) {
      const toeClaw = registerMesh(new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.16, 6), matBone));
      toeClaw.position.set(-0.155 + t * 0.105, -0.47, 0.46);
      toeClaw.rotation.x = Math.PI / 2 + 0.15;
      knee.add(toeClaw);
    }

    return { hip, knee };
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // === BLANKA BALL MESH (Frames 3, 10, 18: Massive Swirling Orange + Green Clay Sphere!) ===
  const ballGroup = new THREE.Group();
  ballGroup.visible = false;
  bodyGroup.add(ballGroup);

  const coreBall = registerMesh(new THREE.Mesh(makeClayBlob(1.0, 22, 0.105, 3.6, 12.1), matSkin));
  coreBall.position.y = 1.05;
  ballGroup.add(coreBall);

  for (let i = 0; i < 22; i++) {
    const phi = (i / 22) * Math.PI * 2;
    const theta = ((i * 7) % 22) / 22 * Math.PI;
    const swirl = registerMesh(
      new THREE.Mesh(sculptGeometry(new THREE.TorusGeometry(0.95, 0.16, 8, 16, Math.PI * 1.25), 0.055, 4.2, i), matMane)
    );
    swirl.position.y = 1.05;
    swirl.rotation.set(theta, phi, i * 0.7);
    ballGroup.add(swirl);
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

    const shadowScale = Math.max(0.35, 1 - f.y * 0.16);
    contactShadow.scale.set(shadowScale, shadowScale, 1);

    // Swap seamlessly into swirling Blanka Ball during Rolling Attack & Super Cannon!
    const isBall =
      (f.state === 'special1' && f.stateTick >= 7 && f.stateTick <= 40) ||
      (f.state === 'super' && f.stateTick >= 16 && f.stateTick <= 62);
    normalGroup.visible = !isBall;
    ballGroup.visible = isBall;

    if (isBall) {
      ballGroup.rotation.x = t * 26;
      ballGroup.rotation.z = Math.sin(t * 18) * 0.16;
      const squash = 1 + Math.sin(t * 36) * 0.07;
      ballGroup.scale.set(1 / squash, squash, 1.08);
      return;
    }

    pelvis.position.set(0, 0.88, 0);
    pelvis.rotation.set(0, 0, 0);
    torso.rotation.set(0.34, 0, 0);
    head.rotation.set(-0.22, 0, 0);
    jawGroup.rotation.x = 0.08;
    manePivot.rotation.set(Math.sin(t * 6.5) * 0.05, 0, 0);
    armL.shoulder.rotation.set(0, 0, 0);
    armL.elbow.rotation.set(0, 0, 0);
    armR.shoulder.rotation.set(0, 0, 0);
    armR.elbow.rotation.set(0, 0, 0);
    legL.hip.rotation.set(0, 0, 0);
    legL.knee.rotation.set(0, 0, 0);
    legR.hip.rotation.set(0, 0, 0);
    legR.knee.rotation.set(0, 0, 0);

    switch (f.state) {
      case 'idle': {
        // Heavy hunched predator sway (Frame 1!)
        const b = Math.sin(t * 6.0);
        pelvis.position.y = 0.84 + b * 0.045;
        torso.rotation.x = 0.38 + b * 0.06;
        head.rotation.x = -0.26;
        jawGroup.rotation.x = 0.08 + Math.max(0, b) * 0.16;
        legL.hip.rotation.set(-0.44, 0, -0.2);
        legL.knee.rotation.x = 0.48;
        legR.hip.rotation.set(0.4, 0, 0.2);
        legR.knee.rotation.x = 0.34;
        armL.shoulder.rotation.set(-1.18 + b * 0.09, 0.18, -0.34);
        armL.elbow.rotation.x = -0.58;
        armR.shoulder.rotation.set(-0.88 - b * 0.09, -0.18, 0.36);
        armR.elbow.rotation.x = -0.78;
        applyClaySquash(bodyGroup, 1.0 + b * 0.025);
        break;
      }

      case 'walk_fwd':
      case 'walk_back': {
        const dir = f.state === 'walk_fwd' ? 1 : -1;
        const w = Math.sin(t * 9.8 * dir);
        pelvis.position.y = 0.83 + Math.abs(w) * 0.055;
        torso.rotation.x = 0.44;
        legL.hip.rotation.x = w * 0.58;
        legL.knee.rotation.x = Math.max(0, -w * 0.65) + 0.25;
        legR.hip.rotation.x = -w * 0.58;
        legR.knee.rotation.x = Math.max(0, w * 0.65) + 0.25;
        armL.shoulder.rotation.set(-1.05 - w * 0.38, 0, -0.32);
        armL.elbow.rotation.x = -0.58;
        armR.shoulder.rotation.set(-1.05 + w * 0.38, 0, 0.32);
        armR.elbow.rotation.x = -0.58;
        break;
      }

      case 'crouch':
      case 'crouch_block': {
        pelvis.position.y = 0.52;
        torso.rotation.x = 0.58;
        legL.hip.rotation.x = -1.08;
        legL.knee.rotation.x = 1.5;
        legR.hip.rotation.x = -0.82;
        legR.knee.rotation.x = 1.3;
        armL.shoulder.rotation.set(-1.28, 0.36, -0.25);
        armL.elbow.rotation.x = -1.15;
        armR.shoulder.rotation.set(-1.28, -0.36, 0.25);
        armR.elbow.rotation.x = -1.15;
        applyClaySquash(bodyGroup, 0.91);
        break;
      }

      case 'block': {
        pelvis.position.y = 0.8;
        torso.rotation.x = 0.14;
        armL.shoulder.rotation.set(-1.45, 0.42, -0.15);
        armL.elbow.rotation.x = -1.3;
        armR.shoulder.rotation.set(-1.45, -0.42, 0.15);
        armR.elbow.rotation.x = -1.3;
        applyClaySquash(bodyGroup, 0.92);
        break;
      }

      case 'jump':
      case 'air_kick':
      case 'special2': {
        // EXACT FRAMES 9 & 16: Sprawling horizontal beast pounce with outstretched claws!
        const norm = Math.min(1, f.stateTick / 40);
        const lunge = f.state === 'special2' ? sampleKeyframes([[0, 0.2], [0.22, 1.0], [0.78, 1.0], [1, 0.3]], norm) : 0.7;
        pelvis.position.y = 0.9;
        torso.rotation.x = 0.52 + lunge * 0.35;
        legL.hip.rotation.x = -0.88;
        legL.knee.rotation.x = 1.18;
        legR.hip.rotation.x = -0.62;
        legR.knee.rotation.x = 0.95;
        armL.shoulder.rotation.set(-1.68, 0.15, -0.42);
        armL.elbow.rotation.x = -0.25;
        armR.shoulder.rotation.set(-1.68, -0.15, 0.42);
        armR.elbow.rotation.x = -0.25;
        jawGroup.rotation.x = 0.32;
        applyClaySquash(bodyGroup, f.vy > 2 ? 1.1 : 0.96);
        break;
      }

      case 'punch': {
        const norm = Math.min(1, f.stateTick / 26);
        const ext = sampleKeyframes([[0, -0.3], [0.28, 1.08], [0.6, 0.95], [1, 0]], norm);
        torso.rotation.y = -0.58 * ext;
        torso.rotation.x = 0.48;
        armR.shoulder.rotation.set(-1.72 * ext - 0.25, -0.35 * ext, 0.35);
        armR.elbow.rotation.x = -0.18;
        armL.shoulder.rotation.set(-0.52, 0, -0.52);
        jawGroup.rotation.x = 0.25 * Math.max(0, ext);
        break;
      }

      case 'kick': {
        const norm = Math.min(1, f.stateTick / 36);
        const ext = sampleKeyframes([[0, -0.35], [0.3, 1.1], [0.64, 0.95], [1, 0]], norm);
        torso.rotation.x = 0.58;
        armL.shoulder.rotation.set(-1.92 * ext, 0.28, -0.42);
        armR.shoulder.rotation.set(-1.92 * ext, -0.28, 0.42);
        armL.elbow.rotation.x = -0.18;
        armR.elbow.rotation.x = -0.18;
        jawGroup.rotation.x = 0.35;
        break;
      }

      case 'crouch_kick': {
        pelvis.position.y = 0.44;
        torso.rotation.x = 0.78;
        legR.hip.rotation.x = -1.32;
        legR.knee.rotation.x = 0.12;
        armL.shoulder.rotation.set(-1.15, 0, -0.68);
        armR.shoulder.rotation.set(-1.15, 0, 0.68);
        applyClaySquash(bodyGroup, 0.88);
        break;
      }

      case 'special1':
      case 'super': {
        // Coiled crouch windup before launching Blanka Ball!
        pelvis.position.y = 0.54;
        torso.rotation.x = 0.82;
        armL.shoulder.rotation.set(-1.25, 0.45, -0.2);
        armR.shoulder.rotation.set(-1.25, -0.45, 0.2);
        applyClaySquash(bodyGroup, 0.84);
        break;
      }

      case 'special3': {
        // EXACT FRAME 8: ELECTRIC THUNDER (crouched beast roaring & vibrating with lightning!)
        const j = Math.sin(t * 62) * 0.085;
        pelvis.position.set(j, 0.54, 0);
        torso.rotation.x = 0.64;
        head.rotation.x = -0.48 + j;
        jawGroup.rotation.x = 0.42;
        legL.hip.rotation.set(-0.98, 0, -0.36);
        legL.knee.rotation.x = 1.24;
        legR.hip.rotation.set(-0.98, 0, 0.36);
        legR.knee.rotation.x = 1.24;
        armL.shoulder.rotation.set(-0.88, 0, -0.48);
        armL.elbow.rotation.x = -0.22;
        armR.shoulder.rotation.set(-0.88, 0, 0.48);
        armR.elbow.rotation.x = -0.22;
        manePivot.rotation.x = -0.35 + j * 2;
        applyClaySquash(bodyGroup, 0.92 + Math.sin(t * 48) * 0.05);
        break;
      }

      case 'hitstun':
      case 'shockstun': {
        const j = f.state === 'shockstun' ? Math.sin(t * 62) * 0.09 : 0;
        pelvis.position.set(j, 0.86, 0);
        torso.rotation.x = -0.24;
        head.rotation.x = -0.48;
        jawGroup.rotation.x = 0.36;
        armL.shoulder.rotation.set(-0.5, 0, -0.88);
        armR.shoulder.rotation.set(-0.5, 0, 0.88);
        applyClaySquash(bodyGroup, 0.92);
        break;
      }

      case 'knockdown':
      case 'ko': {
        // EXACT FRAMES 21–23: Collapsed face-down mound of lumpy green clay + spilled orange mane!
        pelvis.position.y = 0.32;
        pelvis.rotation.x = Math.PI / 2 - 0.14;
        torso.rotation.x = 0.22;
        armL.shoulder.rotation.set(-0.55, 0, -0.9);
        armR.shoulder.rotation.set(-0.55, 0, 0.9);
        manePivot.rotation.x = 0.45;
        applyClaySquash(bodyGroup, 0.86);
        break;
      }

      case 'wakeup': {
        const p = Math.min(1, st * 2.5);
        pelvis.position.y = THREE.MathUtils.lerp(0.34, 0.86, p);
        pelvis.rotation.x = THREE.MathUtils.lerp(1.25, 0, p);
        break;
      }

      case 'victory': {
        bodyGroup.rotation.y = 0;
        const p = Math.sin(t * 10);
        pelvis.position.y = 0.92;
        torso.rotation.x = -0.12;
        head.rotation.x = -0.38;
        jawGroup.rotation.x = 0.4;
        armL.shoulder.rotation.set(-2.35 + p * 0.35, 0, -0.48);
        armR.shoulder.rotation.set(-2.35 - p * 0.35, 0, 0.48);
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
