import * as THREE from 'three';
import type { ConcourseBeat } from '../story/director';
import { release } from './assets';
import { inkAndShoe } from './chalk-railway';
import { matchboxPress } from './pica';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';

type Cast = ReadonlyMap<string, Performer>;
const { smoothstep } = THREE.MathUtils;

function spareRoom(at: THREE.Vector3, cast: Cast) {
  const child = cast.get('extra-nico')?.actor, dog = cast.get('extra-shoe')?.actor;
  if (!child) return;
  const x = dog ? 14.14 : 14.83, z = dog ? 13.94 : 13.36;
  const a = child.takeMark(x, z, 1.02, { 'head.quaternion': e(-0.15, -0.11) });
  const b = dog?.takeMark(15.32, 13.18, -0.93, {});
  const shoe = inkAndShoe(child);
  const pet = reachWith(child, 'l', new THREE.Vector3(1, -0.53, 0.41));
  const hand = new THREE.Vector3();
  at.set(14.84, 0.86, 13.51);
  let t = 0;
  return closeUp(cast, dog ? [child, dog] : [child], {
    framing: frame(dog ? 4.65 : 3.16, 3.17), nameSide: 'above',
    tick(dt, still) {
      t = still ? 0 : t + dt;
      if (dog) pet(hand.set(14.84, 1.06 + Math.sin(6 * t) * 0.04, 13.52));
    },
    dispose() { shoe(); a(); b?.(); },
  });
}

function atThePress(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: 'paste' | 'pocket' | 'notice') {
  const sid = cast.get('extra-doolan')?.actor, salt = cast.get('extra-salt')?.actor;
  const mila = beat === 'notice' ? cast.get('extra-mila')?.actor : undefined;
  if (!sid || !salt) return;
  const a = salt.takeMark(mila ? 24.48 : 24.79, mila ? 4.13 : 5.61, beat === 'paste' ? 1.69 : 0.59, {
    'head.quaternion': e(mila ? 0.25 : 0, mila ? -0.27 : 0.61),
  });
  const b = sid.takeMark(26.53, 4.03, -0.11, { 'head.quaternion': e(mila ? 0.28 : 0.11, mila ? -0.09 : -0.4) });
  const c = mila?.takeMark(24.64, 6.54, 1.52, { 'head.quaternion': e(-0.22, 0.29) });
  const press = beat !== 'paste' ? matchboxPress('sid-press') : undefined;
  if (press) {
    press.scale.setScalar(0.24);
    set.add(press);
  }
  const right = reachWith(sid, 'r', new THREE.Vector3(-1, -0.41, 0.13));
  const left = reachWith(sid, 'l', new THREE.Vector3(1, -0.41, -0.14));
  const point = new THREE.Vector3();
  let seconds = 0;
  at.set(mila ? 25.42 : 25.73, 1.03, mila ? 5.23 : 4.89);
  return closeUp(cast, mila ? [salt, mila, sid] : [salt, sid], {
    framing: frame(mila ? 5.81 : 4.96, mila ? 4.19 : 3.53), nameSide: 'above',
    tick(dt, still) {
      if (!press) return;
      seconds = still ? 1 : Math.min(1, seconds + dt);
      const draw = beat === 'pocket' ? smoothstep(seconds, 0.05, 0.71) : 1;
      press.position.set(26.53, 0.79 + 0.19 * draw, 4.41 + 0.16 * draw);
      press.rotation.set(-0.16 - 0.56 * draw, 0.21, -0.12 + 0.17 * draw, 'YXZ');
      right(press.localToWorld(point.set(-1.68, -0.3, -0.29)));
      left(press.localToWorld(point.set(1.68, -0.3, -0.29)));
    },
    dispose() {
      if (press) { press.removeFromParent(); release(press); }
      a(); b(); c?.();
    },
  }, press ? salt : sid);
}

/** Keep Mila between Salt and her mother until he has answered them both. */
export function families(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: ConcourseBeat) {
  if (beat === 'paste' || beat === 'pocket' || beat === 'notice') return atThePress(at, cast, set, beat);
  if (beat === 'nico') return spareRoom(at, cast);
  const mum = cast.get('extra-mother')?.actor, mila = cast.get('extra-mila')?.actor;
  if (!mum || !mila) return;
  const salt = beat === 'admit' || beat === 'nod' ? cast.get('extra-salt')?.actor : undefined;
  const x = 24.83, z = 5.38;
  const a = mum.takeMark(x - (salt ? 1.37 : 0.73), z + (salt ? 1.37 : 0.73), 1.54, {
    'head.quaternion': e(salt ? -0.03 : 0.22, 0.06),
  });
  const b = mila.takeMark(x + (salt ? 0.53 : 0.73), z + (salt ? 0.53 : -0.73), salt ? 1.64 : 0.04, {
    'head.quaternion': e(-0.38, salt ? 0.19 : -0.16),
  });
  const c = salt?.takeMark(x + 1.37, z - 1.37, -0.09, { 'head.quaternion': e(-0.03, -0.19) });
  const glance = salt && turn(salt, 'head', e(-0.03, -0.19), e(0.39, -0.43));
  const nod = turn(mila, 'head', e(-0.38, 0.19), e(0.14, 0.14));
  const laugh = turn(mum, 'head', e(0.22, 0.06), e(-0.28, -0.12, -0.09));
  const specs = mum.root.getObjectByName('spectacles');
  const remove = beat === 'laugh' || beat === 'answer';
  const arm = reachWith(mum, 'r', new THREE.Vector3(-0.1, -0.68, 1));
  const target = new THREE.Vector3();
  const hand = mum.grip('main');
  const origin = specs?.parent;
  const rotation = specs?.quaternion.clone();
  at.set(x, 1.15, z);
  let t = 0;
  return closeUp(cast, salt ? [mum, mila, salt] : [mum, mila], {
    framing: frame(salt ? 6.16 : 4.38, 3.83), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2.4 : Math.min(2.4, t + dt);
      if (beat === 'nod') {
        glance?.(still ? 1 : smoothstep(t, 0, 0.43) - smoothstep(t, 1.17, 1.68));
        nod(still ? 0.55 : smoothstep(t, 0.36, 0.72) - smoothstep(t, 0.78, 1.09));
      }
      if (!remove || !specs || !hand) return;
      const down = beat === 'answer' ? 1 : smoothstep(t, 0.84, 1.62);
      laugh(beat === 'answer' ? 0.11 : 0.18 + 0.75 * Math.sin(5.67 * Math.min(t, 1.66)) ** 2);
      arm(target.set(24.53, 1.76 - down * 0.87, 6.61 + down * 0.18));
      if (down > 0 && specs.parent !== hand) {
        hand.add(specs);
        specs.position.set(0.06, -0.38, -0.35);
        specs.rotation.set(0.32, 0.53, -0.34);
      }
    },
    dispose() {
      if (specs && origin && rotation && specs.parent !== origin) {
        origin.add(specs);
        specs.position.set(0, 0, 0);
        specs.quaternion.copy(rotation);
      }
      a(); b(); c?.();
    },
  });
}
