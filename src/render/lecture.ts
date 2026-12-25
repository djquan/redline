import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

export function blackboard() {
  const wall = new THREE.Group(), oak = mat('#85583c'), chalk = mat('#dddaca');
  const gap = new THREE.Group();
  gap.name = 'lecture-gap';
  gap.visible = false;
  wall.add(gap);
  box(gap, 3.4, 4.5, 0.07, 0, 0, -0.84, glow('#905bde', 1.6));
  const silhouettes = mat('#25193b');
  for (const [x, height] of [[-1.26, 2.85], [-0.62, 3.1], [0.64, 2.72], [1.26, 3.24]] as const) {
    cyl(gap, 0.35, 0.44, height - 0.7, x, 0, -0.73, silhouettes, 8);
    cyl(gap, 0.33, 0.3, 0.67, x, height - 0.7, -0.73, silhouettes, 8);
  }
  for (const side of [-1, 1]) {
    box(gap, 0.1, 4.5, 0.12, side * 1.6, 0, -0.22, glow('#dfc4ff', 2));
    const board = new THREE.Group();
    board.name = side < 0 ? 'chalk-left' : 'chalk-right';
    board.position.set(side * 2.1, 0, -0.32);
    wall.add(board);
    box(board, 4.2, 4.34, 0.22, 0, 0.22, 0, oak);
    box(board, 3.97, 4, 0.12, 0, 0.4, 0.13, mat('#183131'));
    box(board, 4.2, 0.12, 0.45, 0, 0.28, 0.2, oak);
    box(board, 0.26, 0.055, 0.055, 0.6, 0.4, 0.32, chalk);
    if (side < 0) {
      const writing = sign(['Shady Grove', 'Rockville', 'Twinbrook'].map(text => ({ text, size: 66, color: '#e3e7d6' })), 3.7, 2.6, '#182f2c');
      box(board, 3.7, 2.6, 0.02, 0, 1.18, 0.21, writing);
    } else {
      const route = mat('#d16965');
      box(board, 0.11, 3.6, 0.06, 0, 0.6, 0.22, route).rotation.z = -0.7;
      for (let i = -2; i <= 2; i++) {
        cyl(board, 0.14, 0.14, 0.07, i * 0.5, 2.37 + i * 0.59, 0.28, chalk).rotation.x = Math.PI / 2;
      }
    }
    batchSolids(board);
  }
  batchSolids(gap);
  return wall;
}

export function stairRail() {
  const g = new THREE.Group(), stone = mat('#696375'), oak = mat('#714029');
  for (let i = 0; i < 4; i++) {
    const z = i * 0.48 - 0.72;
    box(g, 1.93, 0.25 * (i + 1), 0.48, 0, 0, z, stone);
    box(g, 0.1, 1.1, 0.1, -0.87, 0.25 * (i + 1), z, oak);
  }
  box(g, 0.16, 0.16, 2.16, -0.87, 1.69, 0, oak).rotation.x = -0.48;
  return g;
}
