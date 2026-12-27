import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { halfTicket } from './mementos';
import { e, frame, turn, type Performance, type Performer } from './performance';
import { swatch } from './wardrobe';

const { smoothstep } = THREE.MathUtils;

/** The paired doors frame the crossing. One side still has the red stripe
 * of the home train. On the other the stripe has turned blue. */
function door(side: number) {
  const { panel, finish } = swatch('sliding-glass');
  const steel = '#acb8c3', black = '#222334', band = side < 0 ? '#b12941' : '#4069c1';
  panel(steel, 2.22, 3.63, 0.096, side * 1.11, 1.82, 0);
  panel(black, 0.08, 3.63, 0.19, side * 0.04, 1.82, 0);
  panel(black, 1.94, 1.98, 0.04, side * 1.11, 2.28, 0.056);
  panel('#293957', 1.76, 1.8, 0.04, side * 1.11, 2.28, 0.084);
  for (const [x, w] of [[0.77, 0.23], [1.02, 0.055]] as const) {
    panel('#506285', w, 1.93, 0.015, side * x, 2.28, 0.109, -side * 0.38);
  }
  panel(band, 2.14, 0.32, 0.04, side * 1.15, 0.91, 0.061);
  for (let i = 0; i < 3; i++) panel(black, 2.14, 0.05, 0.036, side * 1.15, 0.19 + i * 0.108, 0.063);
  return finish();
}

function rider(actor: Actor, side: -1 | 1, spacing: number) {
  const here = side < 0;
  actor.rest();
  const reset = actor.takeMark(17 + side * spacing, 13 - side * spacing, Math.PI / 4 - side * 0.71, {
    [here ? 'lowerarml.quaternion' : 'lowerarmr.quaternion']: e(0.08, 0, -side * 0.19),
  });
  const look = turn(actor, 'head', e(-0.3, -side * 0.11), e(-0.09, -side * 0.16, side * 0.08));
  const lift = turn(actor, here ? 'upperarml' : 'upperarmr', e(2.64, 0, side * 0.43), e(1.51, 0, side * 0.37));
  const hand = actor.grip(here ? 'off' : 'main')!;
  const ticket = halfTicket();
  ticket.visible = false;
  ticket.scale.setScalar(1.52);
  actor.root.add(ticket);
  return {
    tick(show: boolean, raised: number, glance: number) {
      look(glance);
      lift(raised);
      ticket.visible = show;
      if (!show) return;
      actor.root.worldToLocal(hand.getWorldPosition(ticket.position));
      ticket.position.x -= side * 0.116;
      ticket.position.z += side * 0.116;
      ticket.position.y += 0.045;
      ticket.rotation.set(-0.56, Math.PI / 4, -side * 1.44, 'YXZ');
    },
    dispose() { ticket.removeFromParent(); release(ticket); reset(); },
  };
}

function clearPlatform(cast: ReadonlyMap<string, Performer>, hero: Actor, double?: Actor) {
  const hidden: THREE.Object3D[] = [];
  for (const { actor, ring } of cast.values()) {
    if (ring.visible) hidden.push(ring);
    if (actor !== hero && actor !== double) {
      if (actor.root.visible) hidden.push(actor.root);
      continue;
    }
    for (const hand of ['main', 'off'] as const) {
      for (const gear of actor.grip(hand)?.children ?? []) if (gear.userData.gear && gear.visible) hidden.push(gear);
    }
  }
  for (const item of hidden) item.visible = false;
  return () => { for (const item of hidden) item.visible = true; };
}

/** The unclaimed half lies beside the empty bench on the home platform. */
export function emptySeat(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: Actor): Performance {
  const restore = clearPlatform(cast, hero), original = at.clone();
  hero.rest();
  const reset = hero.takeMark(8.96, 8.29, 0.33, {});
  const look = turn(hero, 'head', e(-0.39, 0.28), e(0.31, -0.12, -0.08));
  const ticket = halfTicket();
  ticket.rotation.set(-Math.PI / 2, 0, 0.41);
  ticket.scale.set(1.88, 1.88, 0.38);
  ticket.position.set(-0.09, 0.029, 0.45);
  hero.root.add(ticket);
  at.set(8.21, 0.96, 7.91);
  let time = 0;
  return {
    framing: frame(5.18, 3.9),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      look(smoothstep(time, 0.32, 1.26));
    },
    dispose() {
      ticket.removeFromParent(); release(ticket);
      reset(); restore();
      at.copy(original);
    },
  };
}

/** Match the movement of the two people until the reflection speaks first.
 * No world position, weapon or ring from the cutaway carries into initiative. */
export function reflection(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: Actor, double: Actor, beat: 'meeting' | 'handoff'): Performance {
  const restore = clearPlatform(cast, hero, double);
  const scale = hero.height / 2.25;
  const reunited = beat === 'handoff';
  const spacing = (reunited ? 0.12 : 0.38) + 0.51 * scale;
  const riderHere = rider(hero, -1, spacing), other = rider(double, 1, spacing);
  const doors = new THREE.Group(), left = door(-1), right = door(1);
  doors.add(left, right);
  hero.root.add(doors);
  doors.rotation.y = Math.PI / 4;
  doors.position.set(17.84, 0, 13.84).sub(hero.root.position);
  const original = at.clone();
  const hat = hero.labelHeight - hero.height > 1;
  at.set(17, (hat ? 1.5 : 1.14) * scale, 13);
  const wide = frame((reunited ? 1.03 : 2.17) + 3.85 * scale, (hat ? 3.62 : 3.18) * scale);
  let line = 1, elapsed = 0;
  return {
    nameSide: 'right',
    framing(w, h) {
      const overhead = line === 3 && w < 660;
      return wide(w, overhead ? h - 48 : h);
    },
    page(n) {
      line = n;
      if (n === 3) at.y += 0.39;
      elapsed = 0;
    },
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      const open = reunited || line > 1 ? 1 : smoothstep(elapsed, 0.05, 0.76);
      right.position.x = ((reunited ? 1.7 : 2.03) + 0.31 * scale) * open;
      left.position.x = -right.position.x;
      if (reunited) {
        const nod = 1 - smoothstep(elapsed, 0.36, 1.18);
        riderHere.tick(true, 1, nod);
        other.tick(false, 1, nod);
        return;
      }
      const lift = line === 1 ? 0 : line === 2 ? smoothstep(elapsed, 0, 0.56) : 1;
      riderHere.tick(line > 1, lift, lift);
      other.tick(line > 1, lift, line === 3 ? 1 - smoothstep(elapsed, 0, 0.45) : lift);
    },
    dispose() {
      doors.removeFromParent(); release(doors);
      riderHere.dispose(); other.dispose();
      restore();
      at.copy(original);
    },
  };
}
