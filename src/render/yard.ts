import * as THREE from 'three';
import { box, cyl, glow, mat, sign } from './solids';

export function mailCar() {
  const g = new THREE.Group(), enamel = mat('#9e242b', { roughness: 0.44 }), ivory = mat('#edca94');
  const iron = mat('#212935'), brass = mat('#d79845', { metalness: 0.3 }), window = glow('#ffd387', 1.45);
  box(g, 19.8, 0.39, 3.5, 0, 0.72, 0, iron);
  for (const x of [-8.3, -6.6, 6.6, 8.3]) {
    for (const side of [-1, 1]) {
      cyl(g, 0.54, 0.54, 0.28, x, 0.4, side * 1.46, iron).rotation.x = Math.PI / 2;
      cyl(g, 0.22, 0.22, 0.13, x, 0.48, side * 1.63, brass).rotation.x = Math.PI / 2;
    }
  }
  box(g, 19.45, 3.95, 3.65, 0, 1, 0, enamel);
  box(g, 19.49, 1.68, 3.68, 0, 2.87, 0, ivory);
  for (const y of [1.14, 2.54, 4.73]) box(g, 19.55, 0.09, 3.74, 0, y, 0, brass);
  box(g, 19.95, 0.3, 3.97, 0, 4.94, 0, iron);
  box(g, 18.45, 0.4, 2.45, 0, 5.24, 0, enamel);
  box(g, 18.88, 0.19, 2.78, 0, 5.64, 0, iron);
  for (const s of [-1, 1]) {
    for (let i = -6; i <= 6; i++) box(g, 1.04, 0.2, 0.05, 1.34 * i, 5.32, s * 1.23, window);
    for (const x of [-8.5, -6.7, -4.9, -3.1, 3.1, 4.9, 6.7, 8.5]) {
      box(g, 1.38, 1.36, 0.07, x, 3, s * 1.85, iron);
      box(g, 1.15, 1.1, 0.09, x, 3.13, s * 1.86, window);
      box(g, 1.24, 0.08, 0.12, x, 3.82, s * 1.86, iron);
    }
    box(g, 4.1, 3.81, 0.11, 0, 1.1, s * 1.88, iron);
    for (const x of [-1, 1]) {
      box(g, 1.87, 3.6, 0.09, x, 1.18, s * 1.94, enamel);
      box(g, 1.45, 1, 0.09, x, 3.13, s * 1.97, window);
      box(g, 0.09, 0.87, 0.13, x * 0.31, 1.81, s * 2, brass);
    }
    const lettering = sign([{ text: 'NIGHT MAIL', size: 72, color: '#ffde8b' }], 5.9, 1.08, '#911e29');
    const face = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.08), lettering);
    face.position.set(s * 5.9, 1.9, 1.84); g.add(face);
  }
  return g;
}

export function mailCart() {
  const g = new THREE.Group(), frame = mat('#214249'), wheel = mat('#23212b'), paint = mat('#dd9e41');
  box(g, 3.56, 0.2, 1.52, 0, 0.48, 0, frame);
  for (const z of [-0.78, 0.78]) {
    for (const x of [-1.18, 1.18]) cyl(g, 0.32, 0.32, 0.18, x, 0.23, z, wheel, 10).rotation.x = Math.PI / 2;
    for (const x of [-1.7, 1.7]) box(g, 0.12, 0.92, 0.12, x, 0.66, z, frame);
    for (const y of [0.73, 1.2]) box(g, 3.56, 0.23, 0.1, 0, y, z, paint);
  }
  const sack = mat('#d2b28b'), cord = mat('#853d2b');
  for (let i = -1; i <= 1; i++) {
    cyl(g, 0.51, 0.55, 0.74, i * 1.1, 0.67, 0, sack, 9);
    cyl(g, 0.16, 0.51, 0.36, i * 1.1, 1.41, 0, sack, 9);
    cyl(g, 0.19, 0.18, 0.1, i * 1.1, 1.77, 0, cord, 9);
    cyl(g, 0.32, 0.15, 0.21, i * 1.1, 1.87, 0, sack, 9);
  }
  return g;
}

export function mailClock() {
  const g = new THREE.Group(), iron = mat('#234143'), trim = mat('#cb8334'), face = glow('#ffe6a3', 1);
  cyl(g, 0.38, 0.68, 0.7, 0, 0, 0, iron);
  cyl(g, 0.15, 0.27, 4.2, 0, 0.7, 0, iron);
  for (const y of [0.7, 4.25]) cyl(g, 0.34, 0.34, 0.14, 0, y, 0, trim);
  cyl(g, 1.22, 1.22, 0.5, 0, 5.39, 0, iron, 24).rotation.x = Math.PI / 2;
  cyl(g, 1.12, 1.12, 0.07, 0, 5.605, 0.26, trim, 24).rotation.x = Math.PI / 2;
  cyl(g, 1, 1, 0.07, 0, 5.605, 0.33, face, 24).rotation.x = Math.PI / 2;
  const hand = (angle: number, from: number, to: number) => {
    const length = to - from, mid = (from + to) / 2;
    box(g, 0.08, length, 0.06, mid * Math.sin(angle), 5.64 + mid * Math.cos(angle) - length / 2, 0.4, iron).rotation.z = -angle;
  };
  for (let n = 0; n < 12; n++) hand(n * Math.PI / 6, 0.81, 0.95);
  hand(46 * Math.PI / 30, -0.1, 0.77);
  hand((8 + 46 / 60) * Math.PI / 6, -0.1, 0.53);
  return g;
}
