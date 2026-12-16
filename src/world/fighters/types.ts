import * as THREE from 'three';
import { FighterRuntime } from '../../game/types';

export interface FighterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headAnchor: THREE.Object3D;
  updatePose: (fighter: FighterRuntime, animTime: number, stopMotionFps: number) => void;
  setElectrified: (intensity: number) => void;
  setHitFlash: (intensity: number) => void;
}
