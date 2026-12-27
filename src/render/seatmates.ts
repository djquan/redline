import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { e, frame, turn, type Performance } from './performance';
import { lunchCart, specials, type Cart } from './lunch-cart';
import { radio } from './mementos';
import { cradle, houseKey, paperMoon, yellowRadio, type NightShift } from './night-nursery';
import { corner, type Corner } from './quiet-round';
import { post } from './sixpence';

export type PassengerShot =
  | { guest: 'pigeon'; with: 'hal'; mail: 'peas' | 'plane' | 'letter' }
  | NightShift
  | Corner
  | Cart;

const { smoothstep } = THREE.MathUtils;

/** The platform bench already on the map has a high seat. Give them room
 * for their knees and set Sixpence down beside them, clear of both faces. */
function bench(ida: Actor, hal: Actor, shot: Extract<PassengerShot, { guest: 'pigeon' }>, at: THREE.Vector3): Performance {
  const left = ida.takeMark(15.31, 17.76, 0.36, {}, 'Sit_Chair_Idle');
  const right = hal.takeMark(16.62, 17.72, 0.08, {}, 'Sit_Chair_Idle');
  ida.root.position.y = hal.root.position.y = 0.425;
  // The bird from Ida's shoulder hops down for the final scene.
  const bird = ida.root.getObjectByName('sixpence-hen')!, head = bird.getObjectByName('sixpence-head')!;
  bird.updateMatrix();
  const shoulder = bird.parent!, perch = bird.matrix.clone();
  const letter = post(shot.mail);
  ida.root.add(bird, letter);
  bird.position.set(0.47, -0.425, 1.04);
  bird.scale.setScalar(1);
  bird.rotation.y = 1.44;
  letter.position.set(1.34, -0.425, 1.1);
  letter.rotation.y = 0.64;
  const smile = turn(ida, 'head', e(-0.39, 0.27), e(-0.21, 0.78, -0.13));
  const nod = turn(hal, 'head', e(-0.2, 0.03, 0.03), e(-0.5, 0.45, 0.12));
  at.set(16.05, 1.21, 18.12);
  let t = 0, last = false;
  return {
    framing: frame(5.12, 4.42),
    page(line) { last = line === 2; t = 0; },
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const look = last ? smoothstep(t, 0.16, 0.96) : 0;
      smile(look); nod(look);
      const peck = last && !still ? Math.sin(Math.PI * smoothstep(t, 0.18, 0.87)) : 0;
      head.position.set(0, 0.776 - 0.195 * peck, 0.213 + 0.142 * peck);
      head.rotation.set(0.11 + peck, -0.48 + 0.68 * look, -0.08);
    },
    dispose() {
      shoulder.add(bird);
      perch.decompose(bird.position, bird.quaternion, bird.scale);
      letter.removeFromParent(); release(letter);
      left(); right();
    },
  };
}

function supper(tomas: Actor, plan: Cart, at: THREE.Vector3, helper?: Actor): Performance {
  const reset = tomas.takeMark(14.5, 20.8, 1.18, {
    'upperarml.quaternion': e(1.65, 0, -0.452),
    'lowerarml.quaternion': e(0.12, 0, 0.178),
  });
  const tidy = helper?.takeMark(17.63, 19.153, 0.47, {
    'upperarml.quaternion': e(1.53, 0, -0.43), 'lowerarml.quaternion': e(0.09, 0, 0.12),
    'upperarmr.quaternion': e(2.06, 0, 0.5),
  });
  const order = helper && specials(plan.with === 'schoolgirl');
  if (order) tomas.root.add(order);
  const glanceOver = helper && turn(helper, 'head', e(-0.36, 0.4), e(-0.184, -0.42, -0.085));
  const { cart, curl } = lunchCart(plan);
  tomas.root.add(cart);
  cart.position.set(1.74, 0, -0.862);
  cart.rotation.y = 0.59;
  const greet = turn(tomas, 'upperarmr', e(2.37, 0, 0.321), e(0.382, 0, 1.127));
  const glance = turn(tomas, 'head', e(0.16, 0.29), e(-0.396, -0.369, -0.06));
  if (helper) at.set(16.045, 1.373, 20.0);
  else at.set(15.49, 1.423, 20.39);
  let t = 0, last = false;
  return {
    page(line) { last = line === 2; },
    framing: frame(helper ? 6.37 : 5.26, 4.56),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      glance(smoothstep(t, 0.08, 0.78));
      greet(smoothstep(t, 0.29, 1.06) + (last && !still ? 0.086 * Math.sin(t * 5) : 0));
      if (helper && order) {
        tomas.root.worldToLocal(helper.grip('off')!.getWorldPosition(order.position));
        order.position.x += 0.123;
        order.rotation.set(-0.215, 0.47, -0.18);
        glanceOver?.(last ? 1 : 0);
      }
      curl(t);
    },
    dispose() {
      if (order) { order.removeFromParent(); release(order); }
      cart.removeFromParent(); release(cart);
      reset(); tidy?.();
    },
  };
}

function night(rosa: Actor, luz: Actor, story: NightShift, at: THREE.Vector3): Performance {
  const mother = rosa.takeMark(14.79, 20.62, 1.04, {
    'lowerarmr.quaternion': e(0.16, 0, -0.22),
    'upperarml.quaternion': e(2.33, 0, -0.49),
  });
  const daughter = luz.takeMark(15.92, 19.58, 0.42, {
    'upperarmr.quaternion': story.nursery ? e(1.936, 0, -0.06) : e(1.83, 0, 0.086),
    'upperarml.quaternion': story.nursery ? e(1.915, 0, 0.036) : e(2.69, 0, -0.27),
  });
  const parts = new THREE.Group();
  rosa.root.add(parts);
  const set = radio(), grip = rosa.grip('main')!;
  set.rotation.set(-0.19, 0.93, -0.14);
  set.scale.setScalar(1.24);
  parts.add(set);
  const key = story.key ? houseKey() : undefined;
  if (key) rosa.root.getObjectByName('chest')!.add(key);
  const moon = story.moon ? paperMoon() : undefined;
  if (moon) { set.add(moon); moon.position.set(-0.018, -0.334, 0.129); }
  const baby = story.nursery ? cradle() : undefined;
  const toy = story.yellow && !baby ? yellowRadio() : undefined;
  const palm = new THREE.Vector3();
  if (baby) {
    parts.add(baby);
    baby.rotation.set(-0.338, 0.68, 0.241);
  }
  if (toy) {
    parts.add(toy);
    toy.rotation.set(-0.18, 0.51, 0.06);
  }
  const raise = turn(rosa, 'upperarmr', e(2.13, 0, 0.371), e(1.17, 0, 0.64));
  const listen = turn(rosa, 'head', e(-0.32, -0.38), e(-0.116, 0.187, -0.13));
  const answer = turn(luz, 'head', e(-0.04, -0.32), e(-0.42, 0.25, 0.09));
  const speak = toy && turn(luz, 'upperarml', e(2.1, 0, -0.44), e(1.24, 0, -0.49));
  at.set(15.38, 1.4, 20.26);
  let t = 0, last = false;
  return {
    framing: frame(4.88, 4.04),
    page(line) { last = line === 2; t = 0; },
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const reply = last ? smoothstep(t, 0.04, 0.78) : 0;
      listen(reply); answer(reply);
      raise(last ? 1 - 0.54 * reply : smoothstep(t, 0.04, 0.61));
      parts.worldToLocal(grip.getWorldPosition(set.position));
      set.position.z += 0.22; set.position.y += 0.132; set.position.x -= 0.104;
      if (baby) {
        luz.grip('main')!.getWorldPosition(baby.position);
        parts.worldToLocal(baby.position.lerp(luz.grip('off')!.getWorldPosition(palm), 0.5));
        baby.position.y += 0.113;
        baby.rotation.z = 0.241 + (still ? 0 : 0.047 * Math.sin(2.1 * t));
      }
      if (moon) moon.rotation.z = -0.41 + (still ? 0 : 0.146 * Math.cos(4.1 * t));
      if (toy) {
        speak?.(reply);
        parts.worldToLocal(luz.grip('off')!.getWorldPosition(toy.position));
        toy.position.x += 0.249; toy.position.y += 0.126;
      }
    },
    dispose() {
      if (key) { key.removeFromParent(); release(key); }
      parts.removeFromParent(); release(parts);
      mother(); daughter();
    },
  };
}

export function goodbye(shot: PassengerShot, at: THREE.Vector3, actor: Actor, other?: Actor): Performance {
  if (shot.guest === 'pigeon') return bench(actor, other!, shot, at);
  if (shot.guest === 'supper') return supper(actor, shot, at, other);
  if (shot.guest === 'nightshift') return night(actor, other!, shot, at);
  return corner(actor, other!, shot, at);
}
