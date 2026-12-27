import * as THREE from 'three';

type Point = [number, number, number];
export type Pose = Record<string, THREE.Quaternion>;
export const turn = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
export const axes = (x: THREE.Vector3, y: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)),
);

/** Solve each key pose once using the kit's shoulder, elbow and hand lengths.
 * Both fists have a mark to hit on the same weapon. The elbow bends toward
 * the pole, not through the torso when the draw hand reaches the cheek. */
export function arm(pose: Pose, side: 'l' | 'r', yaw: number, grip: Point, pole: Point, mount: THREE.Quaternion, shoulderX = 0.212) {
  const sign = side === 'l' ? 1 : -1, chest = turn(0, yaw, 0);
  const shoulder = new THREE.Vector3(sign * shoulderX, 1.107, 0).applyQuaternion(chest);
  const hand = axes(new THREE.Vector3(0, sign, 0), new THREE.Vector3(0, 0, 1));
  const reach = new THREE.Vector3(...grip).sub(shoulder).sub(new THREE.Vector3(0, 0.096, -0.058).applyQuaternion(hand));
  const upper = 0.242, lower = 0.334;
  const length = Math.min(reach.length(), upper + lower - 0.001);
  const along = (upper ** 2 - lower ** 2 + length ** 2) / (2 * length);
  const direction = reach.normalize();
  const bend = new THREE.Vector3(...pole).projectOnPlane(direction).normalize();
  const elbow = bend.multiplyScalar(Math.sqrt(Math.max(0, upper ** 2 - along ** 2))).addScaledVector(direction, along);
  const forearm = direction.multiplyScalar(length).sub(elbow).normalize();
  elbow.normalize();
  const hinge = forearm.clone().projectOnPlane(elbow).normalize().multiplyScalar(sign);
  const shoulderTurn = axes(hinge, elbow);
  const flex = turn(0, 0, -sign * elbow.angleTo(forearm));
  pose['upperarm' + side] = chest.invert().multiply(shoulderTurn);
  pose['lowerarm' + side] = flex;
  pose['wrist' + side] = new THREE.Quaternion();
  pose['hand' + side] = shoulderTurn.multiply(flex).invert().multiply(hand);
  pose['handslot' + side] = hand.invert().multiply(mount);
}

export function stance(yaw: number): Pose {
  return { hips: turn(0, yaw * 0.28, 0), spine: turn(0, yaw * 0.72, 0), head: turn(0.085, -yaw - 0.07, -0.08) };
}

/** A full-body action shares its timing across every joint and the step. */
export function stepClip(name: string, times: number[], frames: Pose[], hips: number[]) {
  const tracks: THREE.KeyframeTrack[] = Object.keys(frames[0]!).map(joint => new THREE.QuaternionKeyframeTrack(
    joint + '.quaternion', times, frames.flatMap(pose => pose[joint]!.toArray()),
  ));
  tracks.push(new THREE.VectorKeyframeTrack('hips.position', times, hips.flatMap(y => [0, y, 0])));
  return new THREE.AnimationClip(name, times.at(-1)!, tracks);
}
