import * as THREE from 'three';
import { release } from './assets';
import { swatch } from './wardrobe';

const Y = new THREE.Vector3(0, 1, 0);
export const RELEASE_AT = 0.34;

type Point = [number, number, number];
type Pose = Record<string, THREE.Quaternion>;
const turn = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const axes = (x: THREE.Vector3, y: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)),
);

/** Solve each key pose once using the kit's shoulder, elbow and hand lengths.
 * Both fists have a mark to hit on the same weapon. The elbow bends toward
 * the pole, not through the torso when the draw hand reaches the cheek. */
function arm(pose: Pose, side: 'l' | 'r', yaw: number, grip: Point, pole: Point, mount: THREE.Quaternion, shoulderX = 0.212) {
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

function stance(yaw: number): Pose {
  return { hips: turn(0, yaw * 0.28, 0), spine: turn(0, yaw * 0.72, 0), head: turn(0.085, -yaw - 0.07, -0.08) };
}

function bow(draw: number, release = 0) {
  const yaw = -1.04 - 0.42 * draw;
  const pose = stance(yaw), height = 0.92 + 0.22 * draw, forward = 0.705 + 0.166 * draw;
  const stave = axes(new THREE.Vector3(-0.073, 0.997, 0).normalize(), new THREE.Vector3(0, 0, 1));
  arm(pose, 'l', yaw, [-0.299, height, forward], [1, -1, 0], stave, 0.287);
  arm(pose, 'r', yaw, [-0.456 - 0.087 * release, height + 0.088, forward - 0.38 - draw * 0.426 - 0.071 * release], [-0.85, -0.21, -1], stave);
  return pose;
}

function stock(lift: number, kick = 0) {
  const yaw = -0.54, pose = stance(yaw);
  const y = 0.81 + lift * 0.24, z = 0.23 - kick * 0.08;
  arm(pose, 'r', yaw, [-0.33, y, z], [-1, -1, 0], turn(-0.075 * kick, 0, 0));
  arm(pose, 'l', yaw, [-0.202, y + 0.046, z + 0.34], [1, -1, 0], new THREE.Quaternion());
  return pose;
}

function shoot(name: string, poses: Pose[]) {
  const times = [0.1, 0.25, RELEASE_AT, 0.405, 0.54, 0.69];
  const tracks: THREE.KeyframeTrack[] = Object.keys(poses[0]!).map(bone =>
    new THREE.QuaternionKeyframeTrack(bone + '.quaternion', times, poses.flatMap(p => p[bone]!.toArray())));
  if (name === 'Loose') {
    tracks.push(new THREE.VectorKeyframeTrack('upperarml.position', [0], [0.287, 0.134, 0]));
    tracks.push(new THREE.VectorKeyframeTrack('head.position', [0.12, 0.34, 0.58], [-0.059, 0.269, -0.08, -0.132, 0.269, -0.102, -0.05, 0.269, -0.06]));
  }
  return new THREE.AnimationClip(name, 0.69, tracks);
}

export const loose = shoot('Loose', [bow(0), bow(0.84), bow(1), bow(1, 1), bow(0.86, 1), bow(0.42, 0.7)]);
export const discharge = shoot('Discharge', [stock(0), stock(1), stock(1), stock(1, 1), stock(0.74), stock(0.18)]);

/** Shaft, broadhead, binding and two flights. Local Y points at the target. */
export function arrow(bolt: boolean) {
  const { panel, round, finish } = swatch(bolt ? 'quarrel' : 'arrow');
  const length = bolt ? 0.81 : 1.32;
  round('#936333', 0.036, 0.036, length, 0, 0, 0);
  round('#ede8dc', 0, 0.115, 0.29, 0, length / 2 + 0.1, 0);
  round('#ffbe54', 0.053, 0.053, 0.09, 0, length / 2 - 0.076, 0);
  for (const s of [-1, 1]) panel(bolt ? '#d67040' : '#ffe8ba', 0.083, 0.26, 0.056, s * 0.069, -length / 2 + 0.116, 0, s * 0.31);
  const shaft = finish();
  shaft.children.forEach(c => { c.castShadow = false; });
  return shaft;
}

export function loadBolt(weapon: THREE.Object3D) {
  const held = weapon.getObjectByName('quarrel');
  if (held) return held;
  const bolt = arrow(true);
  bolt.rotation.x = Math.PI / 2;
  bolt.position.set(0, 0.207, 0.731);
  weapon.add(bolt);
  return bolt;
}

/** A single shaft from the draw hand to impact. Track both string halves
 * in the local space of the bow, even when its owner is turning or small. */
export function nock(weapon: THREE.Object3D, right: THREE.Object3D, shaft: THREE.Object3D) {
  const cord = weapon.getObjectByName('bowstring'), wood = weapon.getObjectByName('stave');
  if (!cord || !wood) return;
  const string = new THREE.Group();
  string.name = 'nock';
  const halves = [-1, 1].map(side => {
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 5), new THREE.MeshBasicMaterial({ color: '#fff1c9' }));
    string.add(line);
    return { side, line };
  });
  const end = new THREE.Vector3(), rest = new THREE.Vector3(0.1, -0.38, -0.16);
  string.add(shaft);
  weapon.add(string);
  const draw = (t: number) => {
    string.visible = t >= 0.095;
    cord.visible = !string.visible;
    if (!string.visible) return;
    const point = weapon.worldToLocal(right.getWorldPosition(string.position));
    point.lerp(rest, 1 - THREE.MathUtils.smoothstep(t, 0.095, 0.15));
    const strain = THREE.MathUtils.clamp((-point.y - 0.38) / 0.426, 0, 1);
    wood.scale.set(1 - 0.102 * strain, 1 + 0.21 * strain, 1);
    for (const { side, line } of halves) {
      end.set(side * 0.85 * wood.scale.x, -0.38 * wood.scale.y, 0).sub(point);
      line.position.copy(end).multiplyScalar(0.5);
      line.scale.y = end.length();
      line.quaternion.setFromUnitVectors(Y, end.normalize());
    }
    end.set(0.1, 0, -0.16).sub(point).normalize();
    shaft.quaternion.setFromUnitVectors(Y, end);
    shaft.position.copy(end).multiplyScalar(0.66);
  };
  draw(0);
  const unhook = () => {
    cord.visible = true;
    wood.scale.setScalar(1);
    shaft.removeFromParent();
    string.removeFromParent();
    release(string);
  };
  return { draw, release: unhook };
}
