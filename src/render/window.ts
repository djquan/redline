import * as THREE from 'three';
import { box, cyl, glow, mat, sign } from './solids';

/** Thirty little brass pulls per bank, drawn together so the 300 drawers cost ten faces. */
export function cabinets(first: number) {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 600; c.height = 350;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#172322'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
  for (let n = 0; n < 30; n++) {
    const x = (n % 6) * 100, y = Math.floor(n / 6) * 70;
    ctx.fillStyle = n % 4 === 0 ? '#417573' : '#396460'; ctx.fillRect(x + 2, y + 2, 96, 66);
    ctx.fillStyle = '#78a194'; ctx.fillRect(x + 2, y + 2, 96, 3);
    ctx.fillStyle = '#c89d57'; ctx.fillRect(x + 22, y + 12, 56, 22);
    ctx.fillStyle = (n + first) % 13 === 0 ? '#ee864b' : '#f7e2bb'; ctx.fillRect(x + 26, y + 15, 48, 16);
    ctx.fillStyle = '#172322'; ctx.fillText(String(first + n).padStart(3, '0'), x + 50, y + 28);
    ctx.fillRect(x + 30, y + 48, 40, 10);
    ctx.fillStyle = '#e0ae64'; ctx.fillRect(x + 30, y + 45, 40, 7);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  box(g, 5.96, 3.7, 1.46, 0, 0, 0, mat('#233b3d'));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.4), new THREE.MeshStandardMaterial({ map }));
  front.position.set(0, 1.92, 0.74); front.receiveShadow = true; g.add(front);
  box(g, 6, 0.14, 1.6, 0, 3.7, 0, mat('#995d37'));
  return g;
}

export function nightWindow() {
  const g = new THREE.Group(), enamel = mat('#28514f'), brass = mat('#bd8541'), walnut = mat('#693622');
  box(g, 7.7, 1.16, 1.42, 0, 0, 0, enamel);
  box(g, 7.8, 0.1, 1.48, 0, 0.14, 0, brass);
  box(g, 7.98, 0.18, 1.75, 0, 1.16, 0, walnut);
  for (const x of [-3.6, 3.6]) cyl(g, 0.075, 0.075, 2.2, x, 1.34, -0.6, brass, 8);
  box(g, 7.65, 0.92, 0.28, 0, 3.39, -0.6, enamel);
  const name = sign([{ text: 'LOST PROPERTY', size: 56, color: '#ffe0a6' }], 6.8, 0.8, '#193433');
  box(g, 6.8, 0.8, 0.04, 0, 3.45, -0.44, name);
  box(g, 7.35, 0.05, 0.17, 0, 3.33, -0.6, glow('#ffd588', 1.6));
  // The clock stopped at 8:46. Its minute hand points just above the nine.
  const clock = new THREE.Group();
  clock.position.set(0, 5.1, -0.6); g.add(clock);
  const rim = cyl(clock, 0.97, 0.97, 0.22, 0, -0.11, 0, brass, 32);
  const dial = cyl(clock, 0.86, 0.86, 0.03, 0, -0.015, 0.12, glow('#ffe6b6', 0.45), 32);
  rim.rotation.x = dial.rotation.x = Math.PI / 2;
  for (const [time, length, color] of [[46 / 60, 0.72, '#782725'], [(8 + 46 / 60) / 12, 0.48, '#161c1f']] as const) {
    const hand = new THREE.Group();
    box(hand, 0.075, length, 0.06, 0, -0.04, 0.17, mat(color));
    hand.rotation.z = -time * Math.PI * 2; clock.add(hand);
  }
  cyl(g, 0.16, 0.29, 0.2, -1.6, 1.34, 0.36, brass);
  cyl(g, 0.055, 0.055, 0.1, -1.6, 1.54, 0.36, brass);
  box(g, 1.02, 0.06, 0.64, 2.3, 1.34, 0.18, mat('#f1d3a3')).rotation.y = 0.17;
  return g;
}

export function parcel() {
  const g = new THREE.Group(), red = mat('#bc3029'), metal = mat('#c9ac7b');
  box(g, 1.64, 0.92, 1.4, 0, 0, 0, mat('#314945'));
  box(g, 1.79, 0.12, 1.55, 0, 0.92, 0, mat('#865031'));
  box(g, 1.04, 0.5, 0.66, 0, 1.04, 0, red);
  box(g, 1.07, 0.05, 0.69, 0, 1.45, 0, metal);
  for (const x of [-0.2, 0.2]) box(g, 0.05, 0.14, 0.08, x, 1.54, 0, metal);
  box(g, 0.46, 0.08, 0.08, 0, 1.66, 0, mat('#25201c'));
  return g;
}

export function payphone() {
  const g = new THREE.Group(), navy = mat('#243649'), red = mat('#c32d26'), black = mat('#11151b');
  box(g, 1.55, 0.21, 1.4, 0, 0, 0, navy);
  box(g, 0.38, 2.2, 0.38, 0, 0.2, -0.43, navy);
  box(g, 1.66, 2, 0.5, 0, 1.6, -0.38, navy);
  box(g, 1.38, 1.32, 0.24, 0, 1.72, -0.05, mat('#acb6ac'));
  box(g, 0.38, 0.52, 0.05, 0.28, 2.16, 0.1, black);
  box(g, 0.16, 0.84, 0.15, -0.36, 2, 0.22, red);
  for (const y of [1.96, 2.7]) box(g, 0.31, 0.23, 0.3, -0.36, y, 0.17, red);
  box(g, 1.71, 0.43, 0.86, 0, 3.19, -0.17, sign([{ text: 'PHONE', size: 116 }], 1.71, 0.43, '#22527d'));
  return g;
}
