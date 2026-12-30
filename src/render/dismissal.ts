import * as THREE from 'three';
import type { DismissalBeat } from '../story/director';
import { release } from './assets';
import { inkAndShoe } from './chalk-railway';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { tooth } from './two-silver';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;
const { smoothstep } = THREE.MathUtils;

function speak(at: THREE.Vector3, cast: Cast, beat: 'salt' | 'amos' | 'called') {
  const talking = beat !== 'salt';
  const child = cast.get(talking ? 'extra-nico' : 'extra-mila')?.actor;
  const adult = cast.get(talking ? 'extra-sutter' : 'extra-salt')?.actor;
  const birdie = talking ? cast.get('extra-driver')?.actor : undefined;
  if (!child || !adult) return;
  const x = talking ? 18.24 : 11.54, z = talking ? 5.12 : 4.26;
  const gap = birdie ? 1.33 : 0.82;
  const marks = [
    adult.takeMark(x + gap, z - gap, talking ? 0.58 : 0.07, { 'head.quaternion': e(talking ? 0.04 : 0.27, talking ? -0.42 : -0.28) }),
    child.takeMark(x - gap, z + gap, 1.5, { 'head.quaternion': e(-0.32, 0.23) }),
  ];
  const company = [adult, child];
  if (birdie) {
    marks.push(birdie.takeMark(x - 0.41, z - 0.41, 1.26, { 'head.quaternion': e(-0.19, 0.17) }));
    company.push(birdie);
  }
  const clean = talking ? inkAndShoe(child) : undefined;
  const raise = beat === 'called' ? reachWith(adult, 'r', new THREE.Vector3(-1, -0.25, 0.3)) : undefined;
  const cover = beat === 'called' ? reachWith(adult, 'l', new THREE.Vector3(1, -1, 0)) : undefined;
  const head = adult.root.getObjectByName('head')!;
  const hand = new THREE.Vector3();
  at.set(x, 1.07, z);
  return closeUp(cast, company, {
    framing: frame(birdie ? 6 : 4.5, 3.78), nameSide: 'above',
    tick() {
      // Sutter waits to be called on, exactly as Nico showed him at the press.
      raise?.(hand.set(x + gap - 1.3, 2.06, z - gap + 1.21));
      cover?.(head.localToWorld(hand.set(0.04, 0.19, 0.58)));
    },
    dispose() { clean?.(); marks.forEach(reset => reset()); },
  });
}

function home(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: DismissalBeat) {
  const nico = cast.get('extra-nico')?.actor, dog = cast.get('extra-shoe')?.actor;
  const head = dog?.root.getObjectByName('animal-head');
  if (!dog || !nico || !head) return;
  const enter = beat === 'door', chin = beat === 'chin' || beat === 'name';
  const a = nico.takeMark(17.41, 6.48, 1.49, { 'head.quaternion': e(0.36, 0.08) });
  const b = dog.takeMark(18.65, 5.96, -0.96, {});
  const clean = inkAndShoe(nico);
  const paws = swatch('shoe-trail');
  for (let i = 0; i < 5; i++) {
    const x = 18.92 + 0.48 * i, z = 5.94 - i * 0.36;
    paws.oval('#312139', 0.107, 0.01, 0.08, x, 0.012, z);
    for (const s of [-1, 0, 1]) paws.oval('#312139', 0.037, 0.011, 0.041, x - 0.092 + 0.04 * s, 0.012, z + 0.081 + s * 0.059);
  }
  const tracks = paws.finish();
  set.add(tracks);
  const body = head.parent!, legs = dog.root.getObjectsByProperty('name', 'animal-leg');
  const lean = turn(nico, 'spine', e(0), e(0.2));
  const stroke = reachWith(nico, 'r', new THREE.Vector3(0.6, -0.62, 1));
  const target = new THREE.Vector3();
  at.set(enter ? 18.59 : 18.12, chin ? 0.73 : 0.89, 6.17);
  let time = 0;
  return closeUp(cast, [nico, dog], {
    framing: enter ? frame(6.52, 4.29) : chin ? frame(3.52, 2.81) : frame(4.31, 3.26), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2 : Math.min(2, time + dt);
      const run = enter ? 1 - smoothstep(time, 0, 1.52) : 0;
      const bow = beat === 'name' ? 1 : chin ? smoothstep(time, 0.06, 0.86) : 0;
      const stride = Math.sin(16 * time) * Math.min(run * 5, 1);
      dog.root.position.set(18.65 + run * 2.42 - 0.29 * bow, 0.073 * Math.abs(stride), 5.96 - run * 1.86 + 0.18 * bow);
      body.rotation.x = 0.34 * bow;
      body.position.y = -0.16 * bow;
      body.position.z = -0.21 * bow;
      head.rotation.x = 0.34 * bow - 0.08;
      head.rotation.z = 0.18 * (1 - bow);
      legs.forEach((leg, i) => {
        leg.rotation.x = (i === 0 || i === 3 ? 1 : -1) * stride * 0.71 - bow * (i < 2 ? 1.21 : 0.33);
      });
      if (chin) {
        lean(bow);
        stroke(head.localToWorld(target.set(0.17, 0.35, -0.24)));
      }
    },
    dispose() { a(); b(); clean(); tracks.removeFromParent(); release(tracks); },
  });
}

function firstTooth(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: DismissalBeat) {
  const child = cast.get('extra-driver')?.actor, mum = cast.get('extra-sylvie')?.actor;
  if (!child || !mum) return;
  const ow = beat === 'ow', near = beat === 'tooth';
  const a = child.takeMark(18.76, 6.85, 1.18, { 'head.quaternion': e(ow ? -0.12 : 0.27, -0.21) });
  const b = mum.takeMark(19.9, 5.79, 0.02, { 'head.quaternion': e(0.33, -0.22) });
  const prize = tooth();
  set.add(prize);
  const reach = reachWith(child, 'r', new THREE.Vector3(-0.31, -0.84, 0.71));
  const hand = new THREE.Vector3(), target = new THREE.Vector3();
  at.set(19.34, near ? 1.04 : 1.18, near ? 7.18 : 6.34);
  let t = 0;
  return closeUp(cast, near ? [child] : [child, mum], {
    framing: near ? frame(2.43, 2.18) : frame(4.11, 3.62), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : Math.min(2, t + dt);
      const open = ow ? 0 : near ? smoothstep(t, 0, 0.78) : 1;
      reach(target.set(19.12 + open * 0.28, 1.33 - open * 0.47, 7.06 + open * 0.18));
      child.grip('main')!.getWorldPosition(hand);
      prize.position.copy(hand);
      prize.position.y += 0.151;
      prize.rotation.set(0.05, 0.69, -0.26);
      prize.visible = open > 0.41;
    },
    dispose() { a(); b(); prize.removeFromParent(); release(prize); },
  });
}

export function schoolClock(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const minute = set.getObjectByName('school-minute');
  if (!minute) return;
  minute.getWorldPosition(at);
  return closeUp(cast, [], {
    framing: frame(3.29, 2.83), nameSide: 'above', tick() {}, dispose() {},
  });
}

export function dismissal(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: DismissalBeat) {
  if (beat === 'clock') return schoolClock(at, cast, set);
  if (beat === 'salt' || beat === 'amos' || beat === 'called') return speak(at, cast, beat);
  if (beat === 'ow' || beat === 'tooth' || beat === 'double') return firstTooth(at, cast, set, beat);
  return home(at, cast, set, beat);
}
