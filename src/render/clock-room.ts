import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

function roundWindow(g: THREE.Group) {
  const dark = mat('#1c3044'), wood = mat('#804029'), brass = mat('#ffb759'), ivory = mat('#ffecb5');
  const sky = glow('#3558a7', 0.66), moon = glow('#fff3ac', 1.2);
  function disc(radius: number, depth: number, z: number, material: THREE.Material) {
    const coin = cyl(g, radius, radius, depth, 13, 4.61 - depth / 2, z, material, 64);
    coin.rotation.x = Math.PI / 2;
    return coin;
  }
  disc(3.69, 0.32, 0.13, wood);
  disc(3.56, 0.25, 0.27, brass);
  disc(3.46, 0.17, 0.34, dark);
  disc(3.08, 0.06, 0.43, sky);
  const light = disc(0.53, 0.05, 0.49, moon);
  light.position.x -= 1.14;
  light.position.y += 1.57;
  for (let j = 0; j < 60; j++) {
    const t = j * Math.PI / 30, hour = j % 5 === 0;
    const tick = box(g, hour ? 0.125 : 0.04, hour ? 0.28 : 0.1, 0.05, 13 + Math.sin(t) * 3.27, 0, 0.455, hour ? ivory : brass);
    tick.position.y = 4.61 + Math.cos(t) * 3.27;
    tick.rotation.z = -t;
  }
  for (let i = 0; i < 14; i++) {
    const x = -2.49 + i * 0.38;
    const top = Math.min(5.49 - Math.abs(x) * 0.45, 3.98 + ((i * 3) % 7) * 0.25);
    const bottom = 4.61 - Math.sqrt(3.05 ** 2 - (Math.abs(x) + 0.19) ** 2);
    box(g, 0.39, top - bottom, 0.065, 13 + x, bottom, 0.53, dark);
    for (let k = 0; k < 4; k++) {
      if (top - k * 0.33 < bottom + 0.32 || (i + k) % 4 === 0) continue;
      box(g, 0.14, 0.13, 0.045, 13 + x, top - 0.33 * k - 0.24, 0.6, moon);
    }
  }
  for (const x of [-1.9, -0.61, 0.61, 1.9]) {
    const h = Math.sqrt(3.12 ** 2 - x * x);
    box(g, 0.086, h * 2, 0.1, 13 + x, 4.61 - h, 0.68, wood);
  }
  box(g, 6.22, 0.094, 0.12, 13, 4.49, 0.685, wood);
  box(g, 7.65, 0.2, 1.03, 13, 1.47, 0.45, ivory);
}

/** The clock came down years ago. The old counterweights still hang in the room. */
export function clockRoom() {
  const g = new THREE.Group();
  const cream = mat('#ffdda0'), paint = mat('#4c9289'), red = mat('#ce5431'), ink = mat('#2e283b');
  const pine = mat('#965239'), oak = mat('#542f32'), plum = mat('#923b57'), leaf = mat('#5fa35d');
  const brass = mat('#efa947'), light = glow('#ffe497', 0.92), blue = mat('#1d4c6d');
  for (const [length, side] of [[26, false], [20, true]] as const) {
    const wall = new THREE.Group();
    if (side) { wall.rotation.y = Math.PI / 2; wall.position.z = length; }
    g.add(wall);
    box(wall, length, 8.65, 0.27, length / 2, 0, -0.15, side ? paint : blue);
    for (const y of [0, 2.28, 8.31]) box(wall, length, 0.22, 0.39, length / 2, y, 0, y === 2.28 ? pine : oak);
    for (let i = 0; i < length; i++) box(wall, 0.969, 2.07, 0.12, i + 0.5, 0.22, 0.075, pine);
    for (const x of [0.25, 7, length - 7, length - 0.25]) {
      box(wall, 0.4, 8.71, 0.54, x, 0, 0.075, oak);
      for (const y of [1.76, 6.39]) box(wall, 0.5, 0.26, 0.62, x, y, 0.095, ink);
    }
    for (let i = 0; i < 9; i++) {
      const x = length / 2 + (i - 4) * (length - 1) / 8;
      const y = (side ? 6.8 : 8.32) + 0.03 * (i - 4) ** 2;
      const cord = box(wall, (length - 1) / 8, 0.044, 0.043, x, y, 0.71, ink);
      cord.rotation.z = 0.024 * (i - 4);
      cyl(wall, 0.08, 0.077, 0.22, x, y - 0.2, 0.71, ink, 6);
      cyl(wall, 0.16, 0.102, 0.24, x, y - 0.44, 0.71, light, 7);
    }
  }
  roundWindow(g);
  for (const [x, y] of [[8.31, 3.1], [8.99, 4.24], [17.86, 2.81]] as const) {
    cyl(g, 0.046, 0.046, 7.95 - y, x, y, 0.62, ink, 6);
    cyl(g, 0.2, 0.25, 1.38, x, y, 0.62, brass, 8);
    for (const dy of [0.1, 1.15]) cyl(g, 0.29, 0.29, 0.1, x, y + dy, 0.62, red, 8);
  }
  box(g, 0.52, 5.62, 3.62, 0.19, 0, 10, oak);
  box(g, 0.19, 5.27, 3.13, 0.41, 0, 10, red);
  box(g, 0.24, 0.19, 0.19, 0.61, 1.97, 8.89, brass);
  for (const z of [9.36, 10.66]) box(g, 0.1, 1.64, 1.12, 0.52, 3.17, z, light);
  for (let i = 0; i < 5; i++) {
    const y = 4.01 + i % 2 * 0.53;
    const frame = new THREE.Group();
    g.add(frame);
    frame.position.set(0.23, y, 1.3 + i * 1.11);
    frame.rotation.x = 0.06 * (i - 2);
    box(frame, 0.12, 1.31, 1, 0, 0, 0, cream);
    box(frame, 0.07, 0.93, 0.82, 0.08, 0.27, 0, [red, blue, plum, leaf, brass][i]!);
  }
  for (const x of [10.12, 16.17]) {
    cyl(g, 0.39, 0.28, 0.54, x, 1.67, 0.63, red);
    for (let i = -2; i <= 2; i++) box(g, 0.17, 0.72 + i * 0.05, 0.22, x + i * 0.16, 2.17, 0.63, leaf).rotation.z = -i * 0.36;
  }
  // A runner hand-pieced from old station flags.
  box(g, 10, 0.028, 4.15, 10.52, 0.031, 8.71, plum);
  box(g, 9.72, 0.018, 3.85, 10.52, 0.06, 8.71, brass);
  box(g, 9.54, 0.018, 3.69, 10.52, 0.079, 8.71, red);
  for (let i = 0; i < 5; i++) {
    const x = 6.84 + i * 1.84;
    box(g, 1.22, 0.012, 1.22, x, 0.099, 8.71, i % 2 ? plum : blue).rotation.y = Math.PI / 4;
    box(g, 0.62, 0.012, 0.62, x, 0.115, 8.71, cream).rotation.y = Math.PI / 4;
    for (const dz of [-1.44, 1.44]) box(g, 1.27, 0.02, 0.13, x, 0.099, 8.71 + dz, brass);
  }
  for (let i = 0; i < 15; i++) for (const x of [5.41, 15.63]) box(g, 0.34, 0.021, 0.088, x, 0.045, 6.84 + i * 0.27, cream);
  for (const x of [11.67, 14.32]) box(g, 0.16, 0.52, 0.92, x, 1.22, 0.86, oak);
  const shelf = new THREE.Group();
  box(shelf, 3.24, 0.16, 1.37, 13, 1.71, 1.12, pine);
  g.add(shelf);
  const lantern = new THREE.Group(), directory = new THREE.Group(), quilt = new THREE.Group();
  lantern.name = 'loft-lantern'; directory.name = 'loft-directory'; quilt.name = 'loft-quilt';
  for (const item of [lantern, directory, quilt]) {
    item.position.set(13, 1.87, 1.19);
    item.visible = false;
    g.add(item);
  }
  // The old hands left a spindle in the middle of the clock face.
  lantern.position.y = 3.47;
  cyl(lantern, 0.043, 0.043, 1.44, 0, 1.99, 0, oak, 8);
  const pull = new THREE.Group();
  pull.name = 'bell-pull';
  pull.position.set(11.37, 3.58, 0.86);
  cyl(pull, 0.034, 0.034, 3.62, 0, -1.72, 0, brass, 8);
  cyl(pull, 0.149, 0.149, 0.15, 0, 1.77, 0, oak, 10).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    box(pull, 0.18, 1.27 - t * 0.38, 0.095, -t * 0.92, -0.58 + t * 0.28, 0.087 + Math.cos(t * 9) * 0.036, cream).rotation.z = -0.09;
  }
  box(pull, 1.02, 0.057, 0.079, -0.46, -0.37, 0.186, blue).rotation.z = -0.28;
  g.add(batchSolids(pull, [brass, oak, cream, blue]));
  cyl(lantern, 0.48, 0.44, 1.32, 0, 0.23, 0, light, 8);
  cyl(lantern, 0.52, 0.68, 0.24, 0, 0, 0, red, 8);
  cyl(lantern, 0.27, 0.74, 0.53, 0, 1.51, 0, red, 8);
  for (const x of [-0.43, 0.43]) box(lantern, 0.1, 1.34, 0.1, x, 0.2, 0.19, brass);
  box(directory, 2.54, 1.43, 0.61, 0, 0, 0, brass);
  box(directory, 2.4, 1.13, 0.27, 0, 0.21, 0.23, sign([{ text: '   ROOMS', size: 98 }, { text: '   & WORK', size: 86 }], 2, 1, '#2b5361'));
  for (let j = 0; j < 3; j++) {
    box(quilt, 2.62, 0.31, 1.19, 0, 0.32 * j, 0, j === 1 ? cream : plum);
    for (let i = -2; i <= 2; i++) box(quilt, 0.28, 0.315, 1.21, i * 0.48, j * 0.32, 0, (i + j) % 2 ? red : brass);
  }
  return batchSolids(g, [cream, paint, red, ink, pine, oak, plum, leaf, brass, blue]);
}

export function bedsidePhone() {
  const g = new THREE.Group();
  const oak = mat('#542f32'), pine = mat('#965239'), cream = mat('#ffdda0'), red = mat('#ce5431'), ink = mat('#2e283b');
  // A bedside phone left by the last tenant.
  box(g, 1.69, 1.33, 1.4, 0, 0, 0, oak);
  box(g, 1.83, 0.13, 1.54, 0, 1.33, 0, pine);
  box(g, 1.1, 0.39, 0.87, 0, 1.46, 0, red);
  cyl(g, 0.29, 0.29, 0.06, 0, 1.86, 0.13, cream);
  box(g, 1.43, 0.2, 0.28, 0, 2, -0.29, ink);
  for (const x of [-0.59, 0.59]) cyl(g, 0.16, 0.21, 0.34, x, 1.84, -0.29, ink);
  return batchSolids(g, [oak, pine, cream, red, ink]);
}
