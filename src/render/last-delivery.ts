import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { closeUp, e, frame, turn, type Performance, type Performer } from './performance';
import { chessKnight } from './post';
import { box, cyl, mat } from './solids';
import { swatch } from './wardrobe';

const { smoothstep } = THREE.MathUtils;
type Cast = ReadonlyMap<string, Performer>;

/** Cross-section of the last coach, looking down the edge of the sliding door. */
function vestibule() {
  const { panel, finish } = swatch('mail-threshold');
  const red = '#9b2132', brass = '#ce8742', black = '#261c2c', cream = '#f5cf8a';
  panel(black, 10, 0.13, 5.5, -5, 0.065, 0.65);
  for (let i = 0; i < 16; i++) panel(i % 2 ? '#715043' : '#805345', 10, 0.08, 0.32, -5, 0.17, 3.2 - i * 0.34);
  panel(red, 10, 3.8, 0.18, -5, 2.06, -1.85);
  for (const y of [0.33, 1.41, 3.57]) panel(brass, 10, 0.075, 0.12, -5, y, -1.74);
  for (const x of [-1.33, -3.88, -6.43, -8.98]) {
    panel(black, 2.16, 1.72, 0.21, x, 2.46, -1.75);
    panel('#4a6580', 1.94, 1.49, 0.21, x, 2.46, -1.72);
    panel('#7695a8', 0.25, 1.55, 0.05, x + 0.32, 2.46, -1.61, -0.29);
    panel('#7695a8', 0.07, 1.55, 0.05, x + 0.56, 2.46, -1.61, -0.29);
    panel(cream, 2.23, 0.09, 0.33, x, 1.59, -1.69);
    panel('#59222f', 2.14, 0.71, 0.14, x, 0.87, -1.72);
  }
  panel(red, 0.16, 3.35, 0.16, 0, 1.71, -1.8);
  for (const y of [0.41, 2.63, 3.24]) panel(brass, 0.21, 0.11, 0.21, 0, y, -1.8);
  panel(black, 0.23, 0.15, 5.5, 0, 0.08, 0.68);
  panel('#4c242c', 0.15, 1, 0.14, 0, 0.66, 0.04);
  panel(brass, 0.079, 1, 0.025, 0, 0.66, 0.12);
  for (const y of [0.28, 0.79]) panel(brass, 0.18, 0.07, 0.19, 0, y, 0.04);
  for (let i = 0; i < 11; i++) panel(brass, 0.09, 0.03, 0.11, 0, 0.158, -1.39 + i * 0.46);
  const root = finish(), door = new THREE.Group();
  const enamel = mat(red), gold = mat(brass);
  const pane = new THREE.MeshBasicMaterial({ color: '#a9dfed', transparent: true, opacity: 0.34, depthWrite: false });
  box(door, 0.078, 2.12, 1.93, 0, 1.03, -1.05, pane).castShadow = false;
  const glint = new THREE.MeshBasicMaterial({ color: '#e1f5ff', transparent: true, opacity: 0.64, depthWrite: false });
  for (const z of [-0.65, -0.91]) {
    const band = box(door, 0.01, 2.06, z === -0.65 ? 0.065 : 0.21, 0.048, 1.09, z, glint);
    band.castShadow = false;
    band.rotation.x = -0.38;
  }
  box(door, 0.12, 0.9, 1.93, 0, 0.19, -1.05, enamel);
  for (const y of [0.31, 1.08, 3.11]) box(door, 0.16, 0.07, 2.08, 0, y, -1, gold);
  box(door, 0.12, 3.06, 0.09, 0, 0.18, -0.08, enamel);
  box(door, 0.14, 3.06, 0.042, 0, 0.18, -0.012, gold);
  const mechanism = swatch('brass-catch');
  mechanism.panel(black, 0.65, 0.46, 0.18, 0, 0, 0.03);
  mechanism.panel(brass, 0.59, 0.4, 0.2, 0, 0, 0.06);
  mechanism.panel(cream, 0.52, 0.33, 0.035, 0, 0, 0.17);
  const bolt = mechanism.finish();
  const tongue = new THREE.Group(), iron = mat(black);
  box(tongue, 0.38, 0.074, 0.08, 0, -0.037, 0, iron);
  box(tongue, 0.074, 0.23, 0.08, 0, -0.115, 0, iron);
  cyl(tongue, 0.04, 0.04, 0.06, 0, -0.03, 0.04, gold).rotation.x = Math.PI / 2;
  tongue.name = 'catch-tongue';
  tongue.position.z = 0.22;
  bolt.add(tongue);
  door.rotation.y = -0.32;
  root.add(door, bolt);
  return { root, door, bolt, tongue };
}

export function brassCatch(at: THREE.Vector3, cast: Cast, hero: Actor, set: THREE.Object3D): Performance | undefined {
  const dad = cast.get('extra-nell-dad')?.actor;
  if (!dad) return;
  const { root, door, bolt, tongue } = vestibule();
  const tag = address(hero, false);
  const knight = chessKnight('white');
  knight.scale.setScalar(0.76);
  root.add(knight);
  set.add(root);
  const carts = set.getObjectsByProperty('name', 'mail-cart').filter(cart => cart.visible);
  for (const cart of carts) cart.visible = false;
  root.position.set(23.4, 0, 6.04);
  root.rotation.y = Math.PI / 4;
  const father = dad.takeMark(21, 7, 1.61, {
    'upperarml.quaternion': e(2.05, 0, -0.57), 'lowerarml.quaternion': e(0.09, 0, 0.19),
    'upperarmr.quaternion': e(2.38, 0, 0.61), 'lowerarmr.quaternion': e(-0.34, 0, -0.44),
  });
  const pitch = 1.55 + 1.3 * (hero.look.scale - 1);
  const rider = hero.takeMark(22, 5, -0.08, {
    'upperarmr.quaternion': e(pitch, 0, 0.57), 'lowerarmr.quaternion': e(0.09, 0, -0.19),
  });
  // Use the actual wrists, including the player’s stature, to set the marks.
  function place(actor: Actor, side: -1 | 1, height: number) {
    actor.root.position.y = height;
    const hand = actor.grip(side < 0 ? 'off' : 'main')!;
    const grip = hand.getWorldPosition(new THREE.Vector3());
    const target = root.localToWorld(new THREE.Vector3(side * 0.36, 0, 0.1));
    actor.root.position.add(target.sub(grip).setY(0));
    return grip.y;
  }
  bolt.position.y = (place(dad, -1, 0.21) + place(hero, 1, 0)) / 2;
  const reach = turn(hero, 'upperarmr', e(2.86, 0, 0.4), e(pitch, 0, 0.57));
  const look = turn(hero, 'head', e(0.06, -0.11), e(-0.16, -0.13));
  const answer = turn(dad, 'head', e(0.06, 0.19), e(-0.19, 0.27, 0.06));
  const fist = dad.grip('main')!;
  const first = at.clone();
  at.copy(root.position).setY(1.27);
  let pressed = false, elapsed = 0;
  return closeUp(cast, [dad, hero], {
    framing: frame(4.61, 3.54),
    page(n) { pressed = n === 2; elapsed = 0; },
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      const push = pressed ? smoothstep(elapsed, 0, 0.52) : 0;
      const unlocked = pressed ? smoothstep(elapsed, 0.47, 0.82) : 0;
      reach(push);
      look(unlocked);
      answer(unlocked);
      tongue.rotation.z = -unlocked * Math.PI / 2;
      const slide = pressed ? smoothstep(elapsed, 0.77, 1.45) : 0;
      door.position.set(0.44 * slide, 0, -1.33 * slide);
      root.worldToLocal(fist.getWorldPosition(knight.position));
      knight.position.y -= 0.08;
      knight.position.z += 0.088;
      knight.rotation.z = -0.2 + 0.36 * unlocked;
    },
    dispose() {
      for (const cart of carts) cart.visible = true;
      root.removeFromParent();
      release(root);
      tag.removeFromParent(); release(tag);
      father(); rider();
      at.copy(first);
    },
  });
}

/** A luggage label hangs from the same coat button before and after the crossing. */
function address(actor: Actor, found: boolean) {
  const { panel, cord, round, finish } = swatch('return-address');
  const twine = '#9b6132', paper = '#f6d290', ink = found ? '#503461' : '#942033';
  cord(twine, 0.015, [[0, 0.24, -0.08], [0.052, 0.18, -0.01], [0, 0.083, 0.02], [-0.041, 0.17, 0.01], [0, 0.235, -0.09]]);
  panel(paper, 0.23, 0.35, 0.027, 0, -0.036, 0);
  round('#84543a', 0.026, 0.026, 0.02, 0, 0.094, 0.024).rotation.x = Math.PI / 2;
  for (const y of [-0.14, -0.093, 0.015]) panel(ink, 0.173, 0.015, 0.02, 0, y, 0.02, found ? -0.04 : 0.15);
  panel(ink, 0.17, 0.023, 0.018, 0, -0.032, 0.021, found ? -0.04 : -0.34);
  const tag = finish();
  actor.root.getObjectByName('actor-body')!.add(tag);
  tag.position.set(-0.03, 0.87, 0.39);
  tag.rotation.x = -0.24;
  return tag;
}

export function ritaAndYou(shot: 'tie-tag' | 'goodbye-rita' | 'stranger', at: THREE.Vector3, cast: Cast, hero: Actor) {
  const rita = cast.get('extra-rita')?.actor;
  if (!rita) return;
  const stranger = shot === 'stranger', tying = shot === 'tie-tag';
  const x = stranger ? 20.54 : 8.4, z = stranger ? 8.17 : 8.62;
  const gap = stranger ? 0.78 : 0.61;
  const guard = rita.takeMark(x + gap, z - gap, -0.33, {
    'upperarml.quaternion': e(2.83, 0, -0.38), 'lowerarml.quaternion': e(-0.17, 0, 0.14),
  });
  const visitor = hero.takeMark(x - gap, z + gap, 1.56, {
    'upperarml.quaternion': e(2.76, 0, -0.47), 'upperarmr.quaternion': e(2.93, 0, 0.32),
  });
  const arm = turn(rita, 'upperarmr', e(2.96, 0, 0.26), e(1.87, 0, 0.65));
  const lean = turn(rita, 'spine', e(0), e(0.23));
  const look = turn(rita, 'head', e(-0.05, -0.25), e(0.32, -0.13));
  const down = turn(hero, 'head', e(-0.06, 0.23), e(0.39, 0.08));
  const tag = address(hero, stranger);
  let time = 0;
  at.set(x, 1.23, z);
  return closeUp(cast, [hero, rita], {
    nameSide: 'right', framing: frame(stranger ? 4.76 : 4.24, hero.labelHeight > 3.2 ? 4.23 : 3.41),
    tick(dt, still) {
      time += dt;
      const knot = tying ? (still ? 1 : smoothstep(time, 0, 0.45)) : stranger || still ? 0 : 1 - smoothstep(time, 0, 0.58);
      arm(knot); lean(knot); look(knot);
      down(stranger ? (still ? 0 : 1 - smoothstep(time, 0.4, 1.15)) : knot);
      tag.rotation.z = still ? 0.08 : 0.08 + 0.43 * Math.cos(time * 9) * Math.exp(-2 * time);
    },
    dispose() {
      tag.removeFromParent(); release(tag);
      guard(); visitor();
    },
  });
}

/** Everybody gets off once. The man nearest the step gets to do it twice. */
export function lastPassengers(shot: 'riders-out' | 'once-more', at: THREE.Vector3, cast: Cast, hero: Actor) {
  const father = cast.get('extra-nell-dad')?.actor;
  if (!father) return;
  const repeat = shot === 'once-more';
  const resets = [
    father.takeMark(22.59, 7.86, 0.9, {}),
    hero.takeMark(18.22, 7.91, 1.9, {}),
  ];
  const people = [hero, father];
  const tag = address(hero, false);
  const walk = ([[20.5, 11], [18.28, 10.31], [23.39, 6.18], [21.32, 8.83], [20.21, 7.05]] as const).flatMap(([x, z], i) => {
    const actor = cast.get('extra-mail-' + i)?.actor;
    if (!actor) return [];
    people.push(actor);
    resets.push(actor.takeMark(x, z, 0.72, {}));
    const originX = 19.39 + i % 2 * 1.08;
    let moving = false;
    return [(time: number) => {
      const t = repeat ? i === 4 ? 1 - smoothstep(time, 0.13, 1.51) + smoothstep(time, 2, 3.41) : 1
        : THREE.MathUtils.clamp((time - i * 0.4) / (1.48 - i * 0.16), 0, 1);
      const pos = actor.root.position;
      actor.root.visible = repeat || t > 0;
      const step = t > 0 && t < 1;
      if (moving !== step) { moving = step; if (step) actor.stroll(); else actor.rest(); }
      pos.x = THREE.MathUtils.lerp(originX, x, t);
      pos.z = THREE.MathUtils.lerp(4.81, z, t);
      pos.y = 1.14 * (1 - smoothstep(pos.z, 4.81, 6.19));
      const back = repeat && i === 4 && time < 1.78;
      actor.face(back ? originX : x, back ? 4.4 : z + 0.5, true);
    }];
  });
  let time = 0;
  at.set(20.4, 1.4, 7.77);
  return closeUp(cast, people, {
    framing: frame(10.72, 7.76),
    tick(dt, still) {
      time = still ? (repeat ? 1.89 : 4) : time + dt;
      for (const step of walk) step(time);
    },
    dispose() {
      tag.removeFromParent(); release(tag);
      for (const actor of people) actor.root.visible = true;
      for (const reset of resets) reset();
    },
  });
}
