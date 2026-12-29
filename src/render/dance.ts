import type { Object3D, Vector3 } from 'three';
import { release } from './assets';
import { swatch } from './wardrobe';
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

/** Hob brings the Kettle as far as the double yellow line. */
export function streetDrink(at: Vector3, cast: ReadonlyMap<string, Performer>, set: Object3D, reply: boolean) {
  const hob = cast.get('extra-hob')?.actor, carol = cast.get('extra-carol')?.actor;
  if (!hob || !carol) return;
  const { panel, round, finish } = swatch('kettle-cask');
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    panel(i % 2 ? '#974827' : '#ad5a35', 0.24, 1.11, 0.075, 0.45 * Math.sin(a), 0.56, 0.45 * Math.cos(a)).rotation.y = a;
  }
  round('#ce8250', 0.45, 0.45, 0.08, 0, 1.065, 0);
  for (const y of [0.13, 0.84, 1.04]) round('#503934', 0.53, 0.53, 0.09, 0, y, 0);
  for (const x of [-0.21, 0, 0.21]) panel('#824423', 0.013, 0.01, x ? 0.74 : 0.86, x, 1.108, 0);
  round('#e4a953', 0.077, 0.077, 0.34, 0, 0.48, 0.55).rotation.x = 1.57;
  round('#ffd57e', 0.056, 0.056, 0.32, 0, 0.5, 0.68);
  panel('#7b3023', 0.29, 0.07, 0.09, 0, 0.69, 0.68);
  const cask = finish();
  cask.position.set(21.15, 0, 13.95);
  cask.rotation.y = 0.78;
  set.add(cask);
  const left = hob.takeMark(19.61, 14.39, 1.46, {});
  const right = carol.takeMark(21.59, 12.41, 0.03, {});
  const offer = turn(hob, 'head', e(0.34, -0.09), e(-0.09, 0.47));
  const consider = turn(carol, 'head', e(0.01, -0.41), e(0.46, 0.11));
  at.set(20.78, 1.06, 13.58);
  let t = 0;
  return closeUp(cast, [hob, carol], {
    nameSide: 'above', framing: frame(5.22, 3.81),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const beat = Math.min(t / 0.84, 1);
      offer(reply ? 1 : beat); consider(reply ? 1 - beat : beat);
    },
    dispose() { left(); right(); cask.removeFromParent(); release(cask); },
  });
}
