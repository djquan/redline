import * as THREE from 'three';
import type { DrivingShot } from '../story/director';
import { release } from './assets';
import { inkAndShoe } from './chalk-railway';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

const brass = '#e1a34a', iron = '#25313f', red = '#ae3421';
const smooth = THREE.MathUtils.smoothstep;

/** Set the practice handle on the footplate so even a short pupil can reach it. */
function brakeStand() {
  const rail = swatch('practice-step');
  rail.panel(iron, 3.12, 0.18, 1.58, 28.23, 0.82, 6.54);
  rail.panel(brass, 3.12, 0.07, 0.09, 28.23, 0.85, 7.33);
  for (const x of [27, 29.52]) rail.panel(iron, 0.13, 0.83, 0.16, x, 0.414, 6.39);
  rail.panel(iron, 0.57, 0.66, 0.52, 28.97, 1.24, 6.72);
  rail.panel(brass, 0.62, 0.099, 0.58, 28.97, 1.57, 6.72);
  rail.panel(red, 0.28, 0.4, 0.36, 28.97, 1.69, 6.72);
  rail.round(brass, 0.123, 0.123, 0.44, 28.97, 1.77, 6.72).rotation.z = Math.PI / 2;
  const step = rail.finish();
  const arm = swatch('practice-brake');
  arm.panel(iron, 0.108, 0.69, 0.11, 0, 0.345, 0);
  arm.round(brass, 0.096, 0.096, 0.56, 0, 0.69, 0).rotation.z = Math.PI / 2;
  arm.round('#722826', 0.109, 0.109, 0.33, 0, 0.69, 0).rotation.z = Math.PI / 2;
  const handle = arm.finish();
  handle.position.set(28.97, 1.77, 6.72);
  step.add(handle);
  return { step, handle };
}

export function drivingLesson(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: string, beat: DrivingShot['driving']) {
  const birdie = cast.get('extra-driver')?.actor;
  const pupil = (cast.get('extra-pupil') ?? cast.get(hero))?.actor;
  if (!birdie || !pupil) return;
  const asking = beat === 'raise' || beat === 'raised';
  const scars = beat === 'hands';
  const left = pupil.takeMark(28.1, scars ? 6.61 : 6.87, 1.38, { 'head.quaternion': e(-0.24, 0.31) });
  pupil.root.position.y = 0.91;
  const right = birdie.takeMark(scars ? 28.99 : 29.36, scars ? 5.89 : 5.81, 0.12, { 'head.quaternion': e(-0.4, -0.42) });
  birdie.root.position.y = 1.46;
  const { step, handle } = brakeStand();
  set.add(step);
  const amos = pupil.look.features.includes('inked-oilskin');
  const grip = reachWith(pupil, amos ? 'l' : 'r', new THREE.Vector3(0.1, -1, amos ? -1.8 : 1.8));
  const point = reachWith(birdie, 'r', new THREE.Vector3(-1, -1, 0.3));
  const raise = reachWith(pupil, 'r', new THREE.Vector3(-0.2, -0.5, 1));
  const watch = turn(birdie, 'head', e(-0.14, -0.21), e(-0.53, -0.49));
  const target = new THREE.Vector3();
  at.set(28.68, 2.21, 6.41);
  let time = 0;
  return closeUp(cast, [pupil, birdie], {
    framing: frame(4.88, 4.2), nameSide: 'above',
    tick(dt, still) {
      time = still ? 1 : Math.min(1, time + dt);
      const motion = smooth(time, 0.07, 0.57);
      const lifting = beat === 'press' ? 1 - motion : beat === 'lift' ? motion : beat === 'ready' ? 1 : 0;
      handle.rotation.z = 0.99 - lifting * 0.41;
      handle.localToWorld(target.set(0, 0.69, 0));
      if (scars) target.set(28.56, 2.22, 6.42);
      grip(target);
      if (beat === 'press') {
        point(target.addScalar(0.1));
        watch(0);
      } else if (asking) {
        const t = beat === 'raise' ? motion : 1;
        raise(target.set(28.29 + 0.12 * t, 1.62 + 1.02 * t, 7.25 + Math.sin(t * Math.PI) * 0.18));
        watch(t);
      } else if (scars) {
        pupil.grip('main')!.getWorldPosition(target);
        point(target);
      }
    },
    dispose() { left(); right(); step.removeFromParent(); release(step); },
  });
}

export function twoCoats(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const child = cast.get('extra-nico')?.actor, pupil = cast.get('extra-flowers')?.actor;
  if (!child || !pupil) return;
  const left = child.takeMark(17.62, 5.71, 0.03, { 'head.quaternion': e(0, -0.18) });
  child.root.position.y = 1.46;
  const right = pupil.takeMark(15.97, 6.74, 1.46, { 'head.quaternion': e(-0.66, 0.16) });
  const clean = inkAndShoe(child);
  const show = reachWith(child, 'r', new THREE.Vector3(-1, -0.35, 0.25));
  const wave = reachWith(child, 'l', new THREE.Vector3(1, -0.35, 0.25));
  const point = new THREE.Vector3();
  let time = 0;
  at.set(16.83, 1.77, 6.22);
  return closeUp(cast, [child, pupil], {
    framing: frame(5.25, 4.34), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const lift = smooth(time, 0.11, 0.74);
      show(point.set(16.92, 2.22 + 0.3 * lift, 6.18));
      wave(point.set(18.29, 2.18 + 0.22 * lift, 6.24));
    },
    dispose() { clean(); left(); right(); },
  });
}

export function dashboardPear(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const fruit = set.getObjectByName('motor-2')?.getObjectByName('dashboard-pear');
  if (!fruit) return;
  fruit.getWorldPosition(at);
  at.y += 0.26;
  return closeUp(cast, [], { framing: frame(2.1, 1.62), nameSide: 'above', tick() {}, dispose() {} });
}

/** The lamps share one draw. Fill it in car order, leaving the last bulb under Mila’s control. */
export function checkLights(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, testing: boolean) {
  const lamps = set.getObjectByName('brake-bank');
  const row = lamps?.children[0] as THREE.Mesh | undefined;
  if (!lamps || !row?.geometry.index) return;
  lamps.localToWorld(at.set(0, 3.12, 0.58));
  const geometry = row.geometry, count = row.geometry.index.count;
  let time = 0;
  return closeUp(cast, [], {
    framing: frame(8.46, 6.97), nameSide: 'above',
    tick(dt, still) {
      if (!testing) return;
      time = still ? 2 : Math.min(2, time + dt);
      geometry.setDrawRange(0, Math.min(29, 1 + Math.floor(time * 23)) * (count / 29));
    },
    dispose() { geometry.setDrawRange(0, Infinity); },
  });
}
