export type FighterId = 'chunli' | 'blanka';

export type GameMode = '1p' | '2p' | 'demo';
export type Difficulty = 'easy' | 'normal' | 'hard';

export type FighterState =
  | 'idle'
  | 'walk_fwd'
  | 'walk_back'
  | 'crouch'
  | 'jump'
  | 'block'
  | 'crouch_block'
  | 'hitstun'
  | 'shockstun'
  | 'knockdown'
  | 'wakeup'
  | 'ko'
  | 'victory'
  | 'punch'
  | 'kick'
  | 'crouch_kick'
  | 'air_kick'
  | 'special1'
  | 'special2'
  | 'special3'
  | 'super';

export interface PlayerInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  punch: boolean;
  kick: boolean;
  special1: boolean;
  special2: boolean;
  special3: boolean;
  superBtn: boolean;
}

export interface MoveDef {
  id: FighterState;
  name: string;
  startup: number; // ticks (60Hz)
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  meterGain: number;
  meterCost?: number;
  hitstun: number;
  blockstun: number;
  pushback: number;
  knockdown?: boolean;
  launchY?: number;
  shock?: boolean;
  isLow?: boolean;
  isOverhead?: boolean;
  multiHitInterval?: number; // ticks between repeated hits during active
  maxHits?: number;
  rangeX: number;
  rangeYMin: number;
  rangeYMax: number;
  velX?: number;
  velY?: number;
  spawnsProjectile?: boolean;
  isSuper?: boolean;
  invulnTicks?: number;
}

export interface Projectile {
  id: number;
  ownerIndex: 0 | 1;
  fighterId: FighterId;
  x: number;
  y: number;
  vx: number;
  radius: number;
  damage: number;
  chipDamage: number;
  life: number;
  hitDone: boolean;
}

export interface FighterRuntime {
  index: 0 | 1;
  id: FighterId;
  displayName: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1; // 1 = facing right, -1 = facing left
  hp: number;
  maxHp: number;
  trailHp: number;
  superMeter: number; // 0..300 (3 bars of 100)
  maxSuper: number;
  state: FighterState;
  stateTick: number;
  stunTicks: number;
  invulnTicks: number;
  comboCount: number;
  comboTimer: number;
  hitsLandedInMove: number;
  lastHitTick: number;
  moveHitInstanceId: number;
  projectileSpawned: boolean;
  roundsWon: number;
  flashTimer: number;
  shockTimer: number;
}

export type RoundPhase = 'intro' | 'fighting' | 'ko_slowmo' | 'round_over' | 'match_over';

export type GameEvent =
  | { type: 'hit'; x: number; y: number; heavy: boolean; shock: boolean; superFinisher: boolean; attacker: 0 | 1 }
  | { type: 'block'; x: number; y: number; defender: 0 | 1 }
  | { type: 'super_flash'; x: number; y: number; attacker: 0 | 1; fighterId: FighterId }
  | { type: 'projectile_spawn'; x: number; y: number; owner: 0 | 1 }
  | { type: 'land'; x: number; heavy: boolean }
  | { type: 'roll_chunk'; x: number; y: number }
  | { type: 'announce'; text: string }
  | { type: 'ko'; winner: 0 | 1 | -1; x: number; y: number }
  | { type: 'sfx'; sound: string };
