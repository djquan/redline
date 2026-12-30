import * as THREE from 'three';
import type { NicoLesson } from '../story/director';
import { release } from './assets';
import { inkAndShoe } from './chalk-railway';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

type Actor = Performer['actor'];
const { smoothstep, lerp } = THREE.MathUtils;
const brass = '#dc9443';

function inkBottle() {
  const pot = swatch('caught-ink');
  pot.round('#24214b', 0.16, 0.21, 0.29, 0, 0, 0);
  pot.round(brass, 0.13, 0.13, 0.057, 0, 0.16, 0);
  pot.round('#090723', 0.106, 0.106, 0.015, 0, 0.19, 0);
  pot.round('#fff2c8', 0.188, 0.203, 0.1, 0, -0.03, 0);
  return pot.finish();
}

function catchInk(you: Actor, boy: Actor, props: THREE.Group) {
  const pot = inkBottle(), hand = you.grip('off')!;
  props.add(pot);
  const brace = reachWith(boy, 'r', new THREE.Vector3(0, -1, 1));
  const catchPot = reachWith(you, 'l', new THREE.Vector3(0.3, -1, -1));
  const target = new THREE.Vector3();
  return (t: number) => {
    const bump = Math.sin(Math.PI * smoothstep(t, 0.12, 0.54));
    const tip = smoothstep(t, 0.24, 0.62), fall = smoothstep(t, 0.48, 0.83);
    const caught = smoothstep(t, 0.72, 0.87);
    const wobble = Math.sin(28 * (t - 0.83)) * (1 - smoothstep(t, 0.86, 1.27));
    boy.root.position.z = 12.52 - 0.21 * bump;
    brace(target.set(19.52, 1.12, 12.21 - 0.39 * bump));
    catchPot(target.set(18.56 + 0.81 * tip, 0.78 + tip * 0.53 - fall * 0.25, 12.38));
    hand.getWorldPosition(target);
    target.y += 0.17;
    pot.position.set(19.05, 1.49 - fall * 0.31, 11.71 + tip * 0.53).lerp(target, caught);
    pot.rotation.x = tip * (1 - caught) * 0.85;
    pot.rotation.z = caught * wobble * 0.38;
  };
}

function tuckTicket(you: Actor, boy: Actor, props: THREE.Group) {
  const slip = swatch('return-half');
  slip.panel('#ffd570', 0.406, 0.265, 0.026, 0, 0, 0);
  slip.panel('#9b3328', 0.39, 0.061, 0.035, 0, 0.045, 0);
  for (const x of [-0.11, -0.05, 0.01]) slip.panel('#55445c', 0.029, 0.034, 0.03, x, -0.038, 0);
  const ticket = slip.finish();
  ticket.rotation.set(-0.73, 0.65, -0.29);
  props.add(ticket);
  const arm = reachWith(you, 'l', new THREE.Vector3(0.1, -1, -1));
  const tuck = reachWith(boy, 'r', new THREE.Vector3(-1, -1, 0.2));
  const hand = you.grip('off')!, sleeve = you.root.getObjectByName('lowerarml')!;
  const target = new THREE.Vector3(), start = new THREE.Vector3(19.21, 0.98, 13.66);
  return (t: number) => {
    const offer = smoothstep(t, 0, 0.39), fold = smoothstep(t, 0.19, 0.59), put = smoothstep(t, 0.51, 1.09);
    arm(target.set(18.65 + 0.63 * offer, 0.77 + 0.14 * offer, 13.95));
    hand.getWorldPosition(target).lerp(sleeve.getWorldPosition(ticket.position), 0.06);
    target.y += 0.177;
    ticket.position.lerpVectors(start, target, put);
    ticket.scale.set(1.42 - 0.47 * fold, 1.52 - 0.52 * fold, 1);
    tuck(target.copy(ticket.position).addScalar(0.038));
  };
}

function vault(you: Actor, boy: Actor) {
  const shoulder = you.root.getObjectByName('upperarml')!;
  const push = reachWith(boy, 'r', new THREE.Vector3(0, -1, 1));
  const swing = turn(boy, 'upperarml', e(2.88), e(1.26, 0, -1.13));
  const knee = turn(boy, 'upperlegl', e(3.09), e(1.54, -0.12, -0.2));
  const trail = turn(boy, 'lowerlegr', e(0.11), e(1.49));
  const hand = new THREE.Vector3();
  return (t: number) => {
    // Hold the apex until the player turns the page.
    const leap = smoothstep(t, 0.05, 0.69);
    boy.root.position.set(19.19 - 0.215 * leap, leap * (you.height * 0.48 - 0.6 + 0.39 * (1 - leap)), 12.43 + 0.84 * leap);
    push(shoulder.getWorldPosition(hand));
    swing(leap); knee(leap); trail(leap);
  };
}

function whistle(boy: Actor, props: THREE.Group) {
  const glass = swatch('ringing-glass');
  glass.round('#7ec4d5', 0.121, 0.101, 0.25, 0, 0, 0);
  glass.round('#42788d', 0.108, 0.108, 0.125, 0, -0.047, 0);
  glass.round('#e1faff', 0.128, 0.128, 0.024, 0, 0.124, 0);
  const cup = glass.finish();
  const stool = swatch('window-stool');
  stool.round('#703427', 0.55, 0.48, 0.45, 0, 0.225, 0);
  stool.round(brass, 0.57, 0.57, 0.05, 0, 0.42, 0);
  const step = stool.finish();
  step.position.copy(boy.root.position); boy.root.position.y = 0.45;
  props.add(cup, step);
  const papers = Array.from({ length: 4 }, (_, i) => {
    const leaf = swatch('skidding-page');
    leaf.panel(i % 2 ? '#fff0ba' : '#a1d2d2', 0.47, 0.015, 0.63, 0, 0, 0);
    for (let row = 0; row < 3; row++) leaf.panel('#705041', 0.29, 0.01, 0.018, 0, 0.009, row * 0.07 - 0.17);
    const sheet = leaf.finish();
    props.add(sheet);
    return sheet;
  });
  const sip = reachWith(boy, 'r', new THREE.Vector3(0.44, -1, 0.37));
  const lip = boy.root.getObjectByName('head')!, target = new THREE.Vector3();
  const down = new THREE.Vector3(19.91, 1.474, 11.65);
  return (t: number) => {
    const set = smoothstep(t, 0.54, 1.15);
    lip.localToWorld(target.set(0.02, 0.08, 0.68)).lerp(down, set);
    sip(target);
    boy.grip('main')!.getWorldPosition(cup.position).lerp(down, set);
    cup.rotation.z = 0.46 * (1 - set) + 0.035 * set * Math.sin(t * 40) * (2 - t);
    papers.forEach((sheet, i) => {
      const f = smoothstep(t, 0.26 + i * 0.052, 0.84 + i * 0.06);
      sheet.position.set(18.07 + i * 0.26 + (i - 1.5) * 0.25 * f, 1.36 + i * 0.022 + 0.33 * Math.sin(Math.PI * f), 11.45 - 0.92 * f);
      sheet.rotation.set(0.44 * Math.sin(f * Math.PI), 0.12 + f * (i - 1.7) * 0.51, 0);
    });
  };
}

function parcelRun(boy: Actor, props: THREE.Group) {
  const box = swatch('practice-parcel');
  box.panel('#b96537', 0.52, 0.32, 0.34, 0, 0, 0);
  box.panel('#ffd873', 0.055, 0.336, 0.357, 0, 0, 0);
  box.panel('#ffd873', 0.534, 0.042, 0.357, 0, 0, 0);
  box.cord('#ffd873', 0.014, [[0, 0.16, 0], [0.12, 0.23, 0], [0.08, 0.246, 0.03], [0, 0.16, 0.03], [-0.11, 0.24, 0], [-0.1, 0.17, 0], [0, 0.16, 0]]);
  const parcel = box.finish();
  props.add(parcel);
  const right = reachWith(boy, 'r', new THREE.Vector3(-1, -1, 1));
  const left = reachWith(boy, 'l', new THREE.Vector3(1, -1, 0));
  const hand = new THREE.Vector3();
  let run: (() => void) | undefined;
  return {
    tick(t: number) {
      const there = smoothstep(t, 0, 0.62), back = smoothstep(t, 0.79, 1.59);
      const lift = smoothstep(t, 0.49, 0.82);
      if (t < 1.59) {
        run ??= boy.takeMark(18.8, 12.67, 1.57, {}, 'Running_A');
        boy.root.position.x = 18.8 + 2.77 * (there - back);
        boy.root.position.y = -0.16 * Math.sin(lift * Math.PI);
        boy.face(t < 0.58 ? 23 : 17.61, 13.09, false);
      } else if (run) { run(); run = undefined; }
      const p = boy.root.position;
      parcel.position.set(lerp(21.87, p.x - 0.23, lift), 0.17 + 0.59 * lift, lerp(12.98, p.z + 0.43, lift));
      parcel.rotation.y = -0.48;
      if (t > 0.5) {
        right(hand.copy(parcel.position).setX(parcel.position.x - 0.23));
        left(hand.copy(parcel.position).setX(parcel.position.x + 0.23));
      }
    },
    dispose() { run?.(); },
  };
}

function wakeBell(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, you: Actor, boy: Actor, reply: boolean) {
  const a = set.getObjectByName('drawer-147'), b = set.getObjectByName('drawer-148');
  if (!a || !b) return;
  const visibleA = a.visible, visibleB = b.visible;
  const za = a.position.z, zb = b.position.z;
  a.visible = b.visible = true;
  const anchor = new THREE.Vector3(0, 1.15, 1.36);
  const pencils = [a, b].map((drawer, i) => {
    const pen = swatch('bell-pencil');
    pen.round(i ? '#da4c26' : '#247074', 0.042, 0.042, 1.05, 0, 0.69, 1.36);
    pen.round('#edc573', 0.05, 0.05, 0.056, 0, 1.15, 1.36);
    pen.round('#ffdda1', 0.006, 0.044, 0.117, 0, 1.27, 1.36);
    const stick = pen.finish();
    stick.position.x = i ? 0.179 : -0.179;
    drawer.add(stick);
    return stick;
  });
  const center = a.localToWorld(anchor.clone()).lerp(b.localToWorld(anchor.clone()), 0.5);
  const { x, z } = center;
  const stand = you.takeMark(x + 1.69, z - 0.42, -1.09, { 'head.quaternion': e(0.51, -0.17) });
  const kick = boy.takeMark(x - 1.01, z + 0.27, 2.18, { 'head.quaternion': e(0.12, -0.42) });
  const clean = inkAndShoe(boy);
  const knee = turn(boy, 'upperlegl', e(2.92), e(1.63, 0, -0.23));
  const thread = swatch('drawer-thread');
  thread.panel('#d39a46', 0.026, 0.026, 1, 0, 0, 0);
  const string = thread.finish();
  const bell = swatch('luggage-bell');
  bell.round(brass, 0.061, 0.152, 0.18, 0, -0.117, 0);
  bell.round('#ffda6d', 0.168, 0.168, 0.042, 0, -0.196, 0);
  bell.oval('#774032', 0.047, 0.056, 0.047, 0, -0.235, 0);
  const alarm = bell.finish();
  set.add(string, alarm);
  const start = new THREE.Vector3(), stop = new THREE.Vector3();
  at.set(x, 0.95, z - 0.29);
  let t = 0;
  return closeUp(cast, [you, boy], {
    nameSide: 'above', framing: frame(5.03, 4.14),
    tick(dt, still) {
      t = still || reply ? 2 : Math.min(2, t + dt);
      const shut = smoothstep(t, 0.26, 0.61), spring = smoothstep(t, 0.47, 0.76);
      knee(smoothstep(t, 0, 0.37) - smoothstep(t, 0.65, 1.02));
      // Let the first drawer rebound so the string reads against the wood.
      a.position.z = za - shut * 1.06 + smoothstep(t, 0.59, 0.92) * 0.72;
      b.position.z = zb - (1 - spring) * 1.06;
      you.root.position.set(x + 0.58 + 1.11 * spring, 0, z + 0.34 - 0.76 * spring);
      a.localToWorld(start.copy(anchor).setX(-0.179)); b.localToWorld(stop.copy(anchor).setX(0.179));
      string.position.lerpVectors(start, stop, 0.5);
      string.lookAt(stop);
      string.scale.z = start.distanceTo(stop);
      alarm.position.copy(string.position);
      alarm.rotation.z = Math.sin(25 * t) * spring * (2 - t) * 0.89;
    },
    dispose() {
      a.position.z = za; b.position.z = zb;
      a.visible = visibleA; b.visible = visibleB;
      clean(); kick(); stand();
      for (const part of [string, alarm, ...pencils]) { part.removeFromParent(); release(part); }
    },
  });
}

/** Each demonstration is a single shot. Continue from the final pose on
 * Nico's reply, even if a save was made between the two lines. */
export function drill(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: Performer, set: THREE.Object3D, move: NicoLesson, reply = false) {
  const boy = cast.get('extra-nico')?.actor, you = hero.actor;
  if (!boy) return;
  if (move === 'bell') return wakeBell(at, cast, set, you, boy, reply);
  const counter = move === 'ink' || move === 'glass', race = move === 'race' && !reply;
  const vaulting = move === 'vault' && !reply;
  const left = you.takeMark(counter ? 18.17 : 18.2, counter ? 12.66 : vaulting ? 13.79 : 14.34, vaulting ? 0.69 : 1.54, {
    'head.quaternion': e(vaulting ? 0.11 : 0.18, vaulting ? 0.23 : 0.49),
  });
  const right = boy.takeMark(counter ? 19.84 : move === 'race' ? 18.8 : move === 'ticket' ? 19.19 : 19.68,
    counter || move === 'race' ? 12.67 : move === 'ticket' ? 13.59 : 12.91, vaulting ? -0.02 : -0.27, { 'head.quaternion': e(-0.28, -0.53) });
  const props = new THREE.Group();
  set.add(props);
  if (move === 'vault') {
    const pot = inkBottle();
    pot.position.set(18.72, 1.49, 11.61);
    props.add(pot);
  }
  const clean = inkAndShoe(boy);
  const nod = turn(boy, 'head', e(0.26, -0.55), e(-0.28, -0.53));
  const parcel = move === 'race' ? parcelRun(boy, props) : undefined;
  const act = move === 'ink' ? catchInk(you, boy, props) : move === 'ticket' ? tuckTicket(you, boy, props)
    : vaulting ? vault(you, boy) : move === 'glass' ? whistle(boy, props) : parcel?.tick;
  at.set(race ? 19.99 : 18.94, vaulting ? 1.54 : 1.1, counter ? 12.26 : race ? 12.97 : 13.56);
  let t = 0;
  return closeUp(cast, [you, boy], {
    framing: frame(race ? 6.27 : counter ? 5.2 : 4.68, race ? 5.75 : 4.17), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : Math.min(2, t + dt);
      nod(smoothstep(t, reply ? 0.07 : 0.84, reply ? 0.47 : 1.32));
      act?.(reply ? 2 : t);
    },
    dispose() {
      parcel?.dispose(); left(); right(); clean();
      props.removeFromParent(); release(props);
    },
  });
}
