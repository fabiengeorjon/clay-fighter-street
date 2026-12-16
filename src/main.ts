import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import './styles.css';
import { SoundEngine } from './audio/sound';
import { FighterAI } from './game/ai';
import { FightEngine } from './game/engine';
import { FIXED_DT } from './game/moves';
import { Difficulty, FighterId, GameMode, PlayerInput } from './game/types';
import { createBlankaRig } from './world/fighters/blanka';
import { createChunLiRig } from './world/fighters/chunLi';
import { FighterRig } from './world/fighters/types';
import { createPostFx } from './world/postfx';
import { createClayMarketStage } from './world/stage';
import { ClayVfxManager } from './world/vfx';

// ==================== RENDERER & SCENE ====================
const wrap = document.getElementById('canvas-wrap')!;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();

// Miniature tabletop studio softbox environment map for rich clay shading & depth!
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 80);
camera.position.set(0, 2.35, 9.8);
camera.lookAt(0, 1.45, 0);

const stage = createClayMarketStage(scene);
const vfx = new ClayVfxManager(scene);
const postFx = createPostFx(renderer, scene, camera);
const sound = new SoundEngine();

// ==================== FIGHTERS & ENGINE ====================
let mode: GameMode = '1p';
let difficulty: Difficulty = 'normal';
let p1Char: FighterId = 'chunli';
let p2Char: FighterId = 'blanka';
let stopMotionFps = 24;
let highQuality = true;
let started = false;
let paused = false;

const engine = new FightEngine(p1Char, p2Char);
const aiP1 = new FighterAI(4242);
const aiP2 = new FighterAI(9001);

let rigs: [FighterRig, FighterRig] = [buildRig(p1Char), buildRig(p2Char)];
scene.add(rigs[0].root);
scene.add(rigs[1].root);

function buildRig(id: FighterId): FighterRig {
  return id === 'chunli' ? createChunLiRig() : createBlankaRig();
}

function rebuildRigs(id0: FighterId, id1: FighterId) {
  scene.remove(rigs[0].root);
  scene.remove(rigs[1].root);
  rigs = [buildRig(id0), buildRig(id1)];
  scene.add(rigs[0].root);
  scene.add(rigs[1].root);
  renderPortraits(id0, id1);
}

/**
 * Renders live studio clay headshots of our actual 3D Chun-Li & Blanka rigs
 * into the arcade HUD portrait canvases!
 */
function renderPortraits(id0: FighterId, id1: FighterId) {
  const specs: Array<{ canvasId: string; id: FighterId; bg: number; facing: number }> = [
    { canvasId: 'portrait-p1', id: id0, bg: 0x3b2a22, facing: 1 },
    { canvasId: 'portrait-p2', id: id1, bg: 0x2d241c, facing: -1 },
  ];

  const pRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  pRenderer.setSize(128, 128);
  pRenderer.outputColorSpace = THREE.SRGBColorSpace;
  pRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  pRenderer.toneMappingExposure = 1.12;

  for (const sp of specs) {
    const pScene = new THREE.Scene();
    pScene.background = new THREE.Color(sp.bg);
    pScene.add(new THREE.HemisphereLight(0xffe9cc, 0x5c3a22, 1.2));
    const kl = new THREE.DirectionalLight(0xffe0b2, 2.4);
    kl.position.set(2 * sp.facing, 3, 3);
    pScene.add(kl);

    const rig = buildRig(sp.id);
    pScene.add(rig.root);
    const dummy = { ...engine.fighters[0], id: sp.id, x: 0, y: 0, facing: sp.facing as 1 | -1, state: 'idle' as const };
    rig.updatePose(dummy, 0, 0);
    // Turn 3/4 toward the portrait camera so the fighter's sculpted clay face is front-and-center!
    rig.bodyGroup.rotation.y = sp.facing === 1 ? 0.42 : -0.42;

    const pCam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    if (sp.id === 'chunli') {
      pCam.position.set(0.18 * sp.facing, 1.98, 1.55);
      pCam.lookAt(0, 1.92, 0);
    } else {
      pCam.position.set(0.28 * sp.facing, 2.28, 2.35);
      pCam.lookAt(0.05 * sp.facing, 2.15, 0.15);
    }

    pRenderer.render(pScene, pCam);
    const targetCanvas = document.getElementById(sp.canvasId) as HTMLCanvasElement | null;
    if (targetCanvas) {
      const ctx = targetCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
        ctx.drawImage(pRenderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
      }
    }
  }
  pRenderer.dispose();
}

renderPortraits(p1Char, p2Char);

// ==================== INPUT HANDLING ====================
const keysDown = new Set<string>();

function readKeyboardP1(): PlayerInput {
  return {
    left: keysDown.has('KeyA'),
    right: keysDown.has('KeyD'),
    up: keysDown.has('KeyW'),
    down: keysDown.has('KeyS'),
    punch: keysDown.has('KeyF'),
    kick: keysDown.has('KeyG'),
    special1: keysDown.has('KeyH'),
    special2: keysDown.has('KeyR'),
    special3: keysDown.has('KeyT'),
    superBtn: keysDown.has('KeyY'),
  };
}

function readKeyboardP2(): PlayerInput {
  return {
    left: keysDown.has('ArrowLeft'),
    right: keysDown.has('ArrowRight'),
    up: keysDown.has('ArrowUp'),
    down: keysDown.has('ArrowDown'),
    punch: keysDown.has('KeyJ'),
    kick: keysDown.has('KeyK'),
    special1: keysDown.has('KeyL'),
    special2: keysDown.has('KeyU'),
    special3: keysDown.has('KeyI'),
    superBtn: keysDown.has('KeyO'),
  };
}

window.addEventListener('keydown', (e) => {
  sound.unlock();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === 'Escape' && started) {
    togglePause();
    return;
  }
  if (e.code === 'Tab' && started) {
    e.preventDefault();
    openMovesModal();
    return;
  }
  if (e.code === 'KeyM') {
    toggleMute();
    return;
  }
  keysDown.add(e.code);
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
});

// Clear stuck keys when window loses focus
window.addEventListener('blur', () => {
  keysDown.clear();
});

// ==================== HUD DOM ELEMENTS ====================
const hudEl = document.getElementById('hud')!;
const titleOverlay = document.getElementById('title-overlay')!;
const modalOverlay = document.getElementById('modal-overlay')!;
const modalTitle = document.getElementById('modal-title')!;
const modalBody = document.getElementById('modal-body')!;
const modalActions = document.getElementById('modal-actions')!;

const p1HealthFill = document.getElementById('p1-health-fill')!;
const p1HealthTrail = document.getElementById('p1-health-trail')!;
const p2HealthFill = document.getElementById('p2-health-fill')!;
const p2HealthTrail = document.getElementById('p2-health-trail')!;
const p1NameEl = document.getElementById('p1-name')!;
const p2NameEl = document.getElementById('p2-name')!;
const p1RoundsEl = document.getElementById('p1-rounds')!;
const p2RoundsEl = document.getElementById('p2-rounds')!;
const p1ComboEl = document.getElementById('p1-combo')!;
const p2ComboEl = document.getElementById('p2-combo')!;
const p1SuperFill = document.getElementById('p1-super-fill')!;
const p2SuperFill = document.getElementById('p2-super-fill')!;
const p1MaxEl = document.getElementById('p1-max')!;
const p2MaxEl = document.getElementById('p2-max')!;
const timerEl = document.getElementById('hud-timer')!;
const announcementEl = document.getElementById('announcement')!;

const btnMoves = document.getElementById('btn-moves')!;
const btnPause = document.getElementById('btn-pause')!;
const btnMute = document.getElementById('btn-mute')!;
const btnQuality = document.getElementById('btn-quality')!;

function setAnnouncement(text: string) {
  if (!text) {
    announcementEl.classList.add('hidden');
    return;
  }
  announcementEl.textContent = text;
  announcementEl.classList.remove('hidden');
  announcementEl.style.animation = 'none';
  void announcementEl.offsetWidth;
  announcementEl.style.animation = '';
}

function updateHud() {
  const f0 = engine.fighters[0];
  const f1 = engine.fighters[1];

  p1HealthFill.style.width = `${(f0.hp / f0.maxHp) * 100}%`;
  p1HealthTrail.style.width = `${(f0.trailHp / f0.maxHp) * 100}%`;
  p2HealthFill.style.width = `${(f1.hp / f1.maxHp) * 100}%`;
  p2HealthTrail.style.width = `${(f1.trailHp / f1.maxHp) * 100}%`;

  p1NameEl.textContent = f0.displayName;
  p2NameEl.textContent = f1.displayName;
  timerEl.textContent = String(engine.timerSeconds).padStart(2, '0');

  const p1SuperPct = (f0.superMeter / f0.maxSuper) * 100;
  const p2SuperPct = (f1.superMeter / f1.maxSuper) * 100;
  p1SuperFill.style.width = `${p1SuperPct}%`;
  p2SuperFill.style.width = `${p2SuperPct}%`;

  const p1Max = f0.superMeter >= f0.maxSuper;
  const p2Max = f1.superMeter >= f1.maxSuper;
  p1SuperFill.classList.toggle('is-max', p1Max);
  p2SuperFill.classList.toggle('is-max', p2Max);
  p1MaxEl.classList.toggle('hidden', !p1Max);
  p2MaxEl.classList.toggle('hidden', !p2Max);

  // Round win pips
  const p1Pips = p1RoundsEl.querySelectorAll('.pip');
  p1Pips.forEach((p, idx) => p.classList.toggle('won', idx < f0.roundsWon));
  const p2Pips = p2RoundsEl.querySelectorAll('.pip');
  p2Pips.forEach((p, idx) => p.classList.toggle('won', idx < f1.roundsWon));

  // Combo counters (show for 2+ hits!)
  if (f0.comboCount >= 2) {
    p1ComboEl.textContent = `${f0.comboCount} HITS`;
    p1ComboEl.classList.remove('hidden');
  } else {
    p1ComboEl.classList.add('hidden');
  }
  if (f1.comboCount >= 2) {
    p2ComboEl.textContent = `${f1.comboCount} HITS`;
    p2ComboEl.classList.remove('hidden');
  } else {
    p2ComboEl.classList.add('hidden');
  }
}

// ==================== GAME FLOW & MODALS ====================
function startMatch(selectedMode: GameMode) {
  sound.unlock();
  mode = selectedMode;
  const selP1 = (document.getElementById('select-p1') as HTMLSelectElement).value as FighterId;
  difficulty = (document.getElementById('select-diff') as HTMLSelectElement).value as Difficulty;
  stopMotionFps = Number((document.getElementById('select-stopmotion') as HTMLSelectElement).value);

  p1Char = selP1;
  p2Char = selP1 === 'chunli' ? 'blanka' : 'chunli';

  rebuildRigs(p1Char, p2Char);
  stage.resetProps();
  vfx.clear();
  engine.resetMatch(p1Char, p2Char);

  started = true;
  paused = false;
  titleOverlay.classList.add('hidden');
  modalOverlay.classList.add('hidden');
  hudEl.classList.remove('hidden');
  updateHud();
}

function togglePause() {
  if (!started || engine.phase === 'match_over') return;
  paused = !paused;
  if (paused) {
    showModal('PAUSED', '<p style="text-align:center">Match paused. Ready to resume the clay brawl?</p>', [
      { label: 'RESUME', primary: true, onClick: () => togglePause() },
      { label: 'RESTART MATCH', onClick: () => startMatch(mode) },
      { label: 'MAIN MENU', onClick: () => returnToTitle() },
    ]);
  } else {
    modalOverlay.classList.add('hidden');
  }
}

function openMovesModal() {
  paused = true;
  const html = `
    <div class="moves-grid">
      <div class="moves-col p1-col-card">
        <h3>CHUN-LI (1P: WASD)</h3>
        <div><strong>F</strong> — Palm Strike · <strong>G</strong> — High Kick</div>
        <div><strong>S + G</strong> — Low Sweep · <strong>Air + G</strong> — Flying Kick</div>
        <div><strong>H</strong> — Lightning Legs (6-Hit Flurry)</div>
        <div><strong>R</strong> — Spinning Bird Kick</div>
        <div><strong>T</strong> — Kikoken (Clay Energy Blast)</div>
        <div><strong>Y</strong> — SUPER: Hoyokusen (Full Meter)</div>
      </div>
      <div class="moves-col p2-col-card">
        <h3>BLANKA (2P: Arrows)</h3>
        <div><strong>J</strong> — Claw Swipe · <strong>K</strong> — Beast Smash</div>
        <div><strong>↓ + K</strong> — Amazon Slide · <strong>Air + K</strong> — Pounce</div>
        <div><strong>L</strong> — Rolling Attack (Blanka Ball)</div>
        <div><strong>U</strong> — Beast Leap</div>
        <div><strong>I</strong> — Electric Thunder (Shock Stun)</div>
        <div><strong>O</strong> — SUPER: Ground Shave Cannon</div>
      </div>
    </div>
    <p style="margin-top:10px;text-align:center;color:#bfc9e0">Hold <strong>BACK</strong> to block high/mid attacks, or <strong>DOWN + BACK</strong> to block sweeps!</p>
  `;
  showModal('MOVE LIST & CONTROLS', html, [
    { label: 'BACK TO FIGHT', primary: true, onClick: () => { paused = false; modalOverlay.classList.add('hidden'); } },
  ]);
}

function showMatchOverModal() {
  const w = engine.matchWinner === 0 ? engine.fighters[0] : engine.fighters[1];
  showModal(
    `${w.displayName} WINS THE MATCH!`,
    `<p style="text-align:center;font-size:20px">Final Score: ${engine.fighters[0].displayName} ${engine.fighters[0].roundsWon} – ${engine.fighters[1].roundsWon} ${engine.fighters[1].displayName}</p>`,
    [
      { label: 'REMATCH', primary: true, onClick: () => startMatch(mode) },
      { label: 'MAIN MENU', onClick: () => returnToTitle() },
    ]
  );
}

function returnToTitle() {
  started = false;
  paused = false;
  modalOverlay.classList.add('hidden');
  hudEl.classList.add('hidden');
  titleOverlay.classList.remove('hidden');
  setAnnouncement('');
}

function showModal(
  title: string,
  bodyHtml: string,
  actions: Array<{ label: string; primary?: boolean; onClick: () => void }>
) {
  modalTitle.textContent = title;
  modalBody.innerHTML = bodyHtml;
  modalActions.innerHTML = '';
  for (const act of actions) {
    const b = document.createElement('button');
    b.className = `arcade-btn ${act.primary ? 'primary' : ''}`;
    b.textContent = act.label;
    b.onclick = act.onClick;
    modalActions.appendChild(b);
  }
  modalOverlay.classList.remove('hidden');
}

function toggleMute() {
  const next = !sound.isMuted();
  sound.setMuted(next);
  btnMute.textContent = next ? 'SFX OFF' : 'SFX ON';
}

function toggleQuality() {
  highQuality = !highQuality;
  renderer.setPixelRatio(highQuality ? Math.min(window.devicePixelRatio, 2) : 1);
  renderer.shadowMap.enabled = highQuality;
  stage.setQuality(highQuality);
  btnQuality.textContent = highQuality ? 'HIGH' : 'LOW';
}

document.getElementById('start-1p')!.addEventListener('click', () => startMatch('1p'));
document.getElementById('start-2p')!.addEventListener('click', () => startMatch('2p'));
document.getElementById('start-demo')!.addEventListener('click', () => startMatch('demo'));
btnMoves.addEventListener('click', () => openMovesModal());
btnPause.addEventListener('click', () => togglePause());
btnMute.addEventListener('click', () => toggleMute());
btnQuality.addEventListener('click', () => toggleQuality());

// ==================== MAIN LOOP ====================
let lastTime = performance.now();
let accumulator = 0;
let elapsed = 0;
let matchOverShown = false;
const camTarget = new THREE.Vector3(0, 1.45, 0);

function handleEvents() {
  const evs = engine.consumeEvents();
  for (const ev of evs) {
    switch (ev.type) {
      case 'announce':
        setAnnouncement(ev.text);
        break;
      case 'hit':
        vfx.spawnHitSparks(ev.x, ev.y, ev.heavy, ev.shock, ev.superFinisher);
        stage.nudgeOranges(ev.x, ev.heavy ? 1.3 : 0.7);
        stage.smashCrates(ev.x, ev.heavy ? 1.4 : 0.9);
        break;
      case 'block':
        vfx.spawnGuardBurst(ev.x, ev.y);
        break;
      case 'super_flash':
        vfx.spawnSuperVortex(ev.x, ev.y);
        break;
      case 'land':
        vfx.spawnDust(ev.x, ev.heavy);
        stage.nudgeOranges(ev.x, ev.heavy ? 1.1 : 0.45);
        break;
      case 'roll_chunk':
        vfx.spawnRollChunk(ev.x, ev.y);
        break;
      case 'ko':
        vfx.spawnSuperVortex(ev.x, ev.y);
        break;
      case 'sfx':
        sound.play(ev.sound);
        break;
    }
  }
}

function animate(now: number) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!paused) {
    elapsed += dt;
  }

  if (started && !paused) {
    accumulator += dt;
    while (accumulator >= FIXED_DT) {
      let in0: PlayerInput;
      let in1: PlayerInput;

      if (mode === '1p') {
        in0 = readKeyboardP1();
        in1 = aiP2.computeInput(engine.fighters[1], engine.fighters[0], engine.projectiles, difficulty);
      } else if (mode === '2p') {
        in0 = readKeyboardP1();
        in1 = readKeyboardP2();
      } else {
        in0 = aiP1.computeInput(engine.fighters[0], engine.fighters[1], engine.projectiles, difficulty);
        in1 = aiP2.computeInput(engine.fighters[1], engine.fighters[0], engine.projectiles, difficulty);
      }

      engine.step(in0, in1);
      handleEvents();
      accumulator -= FIXED_DT;
    }

    if (engine.phase === 'match_over' && !matchOverShown) {
      matchOverShown = true;
      showMatchOverModal();
    } else if (engine.phase !== 'match_over') {
      matchOverShown = false;
    }

    updateHud();
  }

  // Update 3D clay fighter rigs
  for (let i = 0; i < 2; i++) {
    const f = engine.fighters[i];
    const rig = rigs[i];
    rig.updatePose(f, elapsed, started ? stopMotionFps : 24);
    rig.setElectrified(f.shockTimer > 0 ? 1 : 0);
    rig.setHitFlash(f.flashTimer);
  }

  // Update clay diorama stage & VFX
  stage.update(paused ? 0 : dt, elapsed, engine.superDarkness, engine.superFocusX);
  vfx.syncProjectiles(engine.projectiles, elapsed);
  if (!paused) vfx.update(dt);

  // Dynamic 2.5D Fighting Game Camera (tracks both fighters cleanly across any aspect ratio!)
  const f0 = engine.fighters[0];
  const f1 = engine.fighters[1];
  const aspect = Math.max(0.65, camera.aspect);
  const aspectZoom = aspect < 1.5 ? 1.55 / aspect : 1.0;
  const midX = THREE.MathUtils.clamp((f0.x + f1.x) * 0.5, -4.6, 4.6);
  const sep = Math.abs(f1.x - f0.x);
  const desiredZ = THREE.MathUtils.clamp((7.6 + sep * 0.56) * aspectZoom, 8.2, 15.5);
  const desiredY = 2.05 + Math.max(f0.y, f1.y) * 0.18;

  camera.position.x = THREE.MathUtils.lerp(camera.position.x, midX, 0.14);
  camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredY, 0.14);
  camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, 0.12);

  if (engine.cameraShake > 0.01) {
    camera.position.x += (Math.random() - 0.5) * engine.cameraShake * 0.35;
    camera.position.y += (Math.random() - 0.5) * engine.cameraShake * 0.25;
  }

  camTarget.set(camera.position.x, 1.38 + Math.max(f0.y, f1.y) * 0.14, 0);
  camera.lookAt(camTarget);

  postFx.render(elapsed, engine.superDarkness, highQuality);

  // Read-only state telemetry for verification
  (window as unknown as Record<string, unknown>).__CLAY_FIGHTER_STATE__ = {
    started,
    paused,
    mode,
    phase: engine.phase,
    round: engine.roundNumber,
    timer: engine.timerSeconds,
    p1: { id: f0.id, hp: f0.hp, super: f0.superMeter, state: f0.state, x: Number(f0.x.toFixed(2)), rounds: f0.roundsWon },
    p2: { id: f1.id, hp: f1.hp, super: f1.superMeter, state: f1.state, x: Number(f1.x.toFixed(2)), rounds: f1.roundsWon },
    projectiles: engine.projectiles.length,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  };
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  postFx.resize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(animate);
