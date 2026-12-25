import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** A door between the tavern shelves and the last pair of barrels. */
export function kettleNotice() {
  const door = new THREE.Group();
  door.name = 'kettle-door';
  const oak = mat('#773922'), pine = mat('#91532c'), rim = mat('#402324'), iron = mat('#413842'), gold = mat('#d9a039');
  box(door, 3.48, 4.1, 0.21, 0, 0, 0, rim);
  for (let i = -2; i <= 2; i++) box(door, 0.57, 3.74, 0.2, i * 0.6, 0.05, 0.16, i % 2 ? oak : pine);
  for (const y of [0.48, 3.37]) {
    box(door, 2.98, 0.19, 0.11, 0, y, 0.32, iron);
    for (const x of [-1.21, 1.21]) box(door, 0.08, 0.08, 0.06, x, y + 0.055, 0.39, gold);
  }
  box(door, 0.33, 0.46, 0.14, 1.2, 1.36, 0.3, iron);
  cyl(door, 0.13, 0.15, 0.2, 1.2, 1.5, 0.43, gold, 8).rotation.x = Math.PI / 2;
  const page = new THREE.Group();
  page.position.set(0, 2.35, 0.31);
  page.rotation.z = -0.08;
  door.add(page);
  const letter = sign([{ text: 'WORK', size: 143, color: '#362320' }, { text: 'PLEASE', size: 107, weight: 600, color: '#752011' }], 1.96, 1.78, '#ffdf99');
  box(page, 1.96, 1.78, 0.04, 0, -0.89, 0, letter);
  box(page, 0.12, 0.1, 0.07, 0, 0.76, 0.04, iron);
  const ink = mat('#572616');
  cyl(page, 0.1, 0.19, 0.24, 0, -0.72, 0.025, ink).scale.z = 0.1;
  box(page, 0.46, 0.05, 0.04, 0, -0.74, 0.03, ink);
  box(page, 0.07, 0.07, 0.04, 0, -0.8, 0.03, ink);
  batchSolids(door);
  return door;
}

export function tollBell() {
  const bell = new THREE.Group();
  bell.name = 'thornwood-bell';
  const brass = mat('#c67925', { metalness: 0.3 }), band = mat('#ffbd4d'), dark = mat('#643020');
  box(bell, 0.16, 0.44, 0.18, 0, -0.32, 0, dark);
  cyl(bell, 0.19, 0.41, 0.23, 0, -0.48, 0, brass);
  cyl(bell, 0.41, 0.48, 0.6, 0, -1.08, 0, brass);
  cyl(bell, 0.43, 0.44, 0.06, 0, -0.58, 0, band);
  cyl(bell, 0.48, 0.69, 0.26, 0, -1.34, 0, brass);
  cyl(bell, 0.7, 0.73, 0.09, 0, -1.43, 0, band);
  cyl(bell, 0.62, 0.62, 0.04, 0, -1.46, 0, dark);
  cyl(bell, 0.14, 0.1, 0.2, 0, -1.65, 0, brass);
  batchSolids(bell);
  bell.position.y = 3.96;
  return bell;
}

/** The room's namesake, hung on a hook just over the coals. */
export function copperKettle() {
  const g = new THREE.Group(), copper = mat('#bb572a', { metalness: 0.32 }), lip = mat('#ff995d'), iron = mat('#352323');
  box(g, 0.07, 0.4, 0.07, 0, 1.8, -0.56, iron);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.055, 6, 10, Math.PI), iron);
  hoop.position.set(0, 1.35, -0.56);
  g.add(hoop);
  cyl(g, 0.56, 0.38, 0.19, 0, 0.82, -0.56, copper);
  cyl(g, 0.51, 0.56, 0.37, 0, 1.01, -0.56, copper);
  cyl(g, 0.54, 0.53, 0.06, 0, 1.38, -0.56, lip);
  cyl(g, 0.17, 0.52, 0.12, 0, 1.44, -0.56, copper);
  cyl(g, 0.08, 0.09, 0.11, 0, 1.56, -0.56, iron);
  cyl(g, 0.09, 0.18, 0.55, 0.63, 1.05, -0.56, copper).rotation.z = -0.92;
  cyl(g, 0.11, 0.09, 0.14, 0.87, 1.45, -0.56, lip).rotation.z = -0.4;
  for (const side of [-1, 1]) {
    const log = cyl(g, 0.14, 0.14, 1.9, 0, -0.64, -0.69, iron, 7);
    log.rotation.set(0, side * 0.22, Math.PI / 2 + side * 0.08);
    for (const x of [1.28, 1.62]) {
      const height = x === 1.28 ? 0.29 : 0.5;
      cyl(g, 0.1, 0.11, height, side * x, 2.7, -0.5, mat('#ffdfa1'), 8);
      cyl(g, 0.01, 0.058, 0.16, side * x, 2.7 + height, -0.5, glow('#ffbe5b', 1.5), 6).name = 'flame';
    }
  }
  return batchSolids(g);
}

export function watchRug() {
  const g = new THREE.Group(), warp = mat('#792c2b'), weft = mat('#eea753'), hem = mat('#332433');
  box(g, 2.96, 0.015, 1.96, 0, 0.101, 0, warp);
  for (const sign of [-1, 1]) {
    for (const z of [0.75, 0.87]) box(g, 2.7, 0.01, 0.05, 0, 0.117, sign * z, weft);
    box(g, 0.08, 0.01, 1.8, sign * 1.34, 0.117, 0, weft);
    for (let i = -7; i <= 7; i++) box(g, 0.17, 0.025, 0.054, sign * 1.54, 0.018, i / 8, weft);
  }
  for (let i = -1; i <= 1; i++) {
    const x = 0.83 * i;
    for (const [n, m] of [hem, weft, warp].entries()) {
      const d = 0.57 - n * 0.16;
      box(g, d, 0.01, d, x, 0.12 + n * 0.012, 0, m).rotation.y = Math.PI / 4;
    }
  }
  return batchSolids(g);
}

export function savedSeat() {
  const g = new THREE.Group(), rim = mat('#dcb779'), red = mat('#a42837'), enamel = mat('#f5e3b8');
  g.name = 'maren-shield';
  g.visible = false;
  g.position.set(0, 0.99, -0.29);
  g.rotation.y = Math.PI;
  g.rotation.x = 0.18;
  cyl(g, 0.81, 0.78, 0.13, 0, -0.065, 0, rim, 10).rotation.x = Math.PI / 2;
  cyl(g, 0.7, 0.72, 0.07, 0, -0.035, 0.085, red, 10).rotation.x = Math.PI / 2;
  box(g, 1.22, 0.13, 0.05, 0, 0.07, 0.13, enamel);
  box(g, 0.13, 1.29, 0.05, 0, -0.65, 0.13, enamel);
  cyl(g, 0.16, 0.25, 0.14, 0, -0.07, 0.2, rim, 8).rotation.x = Math.PI / 2;
  return batchSolids(g);
}

/** A flush stone cover until the end of the first fight. The steps descend away from the road. */
export function stairwell() {
  const g = new THREE.Group(), hatch = new THREE.Group(), slab = mat('#635250'), bronze = mat('#b87c49');
  const black = mat('#1a121c');
  hatch.name = 'toll-hatch';
  box(g, 2.98, 0.1, 3.3, 0, -2.45, 1.4, black);
  for (const side of [-1, 1]) {
    box(g, 0.25, 2.6, 3.36, side * 1.42, -2.45, 1.4, slab);
    box(g, 0.2, 0.1, 3.45, side * 1.42, 0.13, 1.4, bronze);
    box(g, 2.9, 2.45, 0.18, 0, -2.45, 1.4 + side * 1.59, black);
  }
  for (let i = 0; i < 7; i++) {
    const y = -0.04 - i * 0.3, z = 2.73 - 0.45 * i;
    box(g, 2.68, 0.32, 0.46, 0, y - 0.32, z, mat(new THREE.Color('#948379').multiplyScalar(1 - i * 0.15).getStyle()));
    box(g, 2.68, 0.04, 0.06, 0, y - 0.025, z - 0.19, i < 3 ? bronze : black);
  }
  box(hatch, 2.7, 0.09, 3.2, 0, -0.05, 1.4, slab);
  for (const x of [-1.1, 1.1]) box(hatch, 0.11, 0.04, 3.16, x, 0.04, 1.4, bronze);
  for (const z of [0.22, 2.6]) box(hatch, 2.26, 0.04, 0.11, 0, 0.04, z, bronze);
  box(hatch, 0.93, 0.025, 0.93, 0, 0.04, 1.4, bronze).rotation.y = Math.PI / 4;
  box(hatch, 0.65, 0.025, 0.65, 0, 0.07, 1.4, slab).rotation.y = Math.PI / 4;
  g.add(batchSolids(hatch));
  return batchSolids(g);
}
