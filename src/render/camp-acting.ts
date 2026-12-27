import * as THREE from 'three';
import type { KnotsShot } from '../story/director';
import type { Actor } from './actor';
import { redThread } from './thread';
import { release } from './assets';
import { captainShield } from './partings';
import { closeUp, e, frame, turn, type Performance, type Performer } from './performance';
import { swatch } from './wardrobe';

function mallet() {
  const { round, panel, finish } = swatch('repair-hammer');
  round('#b06a3f', 0.043, 0.055, 0.81, 0.246, 0, 0).rotation.z = Math.PI / 2;
  for (const x of [-0.13, 0.13, 0.45]) round('#f2b75a', 0.06, 0.06, 0.034, x, 0, 0).rotation.z = Math.PI / 2;
  panel('#596172', 0.2, 0.33, 0.18, 0.57, 0, 0);
  for (const y of [-0.175, 0.175]) round('#d3d7df', 0.128, 0.128, 0.074, 0.57, y, 0);
  return finish();
}

function block() {
  const { round, panel, finish } = swatch('chopping-block');
  round('#6c3626', 0.47, 0.53, 0.48, 0, 0.24, 0);
  round('#b47240', 0.434, 0.45, 0.026, 0, 0.48, 0);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6;
    panel(i % 2 ? '#4e2a27' : '#8a4930', 0.18, 0.44, 0.068, 0.49 * Math.sin(a), 0.22, 0.49 * Math.cos(a)).rotation.y = a;
  }
  return finish();
}

/** The dent in the shield at the Kettle survives both nights. */
export function shieldWork(shot: 'mending' | 'hammer-stops' | 'face-down', at: THREE.Vector3,
  maren: Actor, player: Performer, set: THREE.Object3D): Performance {
  const second = shot === 'face-down', stopped = shot === 'hammer-stops';
  const props = new THREE.Group(), shield = captainShield(second);
  shield.name = 'maren-shield';
  shield.position.set(7.85, second ? 0.296 : 0.72, 10.08);
  if (!second) shield.rotation.set(-1.34, 0.05, 2.16, 'YXZ');
  props.add(shield);
  const light = new THREE.PointLight('#ffb966', 5.7, 6, 1.7);
  light.position.set(8.2, 2.26, 11.32);
  props.add(light);
  set.add(props);
  const ring = player.ring.visible;
  player.ring.visible = false;
  const listen = player.actor.takeMark(9.18, 8.77, -1.17, {});
  const work = maren.takeMark(6.87, 9.53, 1.09, second ? {} : {
    'upperarml.quaternion': e(2.29, 0.05, -0.84),
    'lowerarml.quaternion': e(0.14, -0.15, 0.74),
  });
  const glance = turn(maren, 'head', e(0.23, -0.21), e(-0.13, 0.58, -0.07));
  const watch = turn(player.actor, 'head', e(0.31, -0.43), e(-0.07, -0.1));
  const shoulder = turn(maren, 'upperarmr', e(1.72, 0, 1.36), e(1.04, 0, 1.38));
  const elbow = turn(maren, 'lowerarmr', e(0.1, 0, -0.32), e(0.1, 0, -0.34));
  const hand = maren.root.getObjectByName('handr')!;
  const hammer = !second ? mallet() : undefined;
  if (hammer) {
    hand.add(hammer);
    const stump = block();
    stump.position.set(7.85, 0, 10.08);
    props.add(stump);
  }
  at.set(7.99, 0.98, 9.63);
  const swing = new THREE.Quaternion(), angle = new THREE.Euler(0, 0.445, 0, 'YXZ');
  const { smoothstep } = THREE.MathUtils;
  let t = 0;
  return {
    nameSide: 'left',
    framing: frame(4.88, second ? 3.92 : 3.51),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const glanceUp = stopped || second ? smoothstep(t, 0.19, 1.06) : 0.12;
      glance(glanceUp);
      watch(glanceUp);
      if (!hammer) return;
      const beat = t % 1.74;
      const lift = stopped ? 0 : still ? 0.36 : smoothstep(beat, 0.16, 0.88) - smoothstep(beat, 0.91, 1.16);
      shoulder(lift);
      elbow(lift);
      angle.z = 0.005 + lift * 0.37;
      hand.getWorldQuaternion(hammer.quaternion).invert().multiply(swing.setFromEuler(angle));
    },
    dispose() {
      if (hammer) { hammer.removeFromParent(); release(hammer); }
      props.removeFromParent();
      release(props);
      player.ring.visible = ring;
      work(); listen();
    },
  };
}

export function splitLog() {
  const { panel, round, finish } = swatch('log-by-the-fire');
  round('#5f3125', 0.278, 0.294, 3.13, 0, 0.278, 0).rotation.z = Math.PI / 2;
  panel('#aa6536', 3.1, 0.078, 0.46, 0, 0.521, 0);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const radius = 0.245 - i * 0.075;
      round(['#e9a759', '#bb6937', '#965036'][i]!, radius, radius, 0.014,
        (1.566 + i * 0.01) * side, 0.278, 0).rotation.z = Math.PI / 2;
    }
    panel('#341e1c', 0.26, 0.144, 0.68, side * 1.09, 0.073, 0);
  }
  const log = finish();
  log.rotation.y = 0.78;
  log.position.set(18.04, 0, 10.25);
  return log;
}

function seatPair(companion: Actor, smith: Actor) {
  const left = companion.takeMark(17.76, 10.99, 0.92, {}, 'Sit_Chair_Idle');
  const right = smith.takeMark(18.83, 9.94, 0.61, {}, 'Sit_Chair_Idle');
  smith.root.position.y = 0.13;
  return () => { left(); right(); };
}

/** Keep the promise of the invitation when the camera returns to camp. */
export function byTheFire(companion: Actor, smith: Actor, set: THREE.Object3D) {
  const log = splitLog(), reset = seatPair(companion, smith);
  set.add(log);
  return () => {
    reset();
    log.removeFromParent();
    release(log);
  };
}

type Confession = 'across-camp' | 'red-scarf' | 'the-child' | 'sit-down' | 'walk-home';

/** Stay on both faces. The first time he looks straight at her is when
 * he makes room for her beside him. */
export function atTheFire(shot: Confession, at: THREE.Vector3, maren: Actor, smith: Actor,
  player: Performer, set: THREE.Object3D): Performance {
  const log = splitLog();
  set.add(log);
  const ring = player.ring.visible, visible = player.actor.root.visible;
  player.ring.visible = player.actor.root.visible = false;
  const speaking = shot === 'the-child', distant = shot === 'across-camp';
  const going = shot === 'walk-home';
  const left = maren.takeMark(17.97, 11.76, 1.43, {});
  const right = smith.takeMark(19.31, 10.45, going ? 0.77 : 0.08, {});
  let reset = () => { left(); right(); };
  let seated = false, t = 0;
  const wait = turn(maren, 'head', e(0.25, 0.16), e(0.04, 0.6, -0.04));
  const listen = turn(smith, 'head', e(0.32, 0.12), e(-0.28, -0.81, 0.06));
  at.set(18.6, 1.04, 11.03);
  return {
    nameSide: speaking ? 'left' : 'right',
    framing: distant ? frame(10.22, 7.6) : frame(4.92, 3.85),
    page(line) {
      if (shot !== 'sit-down' || line !== 2 || seated) return;
      reset();
      reset = seatPair(maren, smith);
      seated = true;
      t = 0;
      at.set(18.27, 0.89, 10.44);
    },
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const look = THREE.MathUtils.smoothstep(t, 0.18, 1.24);
      wait(going ? 1 - look : speaking || seated ? look : 0.5);
      listen(going ? 0 : seated ? look : 0.23 * look);
    },
    dispose() {
      reset();
      log.removeFromParent();
      release(log);
      player.ring.visible = ring;
      player.actor.root.visible = visible;
    },
  };
}

function emptySeat(actor: Actor, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const log = splitLog();
  log.name = 'empty-place';
  set.add(log);
  const leave = actor.takeMark(17.76, 10.99, 0.92, {}, 'Sit_Chair_Idle');
  actor.root.position.y = (1 - actor.look.scale) * 0.52;
  const look = turn(actor, 'head', e(0.38), e(0.22, 0.84, -0.08));
  const hand = turn(actor, 'upperarmr', e(2.3, 0, 0.51), e(1.78, 0.22, 0.18));
  at.set(18.28, 1.04, 10.44);
  let time = 0;
  return closeUp(cast, [actor], {
    nameSide: 'above', framing: frame(4.38, 3.24),
    tick(dt, still) {
      time += dt;
      hand(still ? 1 : THREE.MathUtils.smoothstep(time, 0, 0.72));
      look(still ? 1 : THREE.MathUtils.smoothstep(time, 0.9, 1.85));
    },
    dispose() {
      leave();
      log.removeFromParent();
      release(log);
    },
  });
}

/** Rotate each upper arm toward a shared point, keeping the original limb lengths.
 * The shoulder and the hand are on different bones in the breathing clip. */
function clasp(a: Actor, b: Actor) {
  const point = new THREE.Vector3(), end = new THREE.Vector3(), direction = new THREE.Vector3();
  const swivel = new THREE.Quaternion();
  const reach = (actor: Actor) => {
    const shoulder = actor.root.getObjectByName('upperarmr')!, hand = actor.root.getObjectByName('handr')!;
    return {
      shoulder,
      meet() {
        const parent = shoulder.parent!;
        parent.worldToLocal(hand.getWorldPosition(end)).sub(shoulder.position).normalize();
        parent.worldToLocal(direction.copy(point)).sub(shoulder.position).normalize();
        shoulder.quaternion.premultiply(swivel.setFromUnitVectors(end, direction));
      },
    };
  };
  const left = reach(a), right = reach(b);
  return () => {
    left.shoulder.getWorldPosition(point);
    point.lerp(right.shoulder.getWorldPosition(end), a.look.scale / (a.look.scale + b.look.scale));
    point.y -= 0.19;
    left.meet(); right.meet();
  };
}

/** Both sleeves stay in frame at the pool and by the fire, even when the pair are different heights. */
export function tieKnots({ knots, moment }: KnotsShot, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const a = cast.get(knots[0])?.actor, b = cast.get(knots[1])?.actor;
  if (moment === 'alone' && a) return emptySeat(a, at, cast, set);
  if (!a || !b) return;
  const pool = moment === 'vouch' || moment === 'confirm' || moment === 'hold';
  const x = pool ? 22.5 : 18.515, z = pool ? 19.55 : 18.285;
  const hold = moment === 'hold' ? clasp(a, b) : undefined;
  const left = hold ? a.takeMark(x - 0.47 * a.look.scale, z + 0.29 * a.look.scale, 2.27, {}) : a.takeMark(x - 0.555, z + 0.555, 2.09, {});
  const right = hold ? b.takeMark(x + 0.47 * b.look.scale, z - 0.29 * b.look.scale, -0.67, {}) : b.takeMark(x + 0.555, z - 0.555, -0.32, {});
  const hands = [a, b].map((actor, i) => {
    const lift = 1.65 + (actor.look.scale - (i ? a : b).look.scale) * 1.3;
    return turn(actor, 'upperarmr', e(2.47, 0, 0.61), e(lift, 0, 0.14));
  });
  const reply = moment === 'reply' || moment === 'bound';
  const nod = turn(reply || moment === 'vouch' ? b : a, 'head', e(0.32), e(0.04));
  const thread = reply || pool ? undefined : redThread(a, b);
  if (thread) set.add(thread.wool);
  let time = 0;
  const tall = Math.max(a.labelHeight, b.labelHeight) > 3;
  at.set(x, tall ? 1.56 : 1.23, z);
  return closeUp(cast, [a, b], {
    nameSide: 'above', framing: frame(4.58, tall ? 3.95 : 3.48),
    tick(dt, still) {
      time += dt;
      hands.forEach((raise, i) => {
        const t = still ? 1 : THREE.MathUtils.smoothstep(time, i * 0.25, 0.7 + i * 0.25);
        raise(moment === 'thread' ? t : moment === 'bound' ? 1 - t * 0.73 : 1);
      });
      hold?.();
      thread?.tick();
      nod(still ? 1 : THREE.MathUtils.smoothstep(time, 0.62, 1.36));
    },
    dispose() {
      if (thread) { thread.wool.removeFromParent(); release(thread.wool); }
      left(); right();
    },
  });
}
