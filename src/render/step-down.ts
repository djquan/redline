import * as THREE from 'three';
import type { StepBeat } from '../story/director';
import { release } from './assets';
import { inkAndShoe } from './chalk-railway';
import { printedFace } from './closeup';
import { littleSteps } from './eleven';
import { closeUp, e, frame, reachWith, type Performer } from './performance';
import { operatorCap } from './uniform';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;
const { smoothstep } = THREE.MathUtils;

/** The forty-seventh passenger, still asleep when the doors open. */
function arrival(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const mother = cast.get('extra-mother')?.actor, pella = cast.get('extra-pella')?.actor;
  if (!mother || !pella) return;
  const a = mother.takeMark(21.06, 8.42, 1.13, { 'head.quaternion': e(0.19, -0.46, 0.07) });
  const b = pella.takeMark(22.54, 7.48, -0.29, { 'head.quaternion': e(0.19, -0.18) });
  const { oval, cord, finish } = swatch('last-passenger');
  oval('#a8c7bd', 0.27, 0.44, 0.23, 0, -0.17, 0);
  oval('#fff2cf', 0.236, 0.246, 0.21, 0, 0.19, 0);
  oval('#d8946c', 0.183, 0.161, 0.16, 0, 0.176, 0.096);
  for (const side of [-1, 1]) {
    const x = side * 0.07;
    cord('#4b2d23', 0.012, [[x - 0.03, 0.18, 0.233], [x, 0.166, 0.247], [x + 0.03, 0.18, 0.233]]);
    oval('#e5ddac', 0.267, 0.084, 0.192, 0, -0.18 + side * 0.12, 0.046).rotation.z = side * 0.47;
  }
  const baby = finish();
  baby.rotation.set(-0.42, 0.47, 0.21, 'YXZ');
  set.add(baby);
  const hold = reachWith(mother, 'l', new THREE.Vector3(1, -0.54, 0.18));
  const support = reachWith(mother, 'r', new THREE.Vector3(-0.38, -0.72, 0.9));
  const target = new THREE.Vector3();
  at.set(21.82, 1.37, 8.17);
  let t = 0;
  return closeUp(cast, [mother, pella], {
    framing: frame(4.36, 3.46), nameSide: 'above',
    tick(dt, still) {
      t = still ? 0 : t + dt;
      baby.position.set(21.72 + Math.sin(t * 2.71) * 0.037, 1.38 + Math.sin(2 * t) * 0.021, 8.52);
      hold(baby.localToWorld(target.set(0.19, -0.19, 0.09)));
      support(baby.localToWorld(target.set(-0.15, -0.31, 0.1)));
    },
    dispose() { a(); b(); baby.removeFromParent(); release(baby); },
  });
}

function passHat(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: 'pass' | 'hat' | 'watch') {
  const nico = cast.get('extra-nico')?.actor, may = cast.get('extra-flowers')?.actor;
  if (!nico || !may) return;
  const watch = beat === 'watch';
  const clean = inkAndShoe(nico);
  const a = nico.takeMark(watch ? 23.13 : 17.24, watch ? 7.35 : 5.49, 0.11, { 'head.quaternion': e(watch ? -0.24 : 0.21, -0.32) });
  if (!watch) nico.root.position.y = 1.46;
  const b = may.takeMark(watch ? 21.71 : 15.91, watch ? 8.64 : 7.03, watch ? 1.37 : 1.28, { 'head.quaternion': e(watch ? 0.12 : -0.31, 0.31) });
  const cap = operatorCap({ ...nico.look, cloth: '#293459', accent: '#e6ae4c' });
  cap.scale.setScalar(watch ? 1 : 0.79);
  if (watch) may.root.getObjectByName('head')!.add(cap);
  else set.add(cap);
  const give = reachWith(nico, 'r', new THREE.Vector3(-1, -1, 0.4));
  const take = reachWith(may, 'l', new THREE.Vector3(0.87, -0.56, -1));
  const target = new THREE.Vector3();
  at.set(watch ? 22.46 : 16.78, watch ? 1.29 : 1.69, watch ? 8.01 : 6.47);
  let t = 0;
  return closeUp(cast, [nico, may], {
    framing: frame(4.85, watch ? 3.88 : 4.66), nameSide: 'above',
    tick(dt, still) {
      if (watch) return;
      t = still ? 2 : Math.min(2, t + dt);
      const pass = beat === 'hat' ? smoothstep(t, 0.06, 1.09) : 0;
      cap.position.set(16.86 - 0.2 * pass, 1.38 - pass * 0.49, 6.08 + 0.29 * pass);
      cap.rotation.set(0.12, 0.74, 0.09 - 0.12 * pass);
      give(cap.localToWorld(target.set(0.56, 1.02, -0.11)));
      if (beat === 'hat') take(cap.localToWorld(target.set(-0.62, 0.84, -0.02)));
    },
    dispose() { cap.removeFromParent(); release(cap); clean(); a(); b(); },
  });
}

function roll() {
  return printedFace('relief-book', new THREE.PlaneGeometry(1.24, 0.97), 496, 388, g => {
    g.fillStyle = '#46352e'; g.fillRect(0, 0, 496, 388);
    g.fillStyle = '#fff0c2'; g.fillRect(12, 12, 472, 364);
    g.strokeStyle = '#8d9b96'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(40, 112 + 77 * i); g.lineTo(455, 112 + 77 * i); g.stroke(); }
    g.fillStyle = '#27304a'; g.font = 'bold 57px Georgia, serif';
    g.fillText('CAR ONE', 61, 82);
    g.font = 'italic 52px Georgia, serif'; g.fillText('Birdie Bell', 68, 174);
  });
}

function signOff(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, hero: string, pocket: boolean) {
  const pupil = (cast.get('extra-pupil') ?? cast.get(hero))?.actor, birdie = cast.get('extra-driver')?.actor;
  if (!pupil || !birdie) return;
  const a = pupil.takeMark(27.94, 7.03, 1.06, { 'head.quaternion': e(-0.27, 0.07) });
  const b = birdie.takeMark(29.02, 5.62, 0.03, { 'head.quaternion': e(0.31, -0.17) });
  birdie.root.position.y = 1.46;
  const pad = roll();
  pad.position.set(28.86, 1.45, 6.77);
  pad.rotation.set(-1.21, 0.65, -0.11, 'YXZ');
  const stamp = swatch('amos-stamp');
  stamp.panel('#6a3426', 0.3, 0.09, 0.21, 0, 0, 0);
  stamp.round('#d49432', 0.05, 0.08, 0.15, 0, 0.107, 0);
  stamp.oval('#b3482c', 0.09, 0.12, 0.096, 0, 0.2, 0);
  const seal = stamp.finish();
  seal.visible = pupil.look.features.includes('inked-oilskin');
  set.add(pad, seal);
  const lift = reachWith(pupil, 'r', new THREE.Vector3(-0.08, -0.63, 0.88));
  const hold = reachWith(pupil, 'l', new THREE.Vector3(-0.26, -0.87, -0.73));
  const point = reachWith(birdie, 'r', new THREE.Vector3(-0.6, 0.14, 0.71));
  const target = new THREE.Vector3();
  at.set(28.54, 1.61, 6.49);
  let t = 0;
  return closeUp(cast, [pupil, birdie], {
    framing: frame(4.87, 4.67), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : Math.min(2, t + dt);
      const put = pocket ? smoothstep(t, 0.05, 0.92) : 0;
      hold(pad.localToWorld(target.set(-0.36, -0.4, 0)));
      point(pad.localToWorld(target.set(-0.32, 0.19, 0.07)));
      lift(target.set(28.71 - put * 0.67, 1.87 - put * 0.98, 7.59 - put * 0.22));
      pupil.grip('main')!.getWorldPosition(seal.position);
      seal.position.y -= 0.16;
      if (pocket) seal.visible = put < 0.94;
    },
    dispose() { a(); b(); for (const item of [seal, pad]) { item.removeFromParent(); release(item); } },
  });
}

function takeStep(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, hero: string, beat: StepBeat) {
  const birdie = cast.get('extra-driver')?.actor, you = cast.get(hero)?.actor;
  if (!birdie || !you) return;
  const waiting = beat === 'rail', down = beat === 'down' || beat === 'landed', blocks = beat === 'blocks' || beat === 'landed';
  const a = you.takeMark(27.32, 8.46, 1.48, { 'head.quaternion': e(waiting ? -0.18 : 0.14, 0.09) });
  const b = birdie.takeMark(29.08, 5.66, 0.19, { 'head.quaternion': e(0.22, -0.16) });
  const wood = swatch(blocks ? 'brannoch-blocks' : 'car-one-step');
  wood.panel('#3c3a42', 2.26, 0.15, 0.79, 28.99, 0.92, 6.28);
  wood.panel('#db9d40', 2.26, 0.056, 0.08, 28.99, 0.95, 6.68);
  wood.panel('#34323a', 1.98, 0.145, 0.65, 28.99, 0.47, 6.82);
  wood.panel('#db9d40', 1.98, 0.06, 0.07, 28.99, 0.51, 7.15);
  for (const x of [28.18, 29.8]) wood.panel('#242b3e', 0.12, 1.21, 0.17, x, 0.61, 6.03).rotation.x = -0.77;
  if (blocks) for (const x of [28.74, 29.19]) {
    wood.panel('#c57539', 0.43, 0.29, 0.61, x, 0.145, 7.4);
    wood.panel('#f2ba75', 0.42, 0.055, 0.62, x, 0.29, 7.4);
    wood.panel('#613e2c', 0.094, 0.045, 0.64, x, 0.33, 7.4);
  }
  const stairs = wood.finish();
  set.add(stairs);
  const walk = littleSteps(birdie);
  const ledge = reachWith(birdie, 'l', new THREE.Vector3(0.85, -0.41, 0.19));
  const catchHer = reachWith(you, 'l', new THREE.Vector3(-0.61, -0.69, 0.41));
  const hand = reachWith(birdie, 'r', new THREE.Vector3(0.71, -0.74, 0.24));
  const rail = new THREE.Vector3(29.87, 2.32, 5.46), target = new THREE.Vector3();
  at.set(28.46, waiting ? 1.32 : 1.1, waiting ? 7 : 7.59);
  let t = 0;
  return closeUp(cast, [you, birdie], {
    framing: frame(5.57, 5.19), nameSide: 'above',
    tick(dt, still) {
      t = still ? 3 : Math.min(3, t + dt);
      const travel = waiting ? 0 : down ? 1 : smoothstep(t, beat === 'wait' ? 0.53 : 0.07, beat === 'pear' ? 1.11 : 1.97);
      const step = travel * 4, cycle = step % 1;
      const arc = Math.sin(cycle * Math.PI);
      const rise = blocks && step > 2 ? (step < 3 ? 0.54 - 0.21 * cycle : 0.33 * (4 - step))
        : Math.max(0, 1.46 - 0.46 * step - 0.08 * Math.max(0, step - 2));
      birdie.root.position.set(29.08 - travel * 0.29, rise + arc * (blocks && step > 3 ? 0.2 : 0.083), 5.66 + travel * 2.29);
      birdie.face(29.19 - 0.71 * smoothstep(travel, 0.56, 1), 8.91, true);
      walk(Math.sin(step * Math.PI) * 0.84);
      if (step < 1) ledge(rail);
      if (beat === 'hand' || beat === 'wait') {
        catchHer(target.set(28.15, 1.46 - 0.48 * travel, 7.35 + 0.74 * travel));
        you.grip('off')!.getWorldPosition(target);
        if (travel > 0.14) hand(target);
      }
    },
    dispose() { a(); b(); stairs.removeFromParent(); release(stairs); },
  });
}

export function stepDown(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, hero: string, beat: StepBeat) {
  if (beat === 'arrival') return arrival(at, cast, set);
  if (beat === 'pass' || beat === 'hat' || beat === 'watch') return passHat(at, cast, set, beat);
  if (beat === 'book' || beat === 'pocket') return signOff(at, cast, set, hero, beat === 'pocket');
  return takeStep(at, cast, set, hero, beat);
}
