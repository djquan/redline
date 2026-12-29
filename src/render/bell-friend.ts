import * as THREE from 'three';
import { release } from './assets';
import { closeUp, e, frame, reachWith, type Performer } from './performance';
import { swatch } from './wardrobe';

const { smoothstep } = THREE.MathUtils;
const front = new THREE.Vector3(0.8, -1, 0.8);

/** Follow the little nose through the ray’s breathing cycle. The fingers curl under the chin. */
export function numberFour(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, arriving: boolean) {
  const fin = cast.get('extra-fin')?.actor, pup = cast.get('extra-pup')?.actor;
  const nose = pup?.root.getObjectByName('mantle');
  if (!fin || !pup || !nose) return;
  const stand = fin.takeMark(19.54, 11.07, -0.12, { 'head.quaternion': e(0.24, -0.22, 0.09) });
  const swim = pup.takeMark(18.86, 11.97, 1.97, {});
  const pet = reachWith(fin, 'l', front);
  const chin = new THREE.Vector3();
  at.set(19.2, 1.21, 11.49);
  let t = 0;
  return closeUp(cast, [fin, pup], {
    framing: frame(4.83, 3.92), nameSide: 'above',
    tick(dt, still) {
      t += dt;
      const rise = still || !arriving ? 1 : smoothstep(t, 0.04, 0.88);
      pup.root.position.set(18.4 + 0.46 * rise, -0.72 + 1.11 * rise, 13.12 - 1.15 * rise);
      nose.localToWorld(chin.set(0, -0.12, 0.76));
      pet(chin);
    },
    dispose() { swim(); stand(); },
  });
}

function silverBell() {
  const { cord, oval, round, finish } = swatch('fin-bell');
  const silver = '#d5eaff', gold = '#ffc445';
  cord('#e33b47', 0.029, [[0, -0.08, 0], [-0.077, 0.09, 0], [0, 0.15, 0], [0.077, 0.09, 0], [0, -0.08, 0]]);
  round(gold, 0.07, 0.068, 0.095, 0, -0.079, 0);
  oval(silver, 0.145, 0.129, 0.145, 0, -0.19, 0);
  round(silver, 0.14, 0.204, 0.17, 0, -0.25, 0);
  round('#7496c1', 0.18, 0.2, 0.04, 0, -0.293, 0);
  round(silver, 0.21, 0.25, 0.052, 0, -0.36, 0);
  oval(gold, 0.069, 0.09, 0.069, 0, -0.4, 0);
  return finish();
}

export function askToPlay(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string, set: THREE.Object3D) {
  const fin = cast.get('extra-fin')?.actor, you = cast.get(hero)?.actor;
  if (!fin || !you) return;
  const short = Math.max(0, 1 - you.look.scale);
  const left = you.takeMark(17.53 + short * 0.53, 10.78 - short * 0.53, 1.81, {});
  const right = fin.takeMark(18.91, 9.4, -0.26, {});
  at.set(18.22, 1.2, 10.09);
  const give = reachWith(fin, 'l', front), take = reachWith(you, 'r', front);
  const withdraw = new THREE.Vector3(1, -0.57, -1), approach = new THREE.Vector3(-1, -0.67, 1);
  const bell = silverBell(), handle = new THREE.Vector3();
  const giver = fin.grip('off')!, receiver = you.grip('main')!;
  set.add(bell);
  let t = 0;
  return closeUp(cast, [you, fin], {
    framing: frame(4.14, 3.76),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const pass = smoothstep(t, 0, 0.66);
      const wave = Math.sin(14 * (t - 0.67)) * smoothstep(t, 0.67, 0.85) * (1 - smoothstep(t, 0.85, 1.39));
      const x = 0.35 - 0.67 * pass + 0.088 * wave;
      bell.position.set(18.55 + x, 1.32 - short * pass + wave * 0.09, 10.42 - x);
      bell.rotation.set(0, Math.PI / 4, 0.52 * wave);
      give(handle.copy(bell.position).addScaledVector(withdraw, 0.62 * smoothstep(pass, 0.5, 1)));
      take(handle.copy(bell.position).addScaledVector(approach, 0.63 * (1 - smoothstep(pass, 0, 0.5))));
      giver.getWorldPosition(bell.position);
      bell.position.lerp(receiver.getWorldPosition(handle), smoothstep(pass, 0.4, 0.6));
    },
    dispose() { left(); right(); bell.removeFromParent(); release(bell); },
  });
}

/** One flick, then the eel recoils. The mark on its upper lip moves with its jaw. */
export function noseFlick(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const pup = cast.get('extra-pup')?.actor, eel = cast.get('foe-0')?.actor;
  const tip = pup?.root.getObjectByName('tip-1'), jaw = eel?.root.getObjectByName('hook-teeth');
  if (!pup || !eel || !tip || !jaw) return;
  const swim = pup.takeMark(19.87, 7.93, 0.98, {});
  const snap = eel.takeMark(21.39, 6.41, -0.55, {});
  at.set(20.75, 0.91, 7.05);
  const start = eel.root.position.clone(), wing = new THREE.Vector3(), lip = new THREE.Vector3();
  let t = 0;
  return closeUp(cast, [pup, eel], {
    framing: frame(5.27, 3.25),
    tick(dt, still) {
      t = still ? 0.82 : t + dt;
      const tap = smoothstep(t, 0.47, 0.81), back = smoothstep(t, 0.91, 1.31);
      pup.root.position.y = -0.74 + 0.93 * smoothstep(t, 0, 0.51);
      tip.rotation.z = 0.24 - 0.63 * tap + 0.87 * back;
      tip.localToWorld(wing.set(0.58, 0, -0.24));
      jaw.localToWorld(lip.set(0, 0.14, 0.54));
      const contact = wing.sub(lip).add(eel.root.position);
      eel.root.position.copy(start).lerp(contact, tap * (1 - back));
    },
    dispose() { swim(); snap(); },
  });
}
