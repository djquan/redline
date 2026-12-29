import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** The station clock has two minute hands. The passenger on each side sees one moving backwards. */
export function glassClock() {
  const g = new THREE.Group();
  const iron = mat('#292c43'), brass = mat('#cc9862', { metalness: 0.28 }), blue = glow('#79c9ff', 1.2), gold = glow('#ffd18a', 1.3);
  const pane = mat('#24365e', { emissive: '#213262', roughness: 0.25 });
  for (let i = -3; i <= 3; i++) {
    const x = i * 4, h = 6.1 - Math.abs(i) * 0.85;
    box(g, 4, h + 2, 0.32, x, -2, 0, pane);
    box(g, 4, 0.22, 0.55, x, h, 0, brass);
    for (const side of [-1, 1]) {
      box(g, 0.17, h + 2, 0.54, x + side * 1.9, -2, 0, iron);
      box(g, 0.09, h, 0.11, x + side * 1.68, 0, 0.21, i < 0 ? gold : blue);
      box(g, 0.52, 1.3, 0.64, x + side * 1.88, -0.6, 0, brass);
    }
    box(g, 3.7, 0.11, 0.67, x, 0.56, 0, brass);
    if (Math.abs(i) >= 2) {
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.56), i < 0 ? gold : blue);
      lamp.position.set(x, h - 1.05, 0.45);
      lamp.scale.y = 1.6;
      g.add(lamp);
    }
  }
  const y = 4.45;
  for (const [r, z, m] of [[3.05, 0.52, iron], [2.88, 0.78, brass], [2.65, 0.94, pane]] as const) {
    const face = cyl(g, r, r, 0.24, 0, y - 0.12, z, m, 48);
    face.rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 60; i++) {
    const a = Math.PI * i / 30, major = i % 5 === 0, r = major ? 2.17 : 2.39, h = major ? 0.61 : 0.19;
    const tick = box(g, major ? 0.18 : 0.065, h, 0.06, Math.sin(a) * r, y - h / 2 + Math.cos(a) * r, 1.12, major ? gold : brass);
    tick.rotation.z = -a;
  }
  for (const [angle, length, m] of [[Math.PI / 2, 2, gold], [-Math.PI / 2, 2, blue], [2.06, 1.55, brass]] as const) {
    const hand = box(g, 0.15, length, 0.08, -Math.sin(angle) * length / 2, y + (Math.cos(angle) - 1) * length / 2, 1.24, m);
    hand.rotation.z = angle;
  }
  cyl(g, 0.31, 0.31, 0.3, 0, y - 0.15, 1.33, brass).rotation.x = Math.PI / 2;
  box(g, 6.3, 1.18, 0.43, 0, 0.58, 0.77, brass);
  const name = new THREE.Mesh(new THREE.PlaneGeometry(6.04, 1), sign([{ text: 'PLATFORM   0', size: 64 }], 6, 1, '#211d35'));
  name.position.set(0, 1.17, 1.01);
  g.add(name);

  g.add(porterCart());

  // Stars above the clock and far below both edges of the floating platform.
  const points = [], rng = new SeededRng(845);
  for (let i = 0; i < 1200; i++) {
    const z = rng.next() * 67 - 23;
    points.push((rng.next() - 0.5) * 86, rng.next() * 13 - (z < -3 ? 4 : 15), z);
  }
  const field = new THREE.BufferGeometry();
  field.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.add(new THREE.Points(field, new THREE.PointsMaterial({ size: 0.078, color: '#cee5ff' })));
  return g;
}

/** Beryl’s brass luggage trolley sits one square behind her on the glass. */
function porterCart() {
  const g = new THREE.Group();
  const iron = mat('#252037'), brass = mat('#dfa05e'), wood = mat('#83362d'), leather = mat('#18706d'), strap = mat('#efc494');
  for (const side of [-1, 1]) {
    for (const x of [-0.85, 0.85]) {
      cyl(g, 0.29, 0.29, 0.17, x, 0.21, 0.46 * side, iron).rotation.x = Math.PI / 2;
      cyl(g, 0.14, 0.14, 0.19, x, 0.2, 0.48 * side, brass).rotation.x = Math.PI / 2;
    }
    box(g, 0.09, 1.09, 0.09, -1.16, 0.5, 0.43 * side, brass);
    box(g, 0.12, 0.59, 1.11, side * 0.44, 0.57, 0, strap);
  }
  box(g, 0.14, 0.14, 1.05, -1.16, 1.56, 0, iron);
  box(g, 2.49, 0.16, 1.23, 0, 0.41, 0, brass);
  box(g, 1.92, 0.55, 1.06, 0, 0.57, 0, leather);
  box(g, 0.33, 0.21, 0.1, 0, 0.74, 0.53, brass);
  box(g, 1.22, 0.37, 0.89, 0.1, 1.16, 0, wood);
  box(g, 1.12, 0.29, 0.52, 0.1, 1.18, 0.47, brass);
  box(g, 0.28, 0.09, 0.12, 0.1, 1.29, 0.77, iron);
  g.position.set(1.4, 0, 10);
  g.name = 'porter-cart';
  g.visible = false;
  return batchSolids(g, [wood, leather, strap, iron, brass]);
}
