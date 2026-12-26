import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** Seen from the river, iron teeth silhouetted against warm light inside the town. */
export function gatehouse() {
  const root = new THREE.Group(), gate = new THREE.Group();
  // The two-square arch is offset in a three-square opening between old walls.
  gate.rotation.y = Math.PI / 2;
  gate.position.x = -1;
  root.add(gate);
  const stone = mat('#857778'), edge = mat('#c2b098'), slate = mat('#423948'), timber = mat('#683829');
  const iron = mat('#242432'), brass = mat('#d99448'), banner = mat('#92283b'), light = glow('#ffbd62', 1.3);
  const palette = [stone, edge, slate, timber, iron, brass, banner];
  for (const side of [-1, 1]) {
    const z = side * 2.55;
    box(gate, 2.35, 5.8, 1.23, 0, 0, z, stone);
    box(gate, 2.82, 0.48, 1.61, 0, 0, z, slate);
    for (const h of [0.48, 3.48, 5.73]) box(gate, 2.62, 0.22, 1.44, 0, h, z, edge);
    for (let i = 0; i < 5; i++) box(gate, 0.12, 0.44, 0.45, 1.18, 0.78 + i * 0.54, z + (i % 2 ? -0.3 : 0.3), edge);
    box(gate, 0.16, 2.33, 0.88, 1.21, 3.72, z, banner);
    box(gate, 0.06, 0.11, 0.88, 1.33, 3.86, z, brass);
    box(gate, 0.08, 0.5, 0.5, 1.32, 4.53, z, brass).rotation.x = Math.PI / 4;
    box(gate, 0.08, 0.26, 0.26, 1.36, 4.65, z, banner).rotation.x = Math.PI / 4;
    box(gate, 0.62, 0.13, 0.18, 1.43, 2.11, z, iron);
    cyl(gate, 0.22, 0.21, 0.5, 1.67, 2.22, z, light, 6);
    for (const h of [2.18, 2.71]) cyl(gate, 0.27, 0.28, 0.1, 1.67, h, z, iron, 6);
    cyl(gate, 0.04, 0.35, 0.26, 1.67, 2.81, z, slate, 6);
    box(gate, 0.19, 3.8, 0.14, 0.32, 0, side * 1.92, iron);
  }
  box(gate, 2.38, 0.42, 4.32, 0, 3.53, 0, edge);
  box(gate, 2.36, 2.09, 4.22, 0, 3.89, 0, timber);
  box(gate, 2.71, 0.26, 6.81, 0, 5.89, 0, slate);
  for (const z of [-1.55, 0, 1.55]) {
    box(gate, 0.26, 2.12, 0.19, 1.17, 3.88, z, slate);
    for (const h of [4.12, 5.46]) box(gate, 0.09, 0.12, 0.12, 1.32, h, z, brass);
  }
  for (const z of [-0.78, 0.78]) {
    box(gate, 0.19, 1.22, 0.55, 1.2, 4.29, z, iron);
    box(gate, 0.04, 1.03, 0.2, 1.31, 4.39, z, light);
  }
  // The hoist is deep enough to house the entire raised grille.
  box(gate, 1.9, 0.96, 6.45, 0, 6.12, 0, stone);
  for (let i = -2; i <= 2; i++) {
    box(gate, 1.91, 0.62, 0.84, 0, 7.05, i * 1.38, stone);
    box(gate, 2.1, 0.14, 0.96, 0, 7.66, i * 1.38, edge);
  }
  const grille = new THREE.Group();
  grille.name = 'portcullis';
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.44;
    box(grille, 0.16, 3.35, 0.14, 0, 0.44, z, iron);
    cyl(grille, 0.15, 0.008, 0.46, 0, 0, z, iron, 4).rotation.y = Math.PI / 4;
    box(grille, 0.17, 0.08, 0.18, 0, 0.43, z, brass);
    for (const y of [0.73, 2.04, 3.23]) box(grille, 0.04, 0.094, 0.09, 0.16, y, z, brass);
  }
  for (const y of [0.68, 1.35, 1.99, 2.59, 3.18]) box(grille, 0.29, 0.18, 4.11, 0, y, 0, slate);
  grille.position.set(0.81, 2.6, 0);
  gate.add(batchSolids(grille, [brass, slate, iron]));
  const scarf = new THREE.Group();
  scarf.name = 'caught-scarf'; scarf.position.x = 0.81; scarf.visible = false;
  const wool = mat('#df2137');
  box(scarf, 0.23, 0.81, 0.42, 0.25, 0.14, 0.88, wool).rotation.x = -0.22;
  box(scarf, 0.97, 0.08, 0.41, 0.68, 0.074, 0.99, wool).rotation.y = -0.1;
  for (const x of [0.97, 1.07]) box(scarf, 0.035, 0.017, 0.39, x, 0.154, 1.03, edge);
  gate.add(batchSolids(scarf, [edge, wool]));
  return batchSolids(root, palette);
}

/** A ragged second line of torches beyond the playable end of the bridge. */
export function torchlight() {
  const g = new THREE.Group();
  g.name = 'bridge-torches'; g.visible = false;
  const haft = mat('#4c3128'), iron = mat('#2e202a'), ember = glow('#ff5924', 1.5), core = glow('#ffc555', 2.1);
  for (let i = 0; i < 16; i++) {
    const x = 53.4 + 1.84 * (i % 2) + Math.sin(i * 4) * 0.86;
    const z = 6.48 + 0.84 * i, h = 2.71 + Math.cos(i * 3.7) * 0.39;
    cyl(g, 0.061, 0.043, h, x, 0, z, haft, 6);
    cyl(g, 0.23, 0.12, 0.29, x, h - 0.26, z, iron, 7);
    cyl(g, 0.02, 0.22, 0.68, x - 0.1, h, z, ember, 6).rotation.z = 0.37;
    cyl(g, 0.02, 0.16, 0.46, x + 0.05, h, z, core, 6).rotation.z = -0.1;
  }
  return batchSolids(g, [haft, iron]);
}

export function redScarf() {
  const g = new THREE.Group();
  g.name = 'red-scarf';
  const yarn = mat('#dd2237'), light = mat('#ffb77e');
  cyl(g, 0.476, 0.459, 0.18, 0, 0.144, 0, yarn, 12);
  box(g, 0.23, 0.23, 0.22, 0.22, 0.116, 0.35, yarn).rotation.z = 0.18;
  for (const side of [-1, 1]) {
    const tip = side < 0 ? -0.49 : -0.32;
    const x = 0.21 + side * 0.098;
    box(g, 0.175, 0.17 - tip, 0.078, x, tip, 0.412, yarn).rotation.x = -0.16;
    box(g, 0.172, 0.032, 0.08, x, tip + 0.06, 0.465, light);
  }
  return batchSolids(g, [yarn, light]);
}
