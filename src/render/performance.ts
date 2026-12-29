import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';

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

/** Both hands follow the grip through the exchange. The recipient can be much shorter. */
export function handOver(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, from: Actor, you: Actor,
  item: THREE.Group, x: number, z: number, motion?: 'ring' | 'weigh') {
  const { smoothstep } = THREE.MathUtils;
  const short = Math.max(0, 1 - you.look.scale);
  const left = you.takeMark(x - 0.69 + short * 0.53, z + 0.69 - short * 0.53, 1.81, {});
  const right = from.takeMark(x + 0.69, z - 0.69, -0.26, {});
  at.set(x, 1.2, z);
  const front = new THREE.Vector3(0.8, -1, 0.8);
  const give = reachWith(from, 'l', front), take = reachWith(you, 'r', front);
  const withdraw = new THREE.Vector3(1, -0.57, -1), approach = new THREE.Vector3(-1, -0.67, 1);
  const handle = new THREE.Vector3();
  const giver = from.grip('off')!, receiver = you.grip('main')!;
  set.add(item);
  let t = 0;
  return closeUp(cast, [you, from], {
    framing: frame(4.14, 3.76), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const pass = smoothstep(t, 0, 0.66);
      const wave = motion !== 'ring' ? 0 : Math.sin(14 * (t - 0.67)) * smoothstep(t, 0.67, 0.85) * (1 - smoothstep(t, 0.85, 1.39));
      const slide = 0.35 - 0.67 * pass + 0.088 * wave;
      const weight = motion === 'weigh' ? 0.32 * smoothstep(t, 0.54, 0.98) : 0;
      item.position.set(x + 0.33 + slide, 1.32 - short * pass + wave * 0.09 - weight, z + 0.33 - slide);
      item.rotation.set(0, Math.PI / 4, 0.52 * wave);
      give(handle.copy(item.position).addScaledVector(withdraw, 0.62 * smoothstep(pass, 0.5, 1)));
      take(handle.copy(item.position).addScaledVector(approach, 0.63 * (1 - smoothstep(pass, 0, 0.5))));
      giver.getWorldPosition(item.position);
      item.position.lerp(receiver.getWorldPosition(handle), smoothstep(pass, 0.4, 0.6));
    },
    dispose() { left(); right(); item.removeFromParent(); release(item); },
  });
}
