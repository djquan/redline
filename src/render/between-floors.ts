import * as THREE from 'three';
import type { ErrandItem } from '../story/director';
import { release } from './assets';
import { closeUp, e, frame, reachWith, handOver, type Performer } from './performance';
import { glow } from './solids';
import { swatch } from './wardrobe';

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
    panel(enamel, 1.13, 4.6, 0.16, side * 2.01, 2.29, 1.45);
    panel(brass, 0.07, 4.6, 0.19, side * 1.46, 2.29, 1.45);
    panel(shadow, 0.1, 4.6, 0.18, side * 1.6, 2.29, 1.45);
  }
  for (const y of [0.14, 1.1, 3.24]) panel(brass, 4.45, 0.08, 0.2, 0, y, -1.34);
  for (const z of [1.28, 1.44, 1.6]) panel(brass, 3, 0.055, 0.09, 0, 0, z);
  panel(shadow, 0.51, 3.2, 0.27, 0.99, 1.6, 0.26);
  panel(brass, 0.41, 1.36, 0.04, 0.94, 1.66, 0.41);
  for (const y of [1.34, 1.95]) {
    round(shadow, 0.16, 0.16, 0.05, 0.94, y, 0.45).rotation.x = Math.PI / 2;
    round('#ffe9a8', 0.11, 0.11, 0.06, 0.94, y, 0.48).rotation.x = Math.PI / 2;
  }
  return finish();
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

export function passErrand(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D,
  id: ErrandItem, hero: Performer) {
  const friend = cast.get(id);
  if (!friend) return;
  const { round, oval, panel, cord, finish } = swatch('errand-' + id);
  switch (id) {
    case 'maren':
      cord('#f6dfb1', 0.045, [[0, 0.29, 0], [0, 0, 0], [-0.21, -0.36, 0], [0, -0.61, 0], [0.21, -0.36, 0], [0, -0.09, 0]]);
      round('#96392c', 0.076, 0.068, 0.13, 0, -0.12, 0);
      break;
    case 'brannoch':
      for (const x of [-0.17, 0.17]) {
        panel('#b27141', 0.31, 0.22, 0.5, x, 0.06, 0);
        panel('#eab26e', 0.32, 0.06, 0.51, x, 0.19, 0);
        cord('#763625', 0.041, [[x - 0.14, 0.19, 0], [x, 0.39, 0], [x + 0.14, 0.19, 0]]);
      }
      break;
    case 'pip':
      panel('#312532', 0.09, 0.34, 0.09, 0, 0, 0);
      round('#ba6824', 0.096, 0.18, 0.09, 0, 0.17, 0);
      oval('#ffb73e', 0.191, 0.15, 0.191, 0, 0.29, 0);
      break;
    case 'ilyrene':
      panel('#362435', 0.08, 0.42, 0.07, 0, 0, 0);
      panel('#412b37', 0.57, 0.48, 0.09, 0, 0.32, 0);
      panel('#75bad3', 0.49, 0.4, 0.05, 0, 0.32, 0.05);
      panel('#c4f8fa', 0.05, 0.39, 0.012, 0, 0.32, 0.082, -0.65);
  }
  const item = finish();
  // Hold the blocks by their straps and angle the glass away from the recipient’s eyes.
  for (const piece of item.children) {
    if (id === 'brannoch') piece.position.y -= 0.33;
    if (id === 'ilyrene' || id === 'pip') piece.rotation.z = -1.27;
  }
  return handOver(at, cast, set, friend.actor, hero.actor, item, 20.32, 16.48);
}
