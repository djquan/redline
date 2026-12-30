import * as THREE from 'three';
import type { BellBeat } from '../story/director';
import { release } from './assets';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { rainHat, swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;
const { smoothstep } = THREE.MathUtils;

export function tooth() {
  const { round, oval, finish } = swatch('birdie-tooth');
  oval('#fff6d3', 0.078, 0.067, 0.064, 0, 0, 0);
  for (const side of [-1, 1]) {
    round('#fff7e3', 0.032, 0.009, 0.099, side * 0.034, -0.071, 0).rotation.z = side * 0.21;
  }
  return finish();
}

export function silver(name = 'birdie-silver') {
  const { round, panel, finish } = swatch(name);
  round('#adc8d5', 0.103, 0.103, 0.038, 0, 0, 0);
  round('#f0fbff', 0.099, 0.099, 0.012, 0, 0.019, 0);
  round('#6c94ba', 0.081, 0.081, 0.016, 0, 0.025, 0);
  panel('#fcfdff', 0.027, 0.01, 0.105, 0, 0.035, 0);
  return finish();
}

/** Birdie knows how her father takes the money back while she's counting. */
export function twoSilver(beat: BellBeat, at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  if (beat === 'hat' || beat === 'whistle' || beat === 'joke') return atTheDoor(beat, at, cast, set);
  if (beat === 'both' || beat === 'aunt' || beat === 'duties' || beat === 'saturday' || beat === 'room' || beat === 'see' || beat === 'yes') return twoGirls(beat, at, cast);
  const dad = cast.get('extra-niles')?.actor, girl = cast.get('extra-driver')?.actor;
  if (!dad || !girl) return;
  const paying = beat === 'count' || beat === 'careful';
  const inspect = beat === 'inspect' || beat === 'left';
  const standDad = dad.takeMark(13.66, 3.71, 0.03, {});
  const stand = girl.takeMark(12.71, 4.27, 1.78, {});
  const look = turn(dad, 'head', e(-0.07, -0.15), e(0.025, 0.17, 0.07));
  const up = turn(girl, 'head', e(-0.49, 0.14), e(-0.26, -0.23, -0.095));
  const palm = reachWith(girl, 'r', new THREE.Vector3(0.54, -1, 0.85));
  const give = reachWith(dad, 'r', new THREE.Vector3(-0.8, -0.67, -1));
  const left = reachWith(dad, 'l', new THREE.Vector3(1, -0.62, 0.26));
  const pay = paying ? [silver(), silver()] : [], prize = paying ? undefined : tooth();
  const point = new THREE.Vector3(), hand = new THREE.Vector3(), thumb = new THREE.Vector3();
  const props = prize ? [prize] : pay;
  set.add(...props);
  const near = beat === 'count' || beat === 'inspect';
  at.set(13.29, near ? 0.95 : 0.89, 4.11);
  let t = 0;
  return closeUp(cast, [girl, dad], {
    nameSide: 'above', framing: near ? frame(2.99, 2.27) : frame(3.49, 2.94),
    tick(dt, still) {
      t = still ? 3 : t + dt;
      const lift = beat === 'inspect' ? smoothstep(t, 0.06, 0.54) : inspect ? 1 : 0;
      const watch = beat === 'careful' ? 1 - smoothstep(t, 0.24, 0.61) : paying ? 1 : lift;
      look(watch);
      up(watch);
      const keep = beat === 'careful' ? smoothstep(t, 0, 0.49) : 0;
      palm(point.set(13.21 - 0.28 * keep, 0.85 + 0.18 * lift + 0.05 * keep, 4.25 + 0.33 * keep));
      girl.grip('main')!.getWorldPosition(hand);
      if (prize) {
        prize.position.copy(hand);
        prize.position.x += 0.05;
        prize.position.y += 0.16;
        prize.rotation.set(0, 0.7, 0.13 - lift * 0.41);
      }
      const tap = beat === 'inspect' ? still ? 1 : smoothstep(t, 0.3, 0.61) - smoothstep(t, 0.79, 1.21) : 0;
      left(point.set(14.04 - tap * 0.09, 0.66 + tap * 0.83, 4.06 + tap * 0.12));
      const reach = beat === 'careful' ? 1 - keep : paying ? smoothstep(t, 0.01, 0.44) : 0;
      const count = paying ? smoothstep(t, 0.37, 0.79) - smoothstep(t, 0.8, 1.36) : 0;
      const press = smoothstep(t, 1.4, 1.79);
      give(point.set(13.32 - 0.14 * reach + 0.19 * count, 0.65 + reach * (0.51 - 0.22 * press) + 0.11 * count, 3.96 + 0.24 * reach - 0.12 * count));
      dad.grip('main')!.getWorldPosition(thumb);
      for (const [i, coin] of pay.entries()) {
        const drop = beat === 'careful' ? 1 : smoothstep(t, 0.28 + i * 0.73, 0.56 + i * 0.73);
        const side = i * 2 - 1;
        coin.position.copy(thumb).lerp(hand, drop);
        coin.position.add(point.set(0.055 * side + 0.042, -0.045 + 0.17 * drop, -0.042 * side + 0.053));
        coin.rotation.set(0.42 + 0.92 * (1 - drop), 0.42, side * 0.13);
      }
    },
    dispose() {
      for (const obj of props) { obj.removeFromParent(); release(obj); }
      stand(); standDad();
    },
  });
}

function atTheDoor(beat: 'hat' | 'whistle' | 'joke', at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const dad = cast.get('extra-niles')?.actor;
  if (!dad) return;
  const reset = dad.takeMark(13, 3.52, 0.69, {});
  const look = turn(dad, 'head', e(-0.15, 0.28), beat === 'whistle' ? e(-0.53, -0.05) : e(-0.36, -0.17, 0.06));
  const left = reachWith(dad, 'l', new THREE.Vector3(1, -0.77, -0.48));
  const right = reachWith(dad, 'r', new THREE.Vector3(-0.53, -0.77, 1));
  const point = new THREE.Vector3();
  const brim = dad.root.getObjectByName('wet-hat')!;
  const hat = beat === 'hat' ? new THREE.Group() : undefined;
  if (hat) {
    brim.visible = false;
    hat.name = 'niles-hat';
    const felt = rainHat();
    felt.rotation.set(0, 0, 0);
    felt.position.y = -0.81;
    hat.add(felt);
    hat.scale.setScalar(0.88);
    set.add(hat);
  }
  at.set(13.15, 1.02, 3.7);
  let t = 0;
  return closeUp(cast, [dad], {
    framing: frame(2.78, 3.06), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const lift = smoothstep(t, 0.07, 0.77);
      look(lift);
      if (hat) {
        hat.position.set(13.34, 0.87 + 0.09 * lift, 3.95);
        hat.rotation.set(1.02, 0.68, -0.16 + 0.28 * lift, 'YXZ');
        for (const side of [-1, 1]) {
          point.set(side * 0.585, -0.053, 0.13).applyQuaternion(hat.quaternion).add(hat.position);
          if (side === 1) left(point);
          else right(point);
        }
      } else {
        const whistle = beat === 'whistle' ? lift : 1 - lift;
        right(point.set(13.03 + whistle * 0.32, 0.68 + 0.89 * whistle, 3.93 + 0.06 * whistle));
      }
    },
    dispose() {
      if (hat) { brim.visible = true; hat.removeFromParent(); release(hat); }
      reset();
    },
  });
}

function twoGirls(beat: 'both' | 'aunt' | 'duties' | 'saturday' | 'room' | 'see' | 'yes', at: THREE.Vector3, cast: Cast) {
  const aunt = beat === 'aunt' || beat === 'duties' || beat === 'saturday';
  const birdie = cast.get('extra-driver')?.actor, other = cast.get(aunt ? 'extra-ada' : 'extra-sylvie')?.actor;
  if (!birdie || !other) return;
  const both = beat === 'both';
  const stand = birdie.takeMark(12.8, 5.06, both ? 0.95 : 1.57, {});
  const face = other.takeMark(13.78, 4.18, both ? 0.54 : 0.06, {});
  const wish = beat === 'see' || beat === 'yes';
  const up = turn(birdie, 'head', both ? e(0.16, -0.08) : e(-0.29, -0.39),
    both ? e(-0.49, -0.03) : e(aunt ? -0.16 : -0.51, 0.25, wish ? -0.14 : 0.05));
  const down = turn(other, 'head', both ? e(0.06, 0.22) : e(-0.16, 0.41),
    both ? e(-0.35, 0.35) : e(aunt ? -0.22 : -0.06, -0.25, beat === 'yes' ? 0.18 : -0.09));
  const elbow = turn(other, 'upperarmr', e(2.85, 0, 0.33), e(1.62, 0.22, 0.7));
  at.set(13.25, aunt ? 0.72 : 0.98, 4.62);
  let t = 0;
  return closeUp(cast, [birdie, other], {
    framing: frame(3.62, aunt ? 2.38 : 2.83), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : t + dt;
      up(beat === 'both' || beat === 'aunt' || beat === 'room' ? smoothstep(t, 0.07, 0.62) : 1);
      down(beat === 'both' || beat === 'aunt' || beat === 'yes' ? smoothstep(t, 0.24, 0.91) : 1);
      elbow(beat === 'saturday' || beat === 'yes' ? smoothstep(t, 0.1, 0.65) : 0);
    },
    dispose() { stand(); face(); },
  });
}

/** Both daughters have a claim on the same tooth. */
export function atTheCounter(beat: 'paid' | 'both' | 'test' | 'ask' | 'hours', at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const dad = cast.get('extra-niles')?.actor, child = cast.get('extra-bird')?.actor, sylvie = cast.get('extra-sylvie')?.actor;
  if (!dad || !child || !sylvie) return;
  const left = sylvie.takeMark(23.82, 12.05, 1.42, {});
  const middle = child.takeMark(25.37, 11.51, 1.38, {});
  const right = dad.takeMark(25.92, 10.05, 0.08, {});
  at.set(25, 1.1, 11.2);
  const fill = new THREE.PointLight('#ffebcf', 7.2, 5.2, 1.68);
  fill.position.set(26.3, 2.25, 12.47);
  set.add(fill);
  const wobble = beat === 'test' || beat === 'ask';
  const question = turn(child, 'head', e(-0.13, 0.18), e(-0.52, 0.5, -0.16));
  const answer = turn(dad, 'head', e(-0.1, -0.3), e(0.28, 0.11, 0.11));
  const look = turn(sylvie, 'head', e(-0.04, 0.24), e(0.19, -0.22, 0.1));
  const hand = reachWith(child, 'r', new THREE.Vector3(0.19, -1, 1));
  const head = child.root.getObjectByName('head')!, lip = new THREE.Vector3();
  let t = 0;
  return closeUp(cast, [dad, child, sylvie], {
    nameSide: 'above', framing: frame(5.77, 3.76),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const turnToChild = beat === 'paid' ? 0 : beat === 'both' ? smoothstep(t, 0.27, 0.92) : 1;
      answer(turnToChild - (beat === 'hours' ? 0.21 * Math.sin(9 * Math.min(0.7, t)) : 0));
      look(turnToChild);
      question(beat === 'hours' ? 1 : beat === 'ask' ? smoothstep(t, 0, 0.41) : 0);
      if (wobble) hand(head.localToWorld(lip.set(-0.045, -0.049 + 0.022 * Math.sin(t * 16), 0.42)));
    },
    dispose() { fill.removeFromParent(); middle(); right(); left(); },
  });
}
