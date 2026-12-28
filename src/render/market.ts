import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** Three stalls are open. The others have folded their signs down to make beds. */
export function produce(variant: number) {
  const g = new THREE.Group();
  const stripe = mat(variant === 2 ? '#166856' : variant === 3 ? '#d98022' : '#ca3935');
  const white = mat('#fff0cc'), iron = mat('#393b41'), wood = mat('#924b2d'), pine = mat('#d4955b');
  const colors = [mat('#ce3827'), mat('#9abc45'), mat('#efb52b'), mat('#805889')];
  box(g, 5.66, 1.05, 1.62, 0, 0, 0, wood);
  box(g, 5.82, 0.14, 1.8, 0, 1.05, 0, pine);
  for (const x of [-2.76, 2.76]) {
    cyl(g, 0.075, 0.075, 3.66, x, 0, -0.72, iron);
    box(g, 0.085, 0.09, 2.22, x, 3.17, 0.17, iron).rotation.x = 0.28;
  }
  for (let i = 0; i < 10; i++) {
    const shade = i % 2 ? stripe : white, x = (i - 4.5) * 0.59;
    box(g, 0.591, 0.1, 2.5, x, 3.31, 0.18, shade).rotation.x = 0.28;
    box(g, 0.59, 0.33, 0.075, x, 2.67, 1.37, shade);
    cyl(g, 0.29, 0.29, 0.078, x, 2.64, 1.37, shade, 8).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.36, fruit = colors[(i + variant) % colors.length]!;
    box(g, 1.26, 0.24, 1.42, x, 1.19, 0, wood);
    box(g, 1.28, 0.11, 0.11, x, 1.38, 0.72, pine);
    for (let j = 0; j < 9; j++) {
      const apple = cyl(g, 0.15, 0.22, 0.22, x + (j % 3 - 1) * 0.38, 1.41, (Math.floor(j / 3) - 1) * 0.4, fruit, 7);
      apple.rotation.z = 0.26 * Math.sin(j * i);
    }
    box(g, 0.47, 0.24, 0.04, x + 0.24, 1.15, 0.81, white).rotation.z = 0.09 * (i - 2);
  }
  return batchSolids(g, [white, iron, wood, pine, stripe, ...colors]);
}

export function marketSign() {
  const g = new THREE.Group();
  const roof = mat('#284244'), brick = mat('#96503e'), trim = mat('#c49371'), glass = glow('#ffbd70', 0.65);
  box(g, 19.96, 5.02, 1.7, 0, 0, 0, brick);
  box(g, 20.2, 0.28, 2.04, 0, 5.02, 0, roof);
  for (let i = -4; i < 5; i++) {
    const x = i * 2.15;
    box(g, 1.79, 3.36, 0.11, x, 0.28, 0.88, roof);
    for (const u of [-0.39, 0.39]) for (const y of [1.6, 2.62]) box(g, 0.62, 0.83, 0.12, x + u, y, 0.95, glass);
    box(g, 1.88, 0.18, 0.23, x, 3.64, 0.94, trim);
  }
  for (const x of [-9, -3, 3, 9]) {
    box(g, 0.29, 2.66, 0.32, x, 5.15, -0.55, roof);
    box(g, 0.32, 2.65, 0.33, x, 5.16, -1.6, roof).rotation.x = 0.84;
  }
  box(g, 19.2, 2.93, 0.36, 0, 5.34, -0.38, roof);
  box(g, 18.98, 2.71, 0.2, 0, 5.45, -0.14,
    sign([{ text: 'U N I O N   M A R K E T', size: 49, color: '#fff1d1', weight: 900 }], 19, 2.71, '#aa2826'));
  return batchSolids(g, [roof, brick, trim]);
}
