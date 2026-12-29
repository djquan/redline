import type { Object3D } from 'three';
import type { Look } from '../rules/look';
import { box, sign } from './solids';
import { swatch } from './wardrobe';

type Driver = { name: string; look: Look };
export type Cab = { adult: Driver; child?: Driver };

function pear(bitten: boolean) {
  const { oval, panel, finish } = swatch('dashboard-pear');
  panel('#815031', 0.59, 0.09, 0.54, 0, 0, 0);
  oval('#d7b429', 0.194, 0.17, 0.18, 0, 0.205, 0);
  oval('#e4c33e', 0.133, 0.19, 0.135, 0, 0.322, 0);
  panel('#642b21', 0.044, 0.17, 0.047, 0.027, 0.54, 0, -0.36);
  oval('#5f9d32', 0.128, 0.051, 0.077, -0.079, 0.531, 0).rotation.z = -0.42;
  if (bitten) oval('#fff4c8', 0.113, 0.12, 0.07, 0.082, 0.305, 0.1).name = 'bite';
  const fruit = finish();
  fruit.position.set(3.61, 3.97, 2.46);
  return fruit;
}

export function dressCars(train: Object3D, item: 'adult-board' | 'dashboard-pears') {
  for (const car of train.children) {
    if (item === 'adult-board') {
      if (car.getObjectByName('adults-only')) continue;
      const board = sign([{ text: 'ADULTS ONLY', size: 67 }], 4.24, 0.84, '#652545');
      box(car, 4.24, 0.84, 0.06, -1.22, 4.89, 2.45, board).name = 'adults-only';
    } else if (!car.getObjectByName('dashboard-pear')) car.add(pear(car.name === 'motor-2'));
  }
}

// Waist-up figures with their elbows resting on the sill. The rail and the open sash stay put.
function driver(person: Driver, child: boolean) {
  const { panel, oval, round, finish } = swatch(child ? 'child-driver' : 'volunteer-driver');
  const { skin, cloth, hair, accent, features } = person.look;
  const ink = '#291c26';
  oval(cloth, 0.465, 0.308, 0.245, 0, 0.114, 0);
  panel(accent, 0.115, 0.275, 0.037, 0, 0.16, 0.228, -0.16);
  oval(skin, 0.366, 0.376, 0.325, 0, 0.618, 0);
  oval(hair, 0.39, 0.25, 0.333, 0, 0.802, -0.053);
  oval(hair, 0.285, 0.109, 0.148, -0.12, 0.87, 0.19).rotation.z = 0.34;
  for (const side of [-1, 1]) {
    oval(skin, 0.086, 0.103, 0.072, side * 0.346, 0.56, 0.03);
    oval(cloth, 0.177, 0.123, 0.224, side * 0.382, 0.04, 0.126);
    oval(skin, 0.111, 0.105, 0.117, side * 0.304, 0.05, 0.319);
    if (features.includes('glasses')) {
      oval(ink, 0.125, 0.11, 0.044, side * 0.148, 0.61, 0.301);
      oval('#f4d6a7', 0.098, 0.085, 0.036, side * 0.148, 0.61, 0.32);
    }
    oval(ink, 0.038, 0.061, 0.032, side * 0.148 + 0.02, 0.61, features.includes('glasses') ? 0.34 : 0.289);
    if (features.includes('braids')) {
      for (let n = 0; n < 4; n++) oval(hair, 0.08, 0.092, 0.09, side * (0.35 + 0.014 * n), 0.51 - n * 0.108, 0.12);
    }
  }
  if (features.includes('beard')) oval(hair, 0.294, 0.198, 0.189, 0, 0.367, 0.142);
  if (features.includes('cap') || person.look.headgear) {
    round(cloth, 0.394, 0.353, 0.188, 0, 0.963, 0);
    oval(ink, 0.36, 0.047, 0.29, 0, 0.86, 0.202);
    panel(accent, 0.105, 0.104, 0.048, 0, 0.956, 0.369, 0.785);
  }
  const actor = finish();
  actor.userData.driver = person.name;
  actor.position.set(child ? 1.81 : 4.28, 4.035, 2.395);
  actor.rotation.y = child ? 0.67 : 0.34;
  if (child) actor.scale.setScalar(0.83);
  return actor;
}

export function seatDrivers(train: Object3D, crew: Cab[]) {
  crew.forEach(({ adult, child }, i) => {
    const car = train.getObjectByName('motor-' + (i + 1));
    if (!car || car.getObjectByName('volunteer-driver')) return;
    const { panel, finish } = swatch('open-sashes');
    for (const x of child ? [1.81, 4.17] : [4.17]) {
      panel('#192337', 1.636, 1.23, 0.038, x, 4.593, 2.35);
      panel('#c6853d', 1.78, 0.1, 0.45, x, 3.945, 2.433);
    }
    car.add(finish(), driver(adult, false));
    if (child) car.add(driver(child, true));
  });
}

export function takingTheStrain(train: Object3D) {
  const riders = train.children.flatMap(car => {
    const number = Number(car.name.slice('motor-'.length));
    return car.children.filter(o => o.name === 'volunteer-driver' || o.name === 'child-driver')
      .map(actor => ({ actor, delay: (number - 1) * 0.082 + (actor.name === 'child-driver' ? 0.04 : 0) }));
  });
  return (t: number) => {
    for (const { actor, delay } of riders) {
      const phase = Math.max(0, Math.min(1, (t - delay) * 2));
      actor.rotation.z = 0.14 * Math.sin(2 * Math.PI * phase) * (1 - phase);
    }
  };
}
