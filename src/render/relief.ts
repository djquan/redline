import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { foldedRoute } from './crypt';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';
import { pinRelief, tinRelief } from './uniform';

/** Warm paper, brass corners and one red entry among the black ones. */
export function fareBook() {
  const { panel, finish } = swatch('open-fare-book');
  for (const side of [-1, 1]) {
    const x = side * 0.263;
    panel('#552b21', 0.53, 0.82, 0.052, x, 0, 0);
    panel('#ffdfa3', 0.49, 0.765, 0.074, x, 0, 0.057);
    for (const end of [-1, 1]) panel('#e5b855', 0.093, 0.085, 0.062, side * 0.48, 0.369 * end, 0);
    for (let i = 0; i < 7; i++) {
      const y = 0.283 - i * 0.089;
      panel('#664235', 0.125 + ((i * 7) % 4) * 0.035, 0.023, 0.006, x - 0.084, y, 0.097);
      panel('#815339', 0.079, 0.024, 0.006, x + 0.133, y, 0.097);
    }
  }
  panel('#81162b', 0.046, 0.91, 0.025, 0, -0.07, 0.085);
  panel('#df1024', 0.431, 0.047, 0.009, 0.263, -0.031, 0.099);
  return finish();
}

/** The clerk turns the ledger over so the passenger can see the mark. */
export function readFare(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, keeper: Actor) {
  const reset = keeper.takeMark(21.38, 16.64, 0.66, {});
  const book = fareBook();
  keeper.root.add(book);
  const left = reachWith(keeper, 'l', new THREE.Vector3(1, -1, -0.5));
  const right = reachWith(keeper, 'r', new THREE.Vector3(-0.5, -1, 1));
  const glance = turn(keeper, 'head', e(0.28, 0.08), e(-0.18, -0.12));
  at.set(21.6, 1.2, 16.98);
  const grip = new THREE.Vector3();
  let t = 0, show = false;
  return closeUp(cast, [keeper], {
    nameSide: 'above', framing: frame(3.36, 3.04),
    page(n) { show = n > 1; t = 0; },
    tick(dt, still) {
      t += dt;
      const angle = show ? (still ? 1 : THREE.MathUtils.smoothstep(t, 0, 0.76)) : 0;
      glance(angle);
      book.position.set(0.39, 1.03 + 0.11 * angle, 0.46);
      book.rotation.set(-1.84 + angle * 1.44, 0.78, 0.04, 'YXZ');
      left(book.localToWorld(grip.set(0.46, -0.15, 0.01)));
      right(book.localToWorld(grip.set(-0.45, -0.15, 0.01)));
    },
    dispose() { book.removeFromParent(); release(book); reset(); },
  });
}

/** The keys hang below the fist even when it turns to offer the badge. */
function carryKeys(keeper: Actor, owner = keeper) {
  const ring = keeper.root.getObjectByName('toll-keys')!;
  const old = ring.parent!, position = ring.position.clone(), rotation = ring.quaternion.clone();
  const size = ring.scale.clone(), wrist = owner.root.getObjectByName('handr')!;
  owner.root.add(ring);
  ring.scale.setScalar(owner === keeper ? 0.92 : 0.86 * owner.look.scale);
  ring.rotation.set(-0.16, 0.82, Math.PI, 'YXZ');
  return {
    hang(swing = 0) {
      wrist.getWorldPosition(ring.position).sub(owner.root.position);
      ring.rotation.z = Math.PI + swing;
    },
    restore() {
      old.add(ring);
      ring.position.copy(position);
      ring.quaternion.copy(rotation);
      ring.scale.copy(size);
    },
  };
}

export function takePulse(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, rider: Actor, other: Actor, check: boolean) {
  const left = rider.takeMark(20.26, 17.76, 1.22, {});
  const right = other.takeMark(21.52, 16.5, 0.04, {});
  const look = turn(other, 'head', e(0.11, -0.19), e(-0.07, -0.55, -0.11));
  const down = turn(rider, 'head', e(-0.12, 0.59), e(0.29, 0.18));
  const keys = check && carryKeys(other);
  const hand = check && reachWith(rider, 'r', new THREE.Vector3(-0.2, -1, 1));
  const target = new THREE.Vector3();
  let t = 0;
  at.set(20.95, 1.16, 17.07);
  return closeUp(cast, [rider, other], {
    nameSide: 'above', framing: frame(4.28, check ? 3.17 : 3.55),
    tick(dt, still) {
      t += dt;
      const lift = still ? 1 : THREE.MathUtils.smoothstep(t, 0.08, 0.85);
      look(lift); down(check ? lift : 0.24 * lift);
      if (hand && keys) {
        keys.hang();
        const across = still ? 0 : THREE.MathUtils.smoothstep(t, 1.85, 2.46);
        target.set(0.33, 0.82 + 0.39 * lift, 0.27 - 0.23 * across).multiplyScalar(rider.look.scale).add(rider.root.position);
        hand(target);
      }
    },
    dispose() {
      if (keys) keys.restore();
      left(); right();
    },
  }, check ? other : undefined);
}

export function checkRoute(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, keeper: Actor) {
  const { x, z } = keeper.root.position;
  const reset = keeper.takeMark(x, z, 0.1, {});
  const hand = keeper.root.getObjectByName('handl')!, book = keeper.root.getObjectByName('toll-book')!;
  const showing = book.visible;
  book.visible = false;
  const { sheet, unfold } = foldedRoute();
  keeper.root.add(sheet);
  sheet.rotation.set(-1.14, 0.76, 0.08, 'YXZ');
  const lift = turn(keeper, 'upperarml', e(2.57, 0, -0.47), e(1.79, 0, -0.53));
  const bend = turn(keeper, 'lowerarml', e(0.12, 0, 0.28), e(-0.12, 0, 0.37));
  const look = turn(keeper, 'head', e(-0.2, 0.58), e(0.15, 0.85));
  at.set(x + 0.28, 1.22, z + 0.32);
  let t = 0;
  return closeUp(cast, [keeper], {
    framing: frame(3.5, 3.18),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const up = THREE.MathUtils.smoothstep(t, 0.05, 0.65);
      lift(up); bend(up); look(THREE.MathUtils.smoothstep(t, 0.26, 1.15));
      unfold(THREE.MathUtils.smoothstep(t, 0.47, 1.13));
      hand.getWorldPosition(sheet.position).sub(keeper.root.position);
      sheet.position.x += 0.3; sheet.position.z -= 0.28; sheet.position.y += 0.08;
    },
    dispose() {
      sheet.removeFromParent(); release(sheet);
      book.visible = showing;
      reset();
    },
  }, keeper);
}

export function offDuty(shot: 'go-look' | 'pin-relief' | 'any-night' | 'step-aside' | 'driver-salute' | 'last-call', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, driver: Actor) {
  const salute = shot === 'driver-salute', aside = shot === 'step-aside', part = shot === 'go-look';
  const { x, z } = driver.root.position;
  const reset = driver.takeMark(x, z, shot === 'last-call' ? 0.47 : 0.97, {});
  const pin = shot === 'pin-relief' || shot === 'any-night' ? pinRelief(driver.root.getObjectByName('chest')!) : undefined;
  const glance = turn(driver, 'head', e(-0.22, 0.04), e(0.04, -0.17));
  const lift = turn(driver, 'upperarmr', e(2.61, 0, 0.49), salute ? e(0.51, 0, 0.69) : e(2.42, 0, 0.65));
  const finger = turn(driver, 'lowerarmr', e(0.14, 0, -0.13), salute ? e(-0.22, 0, -0.34) : e(-0.72, 0, -1.01));
  const other = turn(driver, 'upperarml', e(2.61, 0, -0.49), e(1.98, 0, -0.35));
  const open = turn(driver, 'lowerarml', e(0.14, 0, 0.13), e(-0.03, 0, 0.24));
  at.set(x, 1.24, z);
  let t = 0;
  return closeUp(cast, [driver], {
    nameSide: 'above', framing: frame(3.4, 3.43),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const beat = THREE.MathUtils.smoothstep(t, 0.31, 1.34);
      const raise = salute || shot === 'pin-relief' ? beat : shot === 'any-night' ? 1 - beat : 0;
      glance(salute || part ? 0 : shot === 'pin-relief' ? 1 : 1 - beat);
      const check = aside ? 1 - beat * 0.14 : 0;
      lift(aside ? check : raise); finger(aside ? 0.23 : raise);
      other(check); open(check);
    },
    dispose() {
      if (pin) { pin.removeFromParent(); release(pin); }
      reset();
    },
  });
}

// The open door is angled across the edge of the pool. Put both people
// on the paving in front of it, with the badge between their hands.
export function atThePool(shot: 'on-a-nail' | 'between-bones' | 'nobody-came' | 'ring-of-keys', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, rider: Actor, keeper: Actor) {
  const first = shot === 'on-a-nail', pinned = shot === 'ring-of-keys';
  const left = rider.takeMark(20.26, 17.76, pinned ? 1.21 : 1.52, {});
  const right = keeper.takeMark(21.52, 16.5, 0.04, {});
  const hat = keeper.root.getObjectByName('toll-cap')!;
  const pin = pinned ? pinRelief(rider.root.getObjectByName('chest')!) : tinRelief();
  const holder = first ? rider : keeper;
  const hand = holder.root.getObjectByName(first ? 'handl' : 'handr')!;
  const point = new THREE.Vector3();
  if (!pinned) {
    holder.root.add(pin);
    pin.rotation.set(-0.43, Math.PI / 4, 0, 'YXZ');
  }
  const keys = carryKeys(keeper, pinned ? rider : keeper);
  const head = hat.parent!, brim = hat.position.clone(), pitch = hat.quaternion.clone();
  const fingers = keeper.root.getObjectByName('handr')!;
  if (pinned) {
    keeper.root.add(hat);
    hat.rotation.set(0.25, 0.74, 0.12, 'YXZ');
    pin.position.z = 0.49;
  }
  const offer = turn(rider, 'upperarml', e(2.75, 0, -0.48), e(1.44, 0, -0.52));
  const bend = turn(rider, 'lowerarml', e(0.06, 0, 0.14), e(-0.07, 0, 0.26));
  const palm = turn(rider, 'upperarmr', e(2.74, 0, 0.58), e(2.05, 0, 0.95));
  const grip = turn(rider, 'lowerarmr', e(0, 0, -0.18), e(-0.11, 0, -0.25));
  const take = turn(keeper, 'upperarmr', e(2.69, 0, 0.48), e(1.81, 0, 0.56));
  const elbow = turn(keeper, 'lowerarmr', e(0.09, 0, -0.28), e(-0.19, 0, -0.41));
  const down = turn(keeper, 'head', e(-0.16, -0.54), e(0.04, -0.17));
  const up = turn(rider, 'head', e(0.12, 0.09), e(-0.36, 0.46));
  at.set(20.95, 1.18, 17.07);
  let t = 0;
  return closeUp(cast, [rider, keeper], {
    nameSide: 'above', framing: frame(4.36, 3.87),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const beat = THREE.MathUtils.smoothstep(t, 0.15, 1.15);
      offer(first ? beat : 0); bend(first ? beat : 0);
      palm(Number(pinned)); grip(Number(pinned));
      const reach = first ? 0.39 : pinned ? 1 - beat * 0.65 : 1;
      take(reach); elbow(reach);
      down(shot === 'nobody-came' ? 1 - beat : beat);
      up(first ? 1 - beat : beat);
      keys.hang(still || pinned ? 0 : Math.sin(t * 23) * 0.095 * Math.exp(-t));
      if (pinned) {
        fingers.getWorldPosition(hat.position).sub(keeper.root.position);
        hat.position.y -= 1.02;
        hat.position.z += 0.21;
      } else {
        hand.getWorldPosition(point);
        pin.position.copy(point).sub(holder.root.position);
        pin.position.x += first ? 0.2 : 0.03;
        pin.position.z += first ? 0.02 : 0.16;
        pin.position.y += 0.18;
      }
    },
    dispose() {
      keys.restore();
      if (pinned) {
        head.add(hat);
        hat.position.copy(brim); hat.quaternion.copy(pitch);
      }
      pin.removeFromParent(); release(pin);
      left(); right();
    },
  }, keeper);
}

function ticketPunch() {
  const { panel, round, finish } = swatch('ticket-punch');
  for (const side of [-1, 1]) {
    panel('#c54a37', 0.36, 0.061, 0.07, -0.08, side * 0.051, 0, -side * 0.23);
    panel('#dbc09a', 0.24, 0.042, 0.066, 0.178, side * 0.04, 0);
  }
  round('#694553', 0.061, 0.061, 0.109, 0.07, 0, 0).rotation.x = Math.PI / 2;
  round('#f6c664', 0.028, 0.028, 0.115, 0.07, 0, 0).rotation.x = Math.PI / 2;
  return finish();
}

function vestibule() {
  const { panel, round, finish } = swatch('train-step');
  panel('#484052', 1.91, 0.48, 0.83, 0, 0.24, 0.415);
  panel('#edb35e', 1.92, 0.046, 0.86, 0, 0.49, 0.415);
  for (const side of [-1, 1]) {
    round('#ffc777', 0.04, 0.04, 1.66, side * 0.673, 1.12, 0.085);
  }
  return finish();
}

// As in the other carriage windows, the riders are silhouettes against
// the warm interior. Each hand leaves its own side of the door.
function passenger(step: THREE.Group, side: number) {
  const coat = side === 1 ? '#58354a' : '#24344f';
  const rider = swatch('rider-at-the-rail');
  rider.oval('#372234', 0.193, 0.214, 0.052, 0, 1.78, 0);
  rider.oval(coat, 0.222, 0.361, 0.05, 0, 1.35, 0);
  const body = rider.finish();
  body.position.set(side * 0.49, side * 0.048, 0.043);
  const sleeve = swatch('hand-on-the-rail');
  sleeve.panel(coat, 0.253, 0.094, 0.046, 0.12 * side, 0, 0);
  sleeve.oval('#9e7256', 0.067, 0.08, 0.068, 0.247 * side, 0, 0.01);
  const arm = sleeve.finish();
  arm.position.set(side * 0.43, 1.32, 0.13);
  step.add(body, arm);
  return (t: number) => { arm.rotation.z = -side * t * 1.32; };
}

export function onTheStep(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, driver: Actor, guard: Actor, set: THREE.Object3D) {
  // The first doorway on the second car is directly behind the Motorman.
  const step = vestibule();
  const riders = [-1, 1].map(side => passenger(step, side));
  step.position.set(28.45, 0, 5.59);
  set.add(step);
  const reset = driver.takeMark(27.68, 7.98, 1.24, { 'head.quaternion': e(-0.11, 0.72) });
  const down = guard.takeMark(28.4, 6.51, 0.24, {
    'upperarmr.quaternion': e(2.34, 0, 0.41), 'lowerarmr.quaternion': e(0.05, 0, -0.58),
    'upperarml.quaternion': e(2.43, 0, -0.48), 'lowerarml.quaternion': e(0.14, 0, 0.39),
  }, 'Sit_Chair_Idle');
  const punch = ticketPunch();
  guard.root.add(punch);
  punch.rotation.set(-0.22, 0.63, -0.23, 'YXZ');
  const hand = guard.root.getObjectByName('handr')!;
  const pin = pinRelief(driver.root.getObjectByName('chest')!);
  const drop = turn(guard, 'head', e(-0.19, 0.19), e(0.09, 0.01));
  const slump = turn(guard, 'spine', e(-0.03), e(0.13));
  at.set(28.18, 1.3, 7.05);
  let t = 0;
  return closeUp(cast, [driver, guard], {
    framing: frame(5.37, 4.6),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const settle = THREE.MathUtils.smoothstep(t, 0.16, 1.05);
      drop(settle); slump(settle);
      for (const move of riders) move(THREE.MathUtils.smoothstep(t, 0.58, 1.45));
      hand.getWorldPosition(punch.position).sub(guard.root.position);
    },
    dispose() {
      for (const piece of [pin, punch, step]) { piece.removeFromParent(); release(piece); }
      reset(); down();
    },
  });
}
