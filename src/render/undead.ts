import * as THREE from 'three';
import { arm, type Pose, stance, turn } from './arms';
import { swatch } from './wardrobe';

const flax = '#dfc99a', shadow = '#947350', hem = '#fbecc0', wax = '#982c32', gold = '#ecae42';

/** Only one fare for the crossing remains. The other eye has come unbound. */
export function burialCloth(bones: ReadonlyMap<string, THREE.Object3D>) {
  const face = swatch('ferry-coin');
  const binding = face.round(flax, 0.566, 0.571, 0.124, 0, 0.592, -0.02);
  binding.rotation.z = -0.29;
  const edge = face.round(shadow, 0.573, 0.572, 0.025, 0, 0.657, -0.02);
  edge.rotation.z = binding.rotation.z;
  for (const [color, radius, z] of [[shadow, 0.155, 0.491], [gold, 0.131, 0.526], ['#ac6625', 0.107, 0.546]] as const) {
    const coin = face.round(color, radius, radius, 0.039, 0.228, 0.407, z);
    coin.rotation.set(Math.PI / 2, 0, -0.27);
  }
  face.panel(hem, 0.11, 0.11, 0.04, 0.234, 0.411, 0.566, Math.PI / 4);
  face.panel(shadow, 0.057, 0.057, 0.04, 0.234, 0.411, 0.576, Math.PI / 4);
  for (const side of [-1, 1]) {
    face.panel(flax, 0.148, 0.37, 0.068, -0.42 + side * 0.068, 0.467, -0.418, side * 0.42);
  }
  bones.get('head')?.add(face.finish());

  const cloth = swatch('burial-cloth');
  for (let i = 0; i < 4; i++) {
    const y = -0.251 + 0.126 * i, tilt = i % 2 ? -0.183 : 0.16;
    cloth.round(i % 2 ? flax : '#beab85', 0.432, 0.444, 0.199, 0, y, 0).rotation.z = tilt;
    cloth.round(hem, 0.447, 0.442, 0.034, 0, y - 0.067, 0).rotation.z = tilt;
  }
  for (const side of [-1, 1]) {
    cloth.panel(flax, 0.236, 0.154, 0.66, side * 0.289, 0.212, 0, -side * 0.17);
    cloth.panel(hem, 0.241, 0.051, 0.678, side * 0.297, 0.241, 0, -side * 0.17);
    cloth.panel(wax, 0.047, 0.67, 0.041, side * 0.099, -0.086, 0.451, -side * 0.41);
  }
  cloth.oval(wax, 0.145, 0.128, 0.061, 0, 0.022, 0.46);
  cloth.panel(gold, 0.095, 0.095, 0.028, 0, 0.022, 0.519, Math.PI / 4);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.139;
    const length = [0.378, 0.55, 0.7, 0.43, 0.58][i]!;
    const rag = cloth.panel(i % 2 ? flax : '#bba479', 0.161, length, 0.044, x, 0.09 - length / 2, -0.438 + x * x * 0.93, x * 0.46);
    rag.rotation.x = 0.17;
  }
  bones.get('chest')?.add(cloth.finish());
}

/** The torn green mantle and hooked ivory fingers show up even in silhouette. */
export function stalker(bones: ReadonlyMap<string, THREE.Object3D>) {
  const jaws = swatch('stalker-fangs');
  jaws.oval('#391b27', 0.213, 0.076, 0.089, 0, 0.173, 0.445);
  for (const side of [-1, 1]) {
    jaws.round(hem, 0.049, 0.002, 0.163, side * 0.139, 0.137, 0.504).rotation.z = -side * 0.19;
    jaws.round(flax, 0.033, 0.002, 0.078, side * 0.065, 0.197, 0.523);
    jaws.panel('#554652', 0.093, 0.028, 0.061, side * 0.238, 0.274, 0.45, side * 0.33);
  }
  bones.get('head')?.add(jaws.finish());
  const mantle = swatch('stalker-mantle');
  const dark = '#162930', green = '#337165', edge = '#83b396';
  mantle.round(dark, 0.482, 0.437, 0.191, 0, 0.078, 0);
  mantle.round(green, 0.447, 0.506, 0.127, 0, 0.185, 0).rotation.z = 0.11;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6, x = Math.sin(angle), z = Math.cos(angle);
    const length = 0.23 - z * 0.144 + (i % 2 ? 0.18 : 0);
    const rag = mantle.round(i % 2 ? green : dark, 0.154, 0.002, length, x * 0.443, 0.162 - length / 2, z * 0.443);
    rag.rotation.set(-z * 0.36, 0, x * 0.36);
  }
  for (const side of [-1, 1]) {
    mantle.panel(edge, 0.17, 0.052, 0.058, side * 0.067, 0.1, 0.514, side * 0.51);
    mantle.round(hem, 0.053, 0.001, 0.2, side * 0.124, -0.023, 0.52).rotation.z = -side * 0.2;
  }
  bones.get('chest')?.add(mantle.finish());

  for (const hand of ['l', 'r']) {
    const claw = swatch('talons');
    claw.oval(dark, 0.142, 0.149, 0.142, 0, 0.007, 0);
    claw.round(green, 0.153, 0.15, 0.064, 0, -0.057, 0);
    for (let i = -1; i <= 1; i++) {
      const x = 0.096 * i, y = 0.165 - Math.abs(i) * 0.033;
      claw.round(flax, 0.043, 0.057, 0.165, x, y, -0.055).rotation.x = -0.23;
      claw.round(hem, 0.001, 0.049, 0.137, x, y + 0.123, -0.04).rotation.x = 0.79;
    }
    bones.get('handslot' + hand)?.add(claw.finish());
  }
}

type Gait = 'shroud' | 'rush-hour' | 'stalker';
const motions = new WeakMap<THREE.AnimationClip, Map<Gait, THREE.AnimationClip>>();

/** Keep the original footfalls and hip travel. The dead reach with one
 * hand even at rest, while the stalker holds both claws wide. */
export function lurk(base: THREE.AnimationClip, gait: Gait) {
  let variants = motions.get(base);
  if (!variants) { variants = new Map(); motions.set(base, variants); }
  const cached = variants.get(gait);
  if (cached) return cached;
  const stalking = gait === 'stalker', shambling = gait === 'shroud';
  const frame = (t: number): Pose => {
    const yaw = -0.19 + 0.061 * t;
    const pose = stance(yaw);
    delete pose.hips;
    pose.spine!.multiply(turn((stalking ? 0.36 : 0.23) + 0.041 * t, 0, 0));
    pose.head = turn(stalking ? -0.39 : -0.181, -yaw, (shambling ? -0.29 : 0.117) + 0.053 * t);
    arm(pose, 'l', yaw, [stalking ? 0.53 : 0.32, 1.25 + 0.084 * t, stalking ? 0.49 : 0.68],
      [1, -0.69, -1], turn(1.35 + 0.19 * t, -0.34, stalking ? 0.27 : 0));
    arm(pose, 'r', yaw, [stalking ? -0.72 : -0.47, (shambling ? 0.8 : 1.07) - 0.063 * t, stalking ? 0.26 : 0.43],
      [-1, -0.47, -1], turn(1.23, 0.49, 0));
    return pose;
  };
  const poses = [0, 1, 0, -1, 0].map(frame), times = poses.map((_, i) => i * base.duration / 4);
  const joints = Object.keys(poses[0]!);
  const tracks = base.tracks.filter(track => !joints.some(name => track.name === name + '.quaternion'));
  for (const joint of joints) tracks.push(new THREE.QuaternionKeyframeTrack(joint + '.quaternion', times,
    poses.flatMap(p => p[joint]!.toArray())));
  const clip = new THREE.AnimationClip(gait + '-' + base.name, base.duration, tracks);
  variants.set(gait, clip);
  return clip;
}
