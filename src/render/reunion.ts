import type { Farewell } from '../story/director';
import * as THREE from 'three';
import type { Actor } from './actor';
import { holdScarf } from './bridge-acting';
import { closeUp, e, frame, turn, type Performance, type Performer } from './performance';

type Cast = ReadonlyMap<string, Performer>;
const { smoothstep } = THREE.MathUtils;

function bone(actor: Actor, name: string) {
  return actor.root.getObjectByName(name)!.getWorldPosition(new THREE.Vector3());
}

/** Len keeps looking for her reaction. Violet waits until her reply to
 * meet his eyes. The final reverse angle is low enough to see their grip. */
export function reeds(beat: 'len' | 'violet' | 'between-seats', at: THREE.Vector3, cast: Cast): Performance | undefined {
  const violet = cast.get('extra-violet')?.actor, len = cast.get('extra-len')?.actor;
  if (!violet || !len) return;
  const hands = beat === 'between-seats';
  const left = violet.takeMark(24.37, 8.99, 1.67, {
    'upperarml.quaternion': e(2.06, 0, -0.87), 'lowerarml.quaternion': e(0.17, 0, 0.36),
  });
  const right = len.takeMark(25.56, 7.85, -0.21, {
    'upperarmr.quaternion': e(2.16, 0, 0.81), 'lowerarmr.quaternion': e(0.02, 0, -0.22),
  });
  const offset = bone(violet, 'handl').sub(bone(len, 'handr')).setY(0);
  len.root.position.add(offset).add(new THREE.Vector3(0.056, 0, -0.056));
  const glance = turn(violet, 'head', e(0.17, -0.24), e(-0.1, 0.5, -0.12));
  const listen = turn(len, 'head', e(0.04, -0.47), e(0.27, -0.28, 0.09));
  at.copy(violet.root.position).lerp(len.root.position, 0.5);
  at.y = hands ? 0.98 : 1.19;
  let t = 0;
  return closeUp(cast, [violet, len], {
    nameSide: 'above', framing: hands ? frame(3.36, 2.88) : frame(4.02, 3.32),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      glance(beat === 'len' ? 0 : hands ? 1 : smoothstep(t, 0.14, 0.87));
      listen(hands ? smoothstep(t, 0.22, 1.22) : 0);
    },
    dispose() { left(); right(); },
  });
}

/** The two sisters heard Tomas cough on the stair. Now they finally get
 * to hear the end of the story, and Ede turns out to address the rider. */
export function atWindow(beat: 'by-window' | 'a-story' | 'sisters', at: THREE.Vector3, cast: Cast): Performance | undefined {
  const tomas = cast.get('extra-tomas')?.actor, ede = cast.get('extra-ede')?.actor, lisbet = cast.get('extra-lisbet')?.actor;
  if (!tomas || !ede || !lisbet) return;
  const reset = [
    tomas.takeMark(39.04, 9.32, 1.36, {}),
    ede.takeMark(40.31, 8.29, 0.11, {}),
    lisbet.takeMark(41.69, 8.11, -0.36, { 'head.quaternion': e(-0.18, -0.31, 0.13) }),
  ];
  const tell = turn(tomas, 'upperarml', e(2.13, 0, -0.63), e(1.07, 0, -0.62));
  const laugh = turn(tomas, 'head', e(0.06, 0.29), e(-0.28, 0.06, 0.1));
  const thanks = turn(ede, 'head', e(-0.05, -0.63, -0.09), e(-0.31, 0.71));
  const arm = turn(ede, 'upperarml', e(2.75, 0, -0.52), e(1.89, 0, -0.72));
  at.set(40.48, 1.19, 8.98);
  let t = 0;
  return closeUp(cast, [tomas, ede, lisbet], {
    nameSide: 'above', framing: frame(5.13, 3.62),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const lift = beat === 'by-window' ? smoothstep(t, 0.1, 0.89) : beat === 'a-story' ? 1 - smoothstep(t, 0.83, 1.77) : 0;
      tell(lift);
      laugh(beat === 'a-story' ? smoothstep(t, 0.06, 0.86) : 0);
      thanks(beat === 'sisters' ? smoothstep(t, 0.1, 0.9) : 0);
      arm(beat === 'sisters' ? smoothstep(t, 0.41, 1.24) : 0);
    },
    dispose() { for (const leave of reset) leave(); },
  });
}

export function okafors(reply: boolean, at: THREE.Vector3, cast: Cast, set: THREE.Object3D): Performance | undefined {
  const denise = cast.get('extra-denise')?.actor, marcus = cast.get('extra-marcus')?.actor;
  if (!denise || !marcus) return;
  const together = denise.look.features.includes('glow');
  const left = denise.takeMark(21.98, 9.28, 1.5, {});
  const right = marcus.takeMark(23.31, 8.24, -0.16, {});
  const start = turn(marcus, 'upperarmr', e(2.71, 0, 0.56), e(1.14, 0, 0.92));
  const open = turn(marcus, 'lowerarmr', e(0.13, 0, -0.61), e(0.03, 0.07, -0.06));
  const look = turn(marcus, 'head', e(-0.11, -0.45), e(0.07, -0.44, 0.13));
  const nod = turn(denise, 'head', e(0.13, 0.19), e(-0.12, 0.45, -0.12));
  const touch = turn(denise, 'upperarmr', e(2.78, 0, 0.51), e(1.78, 0, 0.02));
  const light = new THREE.PointLight('#ffce9c', 5.4, 5.8, 1.7);
  light.position.set(23.9, 2.62, 10.4);
  set.add(light);
  at.set(22.66, 1.14, 8.83);
  let t = 0;
  return closeUp(cast, [denise, marcus], {
    nameSide: 'above', framing: frame(4.03, 3.38),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const hand = reply ? 1 - smoothstep(t, 0.19, 1.15) : smoothstep(t, 0, 0.54);
      start(hand); open(hand);
      const answer = reply ? smoothstep(t, 0.08, 0.93) : 0;
      look(answer); nod(answer); touch(answer);
      if (together) marcus.root.position.x = 23.31 + 0.43 * answer;
    },
    dispose() { light.removeFromParent(); left(); right(); },
  });
}

type Family = 'flash-of-red' | 'there-you-are' | 'the-other-cup' | 'come-here' | 'on-her-palm';

export function emberhands(beat: Family, at: THREE.Vector3, cast: Cast, set: THREE.Object3D): Performance | undefined {
  const wife = cast.get('hessa')?.actor, child = cast.get('wren')?.actor;
  if (!wife || !child) return;
  const traces = beat === 'on-her-palm';
  const captain = traces || beat === 'come-here';
  const guest = beat === 'flash-of-red' ? undefined : captain ? cast.get('maren')?.actor
    : (cast.get('brannoch') ?? cast.get('extra-late-brannoch'))?.actor;
  const reset = [
    wife.takeMark(17.58, 8.97, 0.04, traces ? {
      'upperarmr.quaternion': e(2.24, 0, 0.89), 'lowerarmr.quaternion': e(0.11, 0, -0.26),
    } : {}),
    child.takeMark(18.57, 8.61, -0.68, {
      'head.quaternion': e(-0.37, -0.32), 'upperarmr.quaternion': e(1.48, 0, 0.72),
    }),
  ];
  if (guest) {
    reset.push(guest.takeMark(16.61, 9.87, traces ? 1.38 : 1.56, traces ? {
      'upperlegl.quaternion': e(1.6, 0, -0.14), 'lowerlegl.quaternion': e(1.68),
      'upperlegr.quaternion': e(3.13), 'lowerlegr.quaternion': e(1.72),
      'upperarml.quaternion': e(2.25, 0, -0.97), 'lowerarml.quaternion': e(0.1, 0, 0.26),
    } : {}));
    if (traces) {
      guest.root.position.y = -0.18;
      const hand = bone(wife, 'handr').sub(bone(guest, 'handl'));
      guest.root.position.add(hand.setY(0));
    }
  }
  const scarf = holdScarf(wife, child, set);
  const look = turn(wife, 'head', e(-0.08, -0.48), traces ? e(0.28, -0.42) : e(0.31, 1.02, -0.08));
  const nod = guest && turn(guest, 'head', e(0, 0.45), traces ? e(0.25, 0.21) : e(0.21, 0.39, -0.13));
  const write = turn(wife, 'lowerarmr', e(0.11, 0, -0.34), e(-0.12, 0, -0.11));
  const wave = turn(wife, 'upperarmr', e(2.74, 0, 0.63), e(1.32, 0, 0.94));
  at.set(guest ? 17.49 : 18.07, traces ? 0.83 : 1.03, guest ? 9.12 : 8.88);
  let t = 0, line = 1;
  return closeUp(cast, guest ? [guest, wife, child] : [wife, child], {
    nameSide: 'above', framing: guest ? frame(4.72, 3.19) : frame(3.48, 2.87),
    page(n) { line = n; t = 0; },
    tick(dt, still) {
      t = still ? 3 : t + dt;
      look(traces || line === 2 ? smoothstep(t, 0.06, 0.64) : 0);
      nod?.(traces || beat === 'the-other-cup' ? smoothstep(t, 0.13, 0.92) : 0);
      if (traces) write(0.5 + 0.5 * Math.sin(Math.min(1, t / 2.42) * 8 * Math.PI));
      else wave(!guest || (captain && line === 1) ? smoothstep(t, 0.12, 0.74) : 0);
      scarf.tick();
    },
    dispose() { scarf.dispose(); for (const leave of reset) leave(); },
  });
}

// Mark in the aisle, the two ends of the glance, and the final hand gesture.
const farewells = {
  ray: [24.9, e(-0.16, 0.2), e(-0.09, -0.48), e(2.8, 0, 0.32)],
  vell: [34.8, e(0.25, 0.4), e(-0.29, -0.23, 0.12), e(1.59, 0, 0.93)],
  maren: [30.5, e(0.2, -0.46), e(-0.19), e(1.3, 0.2, 0.98)],
  grukka: [14.7, e(0.16), e(-0.49, -0.12), e(2.8, 0, 0.32)],
  pip: [24.2, e(0.43, -0.33), e(-0.18, 0.17, 0.24), e(1.54, -0.27, 0.35)],
  fizzwick: [19.3, e(-0.12, -0.3), e(-0.35, 0.31, -0.26), e(1.02, 0, 0.61)],
  ilyrene: [36.7, e(0.13, 0.63), e(-0.22, -0.2), e(2.42, 0, 0.7)],
} satisfies Record<Farewell, [number, THREE.Euler, THREE.Euler, THREE.Euler]>;

/** Look up from the aisle into the face of the person you lost. */
export function farewell(who: Farewell, at: THREE.Vector3, cast: Cast) {
  const actor = cast.get('extra-late-' + who)?.actor;
  if (!actor) return;
  const [x, from, to, hand] = farewells[who];
  const reset = actor.takeMark(x, 8.97, 0.85, {});
  const look = turn(actor, 'head', from, to);
  const lift = turn(actor, 'upperarmr', e(2.85, 0, 0.32), hand);
  at.set(x, actor.height * 0.53, 8.97);
  let time = 0;
  return closeUp(cast, [actor], {
    framing: frame(3.42, Math.max(3.12, actor.labelHeight + 0.75)), nameSide: 'right',
    tick(dt, still) {
      time = still ? 2 : time + dt;
      look(smoothstep(time, 0.09, 0.83));
      lift(smoothstep(time, 0.32, 1.1));
    },
    dispose: reset,
  });
}
