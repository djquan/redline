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

/** Aim a two-joint arm at a mark in the scene. Keep the elbow on the
 * actor’s side of the mark and stop at full extension for shorter arms. */
export function reachWith(actor: Actor, side: 'l' | 'r', pole: THREE.Vector3) {
  const shoulder = actor.root.getObjectByName('upperarm' + side)!;
  const elbow = actor.root.getObjectByName('lowerarm' + side)!;
  const grip = actor.root.getObjectByName('handslot' + side)!;
  const upper = shoulder.quaternion.clone(), lower = elbow.quaternion.clone();
  const start = new THREE.Vector3(), joint = new THREE.Vector3(), ray = new THREE.Vector3();
  const from = new THREE.Vector3(), to = new THREE.Vector3(), swing = new THREE.Quaternion();
  const aim = (bone: THREE.Object3D, end: THREE.Object3D, goal: THREE.Vector3) => {
    const parent = bone.parent!;
    parent.worldToLocal(end.getWorldPosition(from)).sub(bone.position).normalize();
    parent.worldToLocal(to.copy(goal)).sub(bone.position).normalize();
    bone.quaternion.premultiply(swing.setFromUnitVectors(from, to));
  };
  return (target: THREE.Vector3) => {
    shoulder.quaternion.copy(upper);
    elbow.quaternion.copy(lower);
    shoulder.getWorldPosition(start);
    elbow.getWorldPosition(joint);
    const a = start.distanceTo(joint), b = joint.distanceTo(grip.getWorldPosition(from));
    ray.subVectors(target, start);
    const d = THREE.MathUtils.clamp(ray.length(), Math.abs(a - b) + 0.001, a + b);
    ray.normalize();
    // Project the elbow onto the line of reach, then bend toward the pole.
    const along = (a * a + d * d - b * b) / (2 * d);
    joint.copy(pole).addScaledVector(ray, -pole.dot(ray)).setLength(Math.sqrt(Math.max(0, a * a - along * along)));
    joint.add(start).addScaledVector(ray, along);
    aim(shoulder, elbow, joint);
    aim(elbow, grip, target);
  };
}
