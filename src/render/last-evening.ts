import * as THREE from 'three';
import type { CampShot } from '../story/director';
import type { Mate } from '../story/world';
import type { Actor } from './actor';
import { release } from './assets';
import { splitLog } from './camp-acting';
import { notebook, putHatDown } from './notebook';
import { captainShield } from './partings';
import { closeUp, e, frame, turn, type Performance, type Performer } from './performance';
import { swatch } from './wardrobe';

const { smoothstep } = THREE.MathUtils;

function stoneForTwo() {
  const { round, finish } = swatch('stone-for-two');
  for (const [y, r, color] of [[0.17, 1.56, '#544251'], [0.38, 1.62, '#816866'], [0.46, 1.53, '#a58976']] as const) {
    round(color, r, r - 0.12, y === 0.17 ? 0.34 : 0.17, 0, y, 0).scale.z = 0.239;
  }
  return finish();
}

/** Maren is already sitting when she asks. The smith leaves the other
 * half of his stone free. Fizzwick sits bolt upright when the rhyme comes. */
function bench(shot: CampShot, friend: Actor, player: Actor, props: THREE.Group, x: number, z: number) {
  const { companion: mate, moment } = shot, stay = moment === 'stay';
  const smith = mate === 'brannoch', captain = mate === 'maren';
  const seat = smith ? stoneForTwo() : splitLog();
  const depth = smith ? 0.32 : 0.22;
  seat.position.set(x - depth, 0, z - depth);
  seat.rotation.y = Math.PI / 4;
  props.add(seat);
  const gap = (friend.look.scale + player.look.scale) * (captain && stay ? 0.221 : 0.23);
  const sit = friend.takeMark(x - gap, z + gap, 0.92, {}, 'Sit_Chair_Idle');
  friend.root.position.y = (1 - friend.look.scale) * 0.58;
  const join = stay ? player.takeMark(x + gap, z - gap, 0.57, {}, 'Sit_Chair_Idle')
    : player.takeMark(x + 1.28, z - 0.22, -0.72, {});
  if (stay) player.root.position.y = (1 - player.look.scale) * 0.58;
  const lean = turn(friend, 'spine', e(captain || smith ? 0.06 : 0.48), captain ? e(0.08, 0, -0.45) : e(-0.1));
  const glance = turn(friend, 'head', e(0.17, 0.45), captain ? e(0.23, 0.01, -0.44) : e(-0.12, 0.78));
  const look = turn(player, 'head', e(0.12, -0.31), e(0.1, -0.58, 0.11));
  const gesture = turn(friend, 'upperarml', e(2.52, 0, -0.63), captain ? e(2.35, 0, -1.33) : e(2.64, 0, -1.04));
  const rhyme = turn(friend, 'upperarmr', e(2.6, 0, 0.16), e(1.27, 0, 1.15));
  const hush = turn(friend, 'lowerarmr', e(0.1, 0, -0.2), e(0.16, 0, -0.94));
  return {
    act(t: number) {
      const beat = smoothstep(t, 0.22, captain ? 1.37 : 0.75);
      if (smith && !stay) {
        const slide = moment === 'friends' ? beat : 0;
        friend.root.position.x = x - 0.25 - 0.29 * slide;
        friend.root.position.z = z + 0.25 + 0.29 * slide;
        gesture(slide);
      }
      lean(stay ? beat : 0);
      glance(stay ? beat : 0.25);
      look(beat);
      if (mate === 'fizzwick') {
        const secret = smoothstep(t, 0.62, 1.32);
        rhyme(secret); hush(secret);
      }
      if (stay && (smith || captain)) gesture(smith ? 1 - smoothstep(t, 0.37, 1.05) : beat);
    },
    reset() { sit(); join(); },
  };
}

/** Match the marks to the actual wrists, including when a goblin speaks to an orc. */
function close(mate: Mate, friend: Actor, player: Actor, set: THREE.Object3D, x: number, z: number) {
  const scholar = mate === 'ilyrene', heart = mate === 'pip';
  const height = player.look.scale, pitch = 1.13 + (1 - height) * 2.25;
  const left = friend.takeMark(x - 0.5, z + 0.5, scholar ? 2.27 : heart ? 1.61 : 1.89, scholar ? {
    'upperarml.quaternion': e(pitch, 0, -0.54), 'lowerarml.quaternion': e(-0.11, 0, 0.32),
    'upperarmr.quaternion': e(pitch, 0, 0.54), 'lowerarmr.quaternion': e(-0.11, 0, -0.32),
  } : heart ? {} : {
    'upperarml.quaternion': e(2.01 + (1 - height) * 1.33, 0, -0.9),
    'lowerarml.quaternion': e(0.19, 0, 0.36),
  });
  const right = player.takeMark(x + 0.5, z - 0.5, -0.21, scholar ? {} : {
    'upperarmr.quaternion': e((heart ? 2.44 : 1.88) - (1 - height) * 1.82, 0, 0.81),
    'lowerarmr.quaternion': e(0.02, 0, -0.22),
  });
  const bone = (actor: Actor, name: string) => actor.root.getObjectByName(name)!.getWorldPosition(new THREE.Vector3());
  const point = bone(friend, heart ? 'chest' : 'handl');
  if (scholar) point.lerp(bone(friend, 'handr'), 0.5);
  const grip = bone(player, scholar ? 'head' : heart ? 'handr' : 'wristr');
  const gap = scholar ? 0.346 : heart ? 0.225 : 0.025;
  player.root.position.add(point.sub(grip).setY(0)).add(new THREE.Vector3(gap, 0, -gap));
  const hat = scholar ? putHatDown(friend, set) : undefined;
  const laugh = turn(friend, 'head', e(0.1, 0.4), e((height - friend.look.scale) * -0.81 - 0.09, 0.13, 0.11));
  const look = turn(player, 'head', e(0.28, -0.21), e((height - friend.look.scale) * 0.84, -0.35));
  return {
    act(t: number) {
      laugh(smoothstep(t, 0.18, 0.87));
      look(smoothstep(t, 0.52, 1.29));
    },
    reset() { hat?.(); left(); right(); },
  };
}

/** A glimpse just beyond the fire. White tail tip and dark stockings
 * keep the silhouette distinct against the russet leaves. */
function fox() {
  const { oval, round, finish } = swatch('fox-in-the-dark');
  const fur = '#ca5727', cream = '#fff2d3', black = '#261829';
  oval(fur, 0.43, 0.19, 0.17, 0, 0.42, 0);
  oval(cream, 0.15, 0.21, 0.13, -0.31, 0.47, 0.05);
  for (const side of [-1, 1]) {
    for (const x of [-0.27, 0.27]) {
      const foot = x + side * 0.047;
      round(black, 0.046, 0.036, 0.25, foot, 0.125, side * 0.1);
      oval(fur, 0.078, 0.14, 0.072, foot, 0.32, side * 0.1);
    }
    round(black, 0.004, 0.109, 0.22, -0.38 + side * 0.131, 0.847, 0.041).rotation.z = -side * 0.29;
    round(fur, 0.018, 0.113, 0.183, -0.38 + side * 0.128, 0.83, 0.052).rotation.z = -side * 0.29;
    oval(cream, 0.14, 0.097, 0.11, -0.38 + side * 0.105, 0.587, 0.129);
    oval(black, 0.027, 0.042, 0.028, -0.38 + side * 0.09, 0.693, 0.222);
  }
  oval(fur, 0.221, 0.176, 0.181, -0.38, 0.69, 0.06);
  oval(cream, 0.09, 0.068, 0.125, -0.38, 0.601, 0.23);
  oval(black, 0.052, 0.043, 0.039, -0.38, 0.63, 0.341);
  oval(fur, 0.36, 0.126, 0.118, 0.623, 0.296, 0).rotation.z = -0.27;
  oval(cream, 0.148, 0.081, 0.078, 0.947, 0.213, 0);
  return finish();
}

function sighting(friend: Actor, player: Actor, props: THREE.Group, x: number, z: number) {
  const animal = fox();
  animal.position.set(x - 0.97, 0, z - 3.37);
  animal.rotation.y = 0.44;
  props.add(animal);
  const left = friend.takeMark(x - 0.63, z + 0.63, 2.66, {});
  const right = player.takeMark(x + 0.63, z - 0.63, -1.15, {});
  const point = turn(friend, 'upperarmr', e(2.8, 0, 0.54), e(1.3, 0, 0.43));
  const reach = turn(friend, 'lowerarmr', e(0.07, 0, -0.27), e(0, 0, -0.35));
  const watch = turn(friend, 'head', e(0.08, -0.38), e(0.15, 0.48));
  const follow = turn(player, 'head', e(0.05, 0.13), e(0.16, -1.24));
  return {
    act(t: number) {
      const signal = smoothstep(t, 0.16, 0.94);
      watch(signal); point(signal); reach(signal);
      follow(smoothstep(t, 0.73, 1.78));
    },
    reset() { left(); right(); },
  };
}

function apart(shot: CampShot, friend: Actor, player: Actor, props: THREE.Group, x: number, z: number) {
  const ask = shot.moment === 'ask', friends = shot.moment === 'friends';
  const notes = friends && shot.companion === 'ilyrene' ? notebook(false) : undefined;
  const left = friend.takeMark(x - 0.63, z + 0.63, 1.51, notes ? {
    'upperarmr.quaternion': e(2.11, 0, 0.65), 'lowerarmr.quaternion': e(0.16, 0, -0.25),
    'upperarml.quaternion': e(2.11, 0, -0.65), 'lowerarml.quaternion': e(0.16, 0, 0.25),
  } : {});
  const right = player.takeMark(x + 0.63, z - 0.63, 0.04, {});
  const height = friend.look.scale - player.look.scale;
  const glance = turn(friend, 'head', e(0.22, 0.11), e(ask ? height * 0.8 - 0.04 : 0.17, ask ? 0.44 : -0.32, 0.08));
  const look = turn(player, 'head', e(0.02, -0.36), e(-height * 0.84, -0.58));
  const bow = turn(friend, 'spine', e(0), e(0.47));
  const l = turn(friend, 'upperarml', e(2.79, 0, -0.61), e(1.86, 0, -1.21));
  const r = turn(friend, 'upperarmr', e(2.79, 0, 0.61), e(1.86, 0, 1.21));
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const near = friend.root.getObjectByName('handr')!, far = friend.root.getObjectByName('handl')!;
  if (notes) {
    props.add(notes.book);
    notes.hinge.rotation.z = 3;
  }
  if (friends && shot.companion === 'maren') {
    const shield = captainShield(false);
    shield.position.set(x + 0.88, 0.76, z + 0.73);
    props.add(shield);
  }
  return {
    act(t: number) {
      const change = smoothstep(t, 0.18, 1.08);
      glance(change); look(change);
      if (friends && shot.companion === 'pip') {
        bow(smoothstep(t, 0.3, 1.12)); l(change); r(change);
      }
      if (notes) {
        near.getWorldPosition(a); far.getWorldPosition(b);
        notes.book.position.lerpVectors(a, b, 0.5);
        notes.book.position.y += 0.105;
        notes.book.rotation.set(-0.14, 1.45, 0, 'YXZ');
        notes.book.translateZ(0.219);
        notes.book.rotateY(Math.PI * (1 - smoothstep(t, 0.74, 1.51)));
      }
    },
    reset() { left(); right(); },
  };
}

export function lastEvening(shot: CampShot, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, player: Actor, friend: Actor, set: THREE.Object3D): Performance {
  const { companion: mate, moment } = shot, stay = moment === 'stay';
  const props = new THREE.Group();
  set.add(props);
  // The table with the cups sits just east of Brannoch. Leave room for both pairs of boots.
  const x = friend.root.position.x - (mate === 'brannoch' ? 0.85 : 0);
  const z = friend.root.position.z + (mate === 'brannoch' ? 0.45 : 0);
  const seated = (mate === 'maren' && (stay || moment === 'ask')) || (mate === 'brannoch' && moment !== 'part') || (mate === 'fizzwick' && stay);
  const wildlife = mate === 'grukka' && moment === 'friends';
  const pair = wildlife ? sighting(friend, player, props, x, z)
    : seated ? bench(shot, friend, player, props, x, z)
    : stay ? close(mate, friend, player, set, x, z) : apart(shot, friend, player, props, x, z);
  const lamp = new THREE.PointLight('#ffcc93', 4.8, 5.8, 1.7);
  lamp.position.set(x + 1.37, 2.47, z + 1.64);
  props.add(lamp);
  const hat = stay && mate === 'ilyrene';
  at.lerpVectors(friend.root.position, player.root.position, 0.5);
  at.y = seated ? 0.97 : hat ? 0.88 : 1.11;
  if (hat) at.z += 0.32;
  if (wildlife) at.set(x - 0.52, 0.84, z - 1.37);
  let t = 0;
  return closeUp(cast, [player, friend], {
    nameSide: 'above',
    framing: wildlife ? frame(5.6, 4.42) : hat ? frame(5.1, 4.04) : seated ? frame(4.91, 3.51) : frame(4.17, 3.52),
    tick(dt, still) { t = still ? 2 : t + dt; pair.act(t); },
    dispose() { pair.reset(); props.removeFromParent(); release(props); },
  });
}
