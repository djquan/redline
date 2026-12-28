import * as THREE from 'three';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** The grate is a moving jaw. Time cards ride on pins around the rim. */
export function nightShift(tint: string): Beast {
  const root = new THREE.Group(), stove = new THREE.Group(), lid = new THREE.Group(), shovel = new THREE.Group();
  root.name = 'night-shift';
  stove.name = 'firebox'; lid.name = 'damper'; shovel.name = 'paddle';
  root.add(stove);
  stove.add(lid, shovel);
  lid.position.set(0, 0.49, -0.57);
  shovel.position.set(0.87, 0.1, 0.17);
  const red = mat(tint), iron = mat('#252439'), brass = mat('#c17538'), coal = mat('#171326'), white = mat('#fff2b9');
  const fire = glow('#ff5915', 1.6), yellow = glow('#fff266', 1.4), palette = [red, iron, brass, coal, white];
  const legs: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    root.add(leg);
    leg.name = 'leg-' + s;
    leg.position.set(s * 0.44, 0.71, 0);
    cyl(leg, 0.26, 0.18, 0.36, 0, -0.28, 0, brass, 8);
    cyl(leg, 0.14, 0.19, 0.43, 0, -0.62, 0, iron, 8);
    box(leg, 0.48, 0.24, 0.77, 0, -0.68, 0.07, coal);
    for (let n = -1; n <= 1; n++) box(leg, 0.133, 0.14, 0.37, 0.155 * n, -0.69, 0.43, brass);
    batchSolids(leg, palette);
    legs.push(leg);
    cyl(stove, 0.32, 0.32, 0.34, s * 0.81, -0.1, 0, iron, 12).rotation.z = Math.PI / 2;
    cyl(stove, 0.18, 0.18, 0.37, s * 0.82, -0.11, 0, brass, 10).rotation.z = Math.PI / 2;
    box(stove, 0.28, 0.14, 0.7, s * 0.34, 0.29, 0.46, coal).rotation.z = s * 0.33;
    box(stove, 0.17, 0.091, 0.11, s * 0.34, 0.32, 0.83, yellow).rotation.z = s * 0.33;
  }
  cyl(stove, 0.74, 0.88, 1.15, 0, -0.62, 0, red, 12);
  for (const y of [-0.61, -0.46, 0.42]) cyl(stove, 0.9 - (y + 0.61) * 0.12, 0.91 - (y + 0.61) * 0.12, 0.092, 0, y, 0, iron, 12);
  cyl(lid, 0.68, 0.85, 0.17, 0, 0, 0.57, brass, 12);
  cyl(lid, 0.38, 0.7, 0.25, 0, 0.13, 0.57, iron, 12);
  cyl(lid, 0.23, 0.28, 0.46, 0, 0.28, 0.39, red, 8);
  cyl(lid, 0.32, 0.32, 0.095, 0, 0.68, 0.39, brass, 8);
  cyl(lid, 0.23, 0.23, 0.08, 0, 0.72, 0.39, fire, 8);
  box(stove, 1.19, 0.69, 0.34, 0, -0.41, 0.63, iron);
  box(stove, 1.04, 0.56, 0.19, 0, -0.34, 0.74, fire);
  for (let i = -3; i <= 3; i++) {
    box(stove, 0.06, 0.63, 0.081, 0.145 * i, -0.38, 0.87, coal);
    if (i % 2) box(stove, 0.09, 0.18, 0.095, 0.145 * i, -0.12 + i * 0.035, 0.82, yellow);
  }
  for (let i = 0; i < 23; i++) {
    const a = i * Math.PI * 2 / 23;
    const card = box(stove, 0.157, 0.29, 0.04, Math.sin(a) * 0.852, 0.07 + 0.03 * (i % 3), 0.852 * Math.cos(a), white);
    card.rotation.set(0.23, a, i % 2 ? -0.14 : 0.08, 'YXZ');
  }
  box(shovel, 0.14, 0.17, 1.38, 0.16, -0.07, 0.48, brass);
  box(shovel, 0.67, 0.11, 0.68, 0.16, -0.13, 1.25, iron);
  for (const s of [-1, 1]) box(shovel, 0.095, 0.21, 0.65, 0.16 + s * 0.3, -0.08, 1.22, coal);
  for (let i = 0; i < 6; i++) box(shovel, 0.16, 0.14, 0.19, 0.07 + 0.18 * (i % 2), 0, 1.02 + 0.19 * Math.floor(i / 2), i % 3 ? fire : coal).rotation.y = i;
  batchSolids(lid, palette); batchSolids(shovel, palette); batchSolids(stove, palette);
  return { root, reach: 1.61, tick(time, mood, since) {
    const down = mood === 'dead' || mood === 'prone' ? Math.min(1, since * 3.5) : 0;
    const pulse = mood === 'attack' ? Math.sin(Math.min(1, since / 0.49) * Math.PI) : 0;
    const step = mood === 'walk' ? Math.sin(time * 11) : 0;
    const breath = Math.sin(time * 4.8);
    stove.rotation.z = step * 0.12 + down * 1.69;
    stove.position.y = 1.29 - down * 0.49 + Math.abs(step) * 0.1 + 0.033 * breath;
    stove.rotation.x = 0.13 * pulse - (mood === 'hurt' ? 0.33 * Math.max(0, 1 - since * 4) : 0);
    lid.rotation.x = -0.046 - pulse * 0.74 - 0.039 * breath;
    shovel.rotation.x = -0.12 + 0.06 * breath - 0.97 * pulse;
    fire.emissiveIntensity = (1 - down) * (1.49 + 0.43 * Math.sin(time * 13) + pulse);
    yellow.emissiveIntensity = (1 - down) * 1.6;
    legs[0]!.rotation.x = step * 0.58 + down;
    legs[1]!.rotation.x = -step * 0.58 + down;
  } };
}
