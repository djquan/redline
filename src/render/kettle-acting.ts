import * as THREE from 'three';
import type { ClosingTime, LastOrder } from '../story/director';
import { type Actor, shutEyes } from './actor';
import { release } from './assets';
import { stool } from './patrons';
import { closeUp, e, frame, reachWith, turn, type Performance, type Performer } from './performance';

const { smoothstep } = THREE.MathUtils;
type Tracking = 'watch-floor' | 'tracker' | 'clean-boots';

function tracking(shot: Tracking, at: THREE.Vector3, hero: Actor, scout: Actor): Performance {
  const boots = shot === 'clean-boots', talking = shot === 'tracker';
  // Keep the raised boot clear of anything hanging from the right hip.
  const left = ['kit', 'lantern', 'deadman'].some(id => (hero.root.getObjectByName('worn-' + id)?.position.x ?? 0) < 0);
  const lead = hero.takeMark(32.65, 23.14, boots ? left ? 0.58 : 1.32 : 1.41, {});
  const hunter = scout.takeMark(34.08, 21.25, 0.33, {
    'upperarml.quaternion': e(2.39, 0, -0.79),
    'lowerarml.quaternion': e(0.21, 0, 1.04),
    'upperarmr.quaternion': e(2.44, 0, 0.83),
    'lowerarmr.quaternion': e(-0.07, 0, -0.42),
  });
  const trace = turn(scout, 'head', e(0.21, -0.39, -0.09), e(-0.31 + 0.23 * (1 - hero.look.scale), -0.46, 0.07));
  const lean = turn(scout, 'spine', e(0.17, -0.12), e(-0.03));
  const look = turn(hero, 'head', e(-0.13, 0.58), e(hero.look.body === 'Mage' ? 0.03 : 0.45, 0.13));
  const leg = hero.root.getObjectByName(left ? 'upperlegl' : 'upperlegr')!;
  const rest = leg.quaternion.clone();
  const raised = rest.clone().premultiply(new THREE.Quaternion().setFromEuler(e(-1.47)));
  if (boots) at.set(32.62, 0.34, 23.44);
  else at.set(32.82, talking ? 0 : 1.19, 22.53);
  let t = 0;
  return {
    framing: boots ? frame(2.57, 1.38) : talking ? frame(5.6, 4.15) : frame(6.22, 3.4),
    tick(dt, still) {
      t = still ? 3 : t + dt;
      const attention = talking ? 1 : 0.1 + 0.23 * smoothstep(t, 0.23, 1.16);
      trace(attention);
      lean(attention);
      look(boots ? 1 : talking ? 0 : smoothstep(t, 0.68, 1.4) * 0.62);
      if (boots) leg.quaternion.slerpQuaternions(rest, raised, smoothstep(t, 0.12, 0.88));
    },
    dispose() { hunter(); lead(); },
  };
}

type Soldier = 'salute' | 'chair' | 'dent';

/** The other side of the table belongs to the shield until Maren gives it up. */
function spareSeat(shot: Soldier, at: THREE.Vector3, hero: Actor, maren: Actor, set: THREE.Object3D) {
  const shield = set.getObjectByName('maren-shield'), drink = set.getObjectByName('second-drink');
  if (!shield || !drink) return;
  const seated = shot === 'salute', answer = shot === 'chair';
  const lead = seated
    ? hero.takeMark(17.64, 11.29, 1.11, {}, 'Sit_Chair_Idle')
    : hero.takeMark(18.84, 14.68, 2.12, {});
  const soldier = maren.takeMark(20.83, 12.7, -1.01, {}, 'Sit_Chair_Idle');
  const glance = turn(maren, 'head', e(-0.07, 0.47), e(0.12, -0.41));
  const nod = turn(hero, 'head', e(-0.15, 0.18), e(0.16, 0.05));
  const parent = shield.parent!, home = shield.position.clone(), facing = shield.quaternion.clone();
  set.attach(shield);
  const floor = new THREE.Vector3(17.27, 0.79, 12.18);
  const propped = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0.81, -0.36, 'YXZ'));
  drink.visible = seated;
  const putAside = () => {
    shield.position.copy(floor);
    shield.quaternion.copy(propped);
  };
  if (seated) putAside();
  let offered = false, elapsed = 0;
  if (answer) at.set(19.5, 0, 12.44);
  else if (seated) at.set(19.05, 1.12, 11.95);
  else at.set(18.53, 1.07, 11.57);
  return {
    framing: seated ? frame(5.62, 5.16) : answer ? frame(6.1, 5.52) : frame(5.98, 5.44),
    nameSide: 'right' as const,
    page(line: number) {
      if (!answer || line !== 2) return;
      // Cut straight to the empty seat on “move it over”.
      putAside();
      offered = true;
      elapsed = 0;
    },
    tick(dt: number, still: boolean) {
      elapsed = still ? 3 : elapsed + dt;
      const toChair = offered || shot === 'dent' ? 1 - smoothstep(elapsed, 0.35, 1.05) : 0;
      glance(seated ? 1 : toChair);
      nod(seated ? smoothstep(elapsed, 0.42, 0.91) - 0.68 * smoothstep(elapsed, 0.95, 1.69) : 0.33);
    },
    dispose() {
      parent.add(shield);
      shield.position.copy(home);
      shield.quaternion.copy(facing);
      drink.visible = false;
      soldier(); lead();
    },
  };
}

export function kettleShot(shot: Tracking | Soldier, at: THREE.Vector3,
  cast: ReadonlyMap<string, Performer>, player: Performer, set: THREE.Object3D): Performance | undefined {
  const soldier = shot === 'salute' || shot === 'chair' || shot === 'dent';
  const companion = cast.get(soldier ? 'maren' : 'grukka')?.actor;
  if (!companion) return;
  const act = soldier ? spareSeat(shot, at, player.actor, companion, set) : tracking(shot, at, player.actor, companion);
  if (!act) return;
  const ring = player.ring.visible;
  player.ring.visible = false;
  const others = [...cast.values()].map(u => u.actor).filter(a =>
    a !== player.actor && (shot === 'clean-boots' || a !== companion) && a.root.visible);
  for (const actor of others) actor.root.visible = false;
  return { ...act, dispose() {
    act.dispose();
    player.ring.visible = ring;
    for (const actor of others) actor.root.visible = true;
  } };
}

/** Every face at the long table turns when the last chair fills. */
export function longTable(friends: string[], at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: Actor) {
  const marks = [[11.07, 11.34, 0.12], [9.1, 15.2, 1.38], [12.52, 15, -1.49]] as const;
  const guests = friends.flatMap(id => cast.get(id)?.actor ?? []).slice(0, marks.length);
  const stand = hero.takeMark(9 + 0.59 * hero.look.scale, 13.04, 1.37, {}, 'Sit_Chair_Idle');
  hero.root.position.y = 0.49 * (1 - hero.look.scale);
  const leave = guests.map((actor, i) => {
    const [x, z, angle] = marks[i]!;
    const reset = actor.takeMark(x, z, angle, {}, i === 2 ? 'Sit_Chair_Idle' : 'Idle');
    if (i === 2) actor.root.position.y = 0.49 * (1 - actor.look.scale);
    return reset;
  });
  const watch = guests.map((actor, i) => turn(actor, 'head', e(0.05), e(0.06, i === 1 ? 0.52 : -0.56)));
  at.set(10.8, 1.05, 13.7);
  let t = 0;
  return closeUp(cast, [hero, ...guests], {
    framing: frame(7.1, 5.6),
    tick(dt, still) {
      t += dt;
      watch.forEach((turnTo, i) => turnTo(still ? 1 : smoothstep(t, 0.14 * i, 0.52 + 0.14 * i)));
    },
    dispose() { stand(); leave.forEach(reset => reset()); },
  });
}

/** The green mug has stood beside Hob’s ledger since the very first scene. */
export function lastOrder(order: LastOrder, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const hob = cast.get('extra-hob')?.actor;
  const bar = set.getObjectByName('kettle-counter'), cup = set.getObjectByName('first-ale');
  const foam = cup?.getObjectByName('froth');
  if (!hob || !cup || !foam || !bar) return;
  const second = order === 'another' ? cup.clone() : undefined;
  if (second) {
    second.name = 'another-ale';
    second.rotation.y = Math.PI;
    cup.parent!.add(second);
  }
  const pleased = order === 'empty' || order === 'another';
  foam.visible = order === 'untouched';
  const restore = hob.takeMark(18.13, 3.57, 0.34, {});
  const glance = turn(hob, 'head', e(0.38, 0.12), e(pleased ? -0.12 : 0.24, -0.22));
  const lean = turn(hob, 'spine', e(0.18), e(pleased ? -0.13 : 0.11));
  at.set(18.32, 1.42, 4.57);
  let t = 0;
  return closeUp(cast, [hob], {
    featured: bar, nameSide: 'above', framing: frame(4.48, 3.17),
    tick(dt, still) {
      t = still ? 3 : t + dt;
      const progress = smoothstep(t, 0.27, 0.88);
      glance(progress);
      lean(progress);
      if (second) second.position.set(1.85, 0, -0.41 + 0.88 * smoothstep(t, 0.1, 0.61));
    },
    dispose() {
      foam.visible = true;
      second?.removeFromParent();
      restore();
    },
  });
}

/** The only company left to a stranger is the publican. A lover takes
 * the stool on the near side, within reach of the hero’s shoulder. */
export function closingTime(shot: ClosingTime, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: Actor, set: THREE.Object3D) {
  const friend = cast.get('friend' in shot ? shot.friend : 'extra-hob')?.actor;
  if (!friend) return;
  const hearth = shot.closing === 'hearth', cold = shot.closing === 'shunned';
  const resting = shot.closing === 'shoulder', hands = shot.closing === 'hands';
  const props = new THREE.Group();
  set.add(props);
  const sit = (actor: Actor, x: number, z: number, heading: number, chair = false) => {
    const leave = actor.takeMark(x, z, heading, {}, 'Sit_Chair_Idle');
    const lift = hands ? Math.max(0, 1 - actor.look.scale) * 0.54 : 0;
    actor.root.position.y = 0.5 * (1 - actor.look.scale) + lift;
    if (!chair) {
      const seat = stool();
      seat.position.set(x, 0, z);
      seat.rotation.y = heading;
      seat.scale.y = 1 + lift / 0.49;
      props.add(seat);
    }
    return leave;
  };
  // Keep both faces visible under the lamp. Ilyrene’s brim is wider than two seats.
  const hats = [hero, friend].flatMap(actor => ['scholar_Hat', 'Mage_Hat'].flatMap(name => {
    const hat = actor.root.getObjectByName(name);
    return hat?.visible ? [hat] : [];
  }));
  for (const hat of hats) hat.visible = false;
  const gap = (friend.look.scale + hero.look.scale) * (hands ? 0.56 : resting ? 0.67 : 0.77);
  const stand = hearth ? sit(hero, 5.76, 11.96, 0.18)
    : hands ? sit(hero, 18.07, 11.06, 1.17, true)
    : sit(hero, 9 + 0.59 * hero.look.scale, 13, 1.31, true);
  const leave = hearth ? sit(friend, 5.04, 13.91, 1.65)
    : cold ? friend.takeMark(10.59, 11.5, -0.22, {})
    : hands ? sit(friend, 18.08, 11.06 + gap, 1.85)
    : sit(friend, 9.48, 13 + gap, 1.71);
  const cup = set.getObjectByName('first-ale')?.clone();
  if (cup) {
    cup.name = 'table-ale';
    if (hearth) {
      const tray = stool();
      tray.position.set(6.24, 0, 13.89);
      props.add(tray);
      cup.position.set(6.24, 0.49, 13.22);
    } else if (cold) {
      cup.position.set(10.27, 1.01, 12.48);
      cup.rotation.y = Math.PI / 2;
    } else if (hands) cup.position.set(18.23, 1.01, 10.34);
    else cup.position.set(10.26, 1.01, 13.32);
    props.add(cup);
  }
  const reopen = resting ? shutEyes(friend) : undefined;
  const lean = turn(friend, 'spine', e(0.04), resting ? e(0.09, 0, -0.43) : e(0.23));
  const head = turn(friend, 'head', e(0.14, 0.23), resting ? e(0.27, -0.06, -0.38) : hands ? e(-0.16, -0.17) : e(0.12, 0.54));
  const look = turn(hero, 'head', e(0.21, -0.19), e(hands ? -0.21 : 0.08, cold ? 0.29 : -0.56, 0.1));
  const forward = hands ? turn(hero, 'spine', e(0.09), e(0.26)) : undefined;
  const touch = hands ? reachWith(hero, 'r', new THREE.Vector3(0, -0.2, -1)) : undefined;
  const cover = hands ? reachWith(friend, 'l', new THREE.Vector3(0, -0.2, 1)) : undefined;
  const serve = cold ? reachWith(friend, 'r', new THREE.Vector3(-1, -0.2, 0)) : undefined;
  const point = new THREE.Vector3();
  if (hearth) at.set(5.32, 1.04, 12.69);
  else if (cold) at.set(10.45, 1.15, 12.55);
  else if (hands) at.set(17.98, 1.26, 11.76);
  else at.set(9.22, 1.12, 13.45);
  let t = 0;
  return closeUp(cast, [friend, hero], {
    framing: hearth ? frame(5.66, 4.6) : cold ? frame(5.71, 4.38) : hands ? frame(3.92, 2.93) : frame(4.42, 3.42),
    tick(dt, still) {
      t = still ? 3 : t + dt;
      const settle = smoothstep(t, 0.12, 1.11);
      lean(settle);
      head(settle);
      look(smoothstep(t, 0.55, 1.56));
      forward?.(settle);
      if (touch && cover) {
        // Let the taller friend reach farther across the gap.
        const z = 11.06 + 0.56 * hero.look.scale;
        touch(point.set(18.09, 1.1, z - 0.03));
        cover(point.set(18.08, 1.19 + 0.12 * (1 - settle), z + 0.04 + 0.25 * (1 - settle)));
      }
      if (serve && cup) {
        cup.position.y = 1.01 + 0.15 * (1 - smoothstep(t, 0.05, 0.53));
        serve(cup.localToWorld(point.set(0.32, 0.21, 0)));
      }
    },
    dispose() {
      reopen?.();
      for (const hat of hats) hat.visible = true;
      cup?.removeFromParent();
      props.removeFromParent();
      release(props);
      leave(); stand();
    },
  });
}

/** The notice is still on the door. The person who took your seat on
 * the train has left a seat empty here. */
export function oneDrink(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: Actor, set: THREE.Object3D) {
  const cup = set.getObjectByName('first-ale')?.clone();
  if (!cup) return;
  cup.name = 'last-ale';
  const foam = cup.getObjectByName('froth')!;
  const seat = stool(), spare = stool();
  spare.name = 'empty-stool';
  seat.position.set(33, 0, 2.53);
  seat.rotation.y = 0.72;
  spare.position.set(34.99, 0, 2.54);
  spare.rotation.y = 0.79;
  set.add(seat, spare, cup);
  const size = hero.look.scale;
  const stand = hero.takeMark(seat.position.x, seat.position.z, seat.rotation.y, {}, 'Sit_Chair_Idle');
  hero.root.position.y = (1 - size) * 0.51;
  const hand = reachWith(hero, 'r', new THREE.Vector3(-1, -0.4, 0));
  const grip = new THREE.Vector3();
  const look = turn(hero, 'head', e(-0.06), e(0.23, 0.62));
  at.set(33.63, 1.55, 1.58);
  let t = 0;
  return closeUp(cast, [hero], {
    framing: frame(5.18, 4.43),
    tick(dt, still) {
      t = still ? 4 : t + dt;
      const sip = smoothstep(t, 0.06, 0.61) - smoothstep(t, 0.97, 1.74);
      cup.position.set(33.05, 0.49 + (0.36 + sip * 0.28) * size, 2.68 - 0.08 * sip);
      cup.rotation.set(-0.44 * sip, -2.36, 0.35 * sip, 'XYZ');
      foam.visible = t < 0.78;
      hand(cup.localToWorld(grip.set(0.32, 0.21, 0)));
      look(smoothstep(t, 1.27, 2.28));
    },
    dispose() {
      stand();
      set.remove(seat, spare, cup);
      release(seat); release(spare);
    },
  });
}
