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
  // A second read on the mechanism when the party is behind the clock.
  const key = new THREE.Group();
  key.name = 'winding-key';
  key.position.set(0, 0.14, -0.75);
  cabinet.add(key);
  disc(cabinet, 0.47, 0.14, -0.36, gold);
  disc(cabinet, 0.41, 0.14, -0.42, black);
  disc(cabinet, 0.23, 0.14, -0.47, light);
  cyl(key, 0.115, 0.115, 0.36, 0, -0.18, 0.14, gold, 8).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.078, 6, 14), gold);
    handle.position.x = 0.254 * s;
    handle.castShadow = true;
    key.add(handle);
    box(cabinet, 0.055, 1.71, 0.08, 0.51 * s, -0.84, -0.34, gold);
  }
  for (let i = 0; i < 3; i++) box(cabinet, 0.55, 0.048, 0.08, 0, -0.74 + 0.115 * i, -0.35, black);
  batchSolids(key, paints);
  const fork = new THREE.Group();
  fork.name = 'oyster-fork';
  fork.visible = false;
  cabinet.add(fork);
  fork.position.set(0.11, 0.57, 0.64);
  fork.rotation.set(0.28, 0, -0.68);
  const steel = mat('#e1faff', { metalness: 0.23, roughness: 0.34 });
  box(fork, 0.096, 0.68, 0.079, 0, 0.27, 0, steel);
  box(fork, 0.16, 0.37, 0.12, 0, 0.67, 0, red);
  box(fork, 0.17, 0.06, 0.13, 0, 1.01, 0, gold);
  box(fork, 0.33, 0.096, 0.093, 0, 0.23, 0, steel);
  for (const x of [-0.13, 0, 0.13]) box(fork, 0.069, 0.32, 0.076, x, -0.06, 0, steel);
  batchSolids(fork, [steel, red, gold]);
  for (const part of [hands, bob, cabinet]) batchSolids(part, paints);
  return { root, reach: 1.68, tick(time, mood, since) {
    const down = mood === 'dead' || mood === 'prone' ? Math.min(1, since * 3.5) : 0;
    const strike = mood === 'attack' ? Math.sin(Math.min(1, since / 0.49) * Math.PI) : 0;
    const step = mood === 'walk' ? Math.sin(time * 10) : 0;
    const swing = fork.visible ? 0 : Math.sin(time * Math.PI * 2) * (1 - down);
    cabinet.position.y = 1.46 - down * 0.78 + Math.abs(step) * 0.086;
    cabinet.rotation.z = step * 0.099 - swing * 0.035 + down * 1.57;
    cabinet.rotation.x = strike * 0.32 - (mood === 'hurt' ? 0.23 * Math.max(0, 1 - since * 4) : 0);
    bob.rotation.z = swing * 0.33;
    bob.rotation.x = -strike * 1.85;
    key.rotation.z = fork.visible ? 0 : -time * 1.34 + swing * 0.18;
    hands.rotation.z = fork.visible ? 0 : Math.floor(time * 2) * Math.PI / 6 + 0.66 + strike * 4;
    light.emissiveIntensity = fork.visible ? 0 : (1 - down) * (1.4 + 0.4 * swing + strike);
    legs[0]!.rotation.x = step * 0.61 + down;
    legs[1]!.rotation.x = -step * 0.61 + down;
  } };
}

/** Brass lunch tokens tumble out of the broken clock around Joe's feet. */
export function lostMinutes(at: THREE.Vector3) {
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.172, 0.172, 0.052, 12), mat('#fff4b2'), 26);
  coins.name = 'lost-minutes';
  coins.castShadow = coins.receiveShadow = true;
  coins.position.copy(at);
  coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const stamp = new THREE.Object3D();
  for (let i = 0; i < coins.count; i++) coins.setColorAt(i, new THREE.Color(['#ffd360', '#e89032', '#fff2b5'][i % 3]!));
  const fall = (t: number) => {
    for (let i = 0; i < coins.count; i++) {
      const u = Math.min(1, Math.max(0, t * 1.8 - i * 0.03));
      const a = i * 2.4, radius = (0.68 + i * 0.046) * (0.56 + 0.44 * u);
      const landing = Math.min(1, u / 0.73);
      const bounce = Math.sin((u - 0.73) / 0.27 * Math.PI) * 0.38;
      stamp.position.set(Math.cos(a) * radius, 0.053 + (landing < 1 ? 7 * (1 - landing ** 2) : bounce), Math.sin(a) * radius);
      stamp.rotation.set((1 - u) * (i % 3 + 1) * Math.PI, a, (1 - u) * 2.7);
      stamp.scale.setScalar(Math.min(1, u * 10));
      stamp.updateMatrix();
      coins.setMatrixAt(i, stamp.matrix);
    }
    coins.instanceMatrix.needsUpdate = true;
  };
  fall(0);
  return { coins, fall };
}
