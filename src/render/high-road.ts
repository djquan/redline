import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

export function highRoad() {
  const g = new THREE.Group();
  g.name = 'high-road';
  const brick = mat('#743f3b'), dark = mat('#302c3c'), rim = mat('#a36a4c'), iron = mat('#2c3443');
  const glass = glow('#f4ac62', 0.63), white = mat('#d8d0b4'), red = mat('#b5402d');
  for (const x of [9, 35]) {
    box(g, 14, 22, 24, x, -22.04, 14, brick);
    box(g, 14.24, 0.48, 24.24, x, -0.51, 14, rim);
    for (const y of [-3.7, -7.6, -11.5, -15.4]) {
      box(g, 14.12, 0.17, 24.12, x, y - 0.16, 14, dark);
      for (let i = 0; i < 7; i++) {
        box(g, 0.12, 1.93, 1.58, x + 7, y, 4 + i * 3.31, i % 3 ? glass : dark);
        if (i < 5) box(g, 1.44, 1.93, 0.12, x - 5.62 + i * 2.8, y, 26, i % 2 ? glass : dark);
      }
    }
    for (const z of [2.07, 25.93]) {
      box(g, 14, 0.29, 0.24, x, -0.08, z, iron);
      for (let i = 0; i < 7; i++) box(g, 1, 0.07, 0.27, x - 6 + i * 2, 0.21, z, white);
    }
  }
  for (const z of [12, 19.91, 6.1, 9.89]) box(g, 12, 0.54, 0.2, 22, -0.57, z, iron);
  for (const z of [12.18, 19.82]) {
    for (const x of [16, 19, 22, 25, 28]) box(g, 0.1, 0.97, 0.1, x, 0, z, red);
    box(g, 12.2, 0.1, 0.1, 22, 0.9, z, white);
  }
  for (let i = 0; i < 7; i++) box(g, 0.26, 0.26, 8, 16 + 2 * i, -0.36, 16, iron);
  for (const [x, z, h] of [[4, -10, 6], [18, -11, 2], [30, -10, 9], [41, -7, 3], [-9, 5, 2], [-11, 19, 7], [52, 21, -6], [16, 39, -9]] as const) {
    box(g, 9, 27 + h, 10, x, -27, z, dark);
    box(g, 9.4, 0.4, 10.4, x, h, z, iron);
    box(g, 2.4, 1.18, 2.4, x - 1.8, h + 0.32, z, rim);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      if ((i + j + 1) % 3) box(g, 1.2, 1.94, 0.1, x - 3.05 + i * 2, h - j * 3.3 - 2.81, z + 5, glass);
      if ((2 * i + j) % 3) box(g, 0.1, 1.94, 1.2, x + 4.5, h - j * 3.3 - 2.81, z - 3.25 + i * 2.15, glass);
    }
  }
  box(g, 100, 0.14, 96, 22, -23.4, 14, iron);
  return batchSolids(g, [brick, dark, rim, iron, white, red]);
}

export function switchboard() {
  const g = new THREE.Group();
  const wood = mat('#6c3424'), brass = mat('#cb934e'), cloth = mat('#183836'), wire = mat('#30172b');
  const lamps = [glow('#ffad53', 0.86), glow('#f45a38', 1.18), mat('#4a3837')];
  box(g, 15.9, 4.34, 1.2, 0, 0, -0.23, wood);
  for (let i = 0; i < 5; i++) {
    const x = 3.13 * (i - 2);
    box(g, 2.97, 3.42, 0.16, x, 0.51, 0.43, cloth);
    box(g, 1.31, 0.23, 0.11, x, 3.45, 0.54, brass);
    for (let k = 0; k < 25; k++) {
      const dx = x - 1 + (k % 5) * 0.5, y = 1.3 + Math.floor(k / 5) * 0.46;
      cyl(g, 0.113, 0.12, 0.16, dx, y, 0.56, lamps[(k + i) % 4 === 0 ? 0 : k === 7 ? 1 : 2]!, 8).rotation.x = Math.PI / 2;
    }
    for (let j = 0; j < 3; j++) {
      const dx = x + j - 1, h = 1.36 + 0.46 * ((i + j) % 5);
      const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(dx, h, 0.62), new THREE.Vector3(dx + 0.17, h - 0.25, 1),
        new THREE.Vector3(dx + 0.2, 0.74, 0.96), new THREE.Vector3(dx + 0.5, 1.35, 0.62)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 12, 0.042, 5), j === 1 ? brass : wire));
    }
  }
  box(g, 16.3, 0.21, 1.65, 0, 4.33, -0.18, brass);
  box(g, 6, 1, 0.28, 0, 4.49, 0, sign([{ text: 'LONG DISTANCE', size: 53 }], 6, 1, '#2d2331'));
  return batchSolids(g, [wood, brass, cloth, wire, lamps[2]!]);
}
