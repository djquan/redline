import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** One bay of the north wall. The station is visible only through the split in the stone. */
export function cryptDoors() {
  const wall = new THREE.Group(), inside = new THREE.Group();
  inside.name = 'crypt-gap';
  inside.visible = false;
  wall.add(inside);
  const stone = mat('#676477'), mortar = mat('#343240'), cap = mat('#48475c');
  const brass = mat('#ac8556', { metalness: 0.35 }), enamel = mat('#401d24');
  const lamp = glow('#ffdda1', 1.25), rail = mat('#988986', { metalness: 0.5 });
  box(inside, 3.92, 4, 0.16, 0, 0, -0.35, enamel);
  box(inside, 3.6, 2.86, 0.08, 0, 0.18, -0.19, lamp);
  box(inside, 3.5, 0.7, 0.12, 0, 3.12, -0.12, sign([{ text: 'RD   8:47   GLENMONT', size: 43, color: '#ffb760' }], 3.5, 0.7, '#130e11'));
  for (const x of [-1.5, -0.86, 0.86, 1.5]) {
    const height = 1.55 + 0.3 * Math.sin(x * 3);
    cyl(inside, 0.23, 0.41, height, x, 0.15, -0.04, mortar, 8).scale.z = 0.18;
    cyl(inside, 0.31, 0.31, 0.1, x, height + 0.35, -0.04, mortar, 10).rotation.x = Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    box(inside, 0.09, 3.05, 0.12, side * 1.21, 0.07, 0.08, rail);
    const door = new THREE.Group();
    door.name = side < 0 ? 'crypt-left' : 'crypt-right';
    door.position.set(side, 0, 0.42);
    wall.add(door);
    box(door, 1.98, 4, 0.56, 0, 0, 0, mortar);
    for (let i = 0; i < 6; i++) {
      const split = (i % 2 ? 0.32 : -0.32) * side;
      box(door, 0.96 + split, 0.6, 0.1, (split - 1) / 2, 0.05 + i * 0.64, 0.29, stone);
      box(door, 0.96 - split, 0.6, 0.1, (split + 1) / 2, 0.05 + i * 0.64, 0.29, stone);
    }
    box(door, 1.98, 0.38, 0.92, 0, 3.75, 0, cap);
    box(door, 0.16, 3.78, 0.13, -side * 0.87, 0, 0.37, brass);
    box(door, 1.98, 0.16, 0.15, 0, 2.41, 0.38, enamel);
    cyl(door, 0.24, 0.24, 0.12, -side * 0.54, 2.43, 0.48, brass, 8).rotation.x = Math.PI / 2;
    batchSolids(door);
  }
  batchSolids(inside);
  return wall;
}

/** Two slabs move with the doorway. Both squares provide the same low cover as the shrines. */
export function registerAltar() {
  const g = new THREE.Group(), stone = mat('#514b55'), trim = mat('#b39d7e'), cloth = mat('#852439');
  const wax = mat('#ffe1a6'), flame = glow('#ffcc72', 1.5), gold = mat('#d79544');
  for (const side of [-1, 1]) {
    const half = new THREE.Group();
    half.name = side < 0 ? 'altar-left' : 'altar-right';
    const x = 0.94 * side;
    box(half, 1.82, 0.21, 1.48, x, 0, 0, trim);
    box(half, 1.66, 1.02, 1.32, x, 0.21, 0, stone);
    box(half, 1.85, 0.18, 1.59, x, 1.23, 0, trim);
    box(half, 0.64, 0.03, 1.62, x, 1.41, 0, cloth);
    box(half, 0.64, 1, 0.05, x, 0.44, 0.81, cloth);
    box(half, 0.61, 0.07, 0.06, x, 0.5, 0.815, gold);
    box(half, 0.3, 0.3, 0.07, x, 0.81, 0.83, gold).rotation.z = Math.PI / 4;
    for (const [i, height] of [0.54, 0.28, 0.4].entries()) {
      const dx = x + side * (0.36 + (i % 2) * 0.24), z = -0.49 + i * 0.43;
      cyl(half, 0.1, 0.12, height, dx, 1.42, z, wax, 8);
      cyl(half, 0.004, 0.066, 0.19, dx, 1.42 + height, z, flame, 7).name = 'flame';
    }
    box(half, 0.68, 0.04, 0.93, 0.36 * side, 1.45, 0.1, wax);
    for (let i = 0; i < 5; i++) box(half, 0.46 - i % 2 * 0.13, 0.015, 0.035, 0.36 * side, 1.49, -0.21 + i * 0.15, stone);
    g.add(batchSolids(half));
  }
  return g;
}
