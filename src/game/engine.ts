import { FIGHTER_STATS, FIXED_DT, GRAVITY, MOVES, STAGE_MAX_X, STAGE_MIN_X } from './moves';
import {
  FighterId,
  FighterRuntime,
  FighterState,
  GameEvent,
  MoveDef,
  PlayerInput,
  Projectile,
  RoundPhase,
} from './types';

export const EMPTY_INPUT: PlayerInput = {
  left: false,
  right: false,
  up: false,
  down: false,
  punch: false,
  kick: false,
  special1: false,
  special2: false,
  special3: false,
  superBtn: false,
};

function isAttackState(s: FighterState): boolean {
  return (
    s === 'punch' ||
    s === 'kick' ||
    s === 'crouch_kick' ||
    s === 'air_kick' ||
    s === 'special1' ||
    s === 'special2' ||
    s === 'special3' ||
    s === 'super'
  );
}

export class FightEngine {
  fighters: [FighterRuntime, FighterRuntime];
  projectiles: Projectile[] = [];
  nextProjId = 1;
  roundNumber = 1;
  phase: RoundPhase = 'intro';
  phaseTick = 0;
  timerSeconds = 99;
  timerSubTick = 0;
  hitstopTicks = 0;
  superDarkness = 0;
  superDarknessTimer = 0;
  superFocusX = 0;
  cameraShake = 0;
  winnerIndex: 0 | 1 | -1 = -1;
  matchWinner: 0 | 1 | -1 = -1;
  events: GameEvent[] = [];

  private prevInputs: [PlayerInput, PlayerInput] = [{ ...EMPTY_INPUT }, { ...EMPTY_INPUT }];

  constructor(p1Id: FighterId = 'chunli', p2Id: FighterId = 'blanka') {
    this.fighters = [this.createFighter(0, p1Id), this.createFighter(1, p2Id)];
    this.startRound(1);
  }

  private createFighter(index: 0 | 1, id: FighterId): FighterRuntime {
    const stats = FIGHTER_STATS[id];
    return {
      index,
      id,
      displayName: stats.displayName,
      x: index === 0 ? -2.7 : 2.7,
      y: 0,
      vx: 0,
      vy: 0,
      facing: index === 0 ? 1 : -1,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      trailHp: stats.maxHp,
      superMeter: 0,
      maxSuper: 300,
      state: 'idle',
      stateTick: 0,
      stunTicks: 0,
      invulnTicks: 0,
      comboCount: 0,
      comboTimer: 0,
      hitsLandedInMove: 0,
      lastHitTick: -999,
      moveHitInstanceId: 0,
      projectileSpawned: false,
      roundsWon: 0,
      flashTimer: 0,
      shockTimer: 0,
    };
  }

  resetMatch(p1Id: FighterId, p2Id: FighterId) {
    this.fighters = [this.createFighter(0, p1Id), this.createFighter(1, p2Id)];
    this.matchWinner = -1;
    this.startRound(1);
  }

  startRound(roundNum: number) {
    this.roundNumber = roundNum;
    this.phase = 'intro';
    this.phaseTick = 0;
    this.timerSeconds = 99;
    this.timerSubTick = 0;
    this.hitstopTicks = 0;
    this.superDarkness = 0;
    this.superDarknessTimer = 0;
    this.cameraShake = 0;
    this.winnerIndex = -1;
    this.projectiles = [];
    this.prevInputs = [{ ...EMPTY_INPUT }, { ...EMPTY_INPUT }];

    for (const f of this.fighters) {
      const stats = FIGHTER_STATS[f.id];
      f.x = f.index === 0 ? -2.7 : 2.7;
      f.y = 0;
      f.vx = 0;
      f.vy = 0;
      f.facing = f.index === 0 ? 1 : -1;
      f.hp = stats.maxHp;
      f.trailHp = stats.maxHp;
      f.state = 'idle';
      f.stateTick = 0;
      f.stunTicks = 0;
      f.invulnTicks = 0;
      f.comboCount = 0;
      f.comboTimer = 0;
      f.hitsLandedInMove = 0;
      f.lastHitTick = -999;
      f.projectileSpawned = false;
      f.flashTimer = 0;
      f.shockTimer = 0;
      // Preserve partial super meter between rounds like classic Street Fighter!
      if (roundNum === 1) f.superMeter = 45;
    }

    const label = roundNum === 3 ? 'FINAL ROUND' : `ROUND ${roundNum}`;
    this.events.push({ type: 'announce', text: label });
    this.events.push({ type: 'sfx', sound: 'round' });
  }

  consumeEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  step(in0: PlayerInput, in1: PlayerInput) {
    const inputs: [PlayerInput, PlayerInput] = [in0, in1];

    // Decay visual timers even during hitstop
    this.cameraShake = Math.max(0, this.cameraShake - FIXED_DT * 3.8);
    if (this.superDarknessTimer > 0) {
      this.superDarknessTimer--;
      this.superDarkness = Math.min(1, this.superDarkness + 0.14);
    } else {
      this.superDarkness = Math.max(0, this.superDarkness - 0.045);
    }

    for (const f of this.fighters) {
      if (f.trailHp > f.hp) {
        f.trailHp = Math.max(f.hp, f.trailHp - 4.2);
      }
      f.flashTimer = Math.max(0, f.flashTimer - FIXED_DT * 6);
      f.shockTimer = Math.max(0, f.shockTimer - FIXED_DT);
    }

    if (this.hitstopTicks > 0) {
      this.hitstopTicks--;
      return;
    }

    this.phaseTick++;

    // Handle Intro phase ("ROUND 1" -> "FIGHT!")
    if (this.phase === 'intro') {
      if (this.phaseTick === 55) {
        this.events.push({ type: 'announce', text: 'FIGHT!' });
        this.events.push({ type: 'sfx', sound: 'fight' });
      }
      if (this.phaseTick >= 92) {
        this.phase = 'fighting';
        this.phaseTick = 0;
        this.events.push({ type: 'announce', text: '' });
      }
      this.prevInputs = [{ ...in0 }, { ...in1 }];
      return;
    }

    // Handle K.O. dramatic slow-motion pause
    if (this.phase === 'ko_slowmo') {
      if (this.phaseTick % 2 === 0) {
        this.updatePhysicsOnly();
      }
      if (this.phaseTick >= 68) {
        this.finishRound();
      }
      return;
    }

    // Handle Round Over celebration -> next round or match end
    if (this.phase === 'round_over') {
      this.updatePhysicsOnly();
      for (const f of this.fighters) {
        f.stateTick++;
      }
      if (this.phaseTick >= 160) {
        if (this.matchWinner !== -1) {
          this.phase = 'match_over';
          this.phaseTick = 0;
        } else {
          this.startRound(this.roundNumber + 1);
        }
      }
      return;
    }

    if (this.phase === 'match_over') {
      for (const f of this.fighters) f.stateTick++;
      return;
    }

    // === FIGHTING PHASE ===
    // Countdown 99-second timer
    this.timerSubTick++;
    if (this.timerSubTick >= 60) {
      this.timerSubTick = 0;
      if (this.timerSeconds > 0) {
        this.timerSeconds--;
      } else {
        this.triggerTimeOver();
        return;
      }
    }

    // Update facing when fighters are neutral & grounded
    this.updateFacing();

    // Process each fighter's state & inputs
    for (let i = 0; i < 2; i++) {
      const f = this.fighters[i];
      const opp = this.fighters[1 - i];
      const inp = inputs[i];
      const prev = this.prevInputs[i];
      this.updateFighter(f, opp, inp, prev);
    }

    // Pushbox collision so fighters don't clip through each other
    this.resolvePushboxes();

    // Update projectiles
    this.updateProjectiles();

    // Resolve melee hitboxes
    this.resolveCombat(inputs);

    // Check K.O.
    const f0 = this.fighters[0];
    const f1 = this.fighters[1];
    if (f0.hp <= 0 || f1.hp <= 0) {
      this.triggerKO();
    }

    this.prevInputs = [{ ...in0 }, { ...in1 }];
  }

  private updatePhysicsOnly() {
    for (const f of this.fighters) {
      f.x += f.vx * FIXED_DT;
      f.y += f.vy * FIXED_DT;
      if (f.y > 0) {
        f.vy += GRAVITY * FIXED_DT;
      }
      if (f.y <= 0) {
        if (f.vy < -3) {
          this.events.push({ type: 'land', x: f.x, heavy: f.id === 'blanka' || f.state === 'ko' });
        }
        f.y = 0;
        f.vy = 0;
        f.vx *= 0.8;
      }
      f.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, f.x));
    }
  }

  private updateFacing() {
    const f0 = this.fighters[0];
    const f1 = this.fighters[1];
    const dx = f1.x - f0.x;
    if (Math.abs(dx) > 0.15) {
      if (f0.y === 0 && !isAttackState(f0.state) && f0.state !== 'knockdown' && f0.state !== 'ko') {
        f0.facing = dx >= 0 ? 1 : -1;
      }
      if (f1.y === 0 && !isAttackState(f1.state) && f1.state !== 'knockdown' && f1.state !== 'ko') {
        f1.facing = dx >= 0 ? -1 : 1;
      }
    }
  }

  private updateFighter(f: FighterRuntime, opp: FighterRuntime, inp: PlayerInput, prev: PlayerInput) {
    const stats = FIGHTER_STATS[f.id];
    f.stateTick++;
    if (f.invulnTicks > 0) f.invulnTicks--;
    if (f.comboTimer > 0) {
      f.comboTimer--;
      if (f.comboTimer === 0) f.comboCount = 0;
    }

    // Edge-triggered button presses
    const justPunch = inp.punch && !prev.punch;
    const justKick = inp.kick && !prev.kick;
    const justSpec1 = inp.special1 && !prev.special1;
    const justSpec2 = inp.special2 && !prev.special2;
    const justSpec3 = inp.special3 && !prev.special3;
    const justSuper = inp.superBtn && !prev.superBtn;

    // Handle stun / knockdown / wakeup
    if (f.state === 'hitstun' || f.state === 'shockstun' || f.state === 'block' || f.state === 'crouch_block') {
      f.stunTicks--;
      f.vx *= 0.84;
      if (f.stunTicks <= 0) {
        f.state = inp.down && f.y === 0 ? 'crouch' : f.y > 0 ? 'jump' : 'idle';
        f.stateTick = 0;
      }
    } else if (f.state === 'knockdown') {
      f.vx *= 0.88;
      if (f.y === 0 && f.stateTick >= 38) {
        f.state = 'wakeup';
        f.stateTick = 0;
        f.invulnTicks = 24;
      }
    } else if (f.state === 'wakeup') {
      f.vx = 0;
      if (f.stateTick >= 18) {
        f.state = 'idle';
        f.stateTick = 0;
      }
    } else if (isAttackState(f.state)) {
      const move = MOVES[f.id][f.state];
      if (move) {
        const total = move.startup + move.active + move.recovery;
        // Apply move velocity during active frames
        if (f.stateTick === move.startup) {
          if (move.velX) f.vx = f.facing * move.velX;
          if (move.velY && f.y === 0) f.vy = move.velY;
          if (move.spawnsProjectile && !f.projectileSpawned) {
            f.projectileSpawned = true;
            this.spawnProjectile(f, move);
          }
        }
        // Shed clay chunks during Blanka Ball!
        if (
          f.id === 'blanka' &&
          (f.state === 'special1' || f.state === 'super') &&
          f.stateTick >= move.startup &&
          f.stateTick < move.startup + move.active &&
          f.stateTick % 4 === 0
        ) {
          this.events.push({ type: 'roll_chunk', x: f.x, y: f.y + 1.0 });
        }
        // Slow down during recovery
        if (f.stateTick >= move.startup + move.active) {
          f.vx *= 0.78;
        }
        if (f.stateTick >= total) {
          f.state = f.y > 0 ? 'jump' : inp.down ? 'crouch' : 'idle';
          f.stateTick = 0;
          f.vx = 0;
        }
      }
    } else {
      // Neutral / actionable states
      const grounded = f.y === 0;

      // Try starting attacks (priority: Super > Specials > Normals)
      if (grounded && justSuper && f.superMeter >= f.maxSuper) {
        this.startMove(f, 'super');
      } else if (grounded && justSpec1) {
        this.startMove(f, 'special1');
      } else if (grounded && justSpec2) {
        this.startMove(f, 'special2');
      } else if (grounded && justSpec3) {
        this.startMove(f, 'special3');
      } else if (!grounded && (justKick || justPunch)) {
        this.startMove(f, 'air_kick');
      } else if (grounded && inp.down && justKick) {
        this.startMove(f, 'crouch_kick');
      } else if (grounded && justKick) {
        this.startMove(f, 'kick');
      } else if (grounded && justPunch) {
        this.startMove(f, 'punch');
      } else if (grounded) {
        // Movement
        const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        if (inp.up) {
          f.vy = stats.jumpVel;
          f.vx = moveDir * stats.walkFwd * 0.92;
          f.state = 'jump';
          f.stateTick = 0;
          this.events.push({ type: 'sfx', sound: 'jump' });
        } else if (inp.down) {
          f.vx = 0;
          f.state = 'crouch';
        } else if (moveDir !== 0) {
          const isFwd = moveDir === f.facing;
          f.vx = moveDir * (isFwd ? stats.walkFwd : stats.walkBack);
          f.state = isFwd ? 'walk_fwd' : 'walk_back';
        } else {
          f.vx = 0;
          f.state = 'idle';
        }
      }
    }

    // Integrate physics
    f.x += f.vx * FIXED_DT;
    f.y += f.vy * FIXED_DT;
    if (f.y > 0) {
      f.vy += GRAVITY * FIXED_DT;
    }
    if (f.y <= 0) {
      if (f.vy < -2.5) {
        this.events.push({ type: 'land', x: f.x, heavy: f.id === 'blanka' || f.state === 'knockdown' });
        this.events.push({ type: 'sfx', sound: 'land' });
      }
      f.y = 0;
      f.vy = 0;
      if (f.state === 'jump' || f.state === 'air_kick') {
        f.state = 'idle';
        f.stateTick = 0;
        f.vx = 0;
      }
    }

    // Clamp to stage boundaries
    if (f.x < STAGE_MIN_X) {
      f.x = STAGE_MIN_X;
      if (f.vx < 0) f.vx = 0;
    } else if (f.x > STAGE_MAX_X) {
      f.x = STAGE_MAX_X;
      if (f.vx > 0) f.vx = 0;
    }

    // Keep unused parameter referenced cleanly
    void opp;
  }

  private startMove(f: FighterRuntime, state: FighterState) {
    const move = MOVES[f.id][state];
    if (!move) return;
    f.state = state;
    f.stateTick = 0;
    f.hitsLandedInMove = 0;
    f.lastHitTick = -999;
    f.moveHitInstanceId++;
    f.projectileSpawned = false;
    if (f.y === 0) f.vx = 0;

    if (move.meterCost) {
      f.superMeter = Math.max(0, f.superMeter - move.meterCost);
    }
    if (move.invulnTicks) {
      f.invulnTicks = Math.max(f.invulnTicks, move.invulnTicks);
    }

    if (move.isSuper) {
      this.hitstopTicks = 14;
      this.superDarknessTimer = 95;
      this.superFocusX = f.x + f.facing * 1.1;
      this.cameraShake = 0.5;
      this.events.push({ type: 'super_flash', x: f.x, y: f.y + 1.4, attacker: f.index, fighterId: f.id });
      this.events.push({ type: 'sfx', sound: 'super' });
    } else if (state === 'special1' && f.id === 'blanka') {
      this.events.push({ type: 'sfx', sound: 'roll' });
    } else if (state === 'special3' && f.id === 'blanka') {
      this.events.push({ type: 'sfx', sound: 'electric' });
    } else if (state === 'special2' && f.id === 'chunli') {
      this.events.push({ type: 'sfx', sound: 'spin' });
    } else if (state === 'special1' && f.id === 'chunli') {
      this.events.push({ type: 'sfx', sound: 'rapid' });
    } else {
      this.events.push({ type: 'sfx', sound: 'whoosh' });
    }
  }

  private spawnProjectile(owner: FighterRuntime, move: MoveDef) {
    this.projectiles.push({
      id: this.nextProjId++,
      ownerIndex: owner.index,
      fighterId: owner.id,
      x: owner.x + owner.facing * 1.15,
      y: owner.y + 1.25,
      vx: owner.facing * 8.6,
      radius: 0.55,
      damage: move.damage,
      chipDamage: move.chipDamage,
      life: 110,
      hitDone: false,
    });
    this.events.push({
      type: 'projectile_spawn',
      x: owner.x + owner.facing * 1.15,
      y: owner.y + 1.25,
      owner: owner.index,
    });
    this.events.push({ type: 'sfx', sound: 'kikoken' });
  }

  private resolvePushboxes() {
    const f0 = this.fighters[0];
    const f1 = this.fighters[1];
    // Allow jumping over each other cleanly
    if (Math.abs(f0.y - f1.y) > 1.35) return;

    const minDist = FIGHTER_STATS[f0.id].bodyRadius + FIGHTER_STATS[f1.id].bodyRadius;
    const dx = f1.x - f0.x;
    const dist = Math.abs(dx);
    if (dist < minDist) {
      const overlap = (minDist - dist) * 0.5;
      const sign = dx >= 0 ? 1 : -1;
      f0.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, f0.x - sign * overlap));
      f1.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, f1.x + sign * overlap));
    }
  }

  private isBlocking(defender: FighterRuntime, defInput: PlayerInput, move: MoveDef): boolean {
    if (defender.y > 0) return false;
    if (
      isAttackState(defender.state) ||
      defender.state === 'hitstun' ||
      defender.state === 'shockstun' ||
      defender.state === 'knockdown' ||
      defender.state === 'wakeup'
    ) {
      return false;
    }
    const holdingBack = defender.facing === 1 ? defInput.left : defInput.right;
    if (!holdingBack) return false;
    if (move.isLow && !defInput.down) return false;
    if (move.isOverhead && defInput.down) return false;
    return true;
  }

  private applyHit(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    defInput: PlayerInput,
    move: MoveDef,
    impactX: number,
    impactY: number
  ) {
    if (defender.invulnTicks > 0 || defender.state === 'ko') return;

    const blocked = this.isBlocking(defender, defInput, move);
    const dir = attacker.x <= defender.x ? 1 : -1;

    if (blocked) {
      defender.hp = Math.max(1, defender.hp - move.chipDamage);
      defender.state = defInput.down ? 'crouch_block' : 'block';
      defender.stateTick = 0;
      defender.stunTicks = move.blockstun;
      defender.vx = dir * move.pushback * 5.2;
      attacker.superMeter = Math.min(attacker.maxSuper, attacker.superMeter + Math.floor(move.meterGain * 0.45));
      defender.superMeter = Math.min(defender.maxSuper, defender.superMeter + 8);
      // Classic Blanka Ball recoil bounce off Chun-Li's guard shield (Frame 3!)
      if (attacker.id === 'blanka' && attacker.state === 'special1') {
        attacker.vx = -dir * 4.6;
        attacker.vy = 5.6;
      }
      this.hitstopTicks = Math.max(this.hitstopTicks, 4);
      this.events.push({ type: 'block', x: impactX, y: impactY, defender: defender.index });
      this.events.push({ type: 'sfx', sound: 'block' });
      return;
    }

    // Direct Hit!
    defender.hp = Math.max(0, defender.hp - move.damage);
    defender.flashTimer = 1.0;
    attacker.superMeter = Math.min(attacker.maxSuper, attacker.superMeter + move.meterGain);
    defender.superMeter = Math.min(defender.maxSuper, defender.superMeter + Math.floor(move.damage * 0.25));

    // Combo tracking
    attacker.comboCount++;
    attacker.comboTimer = 65;

    const isLastMultiHit = !move.maxHits || attacker.hitsLandedInMove >= move.maxHits;
    const isSuperFinisher = Boolean(move.isSuper && isLastMultiHit);

    if (move.shock) {
      defender.state = 'shockstun';
      defender.stateTick = 0;
      defender.stunTicks = move.hitstun;
      defender.shockTimer = 0.55;
      defender.vx = dir * move.pushback * 3.5;
    } else if (move.knockdown && isLastMultiHit) {
      defender.state = 'knockdown';
      defender.stateTick = 0;
      defender.vx = dir * (move.pushback * 4.5 + 3.2);
      defender.vy = move.launchY ?? 6.8;
    } else {
      defender.state = 'hitstun';
      defender.stateTick = 0;
      defender.stunTicks = move.hitstun;
      defender.vx = dir * move.pushback * 4.8;
    }

    // Corner pushback on attacker if defender is pinned to wall
    if (defender.x <= STAGE_MIN_X + 0.35 || defender.x >= STAGE_MAX_X - 0.35) {
      attacker.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, attacker.x - dir * move.pushback * 0.5));
    }

    const heavy = move.damage >= 70 || Boolean(move.knockdown) || Boolean(move.isSuper);
    this.hitstopTicks = Math.max(this.hitstopTicks, isSuperFinisher ? 14 : heavy ? 7 : 4);
    this.cameraShake = Math.max(this.cameraShake, isSuperFinisher ? 0.85 : heavy ? 0.42 : 0.18);

    this.events.push({
      type: 'hit',
      x: impactX,
      y: impactY,
      heavy,
      shock: Boolean(move.shock),
      superFinisher: isSuperFinisher,
      attacker: attacker.index,
    });
    this.events.push({
      type: 'sfx',
      sound: move.shock ? 'shock_hit' : isSuperFinisher ? 'super_hit' : heavy ? 'hit_heavy' : 'hit_light',
    });
  }

  private resolveCombat(inputs: [PlayerInput, PlayerInput]) {
    for (let i = 0; i < 2; i++) {
      const att = this.fighters[i];
      const def = this.fighters[1 - i];
      if (!isAttackState(att.state)) continue;

      const move = MOVES[att.id][att.state];
      if (!move || move.spawnsProjectile) continue;

      const inActive = att.stateTick >= move.startup && att.stateTick < move.startup + move.active;
      if (!inActive) continue;

      const maxHits = move.maxHits ?? 1;
      if (att.hitsLandedInMove >= maxHits) continue;
      if (move.multiHitInterval && att.stateTick - att.lastHitTick < move.multiHitInterval) continue;
      if (!move.multiHitInterval && att.hitsLandedInMove > 0) continue;

      // Hitbox overlap check
      const dx = (def.x - att.x) * att.facing;
      const defStats = FIGHTER_STATS[def.id];
      const reachOk =
        move.shock
          ? Math.abs(def.x - att.x) <= move.rangeX + defStats.bodyRadius * 0.6
          : dx >= -0.45 && dx <= move.rangeX + defStats.bodyRadius * 0.55;

      const defBottom = def.y;
      const defTop = def.y + (def.state === 'crouch' || def.state === 'crouch_block' ? defStats.height * 0.62 : defStats.height);
      const hitBottom = att.y + move.rangeYMin;
      const hitTop = att.y + move.rangeYMax;
      const yOk = defTop >= hitBottom && defBottom <= hitTop;

      if (reachOk && yOk) {
        att.hitsLandedInMove++;
        att.lastHitTick = att.stateTick;
        const impactX = (att.x + def.x) * 0.5 + att.facing * 0.25;
        const impactY = Math.max(0.6, Math.min(2.3, (hitBottom + hitTop) * 0.5));
        this.applyHit(att, def, inputs[1 - i], move, impactX, impactY);
      }
    }
  }

  private updateProjectiles() {
    for (const p of this.projectiles) {
      p.x += p.vx * FIXED_DT;
      p.life--;

      if (p.hitDone) continue;
      const def = this.fighters[1 - p.ownerIndex];
      const att = this.fighters[p.ownerIndex];
      const defStats = FIGHTER_STATS[def.id];
      const dx = Math.abs(p.x - def.x);
      const dy = p.y - (def.y + defStats.height * 0.5);

      if (dx < p.radius + defStats.bodyRadius && Math.abs(dy) < 1.15) {
        p.hitDone = true;
        const fakeMove: MoveDef = {
          id: 'special3',
          name: 'Kikoken',
          startup: 0,
          active: 1,
          recovery: 0,
          damage: p.damage,
          chipDamage: p.chipDamage,
          meterGain: 15,
          hitstun: 18,
          blockstun: 13,
          pushback: 0.75,
          rangeX: 1,
          rangeYMin: 0,
          rangeYMax: 2,
        };
        this.applyHit(att, def, this.prevInputs[1 - p.ownerIndex], fakeMove, p.x, p.y);
      }
    }

    this.projectiles = this.projectiles.filter(
      (p) => !p.hitDone && p.life > 0 && p.x > STAGE_MIN_X - 2 && p.x < STAGE_MAX_X + 2
    );
  }

  private triggerKO() {
    const f0 = this.fighters[0];
    const f1 = this.fighters[1];
    this.phase = 'ko_slowmo';
    this.phaseTick = 0;
    this.cameraShake = 0.9;

    if (f0.hp <= 0 && f1.hp <= 0) {
      this.winnerIndex = -1;
      f0.state = 'ko';
      f1.state = 'ko';
    } else if (f1.hp <= 0) {
      this.winnerIndex = 0;
      f1.state = 'ko';
      f1.stateTick = 0;
      f1.vx = (f0.x <= f1.x ? 1 : -1) * 5.2;
      f1.vy = 8.0;
    } else {
      this.winnerIndex = 1;
      f0.state = 'ko';
      f0.stateTick = 0;
      f0.vx = (f1.x <= f0.x ? 1 : -1) * 5.2;
      f0.vy = 8.0;
    }

    const koFighter = this.winnerIndex === 0 ? f1 : f0;
    this.events.push({ type: 'announce', text: 'K.O.' });
    this.events.push({ type: 'ko', winner: this.winnerIndex, x: koFighter.x, y: koFighter.y + 1.4 });
    this.events.push({ type: 'sfx', sound: 'ko' });
  }

  private triggerTimeOver() {
    const f0 = this.fighters[0];
    const f1 = this.fighters[1];
    const r0 = f0.hp / f0.maxHp;
    const r1 = f1.hp / f1.maxHp;
    this.winnerIndex = r0 > r1 ? 0 : r1 > r0 ? 1 : -1;
    this.events.push({ type: 'announce', text: 'TIME OVER' });
    this.finishRound();
  }

  private finishRound() {
    this.phase = 'round_over';
    this.phaseTick = 0;

    if (this.winnerIndex === 0 || this.winnerIndex === 1) {
      const w = this.fighters[this.winnerIndex];
      w.roundsWon++;
      w.state = 'victory';
      w.stateTick = 0;
      w.vx = 0;
      this.events.push({ type: 'announce', text: `${w.displayName} WINS` });
      this.events.push({ type: 'sfx', sound: 'win' });
      if (w.roundsWon >= 2) {
        this.matchWinner = this.winnerIndex;
      }
    } else {
      this.events.push({ type: 'announce', text: 'DOUBLE K.O.' });
    }
  }
}
