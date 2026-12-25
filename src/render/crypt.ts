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
