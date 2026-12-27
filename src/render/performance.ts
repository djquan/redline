import * as THREE from 'three';
import type { Actor } from './actor';

/** A shot borrows the actual cast for one speech, including its return from a save. */
export interface Performance {
  nameSide?: 'left' | 'right' | 'above';
  framing(width: number, height: number): number;
  tick(dt: number, still: boolean): void;
  page?(line: number): void;
  dispose(): void;
}

export const e = (x: number, y = 0, z = 0) => new THREE.Euler(x, y, z);
export const frame = (w: number, h: number) => (width: number, height: number) => Math.max(1, Math.min(width / w, height / h, 180));

/** The base pose keeps breathing. Apply the gesture after the idle clip. */
export function turn(actor: Actor, bone: string, from: THREE.Euler, to: THREE.Euler) {
  const joint = actor.root.getObjectByName(bone)!;
  const a = new THREE.Quaternion().setFromEuler(from), b = new THREE.Quaternion().setFromEuler(to);
  return (t: number) => joint.quaternion.slerpQuaternions(a, b, t);
}

export interface Performer { actor: Actor; ring: THREE.Mesh }
