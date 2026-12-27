import type { Attack } from '../rules/creature';
import type { Look } from '../rules/look';
import { DRIVE_HIT, gore, haymaker } from './giants';
import { arm, type Pose, stance, stepClip, turn } from './arms';

type Blow = 'Bite' | 'Rake' | 'Punch' | 'Jab';

/** The stalker sweeps in from high on its left. A sword or club stays
 * behind the right hip while the free hand attacks. */
function poseFor(blow: Blow, wind: number, reach: number, follow: number): Pose {
  const bite = blow === 'Bite', rake = blow === 'Rake', left = blow !== 'Punch';
  const side = left ? 1 : -1;
  const yaw = bite ? -0.12 * wind : side * (0.57 * wind - 0.6 * reach - 0.42 * follow);
  const pose = stance(yaw);
  pose.spine!.multiply(turn((bite ? 0.65 : 0.23) * reach - 0.16 * wind, 0, 0));
  pose.head = turn(bite ? -0.32 * reach - 0.32 * wind : -0.24 * reach, -yaw, bite ? -0.35 * reach : 0.1 * wind);
  pose.upperlegl = turn(3.03 - 0.73 * reach, 0, -0.13);
  pose.lowerlegl = turn(0.24 + 0.82 * reach, 0, 0);
  pose.footl = turn(-0.97 - 0.12 * reach, 0, 0);
  pose.upperlegr = turn(3.08 + 0.59 * reach, 0, 0.12);
  pose.lowerlegr = turn(0.19 + 0.45 * wind, 0, 0);
  pose.footr = turn(-1.04, 0, 0);
  for (const sign of [-1, 1]) {
    const hand = sign > 0 ? 'l' : 'r';
    if (bite) {
      arm(pose, hand, yaw, [sign * (0.49 + 0.2 * wind), 0.88 + 0.39 * reach, 0.31 + 0.27 * reach],
        [sign, -0.6, -1], turn(1.16, 0, -sign * 0.15));
    } else if (sign === side) {
      const x = 0.42 * (1 - reach) + (rake ? 0.31 * wind - 0.49 * follow : 0);
      const y = 0.93 + (rake ? 0.51 : 0.19) * wind + 0.33 * reach - 0.38 * follow;
      arm(pose, hand, yaw, [sign * x, y, 0.29 + 0.54 * reach - 0.32 * wind - 0.31 * follow],
        [sign, -0.6, -1], turn(Math.PI / 2 + 0.61 * follow, -sign * 0.58 * follow, 0));
    } else {
      arm(pose, hand, yaw, [sign * 0.57, 0.79 + 0.16 * wind, 0.27 + 0.17 * wind - 0.67 * reach],
        [sign, -0.45, -1], turn(-0.69 - 0.88 * reach, 0, -sign * 0.28));
    }
  }
  return pose;
}

const UNARMED_HIT = 0.32;
function strike(blow: Blow) {
  const times = [0.045, 0.152, 0.246, UNARMED_HIT, 0.405, 0.567, 0.68];
  const frames = [
    poseFor(blow, 0.28, 0, 0), poseFor(blow, 1, 0, 0), poseFor(blow, 0.68, 0.54, 0),
    poseFor(blow, 0, 1, 0), poseFor(blow, 0, 0.92, blow === 'Rake' ? 1 : 0),
    poseFor(blow, 0, 0.21, 0.13), poseFor(blow, 0, 0, 0),
  ];
  return stepClip(blow, times, frames, [0.406, 0.337, 0.392, 0.356, 0.333, 0.383, 0.406]);
}

const bite = strike('Bite'), rake = strike('Rake'), punch = strike('Punch'), jab = strike('Jab');

/** A monster's secondary claw or fist is listed as a main attack in the
 * rules. On screen, leave its weapon in the right hand and use the left. */
export function naturalStrike(attack: Attack, look: Look, large: boolean, armed: boolean) {
  if (attack.range || attack.model) return;
  if (large && look.features.includes('war-crown')) return { clip: gore, hit: DRIVE_HIT, joint: 'horn-tip' };
  if (large && look.features.includes('shackles')) return { clip: haymaker, hit: DRIVE_HIT, joint: 'knuckle' };
  if (attack.hand !== 'main' || !attack.traits.includes('unarmed')) return;
  if (attack.type === 'piercing') {
    // Reach over the shoulder instead of pushing both foreheads together.
    return { clip: bite, hit: UNARMED_HIT, joint: 'head', offset: [0.29, 0.22, 0.62] as const, biting: true };
  }
  const clip = attack.type === 'slashing' ? rake : armed ? jab : punch;
  return { clip, hit: UNARMED_HIT, joint: clip === punch ? 'handslotr' : 'handslotl', offset: [0, 0.14, 0] as const };
}
