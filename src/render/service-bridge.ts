import * as THREE from 'three';
import type { Actor } from './actor';
import { flowersCase } from './flowers-case';
import { highCoach } from './high-road';
import { batchSolids, box, glow, mat, sign } from './solids';

const { smoothstep } = THREE.MathUtils;

/** The passengers are on the far side of the west inspection pit. The bridge
 * can only extend after the fight, when nobody needs the combat grid. */
export function serviceBridge(set: THREE.Group) {
  // On this route the car occupies the solid strip normally reserved for
  // the exchange, so the hound race still uses the exact same collision map.
  const exchange = set.getObjectByName('depot-exchange');
  if (exchange) exchange.visible = false;
  const car = highCoach(true), metal = mat('#495160'), gold = mat('#e29c37'), dark = mat('#191923');
  car.name = 'stalled-train';
  car.rotation.y = Math.PI / 2;
  car.position.set(-0.06, -1.18, 12);
  box(car, 2.27, 3.6, 0.14, 0, 1, 1.92, dark);
  box(car, 2.32, 0.21, 0.59, 0, 1.12, 1.97, gold);
  box(car, 2.42, 0.55, 0.1, 0, 4.54, 1.91, sign([{ text: 'CAR  3', size: 89 }], 2.42, 0.55, '#24313c'));
  set.add(car);
  const span = new THREE.Group(), lights = new THREE.Group();
  span.name = 'pit-bridge';
  span.position.set(18.2, 0.01, 13);
  lights.name = 'exit-lights';
  lights.visible = false;
  const lit = glow('#ffe6ae', 1.24);
  set.add(span, lights);
  box(span, 6.4, 0.11, 1.9, -3.2, 0, 0, metal);
  for (let i = 0; i < 16; i++) box(span, 0.11, 0.032, 1.68, -0.19 - i * 0.4, 0.11, 0, dark);
  for (const side of [-1, 1]) {
    const z = side * 0.93;
    for (let j = 0; j < 5; j++) box(span, 0.085, 1.11, 0.084, -0.12 - j * 1.54, 0, z, gold);
    for (const h of [0.1, 1.08]) box(span, 6.4, 0.1, 0.093, -3.2, h, z, gold);
    for (let j = 0; j < 10; j++) box(lights, 0.8, 0.065, 0.16, 2.65 + j, 0.025, 12 + 0.1 * j + z, lit);
    for (let j = 0; j < 6; j++) box(lights, 0.81, 0.068, 0.15, 12.5 + j, 0.15, 13 + z, lit);
  }
  batchSolids(span, [gold, metal, dark]);
  batchSolids(lights);
  span.scale.x = 0;
  const bag = flowersCase(false);
  bag.name = 'depot-case';
  bag.visible = false;
  bag.position.set(18.89, 0.03, 14.68);
  set.add(bag);
  return { span, lights, bag };
}

export function leaveTrain(cast: ReadonlyMap<string, { actor: Actor }>) {
  const queue = ['rider-1', 'rider-3', 'rider-2', 'rider-4', 'may'].map((name, i) => {
    const actor = cast.get('extra-' + name)?.actor;
    if (!actor) return;
    const end = actor.root.position.clone();
    let moving = false;
    return (t: number) => {
      const u = Math.min(1, Math.max(0, (t - i * 0.092) / 0.632));
      const x = 1.95 + u * 21.05, step = smoothstep(x, 18, 23);
      actor.root.visible = u > 0;
      if (!actor.root.visible) return;
      if (u === 1) {
        actor.root.position.copy(end);
        if (moving) actor.rest();
        moving = false;
        actor.face(name === 'may' ? 21 : 19, name === 'may' ? 11 : 13, true);
        return;
      }
      actor.root.position.set(Math.min(18, x) + step * (end.x - 18), x > 11.7 && x < 18.25 ? 0.14 : 0, 12 + smoothstep(x, 2, 11) + step * (end.z - 13));
      if (!moving) { actor.stroll(); moving = true; }
      actor.face(x < 18 ? 19 : end.x, x < 18 ? 13 : end.z, true);
    };
  });
  return (t: number) => { for (const person of queue) person?.(t); };
}
