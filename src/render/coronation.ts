import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** The same little crown turns up years later at the Kettle. */
export function littleCrown() {
  const g = new THREE.Group(), gold = glow('#f6b731', 0.48), ruby = glow('#b61937', 0.33);
  g.name = 'little-crown';
  cyl(g, 0.49, 0.45, 0.24, 0, 0, 0, gold, 10);
  cyl(g, 0.4, 0.4, 0.12, 0, 0.18, 0, mat('#882038'), 10);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4, x = Math.cos(angle), z = Math.sin(angle);
    const height = i % 2 ? 0.46 : 0.32;
    cyl(g, 0.025, 0.19, height, x * 0.43, 0.2, z * 0.43, gold, 4);
    cyl(g, 0.07, 0.07, 0.12, x * 0.47, 0.07, z * 0.47, ruby, 6);
  }
  return batchSolids(g);
}

export function pedestal() {
  const g = new THREE.Group(), stone = mat('#c9c5ba'), trim = mat('#ba8537');
  box(g, 1.5, 0.3, 1.5, 0, 0, 0, stone);
  box(g, 1.1, 1.3, 1.1, 0, 0.3, 0, stone);
  box(g, 1.46, 0.1, 1.46, 0, 1.6, 0, trim);
  box(g, 1.4, 0.22, 1.4, 0, 1.7, 0, mat('#9e113d'));
  const crown = littleCrown();
  crown.position.y = 1.92;
  g.add(crown);
  return g;
}

export function gallery() {
  const g = new THREE.Group(), oak = mat('#63392b'), braid = mat('#deb45a');
  for (const x of [-0.72, 0.72]) {
    box(g, 0.24, 3.5, 0.24, x, 0, -0.66, oak);
    box(g, 0.17, 1.7, 0.17, x, 1.98, -0.07, oak).rotation.x = 0.82;
  }
  box(g, 2.7, 0.28, 1.92, 0, 3.32, 0, oak);
  box(g, 2.15, 2.4, 0.1, 0, 1.67, 0.92, mat('#80233e'));
  for (const x of [-0.92, 0.92]) box(g, 0.1, 2.4, 0.05, x, 1.67, 1, braid);
  box(g, 0.8, 0.8, 0.08, 0, 2.4, 1, braid).rotation.z = Math.PI / 4;
  box(g, 2.6, 0.1, 0.16, 0, 4.02, 0.95, braid);
  return g;
}

/** Leave the middle of the banquet table free for the singer. */
export function banquet() {
  const g = new THREE.Group(), oak = mat('#794232'), cloth = mat('#962d43');
  for (const x of [-0.67, 0.67]) for (const z of [-1.6, 1.6]) {
    box(g, 0.15, 1.04, 0.15, x, 0, z, oak);
  }
  box(g, 1.92, 0.16, 3.94, 0, 1.04, 0, cloth);
  const white = mat('#fff3d4'), beak = mat('#dc8933');
  for (const z of [-1.55, 1.55]) {
    cyl(g, 0.41, 0.27, 0.28, 0, 1.2, z, white, 8);
    cyl(g, 0.11, 0.16, 0.58, -0.29, 1.36, z, white, 7);
    box(g, 0.33, 0.22, 0.22, -0.37, 1.86, z, white);
    box(g, 0.2, 0.09, 0.14, -0.62, 1.88, z, beak);
    box(g, 0.4, 0.28, 0.27, 0.29, 1.38, z, white).rotation.z = 0.55;
  }
  return g;
}
