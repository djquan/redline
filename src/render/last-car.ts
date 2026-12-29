import * as THREE from 'three';
import { release } from './assets';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

export function sneaker(name: string, cloth = name === 'green-boot' ? '#52bc69' : '#da332d') {
  const { oval, round, panel, cord, finish } = swatch(name);
  const white = '#fff7dc';
  oval(white, 0.207, 0.081, 0.352, 0, -0.086, 0.105);
  oval(cloth, 0.202, 0.148, 0.329, 0, -0.004, 0.098);
  round(cloth, 0.196, 0.193, 0.178, 0, 0.073, -0.016);
  round(white, 0.202, 0.2, 0.037, 0, 0.168, -0.016);
  round('#6d2a28', 0.155, 0.155, 0.01, 0, 0.19, -0.016);
  for (let i = 0; i < 3; i++) panel(white, 0.204, 0.03, 0.041, 0, 0.153 - i * 0.025, 0.183 + i * 0.054);
  if (name === 'unclaimed-sneaker') {
    cord('#6c4326', 0.009, [[0, 0.12, 0.18], [-0.2, 0.205, 0.14], [-0.3, -0.13, 0.14]]);
    panel('#ffdda2', 0.27, 0.023, 0.39, -0.326, -0.139, 0.052);
    for (const z of [0.11, 0.049, -0.012]) panel('#7b3e27', 0.17, 0.007, 0.021, -0.33, -0.125, z);
    panel('#ffc940', 0.059, 0.036, 0.29, -0.17, -0.1, 0.13);
  }
  return finish();
}

/** The tall coats and shorter passenger in the windows have just stepped through Ray's door. */
export function lastCar(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, timeToGoBack: boolean) {
  const ray = cast.get('extra-ray')?.actor, woman = cast.get('extra-rider-green')?.actor;
  const boy = cast.get('extra-rider-boy')?.actor, man = cast.get('extra-rider-coat')?.actor;
  if (!ray || !woman || !boy || !man) return;
  const reset = [
    man.takeMark(12.03, 7.65, 1.31, { 'head.quaternion': e(0.24, -0.18) }),
    boy.takeMark(13.72, 8.95, 2.08, { 'head.quaternion': e(-0.32), 'upperarmr.quaternion': e(1.59, 0, 0.84) }),
    woman.takeMark(14.59, 7.46, 1.06, {
      'upperlegl.quaternion': e(1.9, 0, -0.22), 'lowerlegl.quaternion': e(1.45),
      'upperarmr.quaternion': e(1.79, 0, 1.35), 'spine.quaternion': e(0, 0.1, 0.13),
    }),
    ray.takeMark(16.1, 6.74, -0.63, { 'head.quaternion': e(0.19, 0.26) }),
  ];
  const shoe = sneaker('missing-shoe'), pair = sneaker('matching-shoe');
  woman.root.getObjectByName('footr')!.add(pair);
  pair.rotation.x = -2.374;
  if (timeToGoBack) {
    ray.root.getObjectByName('handr')!.add(shoe);
    shoe.rotation.set(0.75, -0.28, 1.3);
    shoe.position.set(-0.11, 0.25, 0.12);
  } else {
    ray.root.add(shoe);
    shoe.position.set(-1.65, 0.18, -0.5);
    shoe.rotation.set(0, 0.9, -1.47);
  }
  const arm = turn(ray, 'upperarmr', e(2.66, -0.1, 0.51), e(1.63, -0.1, 0.57));
  const hand = turn(ray, 'lowerarmr', e(0.05, 0, -0.16), e(-0.22, 0, -0.52));
  const glance = turn(woman, 'head', e(0.47, 0.18), e(0.08, 0.38));
  const balance = turn(woman, 'upperarml', e(2.33, 0, -0.63), e(1.7, 0, -0.68));
  let time = 0;
  at.set(14.11, 1.2, 7.58);
  return closeUp(cast, [man, boy, woman, ray], {
    framing: frame(7.38, 4.82),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const out = THREE.MathUtils.smoothstep(time, 0.33, 0.96);
      arm(timeToGoBack ? out : 0); hand(timeToGoBack ? out : 0);
      glance(THREE.MathUtils.smoothstep(time, 0.52, 1.19));
      balance(out);
      const hop = THREE.MathUtils.clamp((time - 0.12) / 0.4, 0, 1);
      woman.root.position.y = 1.02 * hop * (1 - hop);
    },
    dispose() {
      for (const part of [pair, shoe]) { part.removeFromParent(); release(part); }
      for (const leave of reset) leave();
    },
  });
}
