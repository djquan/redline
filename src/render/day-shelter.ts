import * as THREE from 'three';
import { release } from './assets';
import { fareBook } from './relief';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { suitcase } from './window';

type Cast = ReadonlyMap<string, Performer>;
const { smoothstep } = THREE.MathUtils;

/** Keep the cook's eyeline across the aisle to Linnet until he notices us. */
export function bedList(at: THREE.Vector3, cast: Cast, greeting: boolean) {
  const clerk = cast.get('extra-linnet')?.actor, cook = cast.get('extra-joe')?.actor;
  if (!clerk || !cook) return;
  const setCook = cook.takeMark(28.39, 21.45, 1.28, {});
  const setClerk = clerk.takeMark(30.1, 19.89, 0.37, {});
  const book = fareBook();
  clerk.root.add(book);
  book.rotation.set(-1.64, 0.42, -0.03, 'YXZ');
  book.position.set(0.26, 1.02, 0.59);
  const hold = reachWith(clerk, 'l', new THREE.Vector3(1, -1, -0.5));
  const mark = reachWith(clerk, 'r', new THREE.Vector3(-0.5, -1, 1));
  const tip = new THREE.Vector3();
  const check = turn(clerk, 'head', e(-0.23, -0.49), e(0.21, 0.16));
  const across = turn(cook, 'head', e(-0.27, 0.54), e(-0.46, -0.68, 0.14));
  const wave = turn(cook, 'upperarmr', e(2.63, 0, 0.57), e(0.7, 0.23, 0.68));
  at.set(29.25, 1.16, 20.67);
  let t = 0;
  return closeUp(cast, [cook, clerk], {
    nameSide: 'above', framing: frame(5.29, 4.12),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const tick = greeting ? 1 : smoothstep(t, 0.15, 0.63);
      check(tick);
      hold(book.localToWorld(tip.set(0.46, -0.15, 0.01)));
      mark(book.localToWorld(tip.set(-0.43 + 0.34 * tick, 0.04, 0.45 - 0.27 * tick)));
      across(greeting ? smoothstep(t, 0.04, 0.56) : 0);
      wave(greeting ? smoothstep(t, 0.2, 0.61) - 0.67 * smoothstep(t, 0.83, 1.44) : 0);
    },
    dispose() {
      book.removeFromParent(); release(book);
      setClerk(); setCook();
    },
  });
}

/** Build the same three kinds of luggage Joe sorts for the clinic. */
export function clinicQueue(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const joe = cast.get('extra-joe')?.actor;
  if (!joe) return;
  const reset = joe.takeMark(27.22, 20.45, 0.97, { 'head.quaternion': e(-0.31, -0.28) });
  const point = turn(joe, 'upperarml', e(2.59, 0, -0.51), e(1.72, 0, -1.19));
  const cases = new THREE.Group();
  cases.name = 'clinic-queue';
  const styles = [0, 1, 2].map(i => suitcase(i));
  for (let i = 0; i < 16; i++) {
    const bag = styles[i % 3]!.clone();
    const row = Math.floor(i / 4), column = i % 4;
    bag.scale.setScalar(0.55);
    bag.position.set(column * 0.75 - 1.13, 0, row * 0.57 - 0.85);
    cases.add(bag);
  }
  cases.position.set(29.14, 0, 19.26);
  cases.rotation.y = 0.77;
  set.add(cases);
  at.set(28.4, 1.13, 19.82);
  let t = 0;
  return closeUp(cast, [joe], {
    nameSide: 'above', framing: frame(6.58, 4.17),
    tick(dt, still) {
      t = still ? 1 : t + dt;
      point(smoothstep(t, 0.09, 0.66));
      cases.children[13]!.rotation.z = still ? 0 : 0.074 * Math.sin(t * 16) * Math.max(0, Math.sin(t * 3));
    },
    dispose() { reset(); cases.removeFromParent(); release(cases); },
  });
}

/** The three people on the luggage tags. Keep a landmark in each shot
 * so players can find the same person again after checking the board. */
export function shiftLead(lead: 'alba' | 'kavi' | 'luz', at: THREE.Vector3, cast: Cast, hero: string) {
  const speaker = cast.get('extra-' + lead)?.actor, player = cast.get(hero)?.actor;
  if (!speaker || !player) return;
  const roofs = lead === 'kavi', phone = lead === 'luz';
  const x = phone ? 7.05 : roofs ? 17.38 : 35.1;
  const z = phone ? 11.15 : roofs ? 6.1 : 8.67;
  const spot = speaker.takeMark(x, z, 0.17, {});
  const listener = player.takeMark(x - 1.58, z + 1.32, 1.66, {});
  at.set(x - 0.8, 1.22, z + 0.67);
  const up = turn(speaker, 'head', e(-0.28, -0.46), roofs ? e(-0.59, 0.15) :
    phone ? e(0.07, -0.58, 0.16) : e(-0.43, -0.7, -0.11));
  const look = turn(player, 'head', e(-0.25, 0.34), roofs ? e(-0.52, -0.18) : e(-0.08, 0.31));
  const arm = turn(speaker, 'upperarml', e(2.66, 0, -0.45), roofs ? e(0.71, 0, -0.87) : e(2.21, 0, -0.48));
  let t = 0;
  return closeUp(cast, [speaker, player], {
    nameSide: 'above', framing: frame(5.22, 4.12),
    tick(dt, still) {
      t = still ? 1 : t + dt;
      const gesture = smoothstep(t, 0.21, 0.79) - smoothstep(t, 1.35, 1.96);
      up(gesture); arm(gesture);
      look(smoothstep(t, 0.47, 0.93) - smoothstep(t, 1.57, 2.19));
    },
    dispose() { listener(); spot(); },
  });
}
