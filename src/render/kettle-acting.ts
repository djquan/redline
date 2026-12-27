import * as THREE from 'three';
import type { Actor } from './actor';
import { e, frame, turn, type Performance, type Performer } from './performance';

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
