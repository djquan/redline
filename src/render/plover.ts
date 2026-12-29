import * as THREE from 'three';
import { marks } from './height-marks';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** Small enough to go through the flap. White toes and a clipped left ear. */
export function anchovy() { return houseCat('anchovy', '#3a3241'); }

export function houseCat(name: string, color: string) {
  const cat = new THREE.Group();
  cat.name = name;
  const fur = mat(color), socks = mat('#fcf0d9'), eyes = glow('#cfea88', 0.6);
  box(cat, 0.52, 0.63, 0.52, 0, 0.06, 0, fur);
  box(cat, 0.59, 0.45, 0.54, 0, 0.57, 0.08, fur);
  for (const dx of [-1, 1]) {
    box(cat, 0.16, 0.12, 0.26, dx * 0.15, 0, 0.24, socks);
    box(cat, 0.08, 0.09, 0.024, dx * 0.135, 0.78, 0.35, eyes);
    const clipped = name === 'anchovy' && dx === 1;
    cyl(cat, clipped ? 0.07 : 0, 0.16, clipped ? 0.17 : 0.24, dx * 0.19, 0.97, 0.06, fur, 4);
  }
  box(cat, 0.15, 0.15, 0.065, 0, 0.59, 0.35, socks);
  box(cat, 0.097, 0.069, 0.048, 0, 0.69, 0.391, mat('#ff8c88'));
  box(cat, 0.17, 0.26, 0.095, 0, 0.35, 0.24, socks);
  if (name === 'anchovy') box(cat, 0.66, 0.13, 0.13, -0.48, 0.04, -0.1, fur).rotation.y = 0.2;
  return batchSolids(cat, [fur, socks]);
}

export function doorstep(g: THREE.Group) {
  const ivory = mat('#ffeccc'), trim = mat('#265a9e'), iron = mat('#232937');
  box(g, 0.78, 0.71, 0.06, 2.62, 0.45, 3.065, ivory);
  box(g, 0.65, 0.61, 0.05, 2.62, 0.45, 3.11, iron);
  box(g, 0.65, 0.06, 0.46, 2.62, 0.98, 3.29, trim).rotation.x = 0.3;
  box(g, 0.58, 0.6, 0.11, 1.29, 1.78, 2.89, sign([{ text: ' 6', size: 380 }], 1, 1, '#173551'));
  const cat = anchovy();
  cat.position.set(2.03, 0.46, 3.29);
  cat.rotation.y = -0.39;
  g.add(cat);
  for (let i = 0; i < 5; i++) {
    const flag = box(g, 0.49, 0.45, 0.035, -3.05 + 0.74 * i, 2.83 + 0.061 * (i - 2) ** 2, 3.2, i % 2 ? ivory : trim);
    flag.rotation.z = 0.13 * (i - 2);
  }
}

/** Ada's kitchen seen from the missing fourth wall. */
export function breakfast() {
  const g = new THREE.Group();
  const enamel = mat('#7abbb4'), cream = mat('#fbe3b1'), tile = mat('#dca76d'), edge = mat('#3c4a58');
  const brass = mat('#df964a'), jam = mat('#bd3b30'), bread = mat('#9a4e29'), iron = mat('#2c2632');
  const china = mat('#fffaf2'), glass = glow('#ffbf77', 0.65);
  box(g, 9.76, 4.04, 0.16, 0, 0, -0.86, cream);
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.65;
    for (let j = 0; j < 2; j++) box(g, 0.63, 0.51, 0.055, x, 1.42 + j * 0.53, -0.76, (i + j) % 2 ? tile : cream);
  }
  box(g, 9.8, 1.19, 1.5, 0, 0.12, -0.08, enamel);
  box(g, 9.95, 0.12, 1.7, 0, 1.31, -0.02, cream);
  for (let i = 0; i < 7; i++) {
    const x = -4.14 + i * 1.38;
    box(g, 1.34, 1.13, 0.075, x, 0.14, 0.676, i === 1 ? edge : enamel);
    box(g, 0.57, 0.075, 0.1, x, 1.05, 0.75, brass);
  }
  for (const x of [-3.1, -2.42]) for (const z of [-0.38, 0.32]) cyl(g, 0.31, 0.31, 0.05, x, 1.44, z, iron);
  cyl(g, 0.37, 0.45, 0.42, -3.1, 1.46, 0.32, jam);
  cyl(g, 0.4, 0.4, 0.065, -3.1, 1.88, 0.32, china);
  cyl(g, 0.09, 0.09, 0.11, -3.1, 1.94, 0.32, edge);
  box(g, 2.9, 2.1, 0.14, 0, 1.77, -0.68, edge);
  for (const x of [-0.68, 0.68]) for (const y of [1.86, 2.83]) box(g, 1.26, 0.89, 0.05, x, y, -0.59, glass);
  box(g, 2.14, 0.09, 1.11, 0, 1.43, 0, edge);
  box(g, 1.84, 0.04, 0.95, 0, 1.52, 0, enamel);
  cyl(g, 0.07, 0.09, 0.68, -0.08, 1.45, -0.48, brass);
  box(g, 0.14, 0.13, 0.46, -0.08, 2.09, -0.31, brass);
  box(g, 0.14, 0.16, 0.12, -0.08, 1.98, -0.12, brass);
  for (const x of [-3.12, 3.12]) {
    box(g, 2.9, 0.09, 0.58, x, 2.69, -0.49, bread);
    for (let i = -1; i <= 1; i++) {
      cyl(g, 0.2, 0.22, i ? 0.51 : 0.63, x + i * 0.68, 2.78, -0.46, i === -1 ? jam : i ? china : enamel);
      cyl(g, 0.21, 0.21, 0.085, x + i * 0.68, i ? 3.29 : 3.41, -0.46, brass);
    }
  }
  box(g, 1.03, 0.53, 0.66, 2.72, 1.43, 0.1, jam);
  for (const z of [-0.05, 0.24]) {
    box(g, 0.78, 0.39, 0.12, 2.72, 1.92, z, bread);
    box(g, 0.64, 0.32, 0.132, 2.72, 1.94, z, tile);
  }
  cyl(g, 0.43, 0.31, 0.22, 3.99, 1.44, 0, china);
  for (let i = 0; i < 3; i++) cyl(g, 0.09, 0.17, 0.27, 3.8 + 0.19 * i, 1.62, i === 1 ? -0.16 : 0.12, i === 2 ? jam : brass, 7);
  return batchSolids(g, [enamel, cream, tile, edge, brass, jam, bread, iron, china]);
}

/** A row of school photographs on the kitchen wall. Each year the plaits grow longer. */
export function bellRooms() {
  const g = new THREE.Group();
  g.name = 'bell-rooms';
  const walls = mat('#f3d29c'), pine = mat('#88432b'), trim = mat('#faedc5'), green = mat('#387773');
  const blue = mat('#28588c'), red = mat('#b33b29'), yellow = mat('#ffbd3c'), brown = mat('#915335'), ink = mat('#341f27');
  const window = glow('#ffdda3', 0.58);
  for (const [w, sideways] of [[32, false], [24, true]] as const) {
    const side = new THREE.Group();
    side.rotation.y = sideways ? Math.PI / 2 : 0;
    if (sideways) side.position.z = w;
    g.add(side);
    box(side, w, 5.3, 0.38, w / 2, 0, -0.2, walls);
    box(side, w, 1.56, 0.14, w / 2, 0, 0, green);
    for (let x = 0.4; x < w; x += 0.8) box(side, 0.07, 1.56, 0.09, x, 0, 0.08, green);
    for (const y of [0, 1.47, 5.1]) box(side, w, 0.19, 0.35, w / 2, y, 0.01, trim);
    box(side, w, 0.16, 0.63, w / 2, 5.28, -0.16, pine);
    if (sideways) {
      box(side, 2.78, 4.12, 0.24, 6.6, 0, 0.14, trim);
      box(side, 2.4, 3.95, 0.1, 6.6, 0, 0.31, blue);
      for (const x of [6.09, 7.11]) box(side, 0.82, 1.48, 0.08, x, 2.13, 0.37, window);
      box(side, 0.73, 0.81, 0.12, 6.6, 0, 0.4, ink);
      box(side, 0.6, 0.7, 0.06, 6.6, 0, 0.47, green);
      box(side, 0.21, 0.21, 0.18, 7.4, 1.77, 0.43, yellow);
      const strip = marks('kitchen-strip');
      strip.position.set(4.76, 0, 0.245);
      strip.scale.set(1.22, 0.68, 1);
      side.add(strip);
      for (const x of [15, 19]) {
        box(side, 3.5, 2.59, 0.15, x, 1.96, 0.18, pine);
        for (const dx of [-0.81, 0.81]) for (const y of [2.08, 3.34]) box(side, 1.49, 1.05, 0.12, x + dx, y, 0.28, window);
        box(side, 3.9, 0.14, 0.58, x, 1.89, 0.28, trim);
        for (const dx of [-1.56, 1.56]) box(side, 0.73, 2.81, 0.13, x + dx, 1.87, 0.42, red);
      }
    }
  }
  for (const [i, x] of [5.6, 7.4, 9.2].entries()) {
    box(g, 1.45, 1.65, 0.11, x, 2.6, 0.073, pine);
    box(g, 1.29, 1.47, 0.08, x, 2.69, 0.14, trim);
    box(g, 1.09, 1.28, 0.06, x, 2.78, 0.21, blue);
    box(g, 0.83, 0.41, 0.045, x, 2.78, 0.25, [red, green, yellow][i]!);
    box(g, 0.61, 0.65, 0.06, x, 3.15, 0.25, ink);
    box(g, 0.52, 0.43, 0.06, x, 3.16, 0.29, brown);
    for (const dx of [-1, 1]) {
      box(g, 0.065, 0.072, 0.03, x + dx * 0.13, 3.39, 0.336, ink);
      box(g, 0.14, 0.28 + i * 0.14, 0.06, x + dx * 0.34, 3.22 - i * 0.14, 0.32, ink);
    }
  }
  for (const [r, z, m] of [[1.01, 0.13, red], [0.84, 0.26, trim]] as const)
    cyl(g, r, r, 0.22, 26, 3.21, z, m, 28).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    box(g, 0.04, 0.1, 0.03, 26 + 0.74 * Math.sin(a), 3.27 + 0.74 * Math.cos(a), 0.39, ink).rotation.z = -a;
  }
  cyl(g, 0.077, 0.077, 0.07, 26, 3.285, 0.44, yellow, 12).rotation.x = Math.PI / 2;
  box(g, 1.097, 0.381, 0.05, 26, 2.825, 0.396, ink);
  box(g, 0.084, 0.64, 0.05, 26.25, 3.08, 0.41, ink).rotation.z = -0.97;
  box(g, 0.08, 0.5, 0.05, 25.79, 3.1, 0.41, ink).rotation.z = 1;
  return batchSolids(g, [walls, trim, green, pine, blue, red, yellow, brown, ink]);
}

export function roadCut(rows: string[]) {
  const g = new THREE.Group(), earth = mat('#583028'), dark = mat('#190f17'), clay = mat('#914a30'), stripe = mat('#efae50');
  g.name = 'excavation';
  for (const [y, row] of rows.entries()) for (let x = 0; x < row.length; x++) {
    if (row[x] !== 'x') continue;
    box(g, 2.02, 0.08, 2.02, 2 * x + 1, -2.2, 2 * y + 1, dark);
    for (const [a, b] of [[0, 1], [0, -1], [-1, 0], [1, 0]] as const) {
      if (rows[y + b]?.[x + a] === 'x' || x + a === row.length) continue;
      const span = a ? 0.09 : 2, deep = b ? 0.09 : 2;
      const cx = 2 * x + 1 + a, cz = 2 * y + 1 + b;
      box(g, span, 2.12, deep, cx, -2.16, cz, earth);
      box(g, span + 0.06, 0.19, deep + 0.06, cx, -0.67, cz, clay);
      box(g, span + 0.13, 0.14, deep + 0.13, cx, -0.08, cz, stripe);
    }
  }
  return batchSolids(g, [earth, dark, clay, stripe]);
}
