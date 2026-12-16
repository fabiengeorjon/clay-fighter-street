import * as THREE from 'three';
import { makeClayBlob, makeClayCapsule, makeClayMaterial, sculptGeometry } from '../../art/clayMaterial';
import { FighterRuntime } from '../../game/types';
import { FighterRig } from './types';

export function createBlankaRig(): FighterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Materials matching the reference video clay Blanka palette
  const matSkin = makeClayMaterial({ color: 0x5c8b36, roughness: 0.84, bumpScale: 0.032 });
  const matSkinDark = makeClayMaterial({ color: 0x456b26, roughness: 0.86, bumpScale: 0.03 });
  const matMane = makeClayMaterial({ color: 0xe8531e, roughness: 0.8, bumpScale: 0.028 });
  const matShorts = makeClayMaterial({ color: 0x7a462b, roughness: 0.88, bumpScale: 0.028 });
  const matBone = makeClayMaterial({ color: 0xe6d6b5, roughness: 0.68, bumpScale: 0.015 });
  const matMouth = makeClayMaterial({ color: 0x731d19, roughness: 0.72 });
  const matEye = makeClayMaterial({ color: 0xf7e7a8, roughness: 0.45, emissive: 0xfff08a, emissiveIntensity: 0.2 });
  const matShock = new THREE.MeshBasicMaterial({ color: 0xfff85a });

  const originalMaterials = new Map<THREE.Mesh, THREE.Material>();

  function registerMesh(m: THREE.Mesh): THREE.Mesh {
    m.castShadow = true;
    m.receiveShadow = true;
    originalMaterials.set(m, m.material as THREE.Material);
    return m;
  }

  // Wide beast contact shadow
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x2b170a,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(1.05, 16), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // === NORMAL FIGHTER RIG GROUP (swaps out for Blanka Ball during Rolling Attack!) ===
  const normalGroup = new THREE.Group();
  bodyGroup.add(normalGroup);

  // === PELVIS / TATTERED SHORTS ===
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  normalGroup.add(pelvis);

  const shortsMesh = registerMesh(new THREE.Mesh(makeClayBlob(0.46, 12, 0.08, 3.8, 1.5), matShorts));
  shortsMesh.scale.set(1.18, 0.75, 1.05);
  pelvis.add(shortsMesh);

  // === MASSIVE HUNCHED MUSCULAR TORSO ===
  const torso = new THREE.Group();
  torso.position.set(0, 0.24, 0.08);
  pelvis.add(torso);

  const belly = registerMesh(new THREE.Mesh(makeClayBlob(0.48, 14, 0.08, 3.4, 2.2), matSkin));
  belly.scale.set(1.12, 0.95, 0.95);
  belly.position.set(0, 0.28, 0.04);
  torso.add(belly);

  const upperBack = registerMesh(new THREE.Mesh(makeClayBlob(0.58, 14, 0.09, 3.2, 3.3), matSkin));
  upperBack.scale.set(1.28, 1.0, 1.08);
  upperBack.position.set(0, 0.72, 0.06);
  torso.add(upperBack);

  // Sculpted pectoral muscle lumps
  for (const sx of [-1, 1]) {
    const pec = registerMesh(new THREE.Mesh(makeClayBlob(0.28, 10, 0.08, 4, sx * 2.7), matSkin));
    pec.position.set(sx * 0.28, 0.74, 0.44);
    pec.scale.set(1.1, 0.85, 0.72);
    torso.add(pec);
  }

  // Fiery orange chest fur tuft
  for (let i = 0; i < 4; i++) {
    const tuft = registerMesh(
      new THREE.Mesh(sculptGeometry(new THREE.ConeGeometry(0.11, 0.34, 7), 0.025, 5, i), matMane)
    );
    tuft.position.set((i - 1.5) * 0.08, 0.56 - Math.abs(i - 1.5) * 0.04, 0.56);
    tuft.rotation.x = 0.55;
    tuft.rotation.z = (i - 1.5) * 0.25;
    torso.add(tuft);
  }

  // === FIERCE BEAST HEAD + HUGE ORANGE CLAY MANE ===
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.42);
  torso.add(head);

  const skull = registerMesh(new THREE.Mesh(makeClayBlob(0.36, 14, 0.08, 4.2, 4.4), matSkin));
  skull.scale.set(1.02, 0.96, 1.12);
  head.add(skull);

  // Heavy furrowed brow ridge
  const brow = registerMesh(
    new THREE.Mesh(sculptGeometry(new THREE.BoxGeometry(0.54, 0.14, 0.24, 5, 2, 2), 0.03, 4, 5), matSkinDark)
  );
  brow.position.set(0, 0.12, 0.28);
  head.add(brow);

  // Glowing beast eyes under brow
  for (const sx of [-1, 1]) {
    const eye = registerMesh(new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), matEye));
    eye.position.set(sx * 0.14, 0.05, 0.33);
    head.add(eye);
  }

  // Roaring jaw & bone fangs
  const jaw = registerMesh(new THREE.Mesh(makeClayBlob(0.24, 10, 0.07, 4.5, 6), matSkin));
  jaw.scale.set(1.12, 0.65, 1.05);
  jaw.position.set(0, -0.2, 0.18);
  head.add(jaw);

  const mouthInner = registerMesh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.12), matMouth));
  mouthInner.position.set(0, -0.14, 0.34);
  head.add(mouthInner);

  for (let i = 0; i < 4; i++) {
    const fang = registerMesh(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.1, 6), matBone));
    fang.position.set(-0.12 + i * 0.08, -0.1, 0.39);
    fang.rotation.x = Math.PI;
    head.add(fang);
  }

  // Wild sculpted fiery-orange clay mane — 22 flowing curved hand-rolled clay strands!
  for (let i = 0; i < 22; i++) {
    const row = Math.floor(i / 7);
    const col = (i % 7) - 3;
    const spreadX = col * 0.135;
    const startY = 0.28 - row * 0.08 + Math.cos(col * 0.5) * 0.05;
    const startZ = 0.14 - row * 0.16;
    const wave = Math.sin(i * 1.7) * 0.12;
    const len = 0.92 + (row === 0 ? 0.22 : 0.08) + (Math.abs(col) < 2 ? 0.15 : 0);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(spreadX * 0.72, startY, startZ),
      new THREE.Vector3(spreadX * 1.08 + wave * 0.4, startY + 0.28 - row * 0.05, startZ - len * 0.36),
      new THREE.Vector3(spreadX * 1.28 - wave * 0.5, startY + 0.12 - row * 0.16, startZ - len * 0.76),
      new THREE.Vector3(spreadX * 1.38 + wave * 0.6, startY - 0.18 - row * 0.22, startZ - len),
    ]);
    const tubeG = sculptGeometry(new THREE.TubeGeometry(curve, 10, 0.095 - row * 0.012, 7, false), 0.022, 5.0, i * 1.3);
    const lock = registerMesh(new THREE.Mesh(tubeG, matMane));
    head.add(lock);
  }

  // Sculpted chunky clay trapezius / hunched neck muscle lumps
  for (const sx of [-1, 1]) {
    const trap = registerMesh(new THREE.Mesh(makeClayBlob(0.32, 12, 0.11, 3.8, sx * 6.2), matSkin));
    trap.position.set(sx * 0.38, 1.05, -0.05);
    trap.scale.set(1.15, 0.85, 1.1);
    torso.add(trap);
  }

  // === HUGE MUSCULAR ARMS + ORANGE FUR TUFTS + CLAWED HANDS ===
  function buildArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.66, 0.84, 0.12);
    torso.add(shoulder);

    // Massive boulder deltoid
    const delt = registerMesh(new THREE.Mesh(makeClayBlob(0.32, 12, 0.09, 3.8, side * 3.1), matSkin));
    shoulder.add(delt);

    const upperArm = registerMesh(new THREE.Mesh(makeClayCapsule(0.22, 0.36, 0.08, side * 4.2), matSkin));
    upperArm.position.y = -0.32;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.56, 0);
    shoulder.add(elbow);

    const forearm = registerMesh(new THREE.Mesh(makeClayCapsule(0.24, 0.42, 0.09, side * 5.3), matSkin));
    forearm.position.y = -0.26;
    elbow.add(forearm);

    // Sculpted orange forearm fur ridge
    for (let f = 0; f < 3; f++) {
      const fur = registerMesh(
        new THREE.Mesh(sculptGeometry(new THREE.ConeGeometry(0.11, 0.36, 7), 0.028, 4.5, f + side), matMane)
      );
      fur.position.set(side * 0.22, -0.14 - f * 0.13, -0.08);
      fur.rotation.z = -side * 0.85;
      fur.rotation.x = -0.35;
      elbow.add(fur);
    }

    // Giant clawed beast hand
    const palm = registerMesh(new THREE.Mesh(makeClayBlob(0.22, 10, 0.08, 4.2, side * 6.4), matSkin));
    palm.position.set(0, -0.58, 0.04);
    elbow.add(palm);

    for (let c = 0; c < 4; c++) {
      const a = (c - 1.5) * 0.32;
      const finger = registerMesh(new THREE.Mesh(makeClayCapsule(0.055, 0.14, 0.06, c), matSkin));
      finger.position.set(Math.sin(a) * 0.16, -0.74, 0.1 + Math.cos(a) * 0.06);
      finger.rotation.x = 0.45;
      elbow.add(finger);

      const claw = registerMesh(new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.17, 6), matBone));
      claw.position.set(Math.sin(a) * 0.17, -0.84, 0.18 + Math.cos(a) * 0.05);
      claw.rotation.x = 1.95;
      elbow.add(claw);
    }

    return { shoulder, elbow };
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);

  // === THICK BEAST LEGS + CLAWED FEET ===
  function buildLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.34, -0.05, 0);
    pelvis.add(hip);

    const thigh = registerMesh(new THREE.Mesh(makeClayCapsule(0.24, 0.32, 0.08, side * 7.1), matSkin));
    thigh.position.y = -0.22;
    hip.add(thigh);

    // Tattered short leg cuff
    const cuff = registerMesh(new THREE.Mesh(makeClayBlob(0.26, 10, 0.1, 4.5, side * 7.8), matShorts));
    cuff.scale.set(1.05, 0.6, 1.05);
    cuff.position.y = -0.14;
    hip.add(cuff);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    const shin = registerMesh(new THREE.Mesh(makeClayCapsule(0.2, 0.3, 0.08, side * 8.2), matSkin));
    shin.position.y = -0.2;
    knee.add(shin);

    // Brown ankle wrap
    const wrap = registerMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.14, 10), matShorts));
    wrap.position.y = -0.34;
    knee.add(wrap);

    // Big clawed foot
    const foot = registerMesh(new THREE.Mesh(makeClayBlob(0.23, 10, 0.07, 4, side * 9.1), matSkin));
    foot.scale.set(1.05, 0.58, 1.55);
    foot.position.set(0, -0.44, 0.16);
    knee.add(foot);

    for (let t = 0; t < 4; t++) {
      const toeClaw = registerMesh(new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 6), matBone));
      toeClaw.position.set(-0.15 + t * 0.1, -0.47, 0.45);
      toeClaw.rotation.x = Math.PI / 2 + 0.15;
      knee.add(toeClaw);
    }

    return { hip, knee };
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // === BLANKA BALL MESH (Exact match to Frames 3 & 10: Swirling Orange + Green Clay Sphere!) ===
  const ballGroup = new THREE.Group();
  ballGroup.visible = false;
  bodyGroup.add(ballGroup);

  const coreBall = registerMesh(new THREE.Mesh(makeClayBlob(0.95, 16, 0.09, 3.6, 12.1), matSkin));
  coreBall.position.y = 1.02;
  ballGroup.add(coreBall);

  // Swirling fiery-orange clay ribbons wrapped around the green core!
  for (let i = 0; i < 16; i++) {
    const phi = (i / 16) * Math.PI * 2;
    const theta = ((i * 5) % 16) / 16 * Math.PI;
    const swirl = registerMesh(
      new THREE.Mesh(sculptGeometry(new THREE.TorusGeometry(0.76, 0.16, 7, 14, Math.PI * 1.15), 0.045, 4, i), matMane)
    );
    swirl.position.y = 1.02;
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
    const t = stopMotionFps > 0 ? Math.floor(animTime * stopMotionFps) / stopMotionFps : animTime;
    const st = f.stateTick / 60;

    root.position.set(f.x, 0, 0);
    bodyGroup.position.set(0, f.y, 0);
    bodyGroup.rotation.set(0, f.facing === 1 ? Math.PI / 2 : -Math.PI / 2, 0);

    const shadowScale = Math.max(0.35, 1 - f.y * 0.16);
    contactShadow.scale.set(shadowScale, shadowScale, 1);

    // Swap into Blanka Ball during active Rolling Attack or Super Cannon!
    const isBall =
      (f.state === 'special1' && f.stateTick >= 7 && f.stateTick <= 40) ||
      (f.state === 'super' && f.stateTick >= 16 && f.stateTick <= 62);
    normalGroup.visible = !isBall;
    ballGroup.visible = isBall;

    if (isBall) {
      ballGroup.rotation.x = t * 24;
      ballGroup.rotation.z = Math.sin(t * 16) * 0.14;
      const squash = 1 + Math.sin(t * 32) * 0.05;
      ballGroup.scale.set(1 / squash, squash, 1.06);
      return;
    }

    // Reset base transforms
    pelvis.position.set(0, 0.88, 0);
    pelvis.rotation.set(0, 0, 0);
    torso.rotation.set(0.32, 0, 0); // Signature hunched beast posture!
    head.rotation.set(-0.22, 0, 0);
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
        const b = Math.sin(t * 5.8);
        pelvis.position.y = 0.85 + b * 0.04;
        torso.rotation.x = 0.36 + b * 0.05;
        head.rotation.x = -0.25;
        legL.hip.rotation.set(-0.42, 0, -0.18);
        legL.knee.rotation.x = 0.45;
        legR.hip.rotation.set(0.38, 0, 0.18);
        legR.knee.rotation.x = 0.32;
        // Outstretched clawed hands (Frame 1!)
        armL.shoulder.rotation.set(-1.15 + b * 0.08, 0.18, -0.32);
        armL.elbow.rotation.x = -0.55;
        armR.shoulder.rotation.set(-0.85 - b * 0.08, -0.18, 0.35);
        armR.elbow.rotation.x = -0.75;
        break;
      }

      case 'walk_fwd':
      case 'walk_back': {
        const dir = f.state === 'walk_fwd' ? 1 : -1;
        const w = Math.sin(t * 9.5 * dir);
        pelvis.position.y = 0.84 + Math.abs(w) * 0.05;
        torso.rotation.x = 0.42;
        legL.hip.rotation.x = w * 0.55;
        legL.knee.rotation.x = Math.max(0, -w * 0.6) + 0.25;
        legR.hip.rotation.x = -w * 0.55;
        legR.knee.rotation.x = Math.max(0, w * 0.6) + 0.25;
        armL.shoulder.rotation.set(-1.0 - w * 0.35, 0, -0.3);
        armL.elbow.rotation.x = -0.55;
        armR.shoulder.rotation.set(-1.0 + w * 0.35, 0, 0.3);
        armR.elbow.rotation.x = -0.55;
        break;
      }

      case 'crouch':
      case 'crouch_block': {
        pelvis.position.y = 0.54;
        torso.rotation.x = 0.55;
        legL.hip.rotation.x = -1.05;
        legL.knee.rotation.x = 1.45;
        legR.hip.rotation.x = -0.8;
        legR.knee.rotation.x = 1.25;
        armL.shoulder.rotation.set(-1.25, 0.35, -0.25);
        armL.elbow.rotation.x = -1.1;
        armR.shoulder.rotation.set(-1.25, -0.35, 0.25);
        armR.elbow.rotation.x = -1.1;
        break;
      }

      case 'block': {
        pelvis.position.y = 0.82;
        torso.rotation.x = 0.15;
        armL.shoulder.rotation.set(-1.4, 0.4, -0.15);
        armL.elbow.rotation.x = -1.25;
        armR.shoulder.rotation.set(-1.4, -0.4, 0.15);
        armR.elbow.rotation.x = -1.25;
        break;
      }

      case 'jump':
      case 'air_kick':
      case 'special2': {
        pelvis.position.y = 0.92;
        torso.rotation.x = 0.48;
        legL.hip.rotation.x = -0.85;
        legL.knee.rotation.x = 1.15;
        legR.hip.rotation.x = -0.65;
        legR.knee.rotation.x = 0.95;
        armL.shoulder.rotation.set(-1.55, 0, -0.45);
        armL.elbow.rotation.x = -0.35;
        armR.shoulder.rotation.set(-1.55, 0, 0.45);
        armR.elbow.rotation.x = -0.35;
        break;
      }

      case 'punch': {
        const p = Math.sin(Math.min(1, st * 3.8) * Math.PI);
        torso.rotation.y = -0.5 * p;
        torso.rotation.x = 0.45;
        armR.shoulder.rotation.set(-1.65 * p - 0.3, -0.3 * p, 0.35);
        armR.elbow.rotation.x = -0.2;
        armL.shoulder.rotation.set(-0.5, 0, -0.5);
        break;
      }

      case 'kick': {
        const p = Math.sin(Math.min(1, st * 2.8) * Math.PI);
        torso.rotation.x = 0.55;
        armL.shoulder.rotation.set(-1.85 * p, 0.25, -0.4);
        armR.shoulder.rotation.set(-1.85 * p, -0.25, 0.4);
        armL.elbow.rotation.x = -0.2;
        armR.elbow.rotation.x = -0.2;
        break;
      }

      case 'crouch_kick': {
        pelvis.position.y = 0.46;
        torso.rotation.x = 0.72;
        legR.hip.rotation.x = -1.25;
        legR.knee.rotation.x = 0.15;
        armL.shoulder.rotation.set(-1.1, 0, -0.65);
        armR.shoulder.rotation.set(-1.1, 0, 0.65);
        break;
      }

      case 'special1':
      case 'super': {
        // Windup crouch right before Blanka Ball launch
        pelvis.position.y = 0.6;
        torso.rotation.x = 0.75;
        armL.shoulder.rotation.set(-1.2, 0.4, -0.2);
        armR.shoulder.rotation.set(-1.2, -0.4, 0.2);
        break;
      }

      case 'special3': {
        // ELECTRIC THUNDER (Exact Frame 8: crouched beast roaring & shaking with lightning!)
        const j = Math.sin(t * 58) * 0.08;
        pelvis.position.set(j, 0.56, 0);
        torso.rotation.x = 0.62;
        head.rotation.x = -0.45 + j;
        legL.hip.rotation.set(-0.95, 0, -0.35);
        legL.knee.rotation.x = 1.2;
        legR.hip.rotation.set(-0.95, 0, 0.35);
        legR.knee.rotation.x = 1.2;
        armL.shoulder.rotation.set(-0.85, 0, -0.45);
        armL.elbow.rotation.x = -0.25;
        armR.shoulder.rotation.set(-0.85, 0, 0.45);
        armR.elbow.rotation.x = -0.25;
        break;
      }

      case 'hitstun':
      case 'shockstun': {
        const j = f.state === 'shockstun' ? Math.sin(t * 60) * 0.09 : 0;
        pelvis.position.set(j, 0.86, 0);
        torso.rotation.x = -0.22;
        head.rotation.x = -0.45;
        armL.shoulder.rotation.set(-0.5, 0, -0.85);
        armR.shoulder.rotation.set(-0.5, 0, 0.85);
        break;
      }

      case 'knockdown':
      case 'ko': {
        // Exact Frame 22-23 K.O. Heap: collapsed face-down mound of green clay + orange mane!
        pelvis.position.y = 0.34;
        pelvis.rotation.x = Math.PI / 2 - 0.15;
        torso.rotation.x = 0.2;
        armL.shoulder.rotation.set(-0.5, 0, -0.85);
        armR.shoulder.rotation.set(-0.5, 0, 0.85);
        break;
      }

      case 'wakeup': {
        const p = Math.min(1, st * 2.5);
        pelvis.position.y = THREE.MathUtils.lerp(0.36, 0.86, p);
        pelvis.rotation.x = THREE.MathUtils.lerp(1.2, 0, p);
        break;
      }

      case 'victory': {
        // Beastly victory roar pounding chest!
        bodyGroup.rotation.y = 0;
        const p = Math.sin(t * 10);
        pelvis.position.y = 0.92;
        torso.rotation.x = -0.1;
        head.rotation.x = -0.35;
        armL.shoulder.rotation.set(-2.3 + p * 0.35, 0, -0.45);
        armR.shoulder.rotation.set(-2.3 - p * 0.35, 0, 0.45);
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
