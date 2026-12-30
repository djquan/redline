import * as THREE from 'three';
import type { ActingShot, PressShot } from '../story/director';
import { inkAndShoe } from './chalk-railway';
import { fileStairs } from './composing';
import { release } from './assets';
import { CAMERA_OFFSET } from './projection';
import { swatch } from './wardrobe';
import { closeUp, e, frame, handOver, reachWith, turn, type Performance, type Performer } from './performance';

type ErrandBeat = Extract<ActingShot, { classroom: string }>['classroom'];

/** Follow Birdie to the actual fittings. She can try the knob or touch the
 * rope without sounding the alarm before Mila needs it at the press. */
export function classroomErrand(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: string, beat: ErrandBeat) {
  const door = beat === 'fit' || beat === 'knob' || beat === 'turn' || beat === 'catch';
  const bell = beat === 'splice' || beat === 'loop' || beat === 'wait';
  const child = cast.get('extra-driver')?.actor;
  const player = beat === 'fit' || beat === 'splice' || beat === 'catch';
  const friend = cast.get(player ? hero : door ? 'pip' : bell ? 'maren' : 'ilyrene')?.actor;
  const prop = set.getObjectByName(door ? 'inside-handle' : bell ? 'bell-extension' : 'fast-mirror');
  if (!child || !prop?.visible) return;
  const target = prop.localToWorld(door ? new THREE.Vector3(0, 0, 0.06)
    : bell ? new THREE.Vector3(0, 1.16, 0.23) : new THREE.Vector3(0, 0.95, 0.1));
  const { x, z } = target;
  const stand = child.takeMark(x + (door ? 0.75 : bell ? 0.86 : 1.47), z + (bell ? 0.24 : door ? 0.17 : 0.05), door || bell ? -1.12 : -0.8, {
    'head.quaternion': e(-0.18, -0.12),
  });
  const watch = friend?.takeMark(x - (player ? 0.65 : door || bell ? 1 : 1.44), z + (player ? 0.58 : 1.26), player ? 2.15 : 1.56, {
    'head.quaternion': e(door ? -0.38 : 0.16, 0.23),
  });
  const touch = reachWith(child, 'r', new THREE.Vector3(0.3, -1, 0.6));
  const steady = player && beat !== 'catch' && friend && reachWith(friend, 'r', new THREE.Vector3(-0.1, -1, 1));
  const show = friend && reachWith(friend, 'l', new THREE.Vector3(0.35, -1, 0.5));
  const glance = turn(child, 'head', e(-0.18, -0.12), e(-0.41, 0.62));
  const hand = new THREE.Vector3();
  let elapsed = 0;
  const { smoothstep } = THREE.MathUtils;
  at.set(x + (friend ? 0.08 : 0.58), bell ? 2.15 : door ? 1.29 : 1.88, z + 0.53);
  const angle = prop.rotation.z;
  return closeUp(cast, friend ? [child, friend] : [child], {
    framing: frame(friend ? door ? 4.81 : 5.49 : 3.8, bell ? 5.53 : door ? 3.76 : 4.72),
    nameSide: 'above', featured: prop.parent ?? prop,
    tick(dt, still) {
      elapsed = still ? 2 : Math.min(2, elapsed + dt);
      const t = smoothstep(elapsed, 0, 0.56);
      if (door) {
        const twist = beat === 'turn' || beat === 'fit' ? 1 - t : beat === 'catch' ? Math.sin(t * Math.PI) : 0;
        prop.rotation.z = angle + twist * Math.PI / 2;
        if (beat !== 'fit') touch(hand.set(x + 0.24 - 0.13 * twist, target.y - 0.04 + 0.23 * twist, z + 0.03));
      } else {
        const rest = beat === 'wait' ? t : beat === 'mirror' ? 1 : 1 - t;
        touch(hand.set(x + 0.23, target.y - 0.46 * rest, z + 0.03));
      }
      if (beat === 'turn' || beat === 'wait' || beat === 'key') glance(smoothstep(elapsed, 0.29, 0.82));
      if (steady) steady(hand.set(x - 0.04, target.y - 0.21, z + 0.08));
      if (show) {
        const withdraw = beat === 'catch' || beat === 'mirror' ? t : 0;
        show(hand.set(x - 0.21 - 0.51 * withdraw, target.y - 0.07 + (beat === 'mirror' ? 0.61 : -0.39) * withdraw, z + (player ? 0.12 : 0.51)));
      }
    },
    dispose() { prop.rotation.z = angle; stand(); watch?.(); },
  });
}

/** Keep the two Sylvies on the same sides of the frame as their teacher joins them. */
export function atTheBoard(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, shot: 'class-pair' | 'class-three' | 'recognition') {
  const mother = cast.get('extra-sylvie')?.actor, girl = cast.get('extra-driver')?.actor;
  const teacher = shot === 'class-pair' ? undefined : cast.get('extra-keene')?.actor;
  if (!mother || !girl) return;
  const x = 19.15, z = 6.38, space = teacher ? 1.34 : 0.79;
  const left = mother.takeMark(x - space, z + space, 1.64, { 'head.quaternion': e(teacher ? -0.14 : -0.06, 0.14) });
  const middle = teacher
    ? girl.takeMark(x + 0.36, z + 0.36, 1.48, { 'head.quaternion': e(-0.49, 0.15) })
    : girl.takeMark(x + space, z - space, 0.12, { 'head.quaternion': e(-0.49, -0.18) });
  const right = teacher?.takeMark(x + space, z - space, -0.15, { 'head.quaternion': e(-0.12, -0.26) });
  const glance = teacher && shot === 'recognition'
    ? turn(teacher, 'head', e(0.16, 0.14), e(-0.26, -0.52)) : undefined;
  at.set(x, 1.18, z);
  let elapsed = 0;
  return closeUp(cast, teacher ? [mother, girl, teacher] : [mother, girl], {
    nameSide: 'above', framing: frame(teacher ? 6.46 : 4.65, 3.85),
    tick(dt, still) {
      elapsed += dt;
      glance?.(still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.12, 0.82));
    },
    dispose() { left(); middle(); right?.(); },
  });
}

function duplicatorKey() {
  const brass = swatch('duplicator-key'), gold = '#ffc450';
  brass.panel(gold, 0.98, 0.065, 0.062, -0.04, 0, 0);
  for (const x of [0.29, 0.41]) brass.panel(gold, 0.073, 0.16, 0.064, x, -0.062, 0);
  brass.cord(gold, 0.041, [[-0.5, 0, 0], [-0.62, 0.12, 0], [-0.77, 0, 0], [-0.62, -0.12, 0], [-0.5, 0, 0]]);
  return brass.finish();
}

/** Line up the two Miss Bells just as they stood at Etta’s board. */
export function atThePress(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, shot: PressShot) {
  const kids = shot === 'press-children', dog = shot === 'press-shoe' || shot === 'press-rule';
  const mother = kids || dog || shot === 'press-years' ? undefined : cast.get('extra-sylvie')?.actor;
  const left = cast.get(dog ? 'extra-nico' : 'extra-driver')?.actor;
  const right = cast.get(kids ? 'extra-nico' : 'extra-sutter')?.actor;
  if (!left || !right) return;
  const x = 20.1, z = 7.4, gap = mother ? 1.28 : 0.73;
  const resetMother = mother?.takeMark(x - gap, z + gap, 1.54, { 'head.quaternion': e(-0.17, 0.025) });
  const resetLeft = left.takeMark(x + (mother ? 0.31 : -gap), z + (mother ? 0.31 : gap), shot === 'press-rule' ? 0.8 : 1.35, {
    'head.quaternion': e(kids ? -0.29 : -0.41, shot === 'press-rule' ? 0.49 : 0.07),
  });
  const resetRight = right.takeMark(x + gap, z - gap, 0.21, { 'head.quaternion': dog ? e(-0.03, -0.2) : e(-0.3, -0.09) });
  const removeInk = kids || dog ? inkAndShoe(dog ? left : right) : undefined;
  const nod = shot === 'press-turn' ? turn(right, 'head', e(-0.3, -0.09), e(0.12, -0.35)) : undefined;
  const head = left.root.getObjectByName('head')!;
  const raise = shot === 'press-rule' ? reachWith(left, 'r', new THREE.Vector3(-1, -0.15, 1)) : undefined;
  const mouth = raise || shot === 'press-tooth' ? reachWith(left, 'l', new THREE.Vector3(1, -1, -0.6)) : undefined;
  const elbow = shot === 'press-elbow' ? reachWith(left, 'l', new THREE.Vector3(1, -0.6, -1)) : undefined;
  const measure = shot === 'press-years' ? reachWith(right, 'r', new THREE.Vector3(0.1, -1, 1)) : undefined;
  const hand = new THREE.Vector3();
  const chain = !kids && !set.getObjectByName('press-stopped')?.visible ? keyOnCord() : undefined;
  if (chain) right.root.getObjectByName('chest')!.add(chain);
  let elapsed = 0;
  at.set(x, kids ? 0.9 : 1.07, z);
  return closeUp(cast, mother ? [mother, left, right] : [left, right], {
    nameSide: 'above', framing: frame(mother ? 6.2 : 4.44, kids ? 3.32 : 3.9),
    tick(dt, still) {
      elapsed += dt;
      const t = still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.08, 0.59);
      nod?.(t);
      if (raise) raise(hand.set(x - gap - 0.83, 0.65 + 1.47 * t, z + gap + 0.94));
      if (mouth) {
        const cover = still ? 1 : THREE.MathUtils.smoothstep(elapsed, raise ? 0.45 : 0, raise ? 0.86 : 0.43);
        mouth(head.localToWorld(hand.set(0.37 - cover * 0.32, 0.19 - (1 - cover) * 0.86, 0.57)));
      }
      if (elbow) {
        const flex = still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.31, 0.75);
        elbow(hand.set(x + 0.69 + 0.28 * t, 0.65 + 0.57 * flex, z + 0.24 + 0.15 * flex));
      }
      if (measure) measure(hand.set(x + 0.23, 0.89 + t * 0.45, z + 0.12));
    },
    dispose() {
      if (chain) { chain.removeFromParent(); release(chain); }
      removeInk?.();
      resetMother?.(); resetLeft(); resetRight();
    },
  });
}

function keyOnCord() {
  const lanyard = swatch('sutter-cord');
  lanyard.cord('#4b262d', 0.025, [[-0.37, 0.28, 0.34], [-0.24, 0.15, 0.5], [-0.14, -0.08, 0.59], [0.18, 0.12, 0.53], [0.32, 0.28, 0.35]]);
  const loop = lanyard.finish(), key = duplicatorKey();
  key.scale.setScalar(0.6);
  key.position.set(-0.16, -0.39, 0.58);
  key.rotation.z = -1.62;
  loop.add(key);
  return loop;
}

export function fileKey(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: Performer) {
  const printer = cast.get('extra-sutter');
  if (!printer) return;
  const item = new THREE.Group(), key = duplicatorKey();
  item.name = 'file-room-key';
  key.scale.setScalar(0.7);
  key.position.set(0, -0.33, 0);
  key.rotation.z = -1.56;
  item.add(key);
  return handOver(at, cast, set, printer.actor, hero.actor, item, 20.1, 7.4);
}

function holdInTeeth(actor: Performer['actor']) {
  const key = duplicatorKey();
  key.position.set(0.065, 0.202, actor.look.features.includes('beard') ? 0.64 : 0.536);
  key.rotation.z = 0.15;
  actor.root.getObjectByName('head')!.add(key);
  return key;
}

/** A wet step gives the hour-ahead mirror its answer. Keep the key in
 * exactly the same place on the cut to the classroom window. */
export function catchNico(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: Performer['actor']) {
  const boy = cast.get('extra-nico')?.actor;
  if (!boy) return;
  const stairs = fileStairs();
  stairs.position.set(65, 0, 19);
  stairs.rotation.y = Math.PI / 4;
  set.add(stairs);
  const rail = stairs.localToWorld(new THREE.Vector3(-1.25, 1.13, 0.09));
  const start = stairs.localToWorld(new THREE.Vector3(0.72, 0, -0.26));
  const stop = stairs.localToWorld(new THREE.Vector3(hero.height < 1.95 ? 0.53 : 0.61, -0.19, 0.32));
  const stance = stairs.localToWorld(new THREE.Vector3(-0.63, 0, -0.08));
  const resetHero = hero.takeMark(stance.x, stance.z, 0.84, { 'head.quaternion': e(-0.26, 0.36) });
  const resetBoy = boy.takeMark(start.x, start.z, 0.62, { 'head.quaternion': e(-0.27, -0.24) });
  const key = holdInTeeth(hero), clean = inkAndShoe(boy);
  const grab = reachWith(hero, 'r', new THREE.Vector3(-1, -1, 0));
  const catchArm = reachWith(hero, 'l', new THREE.Vector3(0, -1, 1));
  const hold = reachWith(boy, 'r', new THREE.Vector3(0, -1, -0.2));
  const wrist = hero.grip('off')!;
  const balance = turn(boy, 'upperarml', e(2.9), e(0.71, 0, -1.24));
  const slide = turn(boy, 'upperlegl', e(3.02), e(1.94, 0, -0.18));
  const hand = new THREE.Vector3();
  let elapsed = 0;
  at.copy(stairs.position).setY(hero.height * 0.39);
  return closeUp(cast, [hero, boy], {
    framing: frame(4.93, 4.42),
    tick(dt, still) {
      elapsed = still ? 1 : Math.min(elapsed + dt, 1);
      const t = THREE.MathUtils.smoothstep(elapsed, 0.08, 0.52);
      const dip = Math.sin(Math.PI * THREE.MathUtils.smoothstep(elapsed, 0.22, 0.86));
      boy.root.position.lerpVectors(start, stop, t);
      boy.root.position.y -= 0.11 * dip;
      slide(t); balance(t);
      grab(rail);
      catchArm(stairs.localToWorld(hand.set(0.11, 0.89 - dip * 0.09, 0.07 + t * 0.24)));
      hold(wrist.getWorldPosition(hand));
    },
    dispose() {
      clean(); resetBoy(); resetHero();
      for (const prop of [stairs, key]) { prop.removeFromParent(); release(prop); }
    },
  });
}

// Use the same reflection in the taxi mirror and an hour later in the window.
export function keyInGlass(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: Performer) {
  const actor = hero.actor, scale = actor.look.scale;
  const reset = actor.takeMark(65, 19, Math.PI / 4, { 'head.quaternion': e(-0.49) });
  const key = holdInTeeth(actor);

  const { panel, round, finish } = swatch('fast-reflection');
  panel('#182537', 22, 13, 0.1, 0, 0, -2.45);
  panel('#40778e', 3.7, 2.32, 0.1, 0, 0, -2.29);
  for (const d of [-1, 1]) {
    panel('#b38759', 3.85, 0.077, 0.15, 0, d * 1.19, 1.75);
    panel('#b38759', 0.077, 2.42, 0.15, d * 1.88, 0, 1.75);
    panel('#182537', 22, 5, 0.1, 0, d * 3.72, 1.74);
    panel('#a4d8e6', 0.041, 0.74, 0.041, 1.52 + d * 0.08, -0.61, 1.69, -0.44);
  }
  round('#23443c', 0.455, 0.455, 0.08, -1.19, 0.47, -2.19).rotation.x = Math.PI / 2;
  round('#ffeabd', 0.397, 0.397, 0.08, -1.19, 0.47, -2.13).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    panel('#342d37', 0.022, i % 3 ? 0.045 : 0.077, 0.018, -1.19 + Math.sin(a) * 0.343, 0.47 + Math.cos(a) * 0.343, -2.073, -a);
  }
  for (const d of [-1, 1]) panel('#342d37', 0.05, 0.34, 0.03, -1.19 + d * 0.135, 0.55, -2.05, -d * Math.PI / 3);
  const glass = finish();
  at.set(65, 1.71 * scale, 19);
  glass.lookAt(CAMERA_OFFSET);
  glass.position.copy(at);
  glass.scale.setScalar(scale);
  set.add(glass);
  return closeUp(cast, [actor], {
    framing: frame(4.25 * scale, 2.94 * scale),
    tick() {},
    dispose() {
      reset();
      for (const prop of [key, glass]) { prop.removeFromParent(); release(prop); }
    },
  });
}

/** Maren tied the rope low enough for a child to put her weight on it. */
export function ringAlarm(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, pull: boolean) {
  const girl = cast.get('extra-mila')?.actor, rope = set.getObjectByName('bell-extension');
  if (!girl || !rope?.visible) return;
  const knot = rope.localToWorld(new THREE.Vector3(0, 2.56, 0.23));
  const stand = girl.takeMark(knot.x - 0.127, knot.z + 0.337, 2.81, {
    'head.quaternion': e(-0.38, -0.7),
  });
  const left = reachWith(girl, 'l', new THREE.Vector3(-1, -1, -0.5));
  const right = reachWith(girl, 'r', new THREE.Vector3(1, -1, 0.5));
  const tuck = turn(girl, 'lowerlegl', e(0.12), e(1.14));
  const kick = turn(girl, 'lowerlegr', e(0.06), e(0.72));
  const position = rope.position.clone(), hand = new THREE.Vector3();
  let elapsed = 0;
  at.set(knot.x - 0.13, 2.42, knot.z + 0.32);
  return closeUp(cast, [girl], {
    nameSide: 'left', framing: frame(4.32, 5.88),
    tick(dt, still) {
      elapsed += dt;
      const lift = !pull ? 0 : still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.05, 0.47);
      const bounce = still ? 0 : lift * Math.sin(14 * elapsed) * Math.exp(-2.5 * elapsed);
      tuck(lift); kick(lift);
      girl.root.position.y = 0.23 * lift + 0.09 * bounce;
      rope.position.y = position.y - 0.091 * lift + 0.065 * bounce;
      left(rope.localToWorld(hand.set(-0.23, 1.11, 0.23)));
      right(rope.localToWorld(hand.set(0.21, 1.12, 0.23)));
    },
    dispose() { rope.position.copy(position); stand(); },
  });
}

/** The speck Birdie mistook for a dead bee through the school window. */
export function spareKey(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: Performer): Performance | undefined {
  const child = cast.get('extra-driver');
  if (!child) return;
  const { panel, cord, finish } = swatch('side-door-key');
  const steel = '#d9f6ff';
  cord(steel, 0.042, [[0, -0.19, 0], [-0.14, -0.04, 0], [0, 0.09, 0], [0.14, -0.04, 0], [0, -0.19, 0]]);
  panel(steel, 0.082, 0.48, 0.07, 0, -0.407, 0);
  for (const y of [-0.61, -0.47]) panel(steel, 0.18, 0.064, 0.07, 0.068, y, 0);
  for (let i = 0; i < 6; i++) panel(i % 2 ? '#ffce31' : '#302230', 0.163, 0.077, 0.04, 0.072 + 0.045 * i, 0.053 + i * 0.056, 0, -0.667);
  const pass = handOver(at, cast, set, child.actor, hero.actor, finish(), 6.27, 3.47);
  const lookUp = turn(child.actor, 'head', e(-0.26, 0.18), e(-0.51, 0.31));
  let elapsed = 0;
  return {
    ...pass,
    tick(dt, still) {
      pass.tick(dt, still);
      elapsed += dt;
      lookUp(still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.3, 0.74));
    },
  };
}
