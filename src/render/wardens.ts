import type { Object3D, Vector3 } from 'three';
import { closeUp, e, frame, handOver, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

/** At the police car, just out of earshot of the other Wardens. */
export function vanesAccount(at: Vector3, cast: ReadonlyMap<string, Performer>, set: Object3D, hero: string,
  shot: 'six-wardens' | 'third-track' | 'other-half') {
  const vane = cast.get('foe-0')?.actor, you = cast.get(hero)?.actor;
  if (!vane || !you) return;
  const x = 30.45, z = 12.11;
  if (shot === 'other-half') {
    // Same brass-bound purse she left on the barrel in the Kettle.
    const { round, panel, finish } = swatch('wardens-balance');
    const hide = '#824022', gold = '#f4b044';
    round(hide, 0.23, 0.17, 0.23, 0, -0.22, 0);
    round(hide, 0.1, 0.23, 0.16, 0, -0.025, 0);
    round(gold, 0.13, 0.12, 0.055, 0, 0.05, 0);
    round(hide, 0.17, 0.1, 0.09, 0, 0.12, 0);
    panel(gold, 0.13, 0.13, 0.04, 0, -0.2, 0.21, Math.PI / 4);
    return handOver(at, cast, set, vane, you, finish(), x, z, 'weigh');
  }
  const left = you.takeMark(x - 0.69, z + 0.69, 1.81, {});
  const right = vane.takeMark(x + 0.69, z - 0.69, 0.14, {});
  const glance = turn(vane, 'head', e(0.21, 0.37), e(-0.09, -0.38));
  const recognize = shot === 'third-track';
  at.set(x, 1.2, z);
  let t = 0, rememberingCoyle = false;
  return closeUp(cast, [you, vane], {
    nameSide: 'above', framing: frame(4.14, 3.76),
    page(line) { rememberingCoyle = line === 2; t = 0; },
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const beat = Math.min(t / 0.85, 1);
      glance(recognize ? beat : rememberingCoyle ? 0.55 * (1 - beat) : 0.55 * beat);
    },
    dispose() { left(); right(); },
  }, vane);
}
