import { dinner } from './club';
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

export function pedestal(hourglass = 0) {
  const g = new THREE.Group(), stone = mat('#c9c5ba'), trim = mat('#ba8537');
  box(g, 1.5, 0.3, 1.5, 0, 0, 0, stone);
  box(g, 1.1, 1.3, 1.1, 0, 0.3, 0, stone);
  box(g, 1.46, 0.1, 1.46, 0, 1.6, 0, trim);
  const velvet = mat('#9e113d');
  box(g, 1.4, 0.22, 1.4, 0, 1.7, 0, velvet);
  if (hourglass) {
    const brass = mat('#e7ad48'), sand = mat('#ffdc81'), glass = mat('#8ebbd6');
    for (const y of [1.92, 3.36]) cyl(g, 0.55, 0.55, 0.11, 0, y, 0, brass, 12);
    for (const side of [-1, 1]) cyl(g, 0.05, 0.05, 1.33, 0.34 * side, 2.03, -0.34 * side, trim, 6);
    cyl(g, 0.055, 0.39, 0.67, 0, 2.03, 0, sand, 10);
    cyl(g, 0.39, 0.055, 0.66, 0, 2.70, 0, glass, 10);
    return batchSolids(g, [stone, trim, velvet, brass, sand, glass]);
  }
  const crown = littleCrown();
  crown.position.y = 1.92;
  g.add(crown);
  return batchSolids(g, [stone, trim, velvet]);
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
  return batchSolids(g, [oak, braid]);
}

/** Leave the middle of the banquet table free for the singer. */
export function banquet(service = 0) {
  const g = new THREE.Group(), oak = mat('#794232'), cloth = mat('#962d43');
  for (const x of [-0.67, 0.67]) for (const z of [-1.6, 1.6]) {
    box(g, 0.15, 1.04, 0.15, x, 0, z, oak);
  }
  box(g, 1.92, 0.16, 3.94, 0, 1.04, 0, cloth);
  const white = mat('#fff3d4'), beak = mat('#dc8933'), dark = mat('#352036'), gold = mat('#daa14a');
  for (const x of [-0.94, 0.94]) {
    box(g, 0.065, 0.52, 3.95, x, 0.65, 0, cloth);
    box(g, 0.09, 0.069, 3.96, x, 0.71, 0, gold);
    for (let i = -2; i <= 2; i++) box(g, 0.095, 0.16, 0.16, x, 0.91, i * 0.75, gold).rotation.x = Math.PI / 4;
  }
  if (service) return dinner(g, service, [oak, cloth, gold]);
  for (const z of [-1.55, 1.55]) {
    const bird = new THREE.Group();
    bird.position.z = z * 0.91;
    bird.rotation.y = z < 0 ? 0.18 : -0.18;
    g.add(bird);
    cyl(bird, 0.51, 0.46, 0.055, 0, 1.2, 0, gold, 12);
    cyl(bird, 0.41, 0.27, 0.28, 0, 1.24, 0, white, 8);
    cyl(bird, 0.11, 0.16, 0.61, -0.29, 1.36, 0, white, 7).rotation.z = 0.22;
    box(bird, 0.33, 0.22, 0.24, -0.43, 1.86, 0, white);
    box(bird, 0.2, 0.09, 0.14, -0.69, 1.88, 0, beak);
    for (const side of [-1, 1]) {
      box(bird, 0.056, 0.056, 0.025, -0.46, 1.974, side * 0.12, dark);
      for (let i = 0; i < 3; i++) {
        box(bird, 0.41, 0.15, 0.14, 0.1 + i * 0.16, 1.43 + i * 0.1, side * (0.32 - i * 0.07), white).rotation.z = 0.56;
      }
    }
  }
  return batchSolids(g, [oak, cloth, white, beak, dark, gold]);
}

/** The boy hasn't grown into the chair. Its back is the shape of the
 * three tallest points on the crown, repeated along the gallery. */
export function throne() {
  const g = new THREE.Group();
  g.name = 'royal-chair';
  const gold = mat('#daa14a'), oak = mat('#4b2531'), velvet = mat('#841939'), silk = mat('#be3542');
  box(g, 2, 0.2, 1.92, 0, 0, 0, oak);
  box(g, 1.9, 0.11, 1.89, 0, 0.2, 0, gold);
  box(g, 1.72, 0.4, 1.62, 0, 0.31, 0, oak);
  box(g, 1.58, 0.23, 1.5, 0, 0.71, 0, silk);
  box(g, 1.75, 2.06, 0.29, 0, 0.72, -0.72, oak);
  box(g, 1.5, 1.86, 0.21, 0, 0.85, -0.53, velvet);
  for (const side of [-1, 1]) {
    box(g, 0.16, 2.72, 0.25, side * 0.83, 0.29, -0.64, gold);
    box(g, 0.2, 0.59, 1.5, side * 0.81, 0.62, 0.06, oak);
    box(g, 0.28, 0.13, 1.54, side * 0.81, 1.21, 0.06, gold);
    cyl(g, 0.19, 0.13, 0.52, side * 0.81, 0.8, 0.72, gold, 8);
    for (let i = 0; i < 3; i++) {
      box(g, 0.078, 0.078, 0.08, side * 0.32, 1.32 + i * 0.44, -0.41, gold).rotation.z = Math.PI / 4;
    }
  }
  for (let i = -2; i <= 2; i++) {
    const h = Math.abs(i) === 1 ? 0.36 : i ? 0.73 : 0.97;
    cyl(g, 0.044, 0.31, h, i * 0.41, 2.7, -0.65, gold, 4);
    box(g, 0.13, 0.13, 0.16, i * 0.41, 2.67 + h, -0.65, silk).rotation.z = Math.PI / 4;
  }
  return batchSolids(g, [gold, oak, velvet, silk]);
}

export function court() {
  const g = new THREE.Group();
  const flame = glow('#ffb74c', 2);
  g.name = 'royal-gallery';
  const gold = mat('#dda94c'), oak = mat('#563035'), trim = mat('#9c5f41');
  const red = mat('#852341'), deep = mat('#591932'), white = mat('#f8ddaa');
  const palette = [gold, oak, trim, red, deep, white];
  // Heavy pleats frame the boy, the vacant throne and the plinth.
  for (let i = 0; i < 23; i++) {
    const h = 5.65 + 0.27 * Math.cos(i * 0.86);
    box(g, 0.41, h, 0.3, 18.7 + i * 0.38, 6.2 - h, i % 2 ? 0.22 : 0.32, i % 2 ? deep : red);
    box(g, 0.41, 0.1, 0.32, 18.7 + i * 0.38, 6.31 - h, i % 2 ? 0.22 : 0.32, gold);
  }
  box(g, 9.2, 0.14, 0.44, 22.84, 6.08, 0.23, gold);
  for (const x of [19.2, 22.9, 26.6]) {
    box(g, 0.12, 4.9, 0.1, x, 1.17, 0.5, gold);
    box(g, 0.82, 0.82, 0.11, x, 4, 0.53, gold).rotation.z = Math.PI / 4;
    box(g, 0.48, 0.48, 0.11, x, 4.17, 0.58, red).rotation.z = Math.PI / 4;
  }
  for (const x of [12, 30]) {
    box(g, 5.25, 0.31, 2.09, x, 3.29, 1, oak);
    box(g, 5.34, 0.1, 2.12, x, 3.54, 1, gold);
    box(g, 5.25, 0.12, 0.21, x, 4.18, 2, trim);
    for (let i = -3; i <= 3; i++) cyl(g, 0.07, 0.12, 0.59, x + 0.82 * i, 3.6, 2, gold, 7);
    for (const dx of [-1.13, 1.13]) {
      box(g, 0.27, 3.4, 0.36, x + dx, 0, 0.33, oak);
      box(g, 0.21, 1.98, 0.28, x + dx, 1.59, 1.07, trim).rotation.x = 0.82;
      box(g, 1.65, 2.8, 0.12, x + dx, 1.38, 2.12, red);
      box(g, 1.66, 0.1, 0.13, x + dx, 1.5, 2.13, gold);
      for (const side of [-1, 1]) {
        box(g, 0.08, 2.8, 0.08, x + dx + side * 0.72, 1.38, 2.2, gold);
        box(g, 0.49, 0.49, 0.06, x + dx + side * 0.18, 2.46, 2.21, white).rotation.z = Math.PI / 4;
      }
    }
  }
  for (const x of [7, 34, 39]) {
    for (let i = -1; i <= 1; i++) {
      const y = i === 0 ? 3.4 : 3.09;
      box(g, 0.08, 1.45, 0.09, x + i * 0.32, y - 1.4, 0.5, gold);
      cyl(g, 0.11, 0.11, 0.52, x + i * 0.32, y, 0.5, white, 8);
      cyl(g, 0.01, 0.095, 0.26, x + i * 0.32, y + 0.52, 0.5, flame, 6);
    }
    box(g, 0.84, 0.11, 0.65, x, 1.94, 0.25, gold);
  }
  return batchSolids(g, palette);
}

export function heraldTrumpet() {
  const horn = new THREE.Group();
  horn.name = 'herald-trumpet';
  const brass = mat('#ffbf44'), light = mat('#ffe59c'), bore = mat('#5c2620'), silk = mat('#9b223d');
  const pipe = (a: number, b: number, length: number, start: number, paint: THREE.MeshStandardMaterial) => {
    cyl(horn, a, b, length, 0, -length / 2, start + length / 2, paint, 10).rotation.x = Math.PI / 2;
  };
  pipe(0.078, 0.054, 1.04, 0, brass);
  pipe(0.38, 0.078, 0.48, 1.02, brass);
  pipe(0.4, 0.4, 0.068, 1.46, light);
  pipe(0.33, 0.33, 0.015, 1.528, bore);
  for (const z of [0.31, 0.83]) pipe(0.096, 0.096, 0.067, z, light);
  box(horn, 0.044, 0.68, 0.56, 0, -0.73, 0.6, silk);
  box(horn, 0.06, 0.067, 0.56, 0, -0.7, 0.6, light);
  box(horn, 0.06, 0.22, 0.22, 0, -0.45, 0.6, light).rotation.x = Math.PI / 4;
  horn.position.set(0, 0.14, 0.43);
  horn.rotation.x = -0.15;
  return batchSolids(horn, [brass, light, bore, silk]);
}

/** A courtier's tails on a goblin. The sleeves are conspicuously too long. */
export function borrowedCoat(body: THREE.Object3D) {
  const coat = new THREE.Group();
  coat.name = 'borrowed-coat';
  const satin = mat('#4e236a'), braid = mat('#f5b457'), lace = mat('#fff0c9'), ruby = mat('#d32848');
  const palette = [satin, braid, lace, ruby];
  cyl(coat, 0.45, 0.4, 0.51, 0, -0.28, 0, satin, 12);
  cyl(coat, 0.41, 0.51, 0.42, 0, -0.68, 0, satin, 12);
  cyl(coat, 0.51, 0.52, 0.048, 0, -0.7, 0, braid, 12);
  for (const side of [-1, 1]) {
    box(coat, 0.35, 0.72, 0.12, side * 0.23, -1, -0.44, satin).rotation.x = 0.22;
    box(coat, 0.1, 0.47, 0.07, side * 0.15, -0.26, 0.4, braid).rotation.z = -side * 0.53;
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    cyl(coat, 0.135, 0.09, 0.18, 0.41 * Math.cos(a), 0.14, 0.41 * Math.sin(a), lace, 6);
  }
  box(coat, 0.16, 0.16, 0.09, 0, 0.05, 0.52, ruby).rotation.z = Math.PI / 4;
  body.getObjectByName('chest')?.add(batchSolids(coat, palette));
  for (const side of ['l', 'r']) {
    const sleeve = new THREE.Group();
    cyl(sleeve, 0.18, 0.155, 0.3, 0, -0.01, 0, satin, 8);
    cyl(sleeve, 0.197, 0.188, 0.07, 0, 0.2, 0, braid, 8);
    cyl(sleeve, 0.21, 0.19, 0.083, 0, 0.274, 0, lace, 8);
    body.getObjectByName('lowerarm' + side)?.add(batchSolids(sleeve, palette));
  }
}
