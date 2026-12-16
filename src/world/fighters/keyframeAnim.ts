import * as THREE from 'three';

export type KeyPoint = readonly [t: number, value: number];

/**
 * Quantizes continuous time to a stop-motion frame cadence (e.g. 24fps clay).
 */
export function quantizeStopMotion(time: number, fps: number): number {
  if (fps <= 0 || fps >= 60) return time;
  return Math.floor(time * fps) / fps;
}

/**
 * Samples a piecewise-interpolated animation curve with snappy cubic easing
 * between keyframes — ideal for fighting game anticipation -> snap -> hold -> recovery!
 */
export function sampleKeyframes(keys: readonly KeyPoint[], tNorm: number): number {
  const t = Math.max(0, Math.min(1, tNorm));
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];

  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) {
      const span = Math.max(1e-5, t1 - t0);
      const u = (t - t0) / span;
      // Snappy ease-in-out curve for tactile clay stop-motion weight
      const e = u * u * (3 - 2 * u);
      return v0 + (v1 - v0) * e;
    }
  }
  return last[1];
}

/**
 * Applies volume-preserving clay squash & stretch to a fighter's body group.
 * squashY > 1 stretches vertically (jump takeoff, rising kick);
 * squashY < 1 squashes horizontally (landing, crouch anticipation, heavy hit).
 */
export function applyClaySquash(group: THREE.Object3D, squashY: number) {
  const sy = THREE.MathUtils.clamp(squashY, 0.72, 1.32);
  const xz = 1 / Math.sqrt(sy);
  group.scale.set(xz, sy, xz);
}
