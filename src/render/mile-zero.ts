import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** Lights of the two cities far below. Baking the streets and windows together keeps
 * the cost of the view down to a single plane behind the open steelwork. */
function cityBelow() {
  const c = document.createElement('canvas');
  c.width = c.height = 1536;
  const ctx = c.getContext('2d')!, rng = new SeededRng(5280), roll = () => rng.next();
  ctx.fillStyle = '#0d1124';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.translate(768, 768);
  ctx.rotate(-0.27);
  ctx.scale(0.79, 0.79);
  for (let i = -16; i < 16; i++) for (let j = -16; j < 16; j++) {
    const x = i * 66, y = j * 66;
    const river = x - 200 * Math.sin(y / 191);
    if (Math.abs(river) < 84) continue;
    ctx.fillStyle = roll() > 0.58 ? '#28203c' : '#1f1e36';
    ctx.fillRect(x, y, 56, 56);
    const lamp = river < 0 ? ['#fabe72', '#ffa861', '#f79358'] : ['#80dad6', '#98cbff', '#709abd'];
    for (let u = 0; u < 6; u++) {
      ctx.fillStyle = lamp[Math.floor(roll() * 3)]!;
      ctx.globalAlpha = 0.29 + 0.59 * roll();
      if (roll() < 0.72) ctx.fillRect(x + 10 * u, y + 58, 3, 2);
      if (roll() < 0.65) ctx.fillRect(x + 58, y + 9 * u, 2, 4);
    }
    for (let k = 0; k < 7; k++) {
      ctx.fillStyle = '#090e21';
      ctx.globalAlpha = 0.48;
      const u = x + roll() * 36, v = y + roll() * 32;
      ctx.fillRect(u, v, 12, 20);
      if (roll() < 0.48) {
        ctx.fillStyle = lamp[2]!;
        ctx.fillRect(u, v, 8, 1.7);
      }
    }
    ctx.globalAlpha = 1;
  }
  for (const [x, y, color] of [[-353, -160, '#c6674966'], [312, 199, '#498ada65'], [378, -471, '#4c72ce48']] as const) {
    const fog = ctx.createRadialGradient(x, y, 0, x, y, 405);
    fog.addColorStop(0, color); fog.addColorStop(1, '#22182f00'); ctx.fillStyle = fog;
    ctx.fillRect(x - 410, y - 410, 820, 820);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const map = new THREE.Mesh(new THREE.PlaneGeometry(168, 168), new THREE.MeshBasicMaterial({ map: texture }));
  map.rotation.x = -Math.PI / 2;
  map.position.set(-3, -24, -10);
  return map;
}

/** Both ends of the school train are visible at the loop. The return track runs
 * parallel to the first one on its own trestle. */
export function viaduct(rows: string[]) {
  const g = new THREE.Group();
  const steel = mat('#2e314f'), red = mat('#ad412f'), rim = mat('#dea142'), deck = mat('#514151'), gold = glow('#ffc379', 0.63);
  g.add(cityBelow());
  const beams = (x: number, z: number, width: number, y: number) => {
    box(g, width, 0.81, 0.53, x, y - 0.86, z, red);
    box(g, width, 0.12, 0.56, x, y - 0.19, z, rim);
    box(g, width, 0.38, 0.4, x, y - 4.12, z, steel);
    const n = Math.ceil(width / 3.85), span = width / n;
    for (let i = 0; i < n; i++) {
      const u = x - width * 0.5 + span * (i + 0.5);
      box(g, 0.31, Math.hypot(3.4, span), 0.29, u, y - 2.33 - Math.hypot(3.4, span) / 2, z, red).rotation.z = (i % 2 ? 1 : -1) * Math.atan2(span, 3.4);
      box(g, 0.19, 3.48, 0.26, u - span * 0.5, y - 3.94, z, steel);
      box(g, 0.36, 0.12, 0.2, u, y - 0.57, z + 0.27, gold);
    }
  };
  const trestle = (x: number, z: number, height: number) => {
    for (const side of [-1, 1]) {
      box(g, 0.87, height + 21, 0.76, x + side * 2.18, -21, z, steel);
      for (let k = 0; k < 5; k++) box(g, 1.02, 0.38, 0.99, x + 2.18 * side, height - k * 4.44 - 0.72, z, red);
    }
    for (let k = 0; k < 5; k++) box(g, 0.51, 6.19, 0.47, x, height - k * 4.44 - 5.92, z, steel).rotation.z = (k % 2 ? -1 : 1) * 0.79;
  };
  // Deck edges follow the holes in the playable map, leaving the centre of each gap open.
  for (const [i, row] of rows.entries()) {
    let start = -1;
    for (let j = 0; j <= row.length; j++) {
      const edge = j < row.length && row[j] !== 'x' && (i === rows.length - 1 || rows[i + 1]![j] === 'x');
      if (edge && start < 0) start = j;
      if (!edge && start >= 0) { beams(start + j, i * 2 + 1.88, (j - start) * 2, 0); start = -1; }
    }
  }
  for (const x of [5, 21, 39]) {
    trestle(x, 20, -0.46);
    trestle(x, -7.9, -0.45);
  }
  box(g, 88, 0.59, 5.76, 17, -0.61, -9, deck);
  beams(17, -6.3, 88, 0);
  for (const z of [-10.54, -7.46]) box(g, 88, 0.16, 0.21, 17, 0, z, steel);
  // The steps run diagonally from Car Thirty to the gap ahead of the red car.
  const stair = new THREE.Group(), length = Math.hypot(6.3, 5.6);
  stair.position.set(16.39, 0, 0);
  stair.rotation.y = Math.atan2(5.6, 6.3);
  for (let i = 0; i < 18; i++) {
    const y = i * 1.39 / 17, z = -(i + 0.5) * length / 18;
    box(stair, 1.8, 0.18, 0.45, 0, y - 0.16, z, i % 2 ? steel : deck);
    if (i % 3 === 0) for (const side of [-1, 1]) {
      box(stair, 0.09, 1.1, 0.09, side * 0.84, y, z, red);
      box(stair, 0.11, 0.14, 0.11, side * 0.84, y + 1, z, gold);
    }
  }
  for (const side of [-1, 1]) for (const y of [-0.23, 1.01]) {
    box(stair, 0.13, 0.14, length, side * 0.84, y + 0.61, -length / 2, rim).rotation.x = Math.atan2(1.39, length);
  }
  g.add(stair);
  // The rails continue past the signal cabin, across the return span.
  box(g, 36, 0.59, 4, 62, -0.61, 3, deck);
  beams(62, 4.88, 36, 0);
  for (const z of [2.31, 3.66]) box(g, 36, 0.11, 0.14, 62, 0, z, rim);
  for (let i = 0; i < 42; i++) box(g, 0.39, 0.09, 2.02, 44.23 + 0.85 * i, -0.07, 3, steel);
  box(g, 32, 0.59, 6, -16, -0.61, 3, deck);
  beams(-16, 5.77, 32, 0);
  return batchSolids(g, [steel, red, rim, deck]);
}

/** A mechanical signal arm. Red is horizontal, clear is raised. */
export function stopPost() {
  const g = new THREE.Group(), dark = mat('#282431'), red = mat('#cf372a'), cream = mat('#f3e8bf');
  const iron = mat('#51546b'), brass = mat('#be8326');
  cyl(g, 0.58, 0.76, 0.91, 0, 0, 0, dark, 10);
  cyl(g, 0.19, 0.32, 6.3, 0, 0.6, 0, cream, 12);
  for (let i = 0; i < 5; i++) cyl(g, 0.36 - 0.027 * i, 0.37 - 0.027 * i, 0.33, 0, 1.05 + i * 1.07, 0, iron);
  for (let i = 0; i < 10; i++) box(g, 0.79, 0.075, 0.13, 0.32, 0.79 + 0.47 * i, -0.29, brass);
  box(g, 0.09, 4.68, 0.15, 0.72, 0.72, -0.29, brass);
  const arm = new THREE.Group();
  arm.name = 'zero-arm';
  arm.position.set(0, 6, 0);
  box(arm, 3.68, 0.79, 0.26, -1.45, -0.4, 0.18, red);
  box(arm, 0.53, 0.84, 0.29, -2.53, -0.42, 0.18, cream);
  cyl(arm, 0.64, 0.64, 0.47, 0, -0.235, 0.29, dark, 16).rotation.x = Math.PI / 2;
  for (const [color, pos] of [['red', '#ff3828'], ['green', '#6bf6b3']] as const) {
    const lamp = cyl(arm, 0.4, 0.4, 0.14, 0, -0.07, 0.57, glow(pos, 2.15), 16);
    lamp.name = 'zero-' + color;
    lamp.visible = color === 'red';
    lamp.rotation.x = Math.PI / 2;
  }
  g.add(batchSolids(arm, [dark, cream, red]));
  box(g, 1.28, 1.17, 0.16, 0, 1.51, 0.35, sign([{ text: '  0', size: 336 }], 1.28, 1.17, '#152848'));
  return batchSolids(g, [dark, brass, cream, iron]);
}

export function lampRoom() {
  const g = new THREE.Group(), oak = mat('#713d36'), iron = mat('#392f43'), trim = mat('#dca14b');
  const light = glow('#ffd694', 0.68), stone = mat('#716071'), paint = mat('#255265');
  box(g, 7.24, 1.08, 3.59, 0, 0, 0, stone);
  box(g, 7.1, 3.5, 3.5, 0, 1, 0, oak);
  box(g, 7.4, 0.16, 3.7, 0, 2.11, 0, trim);
  for (let i = 0; i < 7; i++) {
    box(g, 0.87, 1.62, 3.56, i - 3, 2.49, 0, light);
    box(g, 0.93, 0.11, 3.7, i - 3, 3.48, 0, paint);
    box(g, 0.93, 1.18, 3.6, i - 3, 0.92, 0, paint);
  }
  for (const x of [-3.53, 3.53]) for (const z of [-1.74, 1.74]) box(g, 0.23, 4.66, 0.24, x, 0, z, iron);
  for (const side of [-1, 1]) for (let k = 0; k < 6; k++) box(g, 8.19, 0.23, 0.63, 0, 5.81 - k * 0.27, side * (k + 0.38) * 0.41, k % 2 ? iron : paint).rotation.x = side * 0.6;
  box(g, 8.25, 0.4, 0.41, 0, 5.9, 0, iron);
  box(g, 6.32, 1.03, 0.13, 0, 3.93, 2.47, sign([{ text: 'MILE ZERO', size: 62 }], 6.32, 1.03, '#0f363c'));
  return batchSolids(g, [oak, iron, trim, paint, stone]);
}
