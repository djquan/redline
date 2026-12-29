import * as THREE from 'three';
import { doorstep } from './plover';
import { SeededRng } from '../rules/core';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** The back window is down. One refugee is getting a good look at Georgetown. */
export function policeCar() {
  const g = new THREE.Group();
  g.name = 'police-passenger';
  const shell = mat('#fff1cf'), comb = mat('#e43322'), beak = mat('#ffae27'), ink = mat('#151520'), wing = mat('#e5bb80');
  const blue = glow('#346cfe', 1.1), red = glow('#ff3029', 1.15), lights = glow('#ffdf98', 1.6);
  for (const side of [-1, 1]) {
    box(g, 0.39, 0.18, 0.05, side * 0.68, 0.23, 2.33, lights);
    box(g, 0.42, 0.14, 0.27, side * 0.37, 1.64, -0.3, side > 0 ? blue : red);
    box(g, 0.06, 0.12, 1.98, side * 0.945, 0.15, -0.14, ink);
  }
  box(g, 0.22, 0.07, 0.95, 0.88, 0.69, -0.76, ink);
  box(g, 0.36, 0.36, 0.42, 0.88, 0.77, -0.78, shell);
  box(g, 0.14, 0.22, 0.29, 1.04, 0.81, -0.85, wing).rotation.x = -0.3;
  box(g, 0.3, 0.36, 0.32, 1.02, 1.03, -0.61, shell);
  box(g, 0.17, 0.12, 0.17, 1.08, 1.11, -0.41, beak);
  box(g, 0.09, 0.12, 0.11, 1.08, 1, -0.45, comb);
  box(g, 0.05, 0.065, 0.06, 1.17, 1.24, -0.56, ink);
  for (let i = 0; i < 3; i++) {
    cyl(g, 0.059, 0.045, 0.11 + (i % 2) * 0.055, 1.03, 1.37, -0.51 - i * 0.09, comb, 6);
    box(g, 0.078, 0.34, 0.1, 0.84 + i * 0.075, 0.9, -1.02, wing).rotation.x = -0.34 - i * 0.19;
  }
  return batchSolids(g, [shell, comb, beak, ink, wing]);
}

const businesses = [
  { shop: 'CUPCAKES', color: '#b73b54' },
  { shop: 'BOOKS & MAPS', color: '#266861' },
  { shop: 'GEORGETOWN DELI', color: '#285285' },
  { shop: 'VINYL', color: '#5e783e' },
];

/** Display glass and fascia use one illuminated surface per store. The valance
 * stands clear of the lettering even when looking down from the rooftops. */
function storefront(v: number) {
  const { shop, color } = businesses[v / 2]!;
  const c = document.createElement('canvas');
  c.width = 640; c.height = 384;
  const g = c.getContext('2d')!;
  const rect = (x: number, y: number, w: number, h: number, fill: string) => {
    g.fillStyle = fill; g.fillRect(x, y, w, h);
  };
  const dot = (x: number, y: number, r: number, fill: string) => {
    g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  const rng = new SeededRng(611 + v);
  const light = g.createLinearGradient(0, 115, 0, 384);
  light.addColorStop(0, '#48303a'); light.addColorStop(0.43, '#fdb65d'); light.addColorStop(1, '#8d4231');
  g.fillStyle = light; g.fillRect(0, 0, 640, 384);
  rect(0, 0, 640, 100, '#221a28');
  rect(0, 5, 640, 5, '#d8a553'); rect(0, 87, 640, 5, '#d8a553');
  g.font = 'bold 60px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#fff4c8';
  g.fillText(shop, 320, 69, 585);
  for (const x of [80, 320, 560]) {
    rect(x - 4, 100, 8, 57, '#382632'); dot(x, 157, 16, '#fff2ae');
  }
  const covers = ['#25494e', '#bd584c', '#6c3551', '#e7be7d', '#294b76', '#884831'];
  for (const base of [260, 359]) {
    rect(0, base, 640, 12, '#45202b'); rect(0, base, 640, 3, '#ffce94');
    if (v === 2) {
      for (let x = 4; x < 640; x += 18) {
        const h = 37 + rng.next() * 43;
        rect(x, base - h, 16, h, covers[Math.floor(rng.next() * covers.length)]!);
        rect(x + 1, base - h + 7, 14, 4, '#e9bc7c');
      }
    } else if (v === 6) {
      for (let x = 47; x < 640; x += 90) {
        rect(x - 39, base - 80, 78, 80, covers[Math.floor(rng.next() * covers.length)]!);
        dot(x, base - 40, 36, '#231f31'); dot(x, base - 40, 13, '#ffd980');
        dot(x, base - 40, 4, '#2e2236');
      }
    } else if (v === 4) {
      for (let x = 14; x < 640; x += 35) {
        rect(x, base - 48, 26, 48, '#2c4139'); rect(x + 7, base - 70, 12, 23, '#2c4139');
        rect(x + 5, base - 73, 16, 8, '#b8293a'); rect(x, base - 37, 26, 22, '#f8db92');
      }
    } else {
      for (let x = 44; x < 640; x += 78) {
        rect(x - 22, base - 30, 44, 30, '#9f3442');
        for (const dx of [-21, 0, 21]) dot(x + dx, base - 36, 14, '#fff0c9');
        dot(x, base - 48, 19, '#fff0c9'); dot(x, base - 68, 8, '#db274b');
      }
    }
  }
  for (const x of [31, 244, 455]) {
    g.fillStyle = '#ffe9ca38'; g.beginPath(); g.moveTo(x, 380); g.lineTo(x + 112, 111);
    g.lineTo(x + 161, 111); g.lineTo(x + 49, 380); g.fill();
  }
  if (v === 0) {
    // An impact, loose teeth of glass, then hairline cracks to the frame.
    g.fillStyle = '#201925'; g.strokeStyle = '#c5edec'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(237, 384);
    for (const [x, y] of [[241, 277], [268, 308], [252, 203], [310, 229], [343, 134], [350, 222], [409, 190], [393, 249], [437, 313], [400, 302], [418, 384]] as const) g.lineTo(x, y);
    g.fill(); g.stroke();
    g.lineWidth = 3;
    for (const [x, y, dx, dy] of [[253, 206, -51, -60], [343, 137, 25, -36], [408, 190, 33, -38], [393, 249, 52, 12]] as const) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx / 3, y + dy * 0.75); g.lineTo(x + dx, y + dy); g.stroke();
    }
  }
  for (const x of [0, 202, 436, 628]) rect(x, 100, 12, 284, color);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const window = new THREE.Mesh(new THREE.PlaneGeometry(5.18, 3.1),
    new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.69 }));
  window.position.set(-1.1, 1.93, 2.9);
  window.name = 'shop-' + v;
  return window;
}

/** Seven attached houses. Window light is shared per building and the painted
 * timber, masonry, slate and metalwork are baked into a handful of meshes. */
export function rowhouse(v: number, bells = false) {
  const g = new THREE.Group(), rng = new SeededRng(v * 31 + 5);
  const wall = mat(['#994b39', '#c8a777', '#597886', '#a35646', '#d3c0a8', '#79866b', '#914646'][v % 7]!);
  const trim = mat('#f2e3c9'), slate = mat('#303348'), iron = mat('#272334');
  const stone = mat('#92857e'), brass = mat('#d3a85b'), glass = mat('#384558');
  const business = businesses[v / 2];
  const paint = mat(bells ? '#1666c4' : business?.color ?? (v === 1 ? '#305c48' : '#732538'));
  const lit = glow('#ffbf72', 0.82);
  lit.name = 'house-window';
  const h = 8.72 + (v % 3) * 0.58;
  box(g, 7.97, h, 5.6, 0, 0, 0, wall);
  box(g, 8.01, 0.4, 5.8, 0, 0, 0, stone);
  box(g, 7.99, 0.16, 5.92, 0, 3.52, 0, trim);
  box(g, 7.99, 0.21, 6.03, 0, h, 0, trim);
  box(g, 7.99, 0.22, 6.2, 0, h + 0.21, 0, slate);
  for (let x = -3.7; x < 4; x += 0.58) box(g, 0.17, 0.19, 0.22, x, h - 0.18, 2.89, trim);
  const roof = h + 0.43;
  if (v % 2) {
    box(g, 7.88, 1.37, 4.19, 0, roof, -0.32, slate);
    box(g, 7.93, 0.14, 4.33, 0, roof + 1.34, -0.32, stone);
    box(g, 7.9, 1.75, 0.2, 0, roof - 0.16, 2.21, slate).rotation.x = -0.63;
    for (const x of [-2.34, 0, 2.34]) {
      box(g, 1.06, 1.06, 0.92, x, roof, 2.14, trim);
      box(g, 0.8, 0.81, 0.08, x, roof + 0.13, 2.6, glass);
      box(g, 1.24, 0.13, 1.09, x, roof + 1.06, 2.2, iron);
    }
  } else {
    for (const x of [-3.85, 3.85]) box(g, 0.19, 0.42, 5.9, x, roof, 0, wall);
    for (const x of [-1.93, 1.72]) {
      box(g, 1.47, 0.42, 1.07, x, roof, -0.71, stone);
      for (let i = -2; i <= 2; i++) box(g, 0.17, 0.05, 0.81, x + i * 0.26, roof + 0.42, -0.71, iron);
    }
  }
  const chimney = v % 2 ? -3.13 : 2.95;
  box(g, 0.85, 2.22, 0.8, chimney, roof, -1.48, wall);
  box(g, 1.01, 0.14, 1, chimney, roof + 2.07, -1.48, stone);
  for (const x of [-0.2, 0.2]) cyl(g, 0.16, 0.14, 0.39, chimney + x, roof + 2.21, -1.48, iron, 8);

  const sash = (x: number, y: number) => {
    const pane = rng.next() < 0.5 ? lit : glass;
    box(g, 1.31, 1.91, 0.13, x, y, 2.84, trim);
    box(g, 1.06, 1.68, 0.09, x, y + 0.12, 2.94, pane);
    box(g, 1.47, 0.12, 0.48, x, y, 2.93, trim);
    box(g, 1.16, 0.08, 0.06, x, y + 0.93, 3, trim);
    box(g, 0.058, 1.7, 0.06, x, y + 0.12, 3, trim);
    if (v % 3 === 0) for (const dx of [-0.89, 0.89]) box(g, 0.32, 1.87, 0.11, x + dx, y, 2.85, iron);
    if (pane === lit && rng.next() < 0.52) box(g, 1.1, 0.49, 0.08, x, y + 1.33, 3.02, stone);
  };
  for (const x of [-2.48, 0, 2.48]) {
    sash(x, 4.03); sash(x, 6.38 + v % 3 * 0.28);
  }
  if (business) {
    g.add(storefront(v));
    for (let i = 0; i < 11; i++) {
      const x = -3.6 + i * 0.5, stripe = i % 2 ? trim : paint;
      box(g, 0.5, 0.09, 0.94, x, 2.44, 3.33, stripe).rotation.x = 0.33;
      box(g, 0.5, 0.18, 0.08, x, 2.17, 3.77, stripe);
    }
    for (const x of [-3.73, 1.53]) box(g, 0.17, 3.33, 0.22, x, 0.22, 2.94, paint);
    box(g, 5.39, 0.14, 0.52, -1.1, 0.28, 2.96, paint);
    if (v === 0) {
      for (let i = 0; i < 19; i++) {
        const shard = cyl(g, 0.055 + rng.next() * 0.16, 0.09, 0.025, -2.18 + rng.next() * 2.31, 0.008, 3.3 + rng.next() * 1.31, i % 3 ? trim : glass, 3);
        shard.rotation.y = rng.next() * 5;
      }
    }
  } else {
    for (const x of [-2.48, 0]) sash(x, 0.92);
    box(g, 4.38, 0.1, 0.08, -1.22, 1.05, 3.31, iron);
    for (let i = 0; i < 13; i++) box(g, 0.062, 1.05, 0.06, -3.37 + i * 0.36, 0, 3.31, iron);
  }
  box(g, 1.68, 3.02, 0.21, 2.62, 0.43, 2.84, trim);
  box(g, 1.41, 2.63, 0.12, 2.62, 0.44, 2.97, paint);
  box(g, 1.12, 0.98, 0.06, 2.62, 1.89, 3.05, lit);
  box(g, 0.09, 1, 0.08, 2.62, 1.87, 3.08, paint);
  box(g, 0.54, 0.11, 0.1, 2.62, 1.37, 3.06, brass);
  box(g, 0.14, 0.14, 0.1, 3.12, 1.45, 3.08, brass);
  for (let i = 0; i < 2; i++) box(g, 1.85, 0.23 * (2 - i), 0.56, 2.62, 0, 3.2 + i * 0.53, stone);
  if (bells) doorstep(g);
  return batchSolids(g, [wall, trim, slate, iron, stone, brass, glass, paint]);
}

/** Carol's one sheet stays the same whether raised, dropped or on her lap. */
function permitSign() {
  const g = new THREE.Group();
  g.name = 'permit-sign';
  const c = document.createElement('canvas');
  c.width = 240; c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fffde8'; ctx.fillRect(0, 0, 240, 320);
  ctx.fillStyle = '#16513d'; ctx.fillRect(11, 11, 218, 298);
  ctx.fillStyle = '#fffde8'; ctx.fillRect(20, 20, 200, 214);
  ctx.textAlign = 'center'; ctx.fillStyle = '#16513d'; ctx.font = '900 110px sans-serif';
  ctx.fillText('P', 120, 122);
  ctx.font = '900 39px sans-serif';
  ctx.fillText('PERMIT', 120, 171); ctx.fillText('ONLY', 120, 213);
  ctx.fillStyle = '#fffde8'; ctx.fillText('ZONE 2', 120, 286);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.77, 1.03),
    new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.23, roughness: 0.42 }));
  face.position.z = 0.024;
  g.add(face);
  box(g, 0.82, 1.08, 0.04, 0, -0.54, 0, mat('#bac5be'));
  return g;
}

export function raisedPermit() {
  const g = new THREE.Group(), sign = permitSign();
  // The left hand slot points forward along Y, up along X.
  g.quaternion.set(-0.5, -0.5, -0.5, 0.5);
  sign.rotation.order = 'YXZ';
  sign.rotation.set(-0.31, 0.76, -0.06);
  sign.position.set(0.25, 0.27, 0.25);
  g.add(sign);
  return g;
}

export function droppedPermit() {
  const sign = permitSign();
  sign.name = 'dropped-permit';
  sign.rotation.set(-Math.PI / 2, 0, 0.34);
  sign.position.set(23.3, 0.034, 10.16);
  sign.visible = false;
  return sign;
}

export function curbSeat(reading: boolean) {
  const seat = new THREE.Group();
  seat.name = 'curb-seat';
  box(seat, 1.64, 0.42, 1.13, 0, 0, -0.79, mat('#937e72'));
  box(seat, 1.68, 0.08, 1.19, 0, 0.42, -0.79, mat('#c4b0a0'));
  if (reading) {
    const sign = permitSign();
    sign.rotation.set(-1.28, 0, -0.1);
    sign.position.set(0, 0.65, 0.2); sign.scale.setScalar(0.87);
    seat.add(sign);
  }
  return seat;
}

export function gardenRake() {
  const g = new THREE.Group();
  g.name = 'garden-rake';
  const red = mat('#c63f31'), wood = mat('#da9451');
  cyl(g, 0.05, 0.05, 2.11, 0, -0.81, 0, wood, 7);
  box(g, 1.14, 0.12, 0.1, 0, 1.26, 0, red);
  for (let i = -3; i <= 3; i++) box(g, 0.055, 0.33, 0.09, i * 0.17, 1.36, 0.03, red).rotation.x = 0.24;
  g.rotation.set(0, -0.1, -1.97, 'ZXY');
  return batchSolids(g, [red, wood]);
}

/** The wagon has become a packhorse. Two saddlebags, a quilt, the inn's
 * little cask and a strapped bedroll all stay inside the car's footprint. */
export function roofRack() {
  const g = new THREE.Group();
  g.name = 'tollgate-luggage';
  const hide = mat('#6e3624'), oak = mat('#a75f2f'), iron = mat('#463b42'), band = mat('#bbaa91');
  const wool = mat('#327071'), blanket = mat('#863046'), flax = mat('#e7d5b5');
  for (const side of [-1, 1]) {
    box(g, 0.075, 0.14, 2.06, 0.63 * side, 1.51, -0.4, iron);
    box(g, 1.54, 0.071, 0.12, 0, 1.59, -0.4 + 0.75 * side, iron);
  }
  box(g, 1.32, 0.08, 1.91, 0, 1.65, -0.4, oak);
  for (const side of [-1, 1]) {
    const x = side * 0.34;
    box(g, 0.63, 0.42, 0.6, x, 1.73, -0.4, hide);
    box(g, 0.66, 0.11, 0.63, x, 2.13, -0.4, oak);
    box(g, 0.11, 0.55, 0.65, x, 1.73, -0.4, iron);
    box(g, 0.15, 0.09, 0.036, x, 2, -0.067, band);
  }
  for (let i = 0; i < 3; i++) box(g, 1.17, 0.13, 0.49, 0, 1.74 + 0.13 * i, 0.19, i === 1 ? flax : blanket);
  const keg = cyl(g, 0.31, 0.31, 1.15, 0, 1.48, -1.02, oak, 12);
  keg.rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    cyl(g, 0.33, 0.33, 0.064, side * 0.45, 2.02, -1.02, band, 12).rotation.z = Math.PI / 2;
    cyl(g, 0.24, 0.24, 0.032, side * 0.58, 2.04, -1.02, hide, 12).rotation.z = Math.PI / 2;
  }
  cyl(g, 0.235, 0.235, 1.4, 0, 1.815, -0.38, wool, 10).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    cyl(g, 0.25, 0.25, 0.09, side * 0.44, 2.47, -0.38, hide, 10).rotation.z = Math.PI / 2;
    cyl(g, 0.16, 0.16, 0.024, side * 0.7, 2.5, -0.38, flax, 10).rotation.z = Math.PI / 2;
  }
  return batchSolids(g, [hide, oak, iron, band, wool, blanket, flax]);
}
