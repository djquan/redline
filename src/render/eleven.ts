import * as THREE from 'three';
import type { Actor } from './actor';
import { closeUp, e, frame, turn, type Performer } from './performance';

export function littleSteps(actor: Actor) {
  const foot = (side: string) => {
    const leg = turn(actor, 'upperleg' + side, e(3.09), e(2.31));
    const knee = turn(actor, 'lowerleg' + side, e(0.09), e(0.94));
    return (lift: number) => { leg(lift); knee(Math.max(0, lift)); };
  };
  const left = foot('l'), right = foot('r');
  return (stride: number) => { left(stride); right(-stride); };
}

/** Reuse two passengers from the carriage, restoring them before the Motorman speaks. */
function sister(actor: Actor, older: boolean) {
  const back = actor.takeMark(8, older ? 6.64 : 7.49, Math.PI, {});
  const visible = actor.root.visible;
  const side = older ? 1 : -1, arm = older ? 'r' : 'l';
  const reach = turn(actor, 'upperarm' + arm, e(2.8, 0, side * 0.48), e(older ? 1.87 : 1.43, 0, -side * 0.22));
  const bend = turn(actor, 'lowerarm' + arm, e(0.13, 0, -0.08 * side), e(0, 0, -0.3 * side));
  const step = littleSteps(actor);
  return {
    move(link: number, exit: number) {
      const z = (older ? 6.64 : 8.33 - 0.89 * link) - exit * 2.03;
      const angle = older ? Math.PI * (1 - link) : Math.PI;
      actor.root.position.z = z;
      actor.root.visible = z > 5.94;
      actor.face(8 + Math.sin(angle), z + Math.cos(angle), true);
      reach(link); bend(link);
      step(Math.sin((older ? 0 : link * 2 * Math.PI) + exit * 6 * Math.PI) * 0.71);
    },
    dispose() {
      actor.root.visible = visible;
      back();
    },
  };
}

/** One narrow gap. Only those who promised to pull take a place at the door. */
export function elevenOff(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, ids: string[], set: THREE.Object3D) {
  const left = set.getObjectByName('doors-left'), right = set.getObjectByName('doors-right');
  const ten = cast.get('extra-sister-ten')?.actor, eleven = cast.get('extra-sister-eleven')?.actor;
  if (!left || !right || !ten || !eleven) return;
  const helpers = ids.flatMap(id => cast.get(id)?.actor ?? []);
  const oldLeft = left.position.x, oldRight = right.position.x;
  const holding = helpers.map((actor, index) => {
    const side = index % 2 ? 1 : -1, behind = index > 1;
    const reset = actor.takeMark(8, 6.58, -side * (behind ? 3.25 : 2.98), {});
    const arm = turn(actor, side === 1 ? 'upperarml' : 'upperarmr', e(2.79, 0, -0.46 * side), e(1.45, 0, 0.11 * side));
    return {
      pull(open: number, release: number) {
        actor.root.position.x = 8 + side * (0.86 + (behind ? 0.5 : 0) + open * 0.52);
        actor.root.position.z = 6.58 + (behind ? 1.12 : 0) + release * 0.56;
        arm(1 - release);
      },
      reset,
    };
  });
  const sisters = [sister(ten, true), sister(eleven, false)];
  let line = 1, t = 0;
  at.set(8, 1.22, 7.32);
  return closeUp(cast, [...helpers, ten, eleven], {
    framing: frame(6.52, 5.55),
    page(n) { line = n; t = 0; },
    tick(dt, still) {
      t += dt;
      const progress = (from: number, to: number) => still ? 1 : THREE.MathUtils.smoothstep(t, from, to);
      const open = line === 1 ? progress(0, 0.55) : line === 2 ? 1 : 1 - progress(0.92, 1.28);
      left.position.x = -0.59 * open;
      right.position.x = 0.59 * open;
      for (const helper of holding) helper.pull(open, line === 3 ? progress(0.94, 1.48) : 0);
      for (const child of sisters) child.move(line === 1 ? 0 : line === 2 ? progress(0.14, 0.96) : 1, line === 3 ? progress(0, 1.07) : 0);
    },
    dispose() {
      left.position.x = oldLeft;
      right.position.x = oldRight;
      for (const helper of holding) helper.reset();
      for (const child of sisters) child.dispose();
    },
  });
}
