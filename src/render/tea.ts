import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { byTheFire } from './camp-acting';
import { campCup } from './partings';
import { e, frame, turn, type Performance, type Performer } from './performance';
import { steamRibbon } from './steam';
import { swatch } from './wardrobe';

type Tea = 'third-cup' | 'tea-for-two' | 'sip' | 'shared-sip' | 'hessa-cup' | 'cup-by-the-fire' | 'red-wool';
const { smoothstep } = THREE.MathUtils;
const amber = '#b9612e';

function wool() {
  const { round, panel, finish } = swatch('red-wool');
  for (let i = 0; i < 3; i++) {
    const color = ['#9a1f36', '#bd2134', '#df2137'][i]!;
    panel(color, 0.5, 0.055, 0.31, i * 0.018, 0.046 * i, 0);
    round(color, 0.047, 0.047, 0.31, i % 2 ? -0.21 : 0.25, 0.046 * i, 0).rotation.x = Math.PI / 2;
  }
  for (const x of [-0.16, -0.1]) panel('#ffdfac', 0.036, 0.014, 0.31, x, 0.123, 0);
  for (let i = 0; i < 7; i++) panel('#df2137', 0.112, 0.024, 0.026, -0.242, 0.078, -0.135 + i * 0.044, 0.38);
  return finish();
}

function tray() {
  const { round, panel, finish } = swatch('tea-stone');
  round('#56494a', 0.87, 0.95, 0.34, 0, 0.17, 0).scale.z = 0.65;
  round('#877679', 0.9, 0.86, 0.09, 0, 0.38, 0).scale.z = 0.65;
  panel('#942b38', 1.47, 0.022, 0.78, 0, 0.43, 0);
  for (const side of [-1, 1]) {
    for (const x of [0.62, 0.68]) panel('#ffc38e', 0.024, 0.012, 0.78, x * side, 0.446, 0);
  }
  const stone = finish();
  stone.position.set(18.67, 0, 12.08);
  stone.rotation.y = 0.78;
  return stone;
}

function hessaCup() {
  const cup = campCup(true, true);
  cup.name = 'hessa-cup';
  return cup;
}

function bag() {
  const { panel, cord, finish } = swatch('tea-bag');
  const hide = '#94482a', edge = '#542828';
  for (const side of [-1, 1]) {
    panel(hide, 0.65, 0.46, 0.07, 0, 0.25, side * 0.27);
    panel(edge, 0.68, 0.056, 0.09, 0, 0.464, side * 0.27);
    panel(edge, 0.056, 0.47, 0.5, side * 0.303, 0.25, 0);
    panel('#c79555', 0.085, 0.164, 0.028, side * 0.19, 0.37, 0.312);
  }
  cord(hide, 0.032, [[-0.3, 0.42, 0], [-0.34, 0.27, 0.39], [0.22, 0.08, 0.38], [0.32, 0.44, 0]]);
  const satchel = finish();
  satchel.position.set(18.37, 0, 10.99);
  satchel.rotation.y = 0.56;
  satchel.scale.set(1.28, 1.26, 1.16);
  return satchel;
}

function warm(mug: THREE.Group) {
  const curl = steamRibbon(mug, 'tea-steam', 0, 0.44, 0);
  mug.getObjectByName('tea-steam')!.scale.setScalar(0.36);
  return curl;
}

/** On the second night the player pours. In the morning he has set out all three. */
export function teaOnTheLog(morning: boolean, at: THREE.Vector3, smith: Actor, player: Performer, set: THREE.Object3D): Performance {
  const stand = byTheFire(player.actor, smith, set);
  player.actor.root.position.add(new THREE.Vector3(0.22, 0, -0.22));
  smith.root.position.add(new THREE.Vector3(-0.15, 0, 0.15));
  const ring = player.ring.visible;
  player.ring.visible = false;
  const stone = tray();
  stone.position.set(18.93, 0, 11.71);
  set.add(stone);
  const yours = campCup(true, true, amber), his = campCup(false, true);
  yours.position.set(-0.49, 0.45, 0.06);
  yours.rotation.y = Math.PI;
  his.position.set(0.49, 0.45, 0.06);
  stone.add(yours, his);
  if (morning) {
    const hers = hessaCup();
    hers.position.set(0, 0.45, -0.13);
    hers.rotation.y = Math.PI / 2;
    stone.add(hers);
  }
  const curls = [warm(yours), warm(his)];
  const listen = turn(player.actor, 'head', e(0.24), e(0.07, 0.82, -0.08));
  const answer = turn(smith, 'head', e(0.22), e(-0.05, -0.87, 0.07));
  at.set(18.63, 1.36, 11.02);
  let t = 0;
  return {
    nameSide: 'right',
    framing: frame(4.55, 4.12),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      listen(morning ? 0 : smoothstep(t, 0, 0.65));
      answer(morning ? 0 : smoothstep(t, 0.43, 1.45));
      if (!still) for (const curl of curls) curl(t);
    },
    dispose() {
      stand();
      player.ring.visible = ring;
      stone.removeFromParent();
      release(stone);
    },
  };
}

/** He always sets a place for Hessa. The cup he offers you comes from his bag. */
export function teaWithBrannoch(shot: Tea, at: THREE.Vector3, smith: Actor, player: Performer, set: THREE.Object3D): Performance {
  const first = shot === 'third-cup' || shot === 'tea-for-two', cloth = shot === 'red-wool';
  const drink = shot === 'sip' || shot === 'shared-sip';
  const stone = first || shot === 'cup-by-the-fire' || shot === 'shared-sip';
  const props = new THREE.Group();
  const ring = player.ring.visible;
  player.ring.visible = false;
  const reset = player.actor.takeMark(17.46, 11.79, 1.28, {});
  const stand = smith.takeMark(19.02, 10.75, 0.02, {});
  const glance = turn(smith, 'head', e(0.29, 0.05), e(-0.35, -0.7, -0.06));
  const watch = turn(player.actor, 'head', e(0.28, -0.34), e(0.06, 0.31));
  const reach = turn(player.actor, 'upperarmr', e(2.73, 0, 0.6), e(1.73, 0, 0.47));
  const bend = turn(player.actor, 'lowerarmr', e(0.04, 0, -0.2), e(0.1, 0, -0.4));
  const lean = turn(player.actor, 'spine', e(0), e(0.22));
  const offer = turn(smith, 'upperarmr', e(2.96, 0, 0.7), drink ? e(1.71, 0, 0.61) : e(first ? 1.29 : 1.61, 0, 0.41));
  const elbow = turn(smith, 'lowerarmr', e(0.04, 0, -0.19), drink ? e(0.12, 0, -0.51) : e(0.18, 0, -0.74));
  const left = turn(smith, 'upperarml', e(2.63, 0, -0.68), e(1.76, 0, -0.36));
  const crook = turn(smith, 'lowerarml', e(0.05, 0, 0.08), e(0.2, 0, 0.94));
  const hand = smith.root.getObjectByName('handr')!;
  const grip = new THREE.Group();
  hand.add(grip);
  const held = cloth ? wool() : first ? campCup(true, false, amber) : hessaCup();
  if (cloth) {
    held.scale.setScalar(1.17);
    held.position.set(0.16, -0.026, 0.14);
  } else {
    held.scale.setScalar(0.91);
    held.position.set(first ? -0.31 : 0.31, -0.21, 0);
    if (!first) held.rotation.y = Math.PI;
  }
  grip.add(held);
  set.add(props);
  const curls: Array<(t: number) => void> = [];
  if (stone) {
    const rest = tray();
    props.add(rest);
    const mugs = first ? [hessaCup(), campCup(false, true)] : [campCup(true, true, amber)];
    for (const [i, mug] of mugs.entries()) {
      mug.position.set(first ? (i - 0.5) * 0.613 : 0, 0.45, 0);
      mug.rotation.y = i ? 0 : Math.PI;
      rest.add(mug);
      curls.push(warm(mug));
    }
  }
  if (first) props.add(bag());
  at.set(18.17, 1.24, 11.34);
  const wrist = new THREE.Quaternion(), pose = new THREE.Euler(0, 0, 0, 'YXZ');
  let t = 0;
  return {
    nameSide: 'right',
    framing: stone ? frame(4.44, 3.78) : frame(3.85, 3.1),
    tick(dt, still) {
      t = still ? 3 : t + dt;
      const show = shot === 'third-cup' ? smoothstep(t, 0.53, 1.61) : 1;
      const sip = drink ? smoothstep(t, 0.25, 1.48) : 0;
      const eye = drink || cloth ? 0 : shot === 'third-cup' ? smoothstep(t, 1.66, 2.71) : 1;
      glance(eye);
      watch(eye);
      const stretch = shot === 'third-cup' ? smoothstep(t, 0.05, 0.57) - smoothstep(t, 1.07, 1.62) : 0;
      reach(stretch);
      bend(stretch);
      lean(stretch);
      const lift = first || cloth ? show : 0.64 + sip * 0.36;
      offer(lift);
      elbow(lift);
      left(cloth ? 1 : 0);
      crook(cloth ? 1 : 0);
      if (cloth) pose.set(-0.39 + 1.22 * smoothstep(t, 0.14, 1.4), 0.28, -0.14);
      else pose.set(-0.47 * sip, first ? 0.56 : -0.69, 0, 'XYZ');
      hand.getWorldQuaternion(grip.quaternion).invert().multiply(wrist.setFromEuler(pose));
      if (!still) for (const curl of curls) curl(t);
    },
    dispose() {
      grip.removeFromParent();
      release(grip);
      props.removeFromParent();
      release(props);
      player.ring.visible = ring;
      reset(); stand();
    },
  };
}
