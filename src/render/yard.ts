import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

export function mailCar() {
  const g = new THREE.Group(), enamel = mat('#9e242b', { roughness: 0.44 }), ivory = mat('#edca94');
  const iron = mat('#212935'), brass = mat('#d79845', { metalness: 0.3 }), window = glow('#ffd387', 1.45);
  const slate = mat('#434854'), black = mat('#121625'), trim = mat('#e7b960');
  const tail = glow('#f93937', 1.8);
  box(g, 19.8, 0.39, 3.5, 0, 0.72, 0, iron);
  for (const x of [-7.45, 7.45]) {
    box(g, 3.44, 0.21, 3.05, x, 0.54, 0, black);
    box(g, 2.58, 0.13, 0.15, x, 0.41, 1.71, slate);
  }
  box(g, 6.4, 0.44, 2.64, 0, 0.32, 0, slate);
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
  // Clerestory vents and turned caps on the long roof.
  for (let i = -6; i <= 6; i++) {
    const x = 1.4 * i;
    box(g, 0.078, 0.05, 2.77, x, 5.83, 0, slate);
    if (i % 2) {
      cyl(g, 0.31, 0.39, 0.29, x, 5.83, 0, slate);
      cyl(g, 0.4, 0.43, 0.08, x, 6.12, 0, brass);
      cyl(g, 0.28, 0.42, 0.13, x, 6.2, 0, iron);
    }
  }
  // The end vestibule, two marker lamps and a coupling above the rails.
  box(g, 0.22, 3.54, 1.81, 9.78, 1.03, 0, black);
  box(g, 0.09, 3.23, 1.47, 9.89, 1.14, 0, enamel);
  box(g, 0.08, 1.09, 1.02, 9.96, 2.92, 0, window);
  box(g, 0.075, 0.65, 0.09, 9.96, 1.94, 0.49, trim);
  box(g, 0.78, 0.27, 0.37, 10.19, 0.62, 0, iron);
  box(g, 0.29, 0.42, 0.72, 10.56, 0.55, 0, slate);
  for (const s of [-1, 1]) {
    const z = 1.36 * s;
    for (const [x, radius, m] of [[9.8, 0.24, iron], [9.9, 0.2, brass], [9.99, 0.163, tail]] as const) {
      cyl(g, radius, radius, 0.13, x, 3.71, z, m, 12).rotation.z = Math.PI / 2;
    }
    box(g, 0.082, 1.38, 0.094, 9.88, 1.32, z, brass);
    for (const y of [1.4, 2.65]) box(g, 0.22, 0.11, 0.12, 9.81, y, z, trim);
    for (let i = -6; i <= 6; i++) box(g, 1.04, 0.2, 0.05, 1.34 * i, 5.32, s * 1.23, window);
    for (const x of [-8.5, -6.7, -4.9, -3.1, 3.1, 4.9, 6.7, 8.5]) {
      box(g, 1.38, 1.36, 0.07, x, 3, s * 1.85, iron);
      box(g, 1.15, 1.1, 0.09, x, 3.13, s * 1.86, window);
      box(g, 1.24, 0.08, 0.12, x, 3.82, s * 1.86, iron);
      if (s === 1) {
        box(g, 1.56, 0.1, 0.19, x, 2.94, 1.89, brass);
        box(g, 0.06, 0.98, 0.12, x, 3.16, 1.92, iron);
        // Sorted bundles are stacked to different heights inside the lit windows.
        const high = Math.abs(x) > 6 ? 0.29 : 0.46;
        box(g, 0.45, high, 0.08, x - 0.29, 3.12, 1.92, slate);
        box(g, 0.41, high * 0.55, 0.08, x + 0.29, 3.12, 1.92, iron);
      }
    }
    box(g, 4.1, 3.81, 0.11, 0, 1.1, s * 1.88, iron);
    for (const x of [-1, 1]) {
      box(g, 1.87, 3.6, 0.09, x, 1.18, s * 1.94, enamel);
      box(g, 1.45, 1, 0.09, x, 3.13, s * 1.97, window);
      box(g, 0.09, 0.57, 0.13, x * 0.31, 1.68, s * 2, brass);
    }
    const lettering = sign([{ text: 'NIGHT MAIL', size: 72, color: '#ffde8b' }], 5.9, 1.08, '#911e29');
    const face = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.08), lettering);
    face.position.set(s * 5.9, 1.9, 1.84); g.add(face);
  }
  for (const x of [-9.45, -2.26, 2.26, 9.45]) {
    box(g, 0.105, 3.34, 0.11, x, 1.18, 1.87, brass);
    for (const y of [1.45, 2.25, 3.02, 4.26]) box(g, 0.16, 0.13, 0.065, x, y, 1.96, trim);
  }
  for (const x of [-1, 1]) {
    box(g, 1.53, 0.35, 0.1, x, 1.24, 2.02, iron);
    for (let i = -2; i <= 2; i++) box(g, 0.11, 0.29, 0.04, x + i * 0.25, 1.27, 2.09, slate);
  }
  // The mail slot has a deep lip to catch a rejected letter.
  box(g, 1.69, 0.55, 0.13, -1, 2.39, 2.07, brass);
  box(g, 1.5, 0.27, 0.09, -1, 2.53, 2.14, black);
  box(g, 1.64, 0.09, 0.29, -1, 2.49, 2.21, trim);
  box(g, 1.66, 0.09, 0.25, -1, 2.81, 2.18, trim);
  return batchSolids(g, [iron, ivory, enamel, brass, slate, black, trim]);
}

export function mailCart(variant: number) {
  const g = new THREE.Group(), frame = mat('#214249'), wheel = mat('#23212b'), paint = mat('#dd9e41');
  box(g, 3.56, 0.2, 1.52, 0, 0.48, 0, frame);
  for (const z of [-0.78, 0.78]) {
    for (const x of [-1.18, 1.18]) cyl(g, 0.32, 0.32, 0.18, x, 0.23, z, wheel, 10).rotation.x = Math.PI / 2;
    for (const x of [-1.7, 1.7]) box(g, 0.12, 0.92, 0.12, x, 0.66, z, frame);
    for (const y of [0.73, 1.2]) box(g, 3.56, 0.23, 0.1, 0, y, z, paint);
  }
  const sack = mat('#d2b28b'), cord = mat('#852f2b'), leather = mat('#85492f'), paper = mat('#ffdf9e');
  const desk = variant === 7;
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.1, high = 0.68 + 0.12 * Math.sin(variant + i * 1.7);
    if (desk || (!i && variant % 2)) {
      const y = desk ? 0.46 : 0.86;
      box(g, 1.02, y, 1.27, x, 0.68, 0, leather);
      box(g, 0.095, y + 0.02, 1.31, x + 0.18, 0.68, 0, paper);
      box(g, 1.06, y + 0.025, 0.091, x, 0.68, -0.19, paper);
      continue;
    }
    cyl(g, 0.51, 0.55, high, x, 0.67, 0, sack, 9);
    cyl(g, 0.52, 0.53, 0.13, x, 0.72 + high * 0.48, 0, cord, 9);
    cyl(g, 0.16, 0.51, 0.36, x, 0.67 + high, 0, sack, 9);
    cyl(g, 0.19, 0.18, 0.1, x, 1.03 + high, 0, cord, 9);
    cyl(g, 0.32, 0.15, 0.21, x, 1.13 + high, 0, sack, 9);
    box(g, 0.28, 0.4, 0.045, x + 0.11, 0.72 + high, 0.4, paper).rotation.x = -0.73;
  }
  if (desk) box(g, 3.55, 0.14, 1.72, 0, 1.44, 0, leather);
  for (const x of [-1.18, 1.18]) cyl(g, 0.135, 0.135, 0.09, x, 0.27, 0.91, paint, 10).rotation.x = Math.PI / 2;
  for (const z of [-0.6, 0.6]) box(g, 0.6, 0.09, 0.085, 1.97, 0.7, z, frame);
  box(g, 0.1, 0.09, 1.28, 2.22, 0.7, 0, leather);
  return batchSolids(g, [frame, wheel, paint, sack, cord, leather, paper]);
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
  return batchSolids(g, [iron, trim]);
}
