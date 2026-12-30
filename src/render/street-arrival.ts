import * as THREE from 'three';
import { release } from './assets';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;

/** Use the cat on the step, including the lamp and door number on this house. */
export function callAnchovy(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const cat = set.getObjectByName('anchovy'), ada = cast.get('extra-ada')?.actor;
  if (!cat || !ada) return;
  const { x, z } = cat.getWorldPosition(at);
  const reset = ada.takeMark(x - 0.56, z + 1.69, 1.58, { 'head.quaternion': e(-0.42, 0.28) });
  const origin = cat.rotation.y;
  const call = reachWith(ada, 'r', new THREE.Vector3(0.05, -1, 1));
  const point = new THREE.Vector3();
  at.set(x - 0.31, 1.17, z + 0.78);
  let time = 0;
  return closeUp(cast, [ada], {
    nameSide: 'above', framing: frame(4.92, 4.2),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const answer = THREE.MathUtils.smoothstep(time, 0.27, 0.83);
      cat.rotation.y = origin + answer * 0.53;
      const wave = time < 1 ? Math.sin(time * Math.PI * 3) : 0;
      call(point.set(x + 0.068, 1.18 + wave * 0.12, z + 1.77));
    },
    dispose() { cat.rotation.y = origin; reset(); },
  });
}

/** On moving day Ada has been stalling on the step. Anchovy knows. */
export function oneLastStep(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, reply: boolean) {
  const ada = cast.get('extra-ada')?.actor, mum = cast.get('extra-sylvie')?.actor;
  const cat = set.getObjectByName('anchovy');
  if (!ada || !mum || !cat) return;
  const { x, z } = cat.getWorldPosition(at);
  const stand = mum.takeMark(x - 1.96, z + 1.13, 1.39, { 'head.quaternion': e(-0.37, 0.21) });
  const wait = ada.takeMark(x + 0.31, z + 1.69, -0.07, {});
  const glance = turn(ada, 'head', e(-0.04, -0.17), e(-0.45, -0.65, -0.07));
  const point = reachWith(mum, 'l', new THREE.Vector3(0, -1, 0.32));
  const hand = new THREE.Vector3();
  const yaw = cat.rotation.y;
  at.set(x - 0.57, 1.18, z + 1.01);
  let time = 0;
  return closeUp(cast, [mum, ada], {
    framing: frame(5.28, 4.16), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const lift = reply ? THREE.MathUtils.smoothstep(time, 0.07, 0.58) : 0;
      glance(reply ? 1 - lift : THREE.MathUtils.smoothstep(time, 0.16, 0.92));
      point(hand.set(x - 1.84 + lift * 0.78, 0.71 + lift * 0.52, z + 0.68));
      cat.rotation.y = yaw + 0.78 * (reply ? THREE.MathUtils.smoothstep(time, 0.26, 0.94) : 0);
    },
    dispose() { cat.rotation.y = yaw; stand(); wait(); },
  });
}

/** Alba has been looking down at the school photograph all morning. */
export function foundAda(at: THREE.Vector3, cast: Cast, found: boolean) {
  const ada = cast.get('extra-ada')?.actor, alba = cast.get('extra-alba')?.actor;
  if (!ada || !alba) return;
  const reset = ada.takeMark(20.39, 5.04, 1.46, { 'head.quaternion': e(-0.54, 0.28) });
  const stand = alba.takeMark(21.6, 3.94, 0.23, {});
  const head = turn(alba, 'head', e(-0.16, 0.5), e(-0.44, -0.42, 0.12));
  const lean = turn(alba, 'spine', e(0), e(0.21, -0.14));
  const arm = reachWith(ada, 'r', new THREE.Vector3(0, -1, 1));
  const point = new THREE.Vector3();
  at.set(21, 1.2, 4.55);
  let time = 0;
  return closeUp(cast, [ada, alba], {
    nameSide: 'above', framing: frame(4.38, 3.94),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const lift = THREE.MathUtils.smoothstep(time, 0.06, 0.51);
      const turnBack = found ? 1 : THREE.MathUtils.smoothstep(time, 0.29, 0.8);
      head(turnBack);
      lean(found ? 0.41 + 0.59 * lift : 0.41 * turnBack);
      arm(point.set(20.99, found ? 1.3 - lift * 0.68 : 0.75 + lift * 0.57, 5.25));
    },
    dispose() { reset(); stand(); },
  });
}

export function lowerChair(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const nurse = cast.get('extra-nurse')?.actor, cat = set.getObjectByName('anchovy');
  if (!nurse || !cat) return;
  cat.getWorldPosition(at);
  const x = at.x - 10.03, z = at.z + 0.99;
  const reset = nurse.takeMark(x - 0.46, z + 1.07, 2.06, { 'head.quaternion': e(-0.69) });
  const oak = '#a75b31', paint = '#3b8179', rope = '#ffe0a1';
  const wood = swatch('lowered-chair');
  for (const side of [-1, 1]) {
    for (const front of [-1, 1]) {
      wood.panel(oak, 0.091, 0.75, 0.091, 0.36 * side, -0.34, 0.35 * front);
      wood.cord(rope, 0.028, [[0.38 * side, 0.01, 0.36 * front], [0.42 * side, 0.29, 0.41 * front], [0, 1.53, 0]]);
    }
    wood.panel(paint, 0.091, 0.95, 0.091, 0.36 * side, 0.46, -0.35);
  }
  wood.panel(oak, 0.91, 0.11, 0.91, 0, 0, 0);
  for (const y of [0.58, 0.83]) wood.panel(paint, 0.77, 0.147, 0.076, 0, y, -0.35);
  wood.oval(rope, 0.071, 0.098, 0.071, 0, 1.53, 0);
  const chair = wood.finish();
  const line = swatch('chair-rope');
  line.round(rope, 0.035, 0.035, 1, 0, 0.5, 0);
  const strand = line.finish();
  set.add(chair, strand);
  at.set(x, 2.17, z + 0.51);
  const catchSeat = reachWith(nurse, 'l', new THREE.Vector3(-1, -1, 0));
  const point = new THREE.Vector3();
  let time = 0;
  return closeUp(cast, [nurse], {
    framing: frame(6.06, 5.65),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const drop = THREE.MathUtils.smoothstep(time, 0, 1.58);
      chair.position.set(x, 3.99 - 2.44 * drop, z);
      chair.rotation.y = 0.27 + Math.sin(time * 3.3) * 0.33 * (1 - drop);
      strand.position.copy(chair.position);
      strand.position.y += 1.53;
      strand.scale.y = 7.32 - strand.position.y;
      catchSeat(point.set(x - 0.35, chair.position.y, z + 0.39));
    },
    dispose() {
      reset();
      for (const item of [chair, strand]) { item.removeFromParent(); release(item); }
    },
  });
}

/** On all four routes Sylvie finds the controls again by muscle memory. */
export function schoolBell(at: THREE.Vector3, cast: Cast, beat: 'listen' | 'drive' | 'class') {
  const mum = cast.get('extra-sylvie')?.actor;
  if (!mum) return;
  const { x, z } = mum.root.position;
  const reset = mum.takeMark(x, z, 0.81, {});
  const listen = e(-0.59, -0.35, -0.13), down = e(-0.12, 0.07), front = e(-0.52, 0.19);
  const head = turn(mum, 'head', beat === 'listen' ? front : beat === 'drive' ? listen : down,
    beat === 'listen' ? listen : beat === 'drive' ? down : front);
  const left = reachWith(mum, 'l', new THREE.Vector3(1, -1, -1));
  const right = reachWith(mum, 'r', new THREE.Vector3(-1, -1, 1));
  const point = new THREE.Vector3();
  at.set(x, 1.34, z);
  let time = 0;
  return closeUp(cast, [mum], {
    framing: frame(3.54, 3.47), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2 : time + dt;
      head(THREE.MathUtils.smoothstep(time, 0.09, 0.66));
      const reach = THREE.MathUtils.smoothstep(time, 0.18, 0.94);
      const grip = beat === 'listen' ? 0 : beat === 'class' ? 1 - reach : reach;
      left(point.set(x + 0.37 + grip * 0.49, 0.69 + grip * 0.58, z - 0.34 + grip * 0.51));
      right(point.set(x - 0.37 + grip * 0.45, 0.69 + grip * 0.46, z + 0.34 + grip * 0.45));
    },
    dispose() { reset(); },
  });
}
