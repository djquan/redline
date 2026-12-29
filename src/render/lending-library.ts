import * as THREE from 'three';
import { batchSolids, box, cyl, mat } from './solids';

function books(cart: boolean, variant: number) {
  const g = new THREE.Group();
  const wood = mat(cart ? '#138f99' : '#703b39'), trim = mat(cart ? '#d1f7dc' : '#bb7146');
  const brass = mat('#ffc65e'), wheel = mat('#292535');
  const cloth = ['#be4055', '#f28a31', '#eeb956', '#5eaa81', '#2698aa', '#5e76b0', '#92527f'].map(c => mat(c));
  const base = cart ? 0.38 : 0, rows = cart ? 2 : 4, height = rows * 0.76 + 0.13;
  box(g, 3.84, height, 0.14, 0, base, -0.58, wood);
  for (const x of [-1.88, 1.88]) box(g, 0.13, height, 1.25, x, base, 0, trim);
  for (let row = 0; row <= rows; row++) {
    const y = base + row * 0.76;
    box(g, 3.88, 0.12, 1.26, 0, y, 0, trim);
    if (row === rows) break;
    for (let i = 0; i < 15; i++) {
      const n = (row * 11 + variant * 13 + i * 7) % 23;
      if (n === 4 || (cart && n < 6)) continue;
      const h = 0.39 + (n % 6) * 0.04, x = (i - 7) * 0.24;
      box(g, 0.22, h, 0.62, x, y + 0.12, 0.23, cloth[n % cloth.length]!);
      if (n % 3) box(g, 0.17, 0.04, 0.02, x, y + h, 0.55, brass);
    }
  }
  if (cart) for (const x of [-1.58, 1.58]) for (const z of [-0.48, 0.48]) {
    const tire = cyl(g, 0.24, 0.24, 0.12, x, 0, z, wheel);
    tire.rotation.x = Math.PI / 2;
    tire.position.y = 0.24;
  }
  return batchSolids(g, [wood, trim, brass, wheel, ...cloth]);
}

export const bookCase = (variant: number) => books(false, variant);
export const bookCart = () => books(true, 0);

export function cushion(color: string) {
  const seat = new THREE.Group(), trim = mat('#f6bf59'), wool = mat(color);
  seat.name = 'library-cushion';
  cyl(seat, 0.69, 0.83, 0.23, 0, 0.02, -0.7, wool);
  cyl(seat, 0.83, 0.83, 0.05, 0, 0.25, -0.7, trim);
  cyl(seat, 0.83, 0.65, 0.2, 0, 0.3, -0.7, wool);
  return seat;
}

/** Six little fish swim against the tide, one for each child. */
export function readingRug() {
  const g = new THREE.Group(), blue = mat('#1a5776'), teal = mat('#258484'), gold = mat('#f2aa47');
  const wool = mat('#ffe19d'), red = mat('#cf5037');
  box(g, 9.92, 0.027, 11.94, 0, 0, 0, blue);
  box(g, 9.48, 0.004, 11.48, 0, 0.027, 0, gold);
  box(g, 9.24, 0.004, 11.24, 0, 0.031, 0, teal);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 26; i++) box(g, 0.16, 0.02, 0.37, (i - 12.5) * 0.37, 0.006, 6.06 * side, wool);
    for (let i = 0; i < 9; i++) {
      const piece = box(g, 0.32, 0.008, 0.32, 4.14 * side, 0.035, (i - 4) * 1.22, i % 2 ? gold : wool);
      piece.rotation.y = Math.PI / 4;
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 2.48, z = side * 4.92, yarn = i === 1 ? gold : red;
      cyl(g, 0.46, 0.46, 0.005, x, 0.035, z, yarn).scale.x = 1.68;
      cyl(g, 0.43, 0.43, 0.005, x - side * 0.82, 0.035, z, yarn, 3).rotation.y = side * Math.PI / 2;
      cyl(g, 0.1, 0.1, 0.003, x + side * 0.39, 0.04, z, wool);
    }
  }
  return batchSolids(g, [blue, teal, gold, wool, red]);
}
