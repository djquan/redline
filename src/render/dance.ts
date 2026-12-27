import type { Vector3 } from 'three';
import type { Actor } from './actor';
import { closeUp, e, frame, turn, type Performer } from './performance';

function steps(actor: Actor, side: number) {
  const reset = actor.takeMark(20.6 + 0.78 * side, 13.4 - 0.78 * side, Math.PI / 4 - side * 0.23, {
    'head.quaternion': e(0.13, -side * 0.41),
    'lowerarmr.quaternion': e(-0.41, 0, -0.14),
    'lowerarml.quaternion': e(-0.41, 0, 0.14),
  });
  const left = turn(actor, 'upperlegl', e(3.09, 0, -0.08), e(2.15, 0, -0.16));
  const right = turn(actor, 'upperlegr', e(3.09, 0, 0.08), e(2.15, 0, 0.16));
  const leftKnee = turn(actor, 'lowerlegl', e(0.09), e(1.03));
  const rightKnee = turn(actor, 'lowerlegr', e(0.09), e(1.03));
  const leftArm = turn(actor, 'upperarml', e(2.9, 0, -0.53), e(2.18, 0, -0.89));
  const rightArm = turn(actor, 'upperarmr', e(2.9, 0, 0.53), e(2.18, 0, 0.89));
  const lean = turn(actor, 'spine', e(0, -0.14, -0.08), e(0, 0.14, 0.08));
  return { reset, step(beat: number) {
    // Plant one foot for all three beats. Bend the other knee before the kick.
    const phase = beat % 6;
    const t = phase % 3;
    const tap = Math.sin(Math.PI * (t % 1));
    const lift = t < 2 ? tap * 0.31 : tap;
    const bend = t < 2 ? tap * 0.23 : Math.sin(Math.PI * Math.min(1, (t - 2) * 1.6)) * 0.63;
    const l = phase < 3;
    left(l ? lift : 0); leftKnee(l ? bend : 0);
    right(l ? 0 : lift); rightKnee(l ? 0 : bend);
    leftArm(l ? 0 : lift); rightArm(l ? lift : 0);
    lean(0.5 + (l ? 0.5 : -0.5) * Math.sin(Math.PI * t / 3));
  } };
}

export function lesson(at: Vector3, cast: ReadonlyMap<string, Performer>, partner: string) {
  const carol = cast.get('extra-carol')?.actor, pupil = cast.get(partner)?.actor;
  if (!carol || !pupil) return;
  at.set(20.6, 1.1, 13.4);
  const lead = steps(carol, -1), follow = steps(pupil, 1);
  let beat = 0;
  return closeUp(cast, [carol, pupil], {
    framing: frame(5.8, 4),
    tick(dt, still) {
      if (!still) beat += dt * 2.1;
      lead.step(still ? 2.55 : beat);
      follow.step(still ? 2.35 : Math.max(0, beat - Math.max(0, 0.55 - beat / 18)));
    },
    dispose() { lead.reset(); follow.reset(); },
  });
}
