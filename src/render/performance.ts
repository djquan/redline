import * as THREE from 'three';
import type { Actor } from './actor';

/** A shot borrows the actual cast for one speech, including its return from a save. */
export interface Performance {
  nameSide?: 'left' | 'right' | 'above';
  /** Keep this prop solid even when the speaker stands behind it. */
  featured?: THREE.Object3D;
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

/** Only the actors in the shot are visible. Restore their gear and rings on exit. */
export function closeUp(cast: ReadonlyMap<string, Performer>, actors: Actor[], performance: Performance, armed?: Actor): Performance {
  const hidden: THREE.Object3D[] = [];
  const hide = (o: THREE.Object3D) => {
    if (o.visible) { o.visible = false; hidden.push(o); }
  };
  for (const { actor, ring } of cast.values()) {
    hide(ring);
    if (!actors.includes(actor)) {
      hide(actor.root);
      continue;
    }
    if (actor === armed) continue;
    for (const hand of ['main', 'off'] as const) {
      for (const item of actor.grip(hand)?.children ?? []) if (item.userData.gear) hide(item);
    }
  }
  return { ...performance, dispose() {
    performance.dispose();
    for (const item of hidden) item.visible = true;
  } };
}
