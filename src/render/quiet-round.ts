import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { wraps } from './mementos';
import { e, frame, turn, type Performance } from './performance';
import { swatch } from './wardrobe';

export interface Corner {
  guest: 'corner';
  with: 'lou';
  gym: 'bell' | 'tin' | 'light' | 'steps';
}

function mitt(red: boolean) {
  const { oval, panel, round, finish } = swatch(red ? 'mae-glove' : 'lou-glove');
  const leather = red ? '#ac2539' : '#1e5a96', seam = red ? '#f35f54' : '#58aaca';
  oval(leather, 0.245, 0.263, 0.224, 0, 0.054, 0);
  oval(seam, 0.197, 0.123, 0.191, 0, 0.159, 0.056);
  oval(leather, 0.112, 0.186, 0.139, red ? 0.162 : -0.162, -0.009, 0.121).rotation.z = red ? 0.43 : -0.43;
  round('#37263c', 0.2, 0.183, 0.115, 0, -0.168, 0);
  panel('#ffdc95', 0.188, 0.078, 0.039, 0, -0.168, 0.193);
  return finish();
}

function equipment(kind: Corner['gym']) {
  if (kind === 'steps') {
    const { oval, panel, finish } = swatch('chalk-steps');
    for (const side of [-1, 1]) {
      const x = side * 0.223, z = -side * 0.114;
      oval('#ffe8af', 0.14, 0.006, 0.171, x, 0.012, z + 0.14).rotation.y = 0.211 * side;
      oval('#ffe8af', 0.106, 0.006, 0.094, 0.83 * x, 0.012, z - 0.145);
      for (let i = 0; i < 3; i++) panel('#a77f69', 0.179, 0.008, 0.026, x, 0.021, z + 0.051 + 0.082 * i).rotation.y = 0.211 * side;
    }
    return finish();
  }
  const ink = '#313043', brass = '#ffc556';
  const { oval, panel, round, finish } = swatch(kind === 'tin' ? 'rent-tin' : kind === 'bell' ? 'ring-bell' : 'round-light');
  if (kind === 'tin') {
    round('#b33f33', 0.31, 0.31, 0.536, 0, 0.296, 0);
    for (const y of [0.05, 0.567]) round('#bed1cd', 0.327, 0.327, 0.057, 0, y, 0);
    panel('#ffdf9b', 0.353, 0.219, 0.059, 0, 0.297, 0.268);
    for (const side of [-1, 1]) panel(ink, 0.114, 0.038, 0.028, side * 0.045, 0.344, 0.317, -side * 0.64);
    panel(ink, 0.138, 0.075, 0.026, 0, 0.275, 0.314);
    for (let i = 0; i < 7; i++) {
      const theta = i * 2.4;
      round(brass, 0.098, 0.091, 0.036, 0.19 * Math.sin(theta), 0.606 + 0.008 * i, 0.19 * Math.cos(theta)).rotation.z = 0.324 * (i - 3);
    }
  } else {
    round(ink, 0.362, 0.392, 0.128, 0, 0.08, 0);
    round('#ae4a39', 0.326, 0.333, 0.062, 0, 0.17, 0);
    if (kind === 'light') {
      round('#3e806a', 0.235, 0.243, 0.292, 0, 0.342, 0);
      oval('#abffb1', 0.238, 0.173, 0.238, 0, 0.461, 0);
      for (const y of [0.241, 0.412]) round(ink, 0.248, 0.248, 0.033, 0, y, 0);
      for (let i = 0; i < 4; i++) panel('#cdffc9', 0.071, 0.136, 0.073, Math.cos(i * 1.57) * 0.216, 0.334, Math.sin(i * 1.57) * 0.216);
    } else {
      oval(brass, 0.319, 0.257, 0.319, 0, 0.247, 0);
      round('#a76132', 0.344, 0.354, 0.046, 0, 0.23, 0);
      round(ink, 0.042, 0.047, 0.116, 0, 0.511, 0);
      round(brass, 0.102, 0.088, 0.049, 0, 0.586, 0);
    }
  }
  return finish();
}

/** Fit both gloves to the same contact point, then bring them together
 * when the second line tells us what became of the gym. */
export function corner(mae: Actor, lou: Actor, plan: Corner, at: THREE.Vector3): Performance {
  const jab = e(1.41, 0, -0.41), counter = e(1.41, 0, 0.41);
  const reset = mae.takeMark(14.7, 20.8, 1.445, {
    'upperarml.quaternion': jab, 'lowerarml.quaternion': e(0.08, 0, 0.19),
    'upperarmr.quaternion': e(1.89, 0, 0.61), 'lowerarmr.quaternion': e(-0.89, 0, -0.38),
  });
  const restore = lou.takeMark(16.31, 19.19, 0.07, {
    'upperarmr.quaternion': counter, 'lowerarmr.quaternion': e(0.08, 0, -0.19),
    'upperarml.quaternion': e(1.87, 0, -0.65), 'lowerarml.quaternion': e(-0.89, 0, 0.38),
  });
  const left = mae.grip('off')!, right = lou.grip('main')!;
  const a = left.getWorldPosition(new THREE.Vector3()), b = right.getWorldPosition(new THREE.Vector3());
  lou.root.position.add(a.sub(b).setY(0)).add(new THREE.Vector3(0.336, 0, -0.336));
  at.lerpVectors(mae.root.position, lou.root.position, 0.5).add(new THREE.Vector3(0.165, 1.244, 0.165));
  const props = new THREE.Group();
  mae.root.add(props);
  const gear = equipment(plan.gym);
  gear.position.copy(at).sub(mae.root.position).add(new THREE.Vector3(0.481, -1.244, 0.481));
  gear.rotation.y = 0.773;
  props.add(gear);
  const gloves = [left, right, mae.grip('main')!, lou.grip('off')!].map((hand, i) => {
    const glove = mitt(i % 2 === 0);
    glove.rotation.set(-0.288, 0.769, (i % 2 ? 1 : -1) * (i < 2 ? 0.915 : 0.127));
    props.add(glove);
    return { glove, hand };
  });
  const tape = [mae, lou].flatMap(actor => ['l', 'r'].map(side => {
    const linen = wraps(false);
    actor.root.getObjectByName('lowerarm' + side)!.add(linen);
    return linen;
  }));
  const tap = turn(mae, 'upperarml', e(2.823, 0, -0.42), jab);
  const meet = turn(lou, 'upperarmr', e(2.702, 0, 0.415), counter);
  const teacher = turn(mae, 'head', e(-0.43, -0.587), e(-0.254, 0.053, 0.061));
  const student = turn(lou, 'head', e(-0.211, -0.16), e(-0.396, 0.563, -0.142));
  let t = 0, last = false;
  return {
    framing: frame(5.06, 4.27),
    page(n) { last = n === 2; t = 0; },
    tick(dt, still) {
      t = still ? 1 : t + dt;
      const motion = last ? THREE.MathUtils.smoothstep(t, 0.07, 0.48) : 0;
      tap(motion); meet(motion);
      teacher(motion); student(motion);
      for (const { glove, hand } of gloves) props.worldToLocal(hand.getWorldPosition(glove.position));
    },
    dispose() {
      for (const o of [props, ...tape]) { o.removeFromParent(); release(o); }
      reset(); restore();
    },
  };
}
