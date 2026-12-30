import * as THREE from 'three';
import { release } from './assets';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;

export function aboveMarket(shot: 'lunch-hoist' | 'winding-brake' | 'sanjay-wave', at: THREE.Vector3,
  cast: Cast, set: THREE.Object3D) {
  if (shot === 'lunch-hoist') {
    const basket = set.getObjectByName('lunch-basket');
    if (!basket) return;
    basket.getWorldPosition(at);
    at.y += 1.12;
    const drummer = basket.getObjectByName('basket-bandstand')!;
    const height = drummer.position.y;
    let t = 0;
    return closeUp(cast, [], {
      featured: basket, framing: frame(3.64, 3.82),
      tick(dt, still) {
        t = still ? 0 : t + dt;
        drummer.position.y = height + Math.abs(Math.sin(t * 7)) * 0.08;
        drummer.rotation.z = Math.sin(t * 7) * 0.12;
      },
      dispose() { drummer.position.y = height; drummer.rotation.z = 0; },
    });
  }
  if (shot === 'sanjay-wave') return callUp(at, cast);
  const driver = cast.get('extra-brakeman')?.actor ?? cast.get('extra-kavi')?.actor;
  const wagon = set.getObjectByName('ballast-wagon'), brake = wagon?.getObjectByName('brake-wheel');
  if (!driver || !wagon || !brake) return;
  wagon.getWorldPosition(at);
  const reset = driver.takeMark(at.x + 0.52, at.z, 1.57, {});
  driver.root.position.y = 0.82;
  const reach = reachWith(driver, 'r', new THREE.Vector3(-1, -0.8, 1));
  const glance = turn(driver, 'head', e(0.12, -0.23), e(-0.33, -0.62));
  const grip = new THREE.Vector3(), point = new THREE.Vector3();
  brake.getWorldPosition(grip);
  at.x += 0.52; at.y += 1.61;
  let t = 0;
  return closeUp(cast, [driver], {
    featured: wagon, framing: frame(5.44, 4.61),
    tick(dt, still) {
      t = still ? 0 : t + dt;
      const a = Math.PI * 0.87 + Math.sin(8 * t) * Math.exp(-t) * 0.66;
      reach(point.set(grip.x + Math.cos(a) * 0.43, grip.y + 0.1 + Math.sin(t * 7) * 0.07, grip.z + Math.sin(a) * 0.43));
      glance(still ? 1 : THREE.MathUtils.smoothstep(t, 0.41, 1.1));
    },
    dispose: reset,
  });
}

/** Once the last passenger is clear, the rail is the only thing he holds. */
export function lookDown(at: THREE.Vector3, cast: Cast, lean: boolean) {
  const kavi = cast.get('extra-kavi')?.actor, sylvie = cast.get('extra-sylvie')?.actor;
  if (!kavi || !sylvie) return;
  const stand = kavi.takeMark(18.84, 19.2, 0.15, {});
  const watch = sylvie.takeMark(20.63, 18.89, -0.39, { 'head.quaternion': e(-0.35, -0.44) });
  const glance = turn(kavi, 'head', e(-0.41, 0.82), e(0.15, 0.18, -0.12));
  const bend = turn(kavi, 'spine', e(-0.06, 0.18), e(0.18));
  const left = reachWith(kavi, 'l', new THREE.Vector3(1, -1, 0));
  const right = reachWith(kavi, 'r', new THREE.Vector3(-1, -1, 0));
  const point = new THREE.Vector3();
  at.set(19.52, 1.04, 19.46);
  let time = 0;
  return closeUp(cast, [kavi, sylvie], {
    framing: frame(5.08, 4.27), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const shift = lean ? THREE.MathUtils.smoothstep(time, 0.37, 1.39) : 0;
      bend(shift);
      glance(shift);
      left(point.set(19.35, 0.99, 19.82));
      right(point.set(18.38, 0.99, 19.82));
    },
    dispose() { stand(); watch(); },
  });
}

function callUp(at: THREE.Vector3, cast: Cast) {
  const cook = cast.get('extra-sanjay')?.actor;
  const hand = cook?.grip('off');
  if (!cook || !hand) return;
  const spoon = swatch('sanjays-spoon');
  spoon.panel('#b66335', 0.069, 0.72, 0.071, 0, 0.24, 0);
  spoon.oval('#efad52', 0.146, 0.2, 0.062, 0, 0.66, 0);
  const ladle = spoon.finish();
  cook.root.add(ladle);
  const { x, y, z } = cook.root.position;
  const reset = cook.takeMark(x, z, 1.12, {});
  cook.root.position.y = y;
  const raise = turn(cook, 'upperarml', e(2.48, 0, -0.45), e(0.28, -0.1, -0.67));
  const glance = turn(cook, 'head', e(-0.32, 0.67), e(-0.91, 0.69, -0.12));
  const wave = turn(cook, 'lowerarml', e(0.24, 0, 0.42), e(0.02, 0, -0.69));
  at.set(x + 0.15, y + 1.46, z + 0.57);
  let t = 0;
  return closeUp(cast, [cook], {
    nameSide: 'above', framing: frame(5.73, 4.5),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const up = THREE.MathUtils.smoothstep(t, 0.06, 0.54);
      glance(up); raise(up);
      wave(up * (still ? 0.54 : 0.47 + 0.47 * Math.sin(t * 12)));
      hand.getWorldPosition(ladle.position).sub(cook.root.position);
      ladle.rotation.set(0, 0.77, -0.46 + 0.35 * Math.sin(still ? 0 : t * 12), 'YXZ');
    },
    dispose() { ladle.removeFromParent(); release(ladle); reset(); },
  });
}
