import * as THREE from 'three';
import { release } from './assets';
import { CAMERA_OFFSET } from './projection';
import { swatch } from './wardrobe';
import { closeUp, e, frame, handOver, reachWith, turn, type Performance, type Performer } from './performance';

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

// Use the same reflection in the taxi mirror and an hour later in the window.
export function keyInGlass(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: Performer) {
  const actor = hero.actor, head = actor.root.getObjectByName('head');
  if (!head) return;
  const scale = actor.look.scale;
  const reset = actor.takeMark(65, 19, Math.PI / 4, { 'head.quaternion': e(-0.49) });
  const brass = swatch('duplicator-key'), gold = '#ffc450';
  brass.panel(gold, 0.98, 0.065, 0.062, -0.04, 0, 0);
  for (const x of [0.29, 0.41]) brass.panel(gold, 0.073, 0.16, 0.064, x, -0.062, 0);
  brass.cord(gold, 0.041, [[-0.5, 0, 0], [-0.62, 0.12, 0], [-0.77, 0, 0], [-0.62, -0.12, 0], [-0.5, 0, 0]]);
  const key = brass.finish();
  key.position.set(0.065, 0.202, actor.look.features.includes('beard') ? 0.64 : 0.536);
  key.rotation.z = 0.15;
  head.add(key);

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
