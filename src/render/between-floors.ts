import * as THREE from 'three';
import type { ErrandItem } from '../story/director';
import { release } from './assets';
import { closeUp, e, frame, reachWith, handOver, turn, type Performer } from './performance';
import { glow } from './solids';
import { swatch } from './wardrobe';

// Grukka follows the left foot. The other shoe leaves type in the clay at recess.
function liftDoor() {
  const { panel, oval, finish } = swatch('clay-trail');
  panel('#235652', 1.13, 4.6, 0.16, 0, 0, 0);
  panel('#d69448', 0.07, 4.6, 0.19, 0.55, 0, 0);
  panel('#172830', 0.1, 4.6, 0.18, 0.41, 0, 0);
  for (const [x, y, clay] of [[-0.22, -0.93, '#fff3cc'], [-0.13, 0.07, '#e7d6bc'], [-0.23, 1.02, '#c4bfa6']] as const) {
    oval(clay, 0.137, 0.135, 0.013, x - 0.04, y - 0.26, 0.085);
    oval(clay, 0.066, 0.2, 0.012, x - 0.11, y - 0.07, 0.085);
    oval(clay, 0.19, 0.14, 0.014, x, y + 0.07, 0.085).rotation.z = 0.26;
    for (let i = 0; i < 5; i++) {
      const r = 0.073 - i * 0.012;
      oval(clay, r, r * 1.2, 0.013, x + 0.16 - i * (0.133 - i * 0.01), y + 0.305 - i * i * 0.01, 0.085);
    }
    for (let i = 0; i < 3; i++) panel(clay, 0.14 - 0.02 * i, 0.047, 0.019, 0.24, y - 0.44 + 0.086 * i, 0.084, 0.12);
  }
  return finish();
}

function liftCab() {
  const { panel, round, finish } = swatch('school-lift');
  const brass = '#d69448', enamel = '#235652', shadow = '#172830';
  panel(shadow, 6, 0.1, 4.5, 0, -0.05, 0);
  panel(shadow, 14, 6, 0.21, 0, 2.8, -1.8);
  for (let i = -6; i <= 6; i++) {
    panel(i % 2 ? '#844831' : '#925039', 0.39, 0.04, 3.3, i * 0.4, 0, 0);
    panel(enamel, 0.39, 4.6, 0.15, i * 0.4, 2.29, -1.5);
  }
  for (const side of [-1, 1]) {
    panel(shadow, 0.3, 4.6, 3.4, side * 2.36, 2.29, 0);
  }
  panel(enamel, 1.13, 4.6, 0.16, 2.01, 2.29, 1.45);
  panel(brass, 0.07, 4.6, 0.19, 1.46, 2.29, 1.45);
  panel(shadow, 0.1, 4.6, 0.18, 1.6, 2.29, 1.45);
  for (const y of [0.14, 1.1, 3.24]) panel(brass, 4.45, 0.08, 0.2, 0, y, -1.34);
  for (const z of [1.28, 1.44, 1.6]) panel(brass, 3, 0.055, 0.09, 0, 0, z);
  panel(shadow, 0.51, 3.2, 0.27, 0.99, 1.6, 0.26);
  panel(brass, 0.41, 1.36, 0.04, 0.94, 1.66, 0.41);
  for (const y of [1.34, 1.95]) {
    round(shadow, 0.16, 0.16, 0.05, 0.94, y, 0.45).rotation.x = Math.PI / 2;
    round('#ffe9a8', 0.11, 0.11, 0.06, 0.94, y, 0.48).rotation.x = Math.PI / 2;
  }
  const cab = finish(), door = liftDoor();
  door.position.set(-2.01, 2.29, 1.45);
  cab.add(door);
  return cab;
}

export function readTrail(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const grukka = cast.get('grukka')?.actor;
  if (!grukka) return;
  // The outer grille slides shut behind you. The same clay stays on the jamb.
  const { panel, finish } = swatch('lift-landing');
  panel('#172830', 20, 8, 0.15, 0, 1.5, -0.34);
  panel('#302632', 20, 0.12, 8, 0, -2.35, 3.31);
  for (let i = -16; i <= 16; i++) {
    panel('#64463c', 0.55, 0.03, 7, i * 0.57, -2.29, 3.46);
    if (i < -1 || i >= 8) panel('#31464a', 0.55, 5.3, 0.2, i * 0.57, 0.3, -0.05);
  }
  panel('#235652', 0.6, 4.6, 0.16, 4.16, 0, 0);
  panel('#d69448', 0.07, 4.6, 0.19, 3.88, 0, 0);
  for (let i = 0; i < 7; i++) {
    panel('#904e2d', 0.067, 4.6, 0.06, 0.65 + i * 0.46, 0, -0.14);
    for (const y of [-1.44, 0.22, 1.88]) for (const side of [-1, 1]) {
      panel('#b57444', 0.047, 1.74, 0.05, 0.88 + i * 0.46, y, -0.05 + side * 0.029, side * 0.27);
    }
  }
  panel('#172830', 5.05, 1.04, 0.3, 1.93, 2.66, 0.02);
  panel('#d69448', 5.05, 0.07, 0.33, 1.93, 2.14, 0.02);
  panel('#d69448', 3.39, 0.046, 0.28, 2.05, -2.25, 0.06);
  const door = finish();
  door.add(liftDoor());
  door.position.set(63, 2.29, 19);
  door.rotation.y = Math.PI / 4;
  set.add(door);
  const mark = (x: number, y: number, z: number) => door.localToWorld(new THREE.Vector3(x, y - 2.29, z));
  const stand = mark(0.98, 0, 0.47);
  const reset = grukka.takeMark(stand.x, stand.z, -0.14, { 'head.quaternion': e(-0.34, -0.24) });
  const point = reachWith(grukka, 'r', new THREE.Vector3(-1, -1, 1));
  const toe = mark(0.07, 1.65, 0.19), palm = mark(0.15, 1.1, 0.3), hand = new THREE.Vector3();
  at.copy(mark(0.53, 1.51, 0.22));
  let t = 0;
  return closeUp(cast, [grukka], {
    framing: frame(3.44, 3.56), nameSide: 'above', featured: door,
    tick(dt, still) {
      t += dt;
      point(hand.lerpVectors(palm, toe, still ? 1 : THREE.MathUtils.smoothstep(t, 0, 0.57)));
    },
    dispose() { reset(); door.removeFromParent(); release(door); },
  });
}

export function listenIn(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const fizz = cast.get('fizzwick')?.actor;
  if (!fizz) return;
  at.set(21, fizz.height * 0.61, 15.8);
  const reset = fizz.takeMark(at.x, at.z, 0.46, {});
  const tilt = turn(fizz, 'head', e(-0.31), e(-0.49, -0.32, 0.22));
  const listen = reachWith(fizz, 'l', new THREE.Vector3(1, -0.65, -1));
  const hand = new THREE.Vector3();
  let t = 0;
  return closeUp(cast, [fizz], {
    framing: frame(3.2, 3.05), nameSide: 'above',
    tick(dt, still) {
      t += dt;
      const lean = still ? 1 : THREE.MathUtils.smoothstep(t, 0, 0.47);
      tilt(lean);
      listen(hand.set(at.x + 0.45, fizz.height * (0.61 + lean * 0.16), at.z - 0.16));
    },
    dispose: reset,
  });
}

function spinningCoin() {
  const { round, finish } = swatch('lift-coin');
  round('#a85d22', 0.17, 0.17, 0.053, 0, 0, 0);
  for (const side of [-1, 1]) {
    round('#ffb83e', 0.143, 0.143, 0.014, 0, side * 0.028, 0);
    round('#b05f1e', 0.059, 0.059, 0.016, 0, side * 0.038, 0);
  }
  return finish();
}

export function betweenFloors(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D,
  { lift, returning }: { lift: 'coin' | 'drop'; returning: boolean }) {
  const sylvie = cast.get('extra-sylvie')?.actor;
  if (!sylvie) return;
  const drop = lift === 'drop', cab = liftCab();
  // Keep the cutaway clear of the departure sign, even in landscape.
  cab.position.set(63, 0, 19);
  const { x, z } = cab.position, step = drop ? 0.2 : 0;
  cab.rotation.y = Math.PI / 4;
  set.add(cab);
  const reset = sylvie.takeMark(x + step, z - step, Math.PI / 4 + (drop ? 0.32 : -0.15), { 'head.quaternion': e(-0.21) });
  const left = reachWith(sylvie, 'l', new THREE.Vector3(1, -1, -1));
  const right = reachWith(sylvie, 'r', new THREE.Vector3(-1, -1, 1));
  const button = cab.localToWorld(new THREE.Vector3(0.86, 1.34, 0.56));
  const palm = cab.localToWorld(new THREE.Vector3(0.55, 1.05, 0.69));
  const toss = cab.localToWorld(new THREE.Vector3(-0.53, 1.22, 0.68));
  const token = drop ? new THREE.Mesh(new THREE.OctahedronGeometry(0.081), glow('#a6edff', 1.2))
    : spinningCoin();
  if (drop) token.scale.y = 1.48;
  cab.add(token);
  token.name = 'lift-' + lift;
  let elapsed = 0;
  at.set(x, 1.31, z);
  return closeUp(cast, [sylvie], {
    framing: frame(4.05, 3.82),
    tick(dt, still) {
      elapsed += dt;
      const t = returning ? still ? 1 : THREE.MathUtils.clamp((elapsed - 0.18) / 0.48, 0, 1) : 0;
      left(drop ? button : palm);
      if (drop) {
        token.position.set(0.43, 1.57 - 1.38 * t * t, 0.72 - 0.32 * t);
      } else {
        right(toss);
        token.position.set(0.55 * t, 1.56 - 0.42 * t * t, 0.82 - 0.12 * t);
        token.rotation.x = (1 - t) * Math.PI * 2.34;
      }
    },
    dispose() { reset(); cab.removeFromParent(); release(cab); },
  });
}

function pedalBlock({ panel, oval, cord }: ReturnType<typeof swatch>, x: number) {
  panel('#b27141', 0.31, 0.22, 0.5, x, 0.06, 0);
  panel('#eab26e', 0.32, 0.06, 0.51, x, 0.19, 0);
  for (const dx of [-0.09, 0.09]) oval('#ffd483', 0.029, 0.029, 0.018, x + dx, 0.08, 0.25);
  panel('#914c31', 0.24, 0.018, 0.014, x, 0.005, 0.25, 0.07);
  cord('#763625', 0.041, [[x - 0.14, 0.19, 0], [x, 0.39, 0], [x + 0.14, 0.19, 0]]);
}

export function fittedBlock(foot?: THREE.Object3D) {
  const wood = swatch('pedal-block');
  pedalBlock(wood, 0);
  const block = wood.finish();
  if (foot) {
    block.scale.setScalar(1.31);
    block.rotation.x = -2.374;
    block.position.set(0, -0.43, 0.1).applyEuler(block.rotation);
    foot.add(block);
  }
  return block;
}

export function passErrand(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D,
  id: ErrandItem, hero: Performer) {
  const friend = cast.get(id);
  if (!friend) return;
  const fabric = swatch('errand-' + id);
  const { round, oval, panel, cord, finish } = fabric;
  switch (id) {
    case 'maren':
      cord('#f6dfb1', 0.045, [[0, 0.29, 0], [0, 0, 0], [-0.21, -0.36, 0], [0, -0.61, 0], [0.21, -0.36, 0], [0, -0.09, 0]]);
      round('#96392c', 0.076, 0.068, 0.13, 0, -0.12, 0);
      break;
    case 'brannoch':
      for (const x of [-0.17, 0.17]) pedalBlock(fabric, x);
      break;
    case 'pip':
      panel('#312532', 0.09, 0.34, 0.09, 0, 0, 0);
      round('#ba6824', 0.096, 0.18, 0.09, 0, 0.17, 0);
      oval('#ffb73e', 0.191, 0.15, 0.191, 0, 0.29, 0);
      round('#ffdc85', 0.2, 0.2, 0.032, 0, 0.29, 0);
      round('#824625', 0.097, 0.127, 0.032, 0, 0.412, 0);
      round('#ffcc54', 0.083, 0.083, 0.022, 0, 0.439, 0);
      break;
    case 'ilyrene':
      panel('#362435', 0.08, 0.42, 0.07, 0, 0, 0);
      panel('#412b37', 0.57, 0.48, 0.09, 0, 0.32, 0);
      panel('#75bad3', 0.49, 0.4, 0.05, 0, 0.32, 0.05);
      panel('#c4f8fa', 0.04, 0.28, 0.012, -0.1, 0.34, 0.082, -0.65);
      oval('#463848', 0.087, 0.159, 0.012, 0.087, 0.35, 0.083);
      oval('#aea099', 0.065, 0.13, 0.012, 0.071, 0.35, 0.09);
      for (const y of [0.28, 0.37, 0.41]) oval('#ff672d', 0.021, 0.021, 0.01, 0.08 + 0.03 * Math.sin(y * 22), y, 0.101);
  }
  const item = finish();
  // Hold the blocks by their straps and angle the glass away from the recipient’s eyes.
  for (const piece of item.children) {
    if (id === 'brannoch') piece.position.y -= 0.33;
    if (id === 'ilyrene' || id === 'pip') piece.rotation.z = -1.27;
  }
  return handOver(at, cast, set, friend.actor, hero.actor, item, 20.32, 16.48);
}
