import * as THREE from 'three';
import { batchSolids, box, cyl, mat, sign } from './solids';

/** A plug in the actual recess of the arch's right post. Two dents and a scrape. */
export function looseStone() {
  const g = new THREE.Group(), stone = mat('#b59b89'), mark = mat('#4e3842'), rim = mat('#eaba68');
  g.name = 'loose-stone';
  g.position.set(1.75, 1.15, 0.23);
  g.rotation.x = -0.065;
  box(g, 0.265, 0.84, 0.155, 0, -0.42, 0, stone);
  for (const y of [0.1, 0.27]) {
    box(g, 0.105, 0.105, 0.016, 0, y - 0.052, 0.08, rim).rotation.z = Math.PI / 4;
    box(g, 0.06, 0.06, 0.02, 0, y - 0.03, 0.085, mark).rotation.z = Math.PI / 4;
  }
  box(g, 0.035, 0.29, 0.01, 0, -0.335, 0.08, mark).rotation.z = -0.31;
  return batchSolids(g, [stone, mark, rim]);
}

export function tollBell() {
  const bell = new THREE.Group();
  bell.name = 'thornwood-bell';
  const brass = mat('#c67925', { metalness: 0.3 }), band = mat('#ffbd4d'), dark = mat('#643020');
  box(bell, 0.16, 0.44, 0.18, 0, -0.32, 0, dark);
  cyl(bell, 0.19, 0.41, 0.23, 0, -0.48, 0, brass);
  cyl(bell, 0.41, 0.48, 0.6, 0, -1.08, 0, brass);
  cyl(bell, 0.43, 0.44, 0.06, 0, -0.58, 0, band);
  cyl(bell, 0.48, 0.48, 0.038, 0, -1.04, 0, band);
  for (let i = 0; i < 8; i++) {
    const stamp = box(bell, 0.14, 0.14, 0.035, 0, -0.9, 0, band);
    stamp.rotation.order = 'YXZ';
    stamp.rotation.y = i * Math.PI / 4;
    stamp.rotation.z = Math.PI / 4;
    stamp.translateZ(0.45);
  }
  cyl(bell, 0.48, 0.69, 0.26, 0, -1.34, 0, brass);
  cyl(bell, 0.7, 0.73, 0.09, 0, -1.43, 0, band);
  cyl(bell, 0.62, 0.62, 0.04, 0, -1.46, 0, dark);
  cyl(bell, 0.14, 0.1, 0.2, 0, -1.65, 0, brass);
  batchSolids(bell);
  bell.position.y = 3.96;
  return bell;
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
  // A helmet struck the upper quarter. The rim and enamel buckle together.
  const layers = [
    cyl(g, 0.81, 0.78, 0.13, 0, -0.065, 0, rim, 32),
    cyl(g, 0.7, 0.72, 0.07, 0, -0.035, 0.085, red, 32),
  ];
  for (const layer of layers) {
    const pos = layer.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const dent = 1 - THREE.MathUtils.smoothstep(Math.hypot(x - 0.51, z + 0.59), 0.045, 0.36);
      pos.setXYZ(i, x - 0.145 * dent, pos.getY(i) - 0.082 * dent, z + 0.187 * dent);
    }
    layer.geometry.computeVertexNormals();
    layer.rotation.x = Math.PI / 2;
  }
  for (let i = 1; i < 16; i += 2) {
    if (i === 1 || i === 3) continue;
    const a = i * Math.PI / 8;
    cyl(g, 0.039, 0.05, 0.03, 0.635 * Math.cos(a), 0.635 * Math.sin(a) - 0.015, 0.13, rim, 8).rotation.x = Math.PI / 2;
  }
  for (const x of [0.24, 0.29, 0.34]) {
    box(g, 0.017, 0.135 - (x - 0.24) * 0.6, 0.016, x, 0.25, 0.122, enamel).rotation.z = -0.53;
  }
  box(g, 1.22, 0.13, 0.05, 0, 0.07, 0.13, enamel);
  box(g, 0.13, 1.29, 0.05, 0, -0.65, 0.13, enamel);
  cyl(g, 0.16, 0.25, 0.14, 0, -0.07, 0.2, rim, 8).rotation.x = Math.PI / 2;
  return batchSolids(g, [rim, red, enamel]);
}

/** A flush stone cover until the end of the first fight. The steps descend away from the road. */
export function stairwell() {
  const g = new THREE.Group(), hatch = new THREE.Group(), slab = mat('#635250'), bronze = mat('#b87c49');
  const black = mat('#1a121c');
  hatch.name = 'toll-hatch';
  // Light from the passage reaches the road as the stone slides away.
  const glow = new THREE.PointLight('#ffa554', 0, 4.7, 1.5);
  glow.name = 'toll-light';
  glow.position.set(0, -0.72, 0.51);
  g.add(glow);
  box(g, 2.98, 0.1, 3.3, 0, -2.45, 1.4, black);
  for (const side of [-1, 1]) {
    box(g, 0.25, 2.6, 3.36, side * 1.42, -2.45, 1.4, slab);
    box(g, 0.2, 0.1, 3.45, side * 1.42, 0.13, 1.4, bronze);
    box(g, 2.9, 2.45, 0.18, 0, -2.45, 1.4 + side * 1.59, black);
    for (let i = 0; i < 6; i++) {
      box(g, 0.23, 0.07, 0.12, side * 1.24, -0.30 - 0.3 * i, 2.43 - i * 0.45, bronze);
    }
  }
  for (let row = 0; row < 5; row++) {
    for (const x of [-1, 0, 1]) {
      box(g, 0.87, 0.35, 0.13, x * 0.9, -0.4 * (row + 1), -0.067, slab);
    }
  }
  // Two worn handrails down to the first landing.
  for (const side of [-1, 1]) {
    box(g, 0.09, 0.085, 3.04, side * 1.18, -0.94, 1.48, bronze).rotation.x = -Math.atan2(0.3, 0.45);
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

/** Dreg has the short end of the phone between his teeth. The lit face points up. */
export function blackGlass(halo: THREE.Texture) {
  const phone = new THREE.Group();
  phone.name = 'dreg-phone';
  phone.position.set(0.02, 0.19, 0.48);
  phone.rotation.set(0.32, -0.35, 0.09);
  const shell = mat('#201e2a', { metalness: 0.36 });
  box(phone, 0.43, 0.08, 0.8, 0, -0.04, 0.32, shell);
  const screen = sign([{ text: '8:47', size: 189 }, { text: 'NO SERVICE', size: 58 }], 0.365, 0.66, '#127392');
  screen.emissiveIntensity = 2.8;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.365, 0.66), screen);
  glass.rotation.x = -Math.PI / 2;
  glass.position.set(0, 0.043, 0.33);
  phone.add(glass);
  const spill = new THREE.Sprite(new THREE.SpriteMaterial({
    color: '#72faff', map: halo, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  spill.position.set(0, 0.12, 0.4);
  spill.scale.setScalar(1.33);
  phone.add(spill);
  return phone;
}
