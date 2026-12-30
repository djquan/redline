import { showCarbon } from './carbon';
import { burningRecord, lastCrumb, shiftWorkers } from './mornings';
import { askToPlay, noseFlick, numberFour } from './bell-friend';
import { hourTogether } from './an-hour';
import { firstArrival, handshake, scratchEars, windowAnswer } from './night-porter';
import { looseWire } from './glass-cord';
import { movingDay, windowWave } from './eighth';
import { callAnchovy, foundAda, lowerChair, oneLastStep, schoolBell } from './street-arrival';
import { releaseJaw } from './release-jaw';
import { atTheCounter, twoSilver } from './two-silver';
import { betweenFloors, listenIn, passErrand, readTrail } from './between-floors';
import { clancy, fitting, punchTicket, matchingHands } from './depot';
import { meetAtLift, receiveBag } from './school-bag';
import { takeCabKeys } from './street-brake';
import { halfHouse } from './half-house';
import { playFetch } from './fetch';
import { connectCall } from './connect-call';
import { leftHands, writeEm } from './window-ink';
import { rideOtherLine } from './other-line';
import { countSeconds } from './signal-box';
import { lastMinute, twentyMiles, windHour } from './club-clock';
import { emptySetting, firstBite, lastBowl, measureAda, wrongSupper } from './club';
import { atTheTable, floorboards, showOfHands, testimony } from './town-hall';
import { anOnBoard } from './barley';
import { porter } from './porter';
import { atTheList } from './supper-list';
import { nineToday } from './nine-today';
import { families } from './families';
import { dismissal } from './dismissal';
import { stepDown } from './step-down';
import { atZero } from './salt';
import { onTheHill } from './hill';
import { onTheCommon } from './common-green';
import { millYard } from './mill-yard';
import { millArrival, millBank } from './mill-bank';
import { lastDriver, waitForBells } from './last-driver';
import { checkLights, dashboardPear, drivingLesson, twoCoats } from './driving';
import { nightCounter } from './file-room';
import { drill } from './nico';
import { lastTurn, returnProof } from './composing';
import { yardPaper, schoolyard, followPrints, lastStop, lastVerse, catchShoe } from './chalk-railway';
import { atTheBoard, atThePress, classroomErrand, fileKey, catchNico, keyInGlass, ringAlarm, spareKey } from './room-nine';
import { schoolDesk } from './night-class';
import { foundFriend } from './fox-drawer';
import { weatherDesk } from './thursday';
import { takeHold } from './passengers';
import { elevenOff } from './eleven';
import { nightClerk, rememberYou } from './phone';
import { readPeaches, showBoard } from './seed-library';
import { finAtWork } from './tidecourt';
import { onTheBench } from './other-platform';
import { receivePhoto } from './second-print';
import { atTheSlate, drawRoad, firstBed } from './blue-house';
import { watchKeeper, watchReunited } from './watchlight';
import * as THREE from 'three';
import type { Neighbor } from '../story/street-names';
import type { ActingShot } from '../story/director';
import type { Actor } from './actor';
import { release } from './assets';
import { CALLED_STOPS, SHADY_GROVE, markRegister } from './crypt';
import { cyl, mat } from './solids';
import { closeUp, e, frame, reachWith, turn, type Performance, type Performer } from './performance';
import { atPhone, yardLine } from './whitlocks';
import { twoRivers } from './riverbank';
import { brassCatch, lastPassengers, ritaAndYou } from './last-delivery';
import { vanesAccount } from './wardens';
import { lesson, streetDrink } from './dance';
import { teaWithBrannoch, teaOnTheLog } from './tea';
import { goodbye, stillUp, underGate } from './bridge-acting';
import { credit, fiveFingers } from './notebook';
import { atThePool, checkRoute, offDuty, onTheStep, readFare, takePulse } from './relief';
import { quietLine } from './call-book';
import { aboveMarket, lookDown } from './rooftop-acting';
import { atWasher, clinicTap } from './suds';
import { bedList, clinicQueue, shiftLead } from './day-shelter';
import { kitchenClue } from './kitchen-clue';
import { abernathy, atWindow, emberhands, farewell, fatherHome, homecoming, okafors, parting, reeds } from './reunion';
import { atSupper, cooking, missedDinner, supperForTwo } from './helping';
import { coldPocket } from './one-way';
import { lastEvening } from './last-evening';
import { atTheFire, shieldWork, tieKnots } from './camp-acting';
import { closingTime, kettleShot, lastOrder, longTable, oneDrink } from './kettle-acting';
import { atTheLecture } from './lecture';
import { lastCar } from './last-car';
import { fareGate } from './fare-gate';
import { bellAnswer, thornwoodShot } from './thornwood-acting';

const { smoothstep } = THREE.MathUtils;

function sleeve(at: THREE.Vector3, { actor: hero, ring }: Performer, elf: Actor): Performance {
  const wasShown = ring.visible;
  ring.visible = false;
  const weapons: THREE.Object3D[] = [];
  hero.root.traverseVisible(part => { if (part.userData.gear) weapons.push(part); });
  for (const part of weapons) part.visible = false;
  const span = 0.5;
  const grasp = e(1.94 + 1.46 * (1 - hero.look.scale), 0, 1.03);
  const player = hero.takeMark(at.x - span, at.z + span, 1.42, {
    'upperarml.quaternion': e(1.98, 0, -0.87),
    'lowerarml.quaternion': e(0.15, 0, 0.46),
  });
  const scholar = elf.takeMark(at.x + span, at.z - span, 0.08, {
    'upperarmr.quaternion': grasp,
    'lowerarmr.quaternion': e(0.2, 0, -0.11),
  });
  // Match the hand to the cuff, even for the smallest riders. Both
  // sets of feet stay planted as she reaches across the gap.
  const hand = elf.grip('main')!.getWorldPosition(new THREE.Vector3());
  const cuff = hero.root.getObjectByName('wristl')!.getWorldPosition(new THREE.Vector3());
  hero.root.position.add(hand.sub(cuff).setY(0));
  at.y = 1.59;
  const reach = turn(elf, 'upperarmr', e(2.38, 0, 0.62), grasp);
  const point = turn(elf, 'upperarml', e(2.7, 0, -0.7), e(2.15, 0, -2.32));
  const wrist = turn(elf, 'lowerarml', e(0.13, 0, 0.68), e(0.06, 0, 0.1));
  const glance = turn(elf, 'head', e(0.12, -0.49, 0.11), e(-0.41, 1.51, -0.09));
  const follow = turn(hero, 'head', e(-0.1, 0.34), e(-0.25, 0.77, -0.08));
  let t = 0;
  return {
    framing: frame(4.8, 3.64),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      reach(smoothstep(t, 0.08, 0.44));
      glance(smoothstep(t, 0.6, 1.12));
      point(smoothstep(t, 0.72, 1.32));
      wrist(smoothstep(t, 0.84, 1.32));
      follow(smoothstep(t, 1.18, 1.65));
    },
    dispose() {
      player(); scholar();
      ring.visible = wasShown;
      for (const part of weapons) part.visible = true;
    },
  };
}

function chant(dean: Actor): Performance {
  const { x, z } = dean.root.position;
  const reset = dean.takeMark(x, z, 0.34, {
    'lowerarml.quaternion': e(-0.38, 0, 0.22),
  });
  const beat = turn(dean, 'upperarml', e(2.1, 0, -1.17), e(2.67, 0, -2.36));
  const nod = turn(dean, 'head', e(-0.24, 0.19), e(0.11, 0.19));
  let time = 0;
  return {
    framing: frame(4.2, 4.05),
    tick(dt, still) {
      time = still ? 3 : time + dt;
      const phrase = Math.max(0, time - 0.16) / 0.82;
      const t = phrase % 1;
      const up = phrase >= 3 ? 0.55 : smoothstep(t, 0, 0.46) - smoothstep(t, 0.46, 0.73);
      beat(up);
      nod(1 - up);
    },
    dispose: reset,
  };
}

function strap(dean: Actor): Performance {
  const { x, z } = dean.root.position;
  const reset = dean.takeMark(x, z, 0.51, {});
  const raise = reachWith(dean, 'l', new THREE.Vector3(1, -1, -1));
  const glance = turn(dean, 'head', e(0, 0.11), e(-0.38, 0.42));
  const lean = turn(dean, 'spine', e(0), e(0, 0, 0.34));
  const grip = new THREE.Vector3();
  let line = 1, t = 0, lift = 0;
  return {
    framing: frame(4.1, 4.05),
    page(n) { line = n; },
    tick(dt, still) {
      t = still ? 2 : t + dt;
      // Advancing mid-gesture should lower the arm from its current height.
      lift = THREE.MathUtils.clamp(lift + (line === 1 ? 1 : -1) * (still ? 1 : dt / 0.75), 0, 1);
      const up = smoothstep(lift, 0, 1);
      lean(up);
      glance(up * (1 - smoothstep(t, 0.98, 1.48)));
      raise(grip.set(x + 0.69 + 0.55 * up + Math.sin(up * Math.PI) * 0.23, 0.79 + up * 1.47, z - 0.23 - 0.59 * up));
    },
    dispose: reset,
  };
}

function register(at: THREE.Vector3, set: THREE.Object3D, shot: 'register' | 'erased' | 'ink-blot' | 'route-end'): Performance {
  const map = set.getObjectByName('vell-map')!, ink = set.getObjectByName('vell-register')!;
  if (shot === 'ink-blot') {
    ink.localToWorld(at.set(-0.14, -0.23, 0));
    return { framing: frame(1.9, 1.36), tick() {}, dispose() {} };
  }
  if (shot === 'erased') {
    ink.getWorldPosition(at);
    return { framing: frame(2.24, 1.7), tick() {}, dispose() {} };
  }
  const route = shot === 'route-end';
  if (route) map.localToWorld(at.set(0, -0.22, 0));
  else map.getWorldPosition(at).lerp(ink.getWorldPosition(new THREE.Vector3()), 0.5);
  const stops = new THREE.Group();
  stops.name = route ? 'route-end' : 'stops-called';
  const station = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.072, 20), new THREE.MeshBasicMaterial({ color: '#ff3423' }));
  for (const [x, y] of route ? [SHADY_GROVE] : CALLED_STOPS) {
    const stop = station.clone();
    stop.position.set((x / 192 - 0.5) * 0.89, (0.5 - y / 256) * 1.21, 0.008);
    stops.add(stop);
  }
  map.add(stops);
  let t = 0;
  return {
    framing: route ? frame(2, 1.44) : frame(3.5, 2.3),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      for (const [i, stop] of stops.children.entries()) {
        const pulse = smoothstep(t, i * 0.35, i * 0.35 + 0.49);
        stop.visible = pulse > 0;
        stop.scale.setScalar(1 + 1.6 * Math.sin(pulse * Math.PI));
      }
    },
    dispose() { stops.removeFromParent(); release(stops); },
  };
}

function warning(elf: Actor): Performance {
  const { x, z } = elf.root.position;
  const reset = elf.takeMark(x, z, 1.27, {
    'lowerarmr.quaternion': e(0.11, 0, -0.77),
  });
  const call = turn(elf, 'upperarmr', e(2.46, 0, 0.8), e(1.02, 0, 0.64));
  const look = turn(elf, 'head', e(-0.15, -0.74), e(-0.22, 0.73));
  let line = 1, t = 0;
  return {
    framing: frame(4.6, 4.45),
    page(n) { line = n; t = 0; },
    tick(dt, still) {
      t = still ? 2 : t + dt;
      call(line === 1 ? 1 : 1 - smoothstep(t, 0.08, 0.65));
      look(line === 1 ? 1 : 1 - smoothstep(t, 0, 0.42));
    },
    dispose: reset,
  };
}

function lendPencil(right: THREE.Object3D) {
  const pencil = new THREE.Group();
  pencil.name = 'vell-pencil';
  cyl(pencil, 0.043, 0.043, 0.62, 0, -0.25, 0, mat('#ed9530'), 6);
  cyl(pencil, 0.043, 0, 0.12, 0, 0.37, 0, mat('#f8d29f'), 6);
  cyl(pencil, 0.018, 0, 0.05, 0, 0.46, 0, mat('#2e2427'), 6);
  cyl(pencil, 0.046, 0.046, 0.08, 0, -0.22, 0, mat('#9f232d'), 6);
  pencil.position.copy(right.getWorldPosition(new THREE.Vector3()));
  pencil.rotation.set(-0.63, 0.78, -0.75, 'YXZ');
  right.attach(pencil);
  return pencil;
}

/** The same pencil Tomas used in the crypt, now passed down the aisle. */
function addName(who: Neighbor, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>): Performance | undefined {
  const readers: Actor[] = [];
  for (const id of ['aldis', 'carol', 'miriam']) {
    const actor = cast.get('extra-street-' + id)?.actor;
    if (actor) readers.push(actor);
  }
  const speaker = cast.get('extra-street-' + who)?.actor;
  if (!speaker) return;
  const reset = readers.map((actor, i) => {
    const offset = i - (readers.length - 1) / 2;
    return actor.takeMark(30.5 + offset * 1.28, 8.97 - 0.65 * offset, 0.75 - 0.55 * offset, actor === speaker ? {
      'upperarmr.quaternion': e(1.86, 0, 0.51), 'lowerarmr.quaternion': e(-0.11, 0, -0.74),
    } : { 'head.quaternion': e(0.25, actor === readers[0] ? 0.34 : -0.34) });
  });
  const pencil = lendPencil(speaker.grip('main')!);
  const glance = turn(speaker, 'head', e(0.6, -0.12), e(-0.13, 0.09, 0.06));
  at.set(30.5, 1.28, 8.97);
  let t = 0;
  return closeUp(cast, readers, {
    nameSide: 'above', framing: frame(1.4 + 1.44 * readers.length, 3.84),
    tick(dt, still) {
      t += dt;
      glance(still ? 1 : THREE.MathUtils.smoothstep(t, 0.16, 0.92));
    },
    dispose() {
      pencil.removeFromParent(); release(pencil);
      for (const leave of reset) leave();
    },
  });
}

function first(at: THREE.Vector3, tomas: Actor, page: THREE.Mesh): Performance {
  const { x, z } = tomas.root.position;
  const reset = tomas.takeMark(x, z, 0.67, {
    'upperarml.quaternion': e(1.73, 0, -0.76),
    'lowerarml.quaternion': e(0.03, 0, 0.23),
    'upperarmr.quaternion': e(1.74, 0, 0.48),
    'lowerarmr.quaternion': e(0.12, 0, -0.69),
  });
  const left = tomas.grip('off')!, right = tomas.grip('main')!;
  const pencil = lendPencil(right);

  // Borrow the page itself. The mark stays on it when it goes back on the altar.
  const parent = page.parent!, position = page.position.clone(), rotation = page.quaternion.clone();
  const grip = new THREE.Group();
  grip.position.copy(left.getWorldPosition(new THREE.Vector3()));
  grip.rotation.set(-0.4, Math.PI / 4, 0.07, 'YXZ');
  left.attach(grip);
  const held = grip.quaternion.clone();
  grip.add(page);
  page.scale.setScalar(1.5);
  page.position.set(0.53, 0.13, 0.07);
  page.quaternion.identity();
  at.set(x + 0.76, 0.99, z - 0.2);
  const head = turn(tomas, 'head', e(0.47, 0.52), e(-0.24, 0.15, -0.08));
  const lift = turn(tomas, 'upperarml', e(2.18, 0, -0.38), e(1.73, 0, -0.76));
  const draw = turn(tomas, 'upperarmr', e(1.41, 0, 0.15), e(1.74, 0, 0.48));
  markRegister(page, 'first');
  let elapsed = 0;
  return {
    framing: frame(3.9, 3.32),
    tick(dt, still) {
      elapsed = still ? 2.5 : elapsed + dt;
      const show = smoothstep(elapsed, 0.79, 1.62);
      lift(show);
      grip.quaternion.copy(held);
      grip.rotateY(1.54 * (1 - show));
      grip.rotateX(-0.26 * (1 - show));
      draw(smoothstep(elapsed, 0.42, 1.21));
      head(smoothstep(elapsed, 0.95, 1.83));
    },
    dispose() {
      parent.add(page);
      page.position.copy(position);
      page.quaternion.copy(rotation);
      page.scale.setScalar(1);
      grip.removeFromParent();
      pencil.removeFromParent();
      release(pencil);
      reset();
    },
  };
}

/** A greeting caught in the same loop as the train. The passenger returns
 * to the original encounter square when Denise speaks. */
function brokenWave(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, listening: boolean): Performance | undefined {
  const rider = cast.get('foe-0')?.actor;
  if (!rider) return;
  const reset = rider.takeMark(31, 9, 0.42, {});
  const arm = turn(rider, 'upperarmr', e(2.76, 0, 0.38), e(1.32, 0, 1.04));
  const elbow = turn(rider, 'lowerarmr', e(0.13, 0, -0.12), e(0.12, 0, -0.7));
  const head = turn(rider, 'head', e(0.32, -0.15), e(0.03, 0.15, 0.13));
  at.set(31, 1.22, 9);
  const listen = turn(rider, 'head', e(0.03, 0.15, 0.13), e(-0.39, -0.42, -0.09));
  let time = 0, broadcast = false;
  return closeUp(cast, [rider], {
    framing: frame(4.6, 3.66),
    page(line) { broadcast = line > 1; },
    tick(dt, still) {
      if (listening && broadcast) {
        time = still ? 1 : Math.min(1, time + dt);
        const hear = smoothstep(time, 0, 0.7);
        arm(1 - hear); elbow(1 - hear); listen(hear);
        return;
      }
      time = listening ? 0 : (time + dt) % 1.85;
      const up = still || listening ? 1 : smoothstep(time, 0, 0.79) * (1 - smoothstep(time, 1.14, 1.39));
      arm(up); elbow(up); head(up);
    },
    dispose: reset,
  });
}

/** This time the passenger gets an answer. */
function waveBack(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, id: string): Performance | undefined {
  const child = cast.get('extra-wave')?.actor, rider = cast.get(id)?.actor;
  if (!child || !rider) return;
  const resetRider = rider.takeMark(35, 25, 1.69, {});
  const resetChild = child.takeMark(36.65, 23.35, -0.13, {});
  const greet = (actor: Actor, delay: number) => {
    const [hand, side] = actor === child ? ['l', -1] : ['r', 1];
    const arm = turn(actor, 'upperarm' + hand, e(2.76, 0, side * 0.38), e(0.6, 0, side * 0.92));
    const elbow = turn(actor, 'lowerarm' + hand, e(0.13, 0, -side * 0.08), e(0.12, 0, -side * 0.78));
    return (time: number, still: boolean) => {
      const up = still ? 1 : smoothstep(time, delay, delay + 0.58);
      arm(up);
      elbow(still ? 0.8 : up * (0.55 + 0.45 * Math.cos((time - delay) * 7)));
    };
  };
  const wave = greet(child, 0), reply = greet(rider, 0.72);
  at.set(35.82, 1.2, 24.18);
  let time = 0;
  return closeUp(cast, [child, rider], {
    framing: frame(5.4, 3.7),
    tick(dt, still) { time += dt; wave(time, still); reply(time, still); },
    dispose() { resetChild(); resetRider(); },
  });
}

// Across the aisle, the gesture that kept starting over on the platform
// finally has an end. Freeze on the answer if motion is reduced.
function onTheTrain(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string, answered: boolean): Performance | undefined {
  const jo = cast.get('extra-jo')?.actor, you = cast.get(hero)?.actor;
  if (!jo || !you) return;
  const leave = you.takeMark(29.6, 9.51, 1.54, {});
  const resetJo = jo.takeMark(31.4, 8.43, -0.1, {});
  const greet = (actor: Actor, hand: 'l' | 'r') => {
    const side = hand === 'r' ? 1 : -1;
    const arm = turn(actor, 'upperarm' + hand, e(2.76, 0, side * 0.38), e(0.96, 0, side * 1.32));
    const elbow = turn(actor, 'lowerarm' + hand, e(0.13, 0, -side * 0.08), e(0.12, 0, -side * 0.88));
    return (up: number, bend: number) => { arm(up); elbow(up * bend); };
  };
  const wave = greet(jo, 'r'), reply = greet(you, 'l');
  at.set(30.5, 1.28, 8.97);
  let t = 0;
  return closeUp(cast, [jo, you], {
    framing: frame(4.9, 3.86), nameSide: 'above',
    tick(dt, still) {
      t += dt;
      if (!answered) {
        wave(still ? 1 : smoothstep(t, 0, 0.72), 0.8);
        reply(0, 0);
        return;
      }
      wave(still ? 1 : 1 - smoothstep(t, 1.46, 2.22), 0.8);
      reply(still ? 1 : smoothstep(t, 0, 0.55) * (1 - smoothstep(t, 1.17, 1.91)), still ? 0.8 : 0.55 + 0.45 * Math.cos(t * 7));
    },
    dispose() { resetJo(); leave(); },
  });
}

export function performanceFor(shot: ActingShot, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string, set: THREE.Object3D): Performance | undefined {
  const player = cast.get(hero), elf = cast.get('ilyrene')?.actor, dean = cast.get('foe-0')?.actor;
  if (typeof shot === 'object') {
    if ('drill' in shot) return player && drill(at, cast, player, set, shot.drill, shot.reply);
    if ('yardPaper' in shot) return yardPaper(at, cast, set, shot);
    if ('classSlip' in shot) return showCarbon(at, cast, set, shot.classSlip);
    if ('classroom' in shot) return classroomErrand(at, cast, set, hero, shot.classroom);
    if ('pedalBlocks' in shot) return fitting(at, cast, set, shot.pedalBlocks);
    if ('schoolBell' in shot) return schoolBell(at, cast, shot.schoolBell);
    if ('movingDay' in shot) return movingDay(at, cast, set, shot.movingDay);
    if ('atPool' in shot) {
      const friend = cast.get(shot.atPool);
      return player && friend && takePulse(at, cast, player.actor, friend.actor, false);
    }
    if ('porter' in shot) return porter(at, cast, set, shot.porter);
    if ('birthday' in shot) return nineToday(at, cast, set, shot.birthday);
    if ('concourse' in shot) return families(at, cast, set, shot.concourse);
    if ('dismissal' in shot) return dismissal(at, cast, set, shot.dismissal);
    if ('stepDown' in shot) return stepDown(at, cast, set, hero, shot.stepDown);
    if ('salt' in shot) return atZero(at, cast, set, shot.salt);
    if ('hill' in shot) return onTheHill(at, cast, set, hero, shot.hill);
    if ('common' in shot) return onTheCommon(at, cast, set, hero, shot.common);
    if ('millYard' in shot) return millYard(at, cast, set, shot.millYard);
    if ('arriving' in shot) return millArrival(at, cast, set, shot);
    if ('bank' in shot) return millBank(at, cast, set, hero, shot.bank);
    if ('yard' in shot) return lastDriver(at, cast, set, hero, shot.yard);
    if ('driving' in shot) return drivingLesson(at, cast, set, hero, shot);
    if ('tooth' in shot) return atTheCounter(shot.tooth, at, cast, set);
    if ('ride' in shot) return rideOtherLine(at, cast, hero, set, shot.ride);
    if ('gateSeconds' in shot) return countSeconds(at, set, shot.gateSeconds);
    if ('errand' in shot) return player && passErrand(at, cast, set, shot.errand, player);
    if ('lift' in shot) return betweenFloors(at, cast, set, shot);
    if ('appointment' in shot) return hourTogether(shot, at, cast, set);
    if ('rig' in shot) return releaseJaw(shot.rig, at, cast, set);
    if ('bells' in shot) return twoSilver(shot.bells, at, cast, set);
    if ('shiftLead' in shot) return shiftLead(shot.shiftLead, at, cast, hero);
    if ('reunion' in shot) return fatherHome(shot, at, cast);
    if ('homecoming' in shot) return homecoming(shot.homecoming, at, cast, set);
    if ('kitchen' in shot) return closeUp(cast, [], halfHouse(shot.kitchen, shot.raised, at, set));
    if ('pulling' in shot) return takeHold(at, cast, shot.pulling);
    if ('eleven' in shot) return elevenOff(at, cast, [hero, ...shot.eleven], set);
    if ('parting' in shot) return player && parting(shot, at, cast, player.actor);
    if ('farewell' in shot) return farewell(shot.farewell, at, cast);
    if ('watch' in shot) return watchReunited(shot.watch === 'lit', at, cast);
    if ('secondPrint' in shot) return receivePhoto(shot.secondPrint, at, cast);
    if ('neighbor' in shot) return addName(shot.neighbor, at, cast);
    if ('artists' in shot) return atTheSlate(at, cast, set, shot.artists);
    if ('knots' in shot) return tieKnots(shot, at, cast, set);
    if ('wave' in shot) return waveBack(at, cast, shot.wave);
    if ('closing' in shot) return player && closingTime(shot, at, cast, player.actor, set);
    if ('ale' in shot) return lastOrder(shot.ale, at, cast, set);
    if ('longTable' in shot) return player && longTable(shot.longTable, at, cast, player.actor);
    if ('atKettle' in shot) return supperForTwo(shot.atKettle, at, cast, set);
    if ('cooks' in shot) return cooking(shot, at, cast);
    if ('meal' in shot) return player && atSupper(shot, at, cast, player.actor, set);
    const friend = cast.get(shot.companion)?.actor;
    return player && friend && lastEvening(shot, at, cast, player.actor, friend, set);
  }
  switch (shot) {
    case 'ray-arrives': case 'ray-pet': return numberFour(at, cast, shot === 'ray-arrives');
    case 'ray-bell': return askToPlay(at, cast, hero, set);
    case 'ray-flick': return noseFlick(at, cast);
    case 'clancy-home': case 'clancy-lead': return clancy(at, cast, shot === 'clancy-lead');
    case 'hound-ticket': return punchTicket(at, cast, set);
    case 'supper-list': case 'round-window': return atTheList(at, cast, hero, set, shot === 'supper-list');
    case 'wait-for-bells': return waitForBells(at, cast, set);
    case 'two-coats': return twoCoats(at, cast);
    case 'pear-bite': return dashboardPear(at, cast, set);
    case 'brake-trial': case 'brake-lamps': return checkLights(at, cast, set, shot === 'brake-trial');
    case 'file-counter': case 'file-nico': case 'file-teacher': return nightCounter(at, cast, shot);
    case 'last-turn': return lastTurn(at, cast, set);
    case 'return-proof': return returnProof(at, cast, set);
    case 'spare-key': return player && spareKey(at, cast, set, player);
    case 'bell-ready': case 'bell-pull': return ringAlarm(at, cast, set, shot === 'bell-pull');
    case 'chalk-trail': case 'chalk-toes': case 'chalk-tracker': return followPrints(at, cast, shot);
    case 'chalk-verse': return lastVerse(at, cast);
    case 'chalk-star': return lastStop(at, cast);
    case 'chalk-lace': return catchShoe(at, cast);
    case 'chalk-front': case 'chalk-back': case 'ink-warning': case 'chalk-pair': case 'chalk-song': case 'chalk-gap': return schoolyard(at, cast, set, shot);
    case 'press-class': case 'press-turn': case 'press-children': case 'press-shoe':
    case 'press-rule': case 'press-years': case 'press-elbow': case 'press-tooth': return atThePress(at, cast, set, shot);
    case 'slick-stairs': return player && catchNico(at, cast, set, player.actor);
    case 'file-key': return player && fileKey(at, cast, set, player);
    case 'key-in-glass': return player && keyInGlass(at, cast, set, player);
    case 'class-pair': case 'class-three': case 'recognition': return atTheBoard(at, cast, shot);
    case 'matching-hands': return matchingHands(at, cast);
    case 'clay-trail': return readTrail(at, cast, set);
    case 'rude-bits': return listenIn(at, cast);
    case 'hatch-keys': return player && takeCabKeys(at, cast, set, player);
    case 'meet-luz': case 'meet-may': case 'may-list': return meetAtLift(shot, at, cast);
    case 'bag-may': case 'bag-luz': case 'bag-sylvie':
      return receiveBag(shot === 'bag-may' ? 'may' : shot === 'bag-luz' ? 'luz' : 'sylvie', at, cast);
    case 'height-rubbing': case 'cat-shoes': case 'clock-roll': case 'reversed-roll':
      return kitchenClue(shot, at, cast, set);
    case 'fetch-boy': case 'fetch-roll': case 'fetch-bluff': case 'fetch-pear':
      return player && playFetch(shot, at, cast, player.actor, set);
    case 'on-three': {
      const june = (cast.get('june') ?? cast.get('extra-june'))?.actor;
      if (!june) return;
      at.copy(june.root.position);
      const restore = june.takeMark(at.x, at.z, 0.64, {
        'head.quaternion': e(-0.21, 0.08, 0.15),
        'upperarmr.quaternion': e(1.51, 0.12, 0.4),
        'upperarml.quaternion': e(1.46, -0.14, -0.35),
        'lowerarmr.quaternion': e(0.18, 0, -0.5),
        'lowerarml.quaternion': e(0.13, 0, 0.6),
      });
      at.y += 0.91;
      return closeUp(cast, [june], { framing: frame(3.2, 2.63), nameSide: 'right', tick() {}, dispose: restore });
    }
    case 'first-bed': case 'bed-asleep': return firstBed(at, cast, shot === 'bed-asleep');
    case 'first-archer': case 'chalk-road': return drawRoad(at, cast, set, shot === 'first-archer');
    case 'blue-slate': return atTheSlate(at, cast, set);
    case 'local-board': {
      const face = set.getObjectByName('destination-list') as THREE.Mesh<THREE.PlaneGeometry> | undefined;
      if (!face) return;
      face.getWorldPosition(at);
      const { width, height } = face.geometry.parameters;
      const fit = frame(width + 0.96, height + 0.58);
      return { framing: (w, h) => Math.min(58, fit(w, h)), tick() {}, dispose() {} };
    }
    case 'dry-bank': case 'spotted-fish': case 'room-for-two': case 'bank-supper': case 'bench-supper':
      return twoRivers(shot, at, cast);
    case 'brass-catch': return player && brassCatch(at, cast, player.actor, set);
    case 'tie-tag': case 'goodbye-rita': case 'stranger': return player && ritaAndYou(shot, at, cast, player.actor);
    case 'riders-out': case 'once-more': return player && lastPassengers(shot, at, cast, player.actor);
    case 'loose-wire': return looseWire(at, cast, hero);
    case 'scratch-ears': return scratchEars(at, cast, hero);
    case 'call-platform': case 'call-twins': case 'cut-ready': return connectCall(shot, at, cast, hero, set);
    case 'two-left-hands': return leftHands(at, cast, hero);
    case 'write-em': return writeEm(at, cast, set);
    case 'read-hand': case 'off-the-glass': case 'one-more': case 'woolly-hat': return firstArrival(at, cast, set, shot);
    case 'sixth-jar': {
      const jars = set.getObjectByName('flowers-case');
      if (!jars) return;
      jars.getWorldPosition(at);
      at.y += 0.92;
      return closeUp(cast, [], { featured: jars, framing: frame(2.93, 2.26), tick() {}, dispose() {} });
    }
    case 'lend-car': {
      const pella = cast.get('extra-pella')?.actor, dog = cast.get('extra-yellow')?.actor;
      if (!player || !pella) return;
      at.copy(player.actor.root.position).lerp(pella.root.position, 0.5);
      if (dog) at.lerp(dog.root.position, 0.24);
      at.y += 1.22;
      return closeUp(cast, dog ? [player.actor, pella, dog] : [player.actor, pella], {
        nameSide: 'above', framing: frame(6.62, 4.21), tick() {}, dispose() {},
      });
    }
    case 'say-goodbye': case 'mirror-hands': case 'em-changes': case 'you-change': return handshake(shot, at, cast, hero);
    case 'wet-scarf': case 'little-laugh': return windowAnswer(at, cast, shot === 'little-laugh');
    case 'yard-line': return yardLine(at, cast, hero, set);
    case 'veras-shift': case 'rosas-maps': return player && shiftWorkers(at, cast, set, player.actor, shot === 'rosas-maps');
    case 'breakfast-sleeve': case 'last-crumb': return player && lastCrumb(at, cast, set, player.actor, shot === 'last-crumb');
    case 'dog-record': return burningRecord(set);
    case 'leon-board': return showBoard(at, cast, set);
    case 'read-peaches': return player && readPeaches(at, cast, player.actor, set);
    case 'snagged-hem': case 'ward-pressure': return player && finAtWork(at, cast, player.actor, shot === 'snagged-hem');
    case 'night-clerk': return nightClerk(at, cast);
    case 'adas-bench': case 'pear-key': return player && onTheBench(at, cast, player.actor, shot === 'pear-key');
    case 'bed-list': case 'joe-looks-up': return bedList(at, cast, shot === 'joe-looks-up');
    case 'diver-taps': case 'alba-taps': return clinicTap(at, cast, set, shot === 'diver-taps');
    case 'last-step': case 'cat-waits': return oneLastStep(at, cast, set, shot === 'cat-waits');
    case 'window-wave': return windowWave(at, set);
    case 'trouser-pocket': case 'sock-in-glass': case 'snail-ticket': return atWasher(shot, at, cast, set);
    case 'clinic-queue': return clinicQueue(at, cast, set);
    case 'quiet-line': return quietLine(at, cast);
    case 'ease-off': case 'look-down': return lookDown(at, cast, shot === 'look-down');
    case 'lunch-hoist': case 'winding-brake': case 'sanjay-wave': return aboveMarket(shot, at, cast, set);
    case 'roof-call': case 'market-plug': case 'market-call': case 'market-father': case 'porter-call':
    case 'left-at-the-phone': case 'dial-home': case 'pick-up': case 'yes-love': case 'the-kitchen': case 'nine-seconds': case 'hang-up':
      return atPhone(shot, at, cast, set, hero);
    case 'six-wardens': case 'third-track': case 'other-half': return vanesAccount(at, cast, set, hero, shot);
    case 'roll-it-out': case 'permit-for-that': return streetDrink(at, cast, set, shot === 'permit-for-that');
    case 'dance-hob': case 'dance-you': return lesson(at, cast, shot === 'dance-hob' ? 'extra-hob' : hero);
    case 'return-shoe': case 'lost-shoe': return lastCar(at, cast, shot === 'return-shoe');
    case 'violet-reads': case 'len-reads': case 'violet-replies': case 'late-edition': case 'whistle-home': return weatherDesk(shot, at, cast, set);
    case 'fox-glove': case 'tap-reply': case 'star-reply': return foundFriend(shot, at, cast);
    case 'pike': case 'pike-lit': case 'pike-oil': return watchKeeper(shot, at, cast);
    case 'hand-crank': case 'gate-up': return fareGate(at, cast, set, shot === 'gate-up');
    case 'broken-wave': case 'listening': return brokenWave(at, cast, shot === 'listening');
    case 'finished-wave': case 'reply-jo': return onTheTrain(at, cast, hero, shot === 'reply-jo');
    case 'at-the-gate': case 'plate-message': case 'lend-phone': case 'empty-cup': case 'listen-again': case 'gray-coat':
      return player && rememberYou(shot, at, cast, player.actor, set);
    case 'another-denise': case 'missed-dinner':
      return player && missedDinner(shot === 'missed-dinner', at, cast, player.actor, set);
    case 'cousins': case 'two-notes': return bellAnswer(shot === 'two-notes', at, cast);
    case 'honest-hat': case 'know-you': return abernathy(shot === 'know-you', at, cast);
    case 'flash-of-red': case 'there-you-are': case 'the-other-cup': case 'at-the-bridge': case 'come-here': case 'on-her-palm':
      return emberhands(shot, at, cast, set);
    case 'len': case 'violet': case 'between-seats': return reeds(shot, at, cast);
    case 'by-window': case 'a-story': case 'sisters': return atWindow(shot, at, cast);
    case 'neecy': case 'off-the-clock': return okafors(shot === 'off-the-clock', at, cast, set);
    case 'cold-pocket': case 'pips-badge': {
      const pip = cast.get('pip')?.actor;
      return player && pip && coldPocket(shot === 'pips-badge', at, cast, pip, player.actor);
    }
    case 'paid-already': return dean && readFare(at, cast, dean);
    case 'no-pulse': return player && dean && takePulse(at, cast, player.actor, dean, true);
    case 'check-route': return dean && checkRoute(at, cast, dean);
    case 'on-a-nail': case 'between-bones': case 'nobody-came': case 'ring-of-keys': {
      const rider = shot === 'ring-of-keys' ? player : cast.get('pip');
      return rider && dean && atThePool(shot, at, cast, rider.actor, dean);
    }
    case 'on-the-step': {
      const punch = cast.get('foe-1')?.actor;
      return dean && punch && onTheStep(at, cast, dean, punch, set);
    }
    case 'go-look': case 'pin-relief': case 'any-night': case 'step-aside': case 'driver-salute': case 'last-call': {
      const driver = cast.get(shot === 'step-aside' || shot === 'go-look' ? 'extra-driver' : 'foe-0')?.actor;
      return driver && offDuty(shot, at, cast, driver);
    }
    case 'five-fingers': case 'hat-off':
      return player && elf && fiveFingers(shot === 'hat-off', at, cast, player.actor, elf, set);
    case 'names-at-the-wall': case 'notebook': case 'in-ink': case 'signature': case 'apology': case 'thesis':
      return player && credit(shot, at, cast, player.actor, set);
    case 'still-up': {
      const captain = cast.get('extra-0')?.actor;
      return captain && stillUp(at, cast, captain);
    }
    case 'vell-writing': case 'on-the-stairs': case 'by-the-rail': case 'through-the-slate': return atTheLecture(shot, at, cast);
    case 'aldis': case 'under-gate': {
      const boy = cast.get('extra-1')?.actor;
      return player && boy && underGate(shot === 'under-gate', at, cast, player.actor, boy, set);
    }
    case 'find-wren': case 'hess': case 'bran': case 'take-stock': case 'last-touch':
    case 'shout': case 'the-order': case 'shout-lass': case 'drop-it': return goodbye(shot, at, cast, set);
    case 'sit-close': case 'three-cups': {
      const smith = cast.get('brannoch');
      return player && smith && teaOnTheLog(shot === 'three-cups', at, smith.actor, player, set);
    }
    case 'third-cup': case 'tea-for-two': case 'sip': case 'shared-sip': case 'hessa-cup': case 'cup-by-the-fire': case 'red-wool': {
      const smith = cast.get('brannoch');
      return player && smith && teaWithBrannoch(shot, at, smith.actor, player, set);
    }
    case 'across-camp': case 'red-scarf': case 'the-child': case 'sit-down': case 'walk-home': {
      const captain = cast.get('maren'), smith = cast.get('brannoch');
      return player && captain && smith && atTheFire(shot, at, captain.actor, smith.actor, player, set);
    }
    case 'mending': case 'hammer-stops': case 'face-down': {
      const captain = cast.get('maren');
      return player && captain && shieldWork(shot, at, captain.actor, player, set);
    }
    case 'one-drink': return player && oneDrink(at, cast, player.actor, set);
    case 'watch-floor': case 'tracker': case 'clean-boots': case 'dent': case 'salute': case 'chair':
      return player && kettleShot(shot, at, cast, player, set);
    case 'verses': case 'bells': case 'promise': case 'sole': return thornwoodShot(shot, at, cast);
    case 'twenty-miles': return twentyMiles(at, set);
    case 'last-minute': return lastMinute(at, cast, hero, set);
    case 'keyhole': case 'thirteen': return windHour(at, set, shot === 'thirteen');
    case 'peel': case 'salt-please': return wrongSupper(at, set, cast, shot === 'peel');
    case 'twelfth-bowl': return lastBowl(at, cast, set);
    case 'ada-calls': return callAnchovy(at, cast, set);
    case 'nurse-chair': return lowerChair(at, cast, set);
    case 'excuse-me': case 'ada-found': return foundAda(at, cast, shot === 'ada-found');
    case 'measure-ada': return measureAda(at, set, cast);
    case 'empty-setting': return emptySetting(at, set);
    case 'joes-fork': case 'still-hot': return firstBite(at, cast, set, shot === 'still-hot');
    case 'floorboards': case 'house-price': return floorboards(at, cast, shot === 'house-price');
    case 'hearing-phone': case 'hearing-bell': return atTheTable(shot, at, cast, set);
    case 'show-of-hands': return showOfHands(at, cast);
    case 'twelve-lines': case 'read-back': return testimony(shot, at, cast, set);
    case 'an-lunch': case 'an-address': case 'an-bard': return anOnBoard(shot, at, cast, hero, set);
    case 'first-class': case 'map-lesson': case 'sum-lesson': return schoolDesk(shot, at, cast, set);
    case 'sleeve': return player && elf && sleeve(at, player, elf);
    case 'chant': return dean && chant(dean);
    case 'strap': return dean && strap(dean);
    case 'erased':
    case 'ink-blot':
    case 'route-end':
    case 'register': return register(at, set, shot);
    case 'warning': return elf && warning(elf);
    case 'first': {
      const page = set.getObjectByName('vell-register'), tomas = cast.get('extra-Tomas')?.actor;
      if (!tomas || !(page instanceof THREE.Mesh)) return;
      // Cut in past the sisters, who otherwise stand between us and the writing.
      const others = [...cast.values()].map(u => u.actor).filter(a => a !== tomas && a.root.visible);
      const act = first(at, tomas, page);
      for (const actor of others) actor.root.visible = false;
      return { ...act, dispose() {
        act.dispose();
        for (const actor of others) actor.root.visible = true;
      } };
    }
  }
}
