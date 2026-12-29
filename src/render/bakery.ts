import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

export function breadOven() {
  const g = new THREE.Group();
  g.name = 'bread-oven';
  const cream = mat('#f1c497'), clay = mat('#b65230'), red = mat('#843839'), iron = mat('#38232a');
  const hot = glow('#ff8534', 1.3), yellow = glow('#ffcc54', 1.5), copper = mat('#dc9349');
  box(g, 5.68, 2.99, 2.88, 0, 0, -0.38, red);
  box(g, 5.87, 0.21, 3.05, 0, 3.01, -0.38, cream);
  box(g, 1.1, 2.1, 1.22, 0, 3.19, -0.46, clay);
  for (const x of [-2.26, 2.26]) for (let i = 0; i < 6; i++) {
    box(g, i % 2 ? 1.02 : 0.89, 0.45, 0.22, x, i * 0.5, 1.1, clay);
  }
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.27;
    box(g, 0.52, 0.51, 0.55, 1.8 * Math.sin(a), 1.04 + 1.32 * Math.cos(a), 1.18, i === 0 ? cream : clay).rotation.z = -a;
  }
  box(g, 3.05, 1.24, 0.12, 0, 1.01, 1.079, iron);
  box(g, 5.92, 0.2, 0.89, 0, 0.89, 1.38, iron);
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.264;
    cyl(g, 0.016, 0.185, 0.49 + (i * i % 3) * 0.33, x, 1.08, 1.31, hot, 6).rotation.z = 0.1 + i * 0.04;
    cyl(g, 0.01, 0.128, 0.24 + ((i + 3) % 4) * 0.078, x, 1.09, 1.44, yellow, 6);
  }
  for (let y = 0; y < 3; y++) for (let x = -5; x <= 5; x++) {
    cyl(g, 0.149, 0.154, 0.8, x * 0.32 + (y % 2) * 0.15, 0.14 + 0.29 * y, 1.19, (x + y) % 3 ? copper : iron, 7).rotation.x = Math.PI / 2;
  }
  return batchSolids(g, [cream, clay, red, iron, copper]);
}

export function bakeBench() {
  const g = new THREE.Group();
  const wood = mat('#81452b'), top = mat('#d68c4f'), salt = mat('#fff2cc'), jam = mat('#af244b'), bowl = mat('#337982');
  box(g, 5.87, 0.22, 1.87, 0, 1.22, 0, top);
  for (const x of [-2.6, 2.6]) for (const z of [-0.72, 0.72]) box(g, 0.21, 1.3, 0.21, x, 0, z, wood);
  box(g, 5.4, 0.12, 1.62, 0, 0.35, 0, wood);
  for (const x of [-2, -1.2, -0.4, 0.4, 1.2, 2]) {
    cyl(g, 0.29, 0.29, 0.49, x, 0.47, 0, x < 0 ? jam : bowl);
    cyl(g, 0.3, 0.24, 0.09, x, 0.96, 0, salt);
  }
  const hinges = new THREE.Group();
  hinges.name = 'bakery-door';
  hinges.visible = false;
  g.add(hinges);
  const latch = mat('#edb84d'), lock = mat('#341e20');
  for (const x of [-2.38, 2.38]) {
    box(hinges, 0.53, 0.026, 0.34, x, 1.445, -0.75, latch);
    cyl(hinges, 0.064, 0.064, 0.55, x, 1.46, -0.94, latch).rotation.z = Math.PI / 2;
  }
  cyl(hinges, 0.23, 0.23, 0.021, -1.15, 1.45, 0.55, latch);
  cyl(hinges, 0.074, 0.074, 0.022, -1.15, 1.47, 0.48, lock);
  box(hinges, 0.081, 0.022, 0.17, -1.15, 1.47, 0.59, lock);
  cyl(g, 0.95, 0.83, 0.07, 0.05, 1.44, 0, salt).scale.z = 0.7;
  cyl(g, 0.16, 0.16, 1.25, -0.16, 1.68, 0.1, top).rotation.z = Math.PI / 2;
  cyl(g, 0.07, 0.07, 2, -0.16, 1.68, 0.1, wood).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    cyl(g, 0.62, 0.35, 0.52, s * 1.95, 1.44, 0, bowl);
    cyl(g, 0.54, 0.45, 0.1, s * 1.95, 1.91, 0, s < 0 ? salt : jam);
  }
  return batchSolids(g, [wood, top, salt, jam, bowl]);
}

/** The back tray is the one in the window. Keep each baker’s extra outside the static batch. */
export function bakeWindow() {
  const g = new THREE.Group();
  const oak = mat('#683c32'), crust = mat('#e99641'), flour = mat('#fff4c6'), butter = mat('#ffd880'), bronze = mat('#b87442');
  const tin = mat('#45405b'), blue = mat('#2c5870'), berry = mat('#a52643');
  const glass = mat('#78e1e5', { transparent: true, opacity: 0.27, depthWrite: false });
  box(g, 7.69, 0.96, 5.47, 0, 0, 0, oak);
  box(g, 7.84, 0.14, 5.65, 0, 0.96, 0, bronze);
  box(g, 7.52, 3.24, 0.044, 0, 1.1, 0, glass).castShadow = false;
  for (const x of [-3.73, 3.73]) box(g, 0.19, 3.36, 0.21, x, 1.08, 0, blue);
  box(g, 7.83, 0.18, 0.24, 0, 4.32, 0, blue);
  box(g, 4.14, 0.73, 0.17, 0, 4.1, 0.18, sign([{ text: 'BELL STREET', size: 66 }], 4.14, 0.73, '#205361'));
  for (let i = -5; i <= 5; i++) box(g, 0.699, 0.45, 0.12, i * 0.7, 0.56, 2.76, i % 2 ? flour : berry);
  for (const side of [-1, 1]) {
    box(g, 6.86, 0.08, 2.28, 0, 1.1, 1.39 * side, side < 0 ? blue : tin);
    for (let i = 0; i < 13; i++) {
      const bun = new THREE.Group();
      g.add(bun);
      bun.position.set(i === 12 ? 2.76 : (i % 6) * 0.94 - 2.82, 1.18, (i === 12 ? 1.39 : i < 6 ? 0.87 : 1.91) * side);
      cyl(bun, 0.42, 0.35, 0.21, 0, 0, 0, crust, 10);
      cyl(bun, 0.31, 0.42, 0.14, 0, 0.21, 0, butter, 10);
      for (const x of [-0.13, 0.13]) box(bun, 0.063, 0.02, 0.41, x, 0.35, 0, flour).rotation.y = 0.36 * side;
      if (i === 12) {
        bun.name = side > 0 ? 'extra-roll' : 'mirror-roll';
        cyl(bun, 0.11, 0.15, 0.077, 0, 0.363, 0, berry, 8);
      }
    }
  }
  return batchSolids(g, [oak, crust, flour, butter, bronze, tin, blue, berry]);
}
