import * as THREE from 'three';
import { arm, type Pose, stance, turn } from './arms';
import { swatch } from './wardrobe';

const brass = '#d69c54', copper = '#8f502c', black = '#242132', iron = '#48465a', edge = '#908599';
const leather = '#582b2c', red = '#a83237';

/** The two tines curve back in to strike together when the skull lowers. */
export function warCrown() {
  const { panel, round, oval, finish } = swatch('war-crown');
  const cap = '#304f56', band = '#21313a';
  // A shallow dome leaves the eye sockets below the brow band exposed.
  oval(cap, 0.589, 0.326, 0.591, 0, 0.734, -0.047);
  round(band, 0.596, 0.607, 0.116, 0, 0.587, -0.021);
  for (const y of [0.531, 0.65]) round(brass, 0.615, 0.615, 0.023, 0, y, -0.021);
  round(copper, 0.17, 0.279, 0.09, 0, 1.013, -0.045);
  round(brass, 0.06, 0.137, 0.15, 0, 1.13, -0.045);
  panel(brass, 0.21, 0.21, 0.061, 0, 0.639, 0.592, Math.PI / 4);
  panel(red, 0.14, 0.14, 0.067, 0, 0.639, 0.601, Math.PI / 4);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * (i + 0.5) / 6;
    oval(brass, 0.03, 0.03, 0.03, Math.sin(a) * 0.604, 0.589, Math.cos(a) * 0.604 - 0.021);
  }
  for (const side of [-1, 1]) {
    panel(band, 0.109, 0.48, 0.35, side * 0.502, 0.337, 0.046, -side * 0.153);
    panel(brass, 0.118, 0.055, 0.364, side * 0.47, 0.145, 0.046, -side * 0.153);
    const segment = (color: string, radius: number, end: number, start: THREE.Vector3, stop: THREE.Vector3) => {
      const v = stop.clone().sub(start), mid = start.clone().lerp(stop, 0.5);
      const piece = round(color, end, radius, v.length() + 0.018, mid.x, mid.y, mid.z);
      piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    };
    const p = (x: number, y: number, z: number) => new THREE.Vector3(side * x, y, z);
    const base = p(0.395, 0.72, 0.111), socket = p(0.604, 0.819, 0.14);
    const bend = p(0.756, 1.052, 0.208), end = p(0.653, 1.253, 0.305);
    segment(copper, 0.232, 0.207, base, socket);
    segment(brass, 0.215, 0.214, base.clone().lerp(socket, 0.74), socket);
    segment('#c89c6c', 0.177, 0.136, socket, bend);
    oval('#edd1a0', 0.143, 0.143, 0.143, bend.x, bend.y, bend.z);
    segment('#edd1a0', 0.144, 0.093, bend, end);
    segment(red, 0.163, 0.147, bend.clone().lerp(end, 0.12), bend.clone().lerp(end, 0.4));
    oval('#fff3ce', 0.101, 0.101, 0.101, end.x, end.y, end.z);
    segment('#fff3ce', 0.101, 0.002, end, p(0.298, 1.334, 0.433));
  }
  const helm = finish();
  const point = new THREE.Object3D();
  point.name = 'horn-tip';
  point.position.set(0.298, 1.334, 0.433);
  helm.add(point);
  return helm;
}

/** The prisoner has torn the chain apart. The cuffs stay on both wrists. */
export function shackles(bones: ReadonlyMap<string, THREE.Object3D>) {
  const collar = swatch('iron-yoke');
  collar.round(black, 0.38, 0.46, 0.155, 0, 0.127, 0);
  collar.round(copper, 0.46, 0.475, 0.034, 0, 0.063, 0);
  for (const side of [-1, 1]) {
    collar.panel(leather, 0.146, 0.625, 0.112, 0.208 * side, -0.12, 0.235, -side * 0.259);
    collar.panel(brass, 0.162, 0.053, 0.123, 0.207 * side, -0.115, 0.235, -side * 0.259);
    collar.oval(iron, 0.258, 0.187, 0.321, side * 0.362, 0.193, 0);
    for (const z of [-0.15, 0, 0.15]) collar.round(edge, 0.012, 0.071, 0.134, side * 0.39, 0.383, z);
    const cuff = swatch('broken-irons');
    cuff.round(leather, 0.171, 0.177, 0.28, 0, 0.138, 0);
    cuff.round(iron, 0.198, 0.198, 0.174, 0, 0.164, 0);
    for (const y of [0.071, 0.239]) cuff.round(edge, 0.207, 0.207, 0.039, 0, y, 0);
    for (let i = 0; i < 6; i++) cuff.oval(brass, 0.038, 0.038, 0.038, 0.19 * Math.cos(i * Math.PI / 3), 0.158, 0.19 * Math.sin(i * Math.PI / 3));
    const arm = side < 0 ? 'r' : 'l';
    bones.get('lowerarm' + arm)?.add(cuff.finish());
    const fist = swatch('bound-fist');
    fist.oval('#82926b', 0.173, 0.19, 0.169, 0, 0.018, 0);
    for (let i = -1; i <= 1; i++) {
      fist.oval('#97a576', 0.073, 0.092, 0.126, i * 0.104, 0.139, 0.018);
      fist.panel(leather, 0.095, 0.079, 0.276, i * 0.101, 0.108, 0.011);
    }
    const glove = fist.finish();
    if (side < 0) {
      const point = new THREE.Object3D();
      point.name = 'knuckle';
      point.position.set(0, 0.225, 0.015);
      glove.add(point);
    }
    bones.get('handslot' + arm)?.add(glove);
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.031 * i, y = 0.067 - 0.147 * i;
    collar.cord(i === 0 ? brass : edge, 0.031, [
      [x + 0.046, y + 0.076, 0.387], [x - 0.052, y + 0.076, 0.387],
      [x - 0.041, y - 0.096, 0.376], [x + 0.065, y - 0.074, 0.37],
      [x + 0.046, y + (i === 2 ? -0.012 : 0.076), 0.387],
    ]);
  }
  bones.get('chest')?.add(collar.finish());
}

/** Shoulder turn, planted front leg, then recoil. The attacking side
 * stays in the same local frame as the hand and helmet attachments. */
function drive(horns: boolean, wind: number, weight: number, step: number): Pose {
  const yaw = horns ? 0.13 * wind : -0.77 * wind + 0.62 * weight;
  const pose = stance(yaw);
  const lean = horns ? 0.89 * weight - 0.23 * wind : 0.48 * weight - 0.15 * wind;
  pose.spine!.multiply(turn(lean, 0, 0));
  pose.head = turn(horns ? 0.68 * weight - 0.14 * wind : -0.46 * weight, -yaw, -0.084 * wind);
  pose.upperlegl = turn(3.01 - 0.71 * step, 0, -0.12);
  pose.lowerlegl = turn(0.24 + 0.86 * step, 0, 0);
  pose.footl = turn(-0.97 - 0.15 * step, 0, 0);
  pose.upperlegr = turn(3.08 + 0.54 * step, 0, 0.12);
  pose.lowerlegr = turn(0.22 + 0.23 * wind, 0, 0);
  pose.footr = turn(-1.04, 0, 0);
  if (horns) {
    // Take the polearm out to the side and trail the blade behind the charge.
    arm(pose, 'r', yaw, [-0.58, 0.76, 0.27 - weight * 0.54], [-1, 0, -1], turn(-0.51 - 1.31 * weight, 0, 0.34));
    arm(pose, 'l', yaw, [0.55, 0.82, 0.36 - weight * 0.63], [1, 0, -1], turn(0, 0, 0));
  } else {
    arm(pose, 'r', yaw, [-0.42 + 0.43 * weight, 0.95 + 0.29 * wind + 0.093 * weight, 0.33 + 0.44 * weight - 0.49 * wind],
      [-1, -0.51, -1], turn(Math.PI / 2, 0, 0));
    arm(pose, 'l', yaw, [0.49, 0.85, 0.37 + 0.22 * wind - 0.76 * weight], [1, -0.72, -1], turn(0.83, 0, 0.51));
  }
  return pose;
}

export const DRIVE_HIT = 0.39;
function charge(horns: boolean) {
  const times = [0.05, 0.186, 0.295, DRIVE_HIT, 0.479, 0.721, 0.83];
  const frames = [
    drive(horns, 0.28, 0, 0), drive(horns, 1, 0, 0.24), drive(horns, 0.43, 0.48, 0.89),
    drive(horns, 0, 1, 1), drive(horns, 0, 0.91, 0.89), drive(horns, 0.07, 0.1, 0.27), drive(horns, 0, 0, 0),
  ];
  const tracks: THREE.KeyframeTrack[] = Object.keys(frames[0]!).map(joint => new THREE.QuaternionKeyframeTrack(
    joint + '.quaternion', times, frames.flatMap(pose => pose[joint]!.toArray()),
  ));
  tracks.push(new THREE.VectorKeyframeTrack('hips.position', times,
    [0.406, 0.338, 0.392, 0.327, 0.326, 0.379, 0.406].flatMap(y => [0, y, 0])));
  return new THREE.AnimationClip(horns ? 'Gore' : 'Haymaker', 0.83, tracks);
}

export const gore = charge(true), haymaker = charge(false);
