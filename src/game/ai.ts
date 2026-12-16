import { Difficulty, FighterRuntime, PlayerInput, Projectile } from './types';
import { EMPTY_INPUT } from './engine';

/**
 * Reactive fighting-game AI with spacing, anti-air, blocking, and signature specials.
 */
export class FighterAI {
  private decisionCooldown = 0;
  private holdTicks = 0;
  private currentAction: PlayerInput = { ...EMPTY_INPUT };
  private rngState: number;

  constructor(seed = 1337) {
    this.rngState = seed;
  }

  private rand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  computeInput(
    me: FighterRuntime,
    opp: FighterRuntime,
    projectiles: Projectile[],
    difficulty: Difficulty
  ): PlayerInput {
    const inp: PlayerInput = { ...EMPTY_INPUT };
    const dist = Math.abs(opp.x - me.x);
    const towardRight = opp.x > me.x;

    const blockChance = difficulty === 'easy' ? 0.25 : difficulty === 'normal' ? 0.56 : 0.82;
    const aggro = difficulty === 'easy' ? 0.32 : difficulty === 'normal' ? 0.62 : 0.86;
    const reactCadence = difficulty === 'easy' ? 24 : difficulty === 'normal' ? 13 : 6;

    // React to incoming projectile by blocking or jumping over
    const incomingProj = projectiles.find(
      (p) => p.ownerIndex !== me.index && Math.abs(p.x - me.x) < 3.4
    );
    if (incomingProj && me.y === 0) {
      if (this.rand() < blockChance) {
        if (towardRight) inp.left = true;
        else inp.right = true;
        return inp;
      } else {
        inp.up = true;
        if (towardRight) inp.right = true;
        else inp.left = true;
        return inp;
      }
    }

    // Reactive blocking when opponent is attacking nearby
    const oppAttacking =
      opp.state === 'punch' ||
      opp.state === 'kick' ||
      opp.state === 'crouch_kick' ||
      opp.state === 'special1' ||
      opp.state === 'special2' ||
      opp.state === 'special3' ||
      opp.state === 'super';

    if (oppAttacking && dist < 3.1 && me.y === 0 && this.holdTicks <= 0) {
      if (this.rand() < blockChance) {
        this.currentAction = { ...EMPTY_INPUT };
        if (towardRight) this.currentAction.left = true;
        else this.currentAction.right = true;
        if (opp.state === 'crouch_kick') this.currentAction.down = true;
        this.holdTicks = 14;
        return { ...this.currentAction };
      }
    }

    if (this.holdTicks > 0) {
      this.holdTicks--;
      return { ...this.currentAction };
    }

    if (this.decisionCooldown > 0) {
      this.decisionCooldown--;
      // Gently maintain footsies spacing
      if (dist > 3.2) {
        if (towardRight) inp.right = true;
        else inp.left = true;
      }
      return inp;
    }

    this.decisionCooldown = reactCadence + Math.floor(this.rand() * reactCadence);

    // If airborne, perform jumping attack!
    if (me.y > 0.35 && dist < 2.8) {
      inp.kick = true;
      return inp;
    }

    // Use SUPER when meter is full and opponent is in range!
    if (me.superMeter >= me.maxSuper && dist < 3.8 && this.rand() < aggro * 0.65) {
      inp.superBtn = true;
      return inp;
    }

    const r = this.rand();

    if (dist < 2.25) {
      // Close range combat
      if (r < aggro * 0.28) {
        inp.punch = true;
      } else if (r < aggro * 0.52) {
        inp.kick = true;
      } else if (r < aggro * 0.7) {
        // Signature close special: Lightning Legs for Chun-Li, Electric Thunder for Blanka!
        if (me.id === 'chunli') inp.special1 = true;
        else inp.special3 = true;
      } else if (r < aggro * 0.85) {
        inp.down = true;
        inp.kick = true;
      } else {
        // Back off slightly
        this.currentAction = { ...EMPTY_INPUT };
        if (towardRight) this.currentAction.left = true;
        else this.currentAction.right = true;
        this.holdTicks = 12;
        return { ...this.currentAction };
      }
    } else if (dist < 4.8) {
      // Mid range: Blanka Ball / Spinning Bird Kick / Kikoken / Jump-in
      if (r < aggro * 0.32) {
        if (me.id === 'blanka') inp.special1 = true; // Rolling Attack!
        else inp.special2 = true; // Spinning Bird Kick!
      } else if (r < aggro * 0.56) {
        if (me.id === 'chunli') inp.special3 = true; // Kikoken!
        else inp.special2 = true; // Beast Leap!
      } else if (r < aggro * 0.72) {
        // Jump-in attack
        inp.up = true;
        if (towardRight) inp.right = true;
        else inp.left = true;
      } else {
        // Walk forward
        this.currentAction = { ...EMPTY_INPUT };
        if (towardRight) this.currentAction.right = true;
        else this.currentAction.left = true;
        this.holdTicks = 16;
        return { ...this.currentAction };
      }
    } else {
      // Far range: approach or throw Kikoken / Blanka Ball
      if (r < aggro * 0.38) {
        if (me.id === 'chunli') inp.special3 = true;
        else inp.special1 = true;
      } else {
        this.currentAction = { ...EMPTY_INPUT };
        if (towardRight) this.currentAction.right = true;
        else this.currentAction.left = true;
        this.holdTicks = 20;
        return { ...this.currentAction };
      }
    }

    return inp;
  }
}
