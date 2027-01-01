import * as THREE from 'three';
import { arm, stance, turn } from './arms';
import type { Maneuver } from '../rules/encounter';

type Turn = [x: number, y?: number, z?: number];

/** Each motion has a gather, contact and release. The weapon arm swings
 * out of the way so a successful hold never looks like a stab. */
function motion(name: string, joints: Record<string, [Turn, Turn, Turn]>) {
  return new THREE.AnimationClip(name, 0.49, Object.entries(joints).map(([joint, frames]) =>
    new THREE.QuaternionKeyframeTrack(joint + '.quaternion', [0.08, 0.26, 0.49],
      frames.flatMap(a => new THREE.Quaternion().setFromEuler(new THREE.Euler(...a)).toArray()))));
}

const wide: [Turn, Turn, Turn] = [[2.64, 0, 0.66], [2.85, -0.3, 1.06], [2.76, 0, 0.45]];
export const retch = motion('Retch', {
  spine: [[-0.04], [0.74, -0.08], [0.19]],
  head: [[0.12], [0.42, 0.08], [0.13]],
  upperarmr: [[2.76, 0, 0.38], [2.34, 0, 0.62], [2.75, 0, 0.44]],
  upperarml: [[2.76, 0, -0.38], [2.34, 0, -0.62], [2.75, 0, -0.44]],
});

export const brace = motion('Brace', {
  spine: [[0.1], [-0.12, 0.31], [0.08]],
  head: [[0.05], [0.19, -0.26], [0.08]],
  upperarmr: [[2.61, 0.1, 0.31], [2.87, -0.09, 0.85], [2.79, 0.13, 0.33]],
  lowerarmr: [[0.17, 0, -0.45], [-0.28, 0, -1.12], [0.13, 0, -0.61]],
  upperarml: [[2.59, 0, -0.37], [2.1, 0, -0.59], [2.69, 0, -0.43]],
  lowerarml: [[0.1, 0, 0.17], [0.13, 0, 0.91], [0.05, 0, 0.39]],
});

// Reach with one knee and tuck the other foot behind the coat.
export const hurdle = motion('Hurdle', {
  spine: [[0.35], [0.48, -0.22], [0.24]],
  head: [[-0.12], [-0.24, 0.22], [-0.07]],
  upperarmr: [[3.01, 0, 0.47], [2.76, -0.45, 1.19], [2.47, 0, 0.55]],
  upperarml: [[2.45, 0, -0.48], [1.83, 0.1, -1.08], [2.97, 0, -0.65]],
  upperlegl: [[2.46], [1.53, 0.16, -0.27], [2.88]],
  lowerlegl: [[1.09], [1.26], [0.49]],
  upperlegr: [[2.84], [3.34, -0.16, 0.31], [2.56]],
  lowerlegr: [[0.53], [1.94], [0.95]],
  footl: [[-0.95], [-0.61], [-0.98]],
  footr: [[-1.05], [-0.48], [-0.96]],
});

export const shieldDrive = motion('Bash', {
  spine: [[-0.11], [0.18, -0.78], [0.04]],
  head: [[0.15], [-0.16, 0.68], [0]],
  upperarmr: wide,
  upperarml: [[-2.65, 0.03, -1.26], [-2.04, 0.03, -1.35], [-2.71, 0, -1.21]],
  lowerarml: [[0, 0, -1.83], [0, 0, -1.67], [0, 0, -1.75]],
  handl: [[-1.02, -1.28, -0.92], [-1.02, -1.28, -0.92], [-1.02, -1.28, -0.92]],
});

export const maneuvers: Record<Maneuver, THREE.AnimationClip> = {
  shove: motion('Drive', {
    spine: [[-0.12, 0.32], [0.25, -0.44], [0.11, -0.2]],
    head: [[0.16, -0.24], [-0.19, 0.36], [-0.08, 0.14]],
    upperarmr: wide,
    upperarml: [[2.48, 0.13, -0.63], [1.57, 0.16, -0.25], [2.23, 0, -0.47]],
    lowerarml: [[-0.17, 0, 1.6], [0.02, 0, 0.12], [-0.13, 0, 0.62]],
  }),
  grapple: motion('Hook', {
    spine: [[0.04, 0.17], [0.2, -0.32], [-0.1, 0.2]],
    head: [[0.19], [-0.16, 0.25], [0.16, -0.2]],
    upperarmr: wide,
    upperarml: [[1.55, 0.17, -1.39], [1.5, 0.04, -0.15], [1.85, 0.08, -0.24]],
    lowerarml: [[0.28, 0, 0.5], [0.07, 0, 0.49], [0.27, 0, 1.25]],
  }),
  trip: motion('Sweep', {
    spine: [[0.22, 0.32], [-0.22, -0.34], [0.08]],
    head: [[0.12], [0.47, 0.23], [0.19]],
    upperarmr: wide,
    upperarml: [[2.28, 0.16, -0.79], [2.16, 0, -1.31], [2.39, 0, -0.64]],
    upperlegl: [[2.53, -0.32, 0.47], [2.14, 0.15, -0.08], [2.91, 0.33, -0.12]],
    lowerlegl: [[0.98], [0.08], [0.35]],
  }),
};

/** Reflect the right-handed throw in the rig's sagittal plane. Swapping
 * bones alone leaves the hips and the hand slot twisting the wrong way. */
export function leftThrow(right: THREE.AnimationClip) {
  const left = right.clone();
  left.name = 'Throw_Left';
  const names = new Set(right.tracks.map(t => t.name));
  for (const track of left.tracks) {
    const other = track.name.replace(/[lr](?=\.)/, side => side === 'l' ? 'r' : 'l');
    if (names.has(other)) track.name = other;
    const v = track.values;
    if (track.name.endsWith('.position')) for (let i = 0; i < v.length; i += 3) v[i] = -v[i]!;
    if (track.name.endsWith('.quaternion')) for (let i = 0; i < v.length; i += 4) {
      v[i + 1] = -v[i + 1]!;
      v[i + 2] = -v[i + 2]!;
    }
  }
  return left;
}

/** Raise a cup toward the companion. The grip stays vertical throughout. */
export const toast = (() => {
  const times = [0.06, 0.19, 0.27, 0.36, 0.45];
  const poses = [0, 0.79, 1, 0.92, 0.04].map(lift => {
    const yaw = 0.23 * lift, pose = stance(yaw);
    arm(pose, 'r', yaw, [-0.46, 0.79 + lift * 0.51, 0.29 + lift * 0.32], [-1, -1, 0], turn(0, 0, 0));
    arm(pose, 'l', yaw, [0.49, 0.85, 0.32], [1, -1, 0], turn(-0.16, 0.4, 0));
    return pose;
  });
  return new THREE.AnimationClip('Toast', 0.45, Object.keys(poses[0]!).map(bone =>
    new THREE.QuaternionKeyframeTrack(bone + '.quaternion', times, poses.flatMap(p => p[bone]!.toArray()))));
})();

/** Pull forward twice on the braced elbow, stopping before the knees come under the hips. */
export function crawl(rise: THREE.AnimationClip) {
  const clip = rise.clone();
  clip.name = 'Crawl';
  clip.duration = 0.56;
  for (const track of clip.tracks) {
    const sample = track.InterpolantFactoryMethodLinear();
    const values = [0, 0.21, 0.055, 0.24, 0].flatMap(t => Array.from(sample.evaluate(t * rise.duration) as Float32Array));
    track.times = new Float32Array([0, 0.13, 0.27, 0.41, clip.duration]);
    track.values = new Float32Array(values);
  }
  return clip;
}

const ducked = new WeakMap<THREE.AnimationClip, THREE.AnimationClip>();

/** Sit back on bent knees, keeping the weapon grip and the raised shield
 * from the underlying idle animation. Shared clips must stay untouched. */
export function duck(idle: THREE.AnimationClip) {
  const known = ducked.get(idle);
  if (known) return known;
  const clip = idle.clone();
  clip.name = 'Cover_' + idle.name;
  const pose: Record<string, THREE.Quaternion> = {
    hips: turn(0, 0, 0), spine: turn(0.37, 0, 0), head: turn(-0.11, 0, 0),
    upperlegl: turn(1.97, 0.08, -0.24), upperlegr: turn(2.14, -0.08, 0.24),
    lowerlegl: turn(2.06, 0, 0), lowerlegr: turn(2.04, 0, 0),
    footl: turn(-1.94, 0, 0), footr: turn(-2.09, 0, 0),
  };
  for (const track of clip.tracks) {
    if (track.name === 'hips.position') {
      for (let i = 1; i < track.values.length; i += 3) track.values[i] = track.values[i]! - 0.158;
    } else if (track.name.endsWith('.quaternion')) {
      const q = pose[track.name.split('.')[0]!];
      if (q) for (let i = 0; i < track.values.length; i += 4) q.toArray(track.values, i);
    }
  }
  ducked.set(idle, clip);
  return clip;
}
