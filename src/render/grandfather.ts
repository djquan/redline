import * as THREE from 'three';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** A longcase clock in spats. The bob swings out of the case to strike. */
export function grandfather(tint: string): Beast {
  const root = new THREE.Group(), cabinet = new THREE.Group(), bob = new THREE.Group(), hands = new THREE.Group();
  root.name = 'grandfather';
  cabinet.name = 'case'; bob.name = 'pendulum'; hands.name = 'hands';
  root.add(cabinet);
  cabinet.add(bob, hands);
  const wood = mat(tint), black = mat('#231529'), gold = mat('#f9af39'), ivory = mat('#fff0b8'), red = mat('#a61226');
  const light = glow('#ffb738', 1.8), paints = [wood, black, gold, ivory, red];
  const legs = [-1, 1].map(side => {
    const leg = new THREE.Group();
    leg.name = 'boot-' + side;
    leg.position.set(side * 0.33, 0.53, 0);
    root.add(leg);
    cyl(leg, 0.13, 0.19, 0.47, 0, -0.43, 0, ivory, 8);
    box(leg, 0.43, 0.22, 0.7, 0, -0.52, 0.12, black);
    box(leg, 0.25, 0.12, 0.22, 0, -0.32, 0.21, gold);
    batchSolids(leg, paints);
    for (const x of [0.39, 0.54]) {
      cyl(cabinet, 0.059, 0.059, 1.27, x * side, -0.94, 0.35, gold, 8);
      cyl(cabinet, 0.055, 0.1, 0.26, x * side, 0.89, 0.12, gold, 8);
    }
    box(cabinet, 0.23, 0.093, 0.06, side * 0.19, 0.15, 0.56, light).rotation.z = side * 0.24;
    return leg;
  });
  box(cabinet, 1.14, 1.92, 0.69, 0, -0.98, 0, wood);
  box(cabinet, 0.79, 1.08, 0.06, 0, -0.88, 0.34, black);
  for (const y of [-1, 0.87]) {
    box(cabinet, 1.39, 0.15, 0.95, 0, y, 0, wood);
    box(cabinet, 1.34, 0.05, 0.91, 0, y + 0.073, 0, gold);
  }
  const disc = (parent: THREE.Group, r: number, y: number, z: number, m: THREE.Material) =>
    cyl(parent, r, r, 0.09, 0, y - 0.045, z, m, 24).rotation.x = Math.PI / 2;
  disc(cabinet, 0.64, 0.63, 0.38, black);
  disc(cabinet, 0.58, 0.63, 0.45, gold);
  disc(cabinet, 0.5, 0.63, 0.51, ivory);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    box(cabinet, 0.049, 0.105, 0.04, -0.412 * Math.sin(a), 0.58 + 0.412 * Math.cos(a), 0.565, black).rotation.z = a;
  }
  hands.position.set(0, 0.63, 0.61);
  box(hands, 0.052, 0.41, 0.051, 0, -0.035, 0, black);
  box(hands, 0.31, 0.077, 0.05, -0.31, -0.04, 0, red);
  disc(hands, 0.081, 0, 0.04, gold);
  bob.position.set(0, 0.06, 0.48);
  box(bob, 0.055, 0.7, 0.06, 0, -0.7, 0, gold);
  disc(bob, 0.223, -0.67, 0, gold);
  disc(bob, 0.138, -0.67, 0.06, light);
  for (const part of [hands, bob, cabinet]) batchSolids(part, paints);
  return { root, reach: 1.68, tick(time, mood, since) {
    const down = mood === 'dead' || mood === 'prone' ? Math.min(1, since * 3.5) : 0;
    const strike = mood === 'attack' ? Math.sin(Math.min(1, since / 0.49) * Math.PI) : 0;
    const step = mood === 'walk' ? Math.sin(time * 10) : 0;
    const swing = Math.sin(time * Math.PI * 2) * (1 - down);
    cabinet.position.y = 1.46 - down * 0.78 + Math.abs(step) * 0.086;
    cabinet.rotation.z = step * 0.099 - swing * 0.035 + down * 1.57;
    cabinet.rotation.x = strike * 0.32 - (mood === 'hurt' ? 0.23 * Math.max(0, 1 - since * 4) : 0);
    bob.rotation.z = swing * 0.33;
    bob.rotation.x = -strike * 1.85;
    hands.rotation.z = Math.floor(time * 2) * Math.PI / 6 + 0.66 + strike * 4;
    light.emissiveIntensity = (1 - down) * (1.4 + 0.4 * swing + strike);
    legs[0]!.rotation.x = step * 0.61 + down;
    legs[1]!.rotation.x = -step * 0.61 + down;
  } };
}
