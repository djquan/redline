import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';
import { dial } from './mementos';
import { PhoneCord } from './whitlocks';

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
  if (first === 31) g.name = 'orchard-bank';
  if (first === 121) for (const number of [147, 148]) {
    const drawer = new THREE.Group();
    drawer.name = 'drawer-' + number;
    drawer.visible = false;
    drawer.position.set(number === 147 ? -0.48 : 0.48, 0.24, 0.89);
    g.add(drawer);
    const brass = mat('#e1ac58'), oak = mat('#91432b'), frontPaint = mat('#396460');
    box(drawer, 0.92, 0.12, 1.31, 0, 0, 0.46, oak);
    for (const x of [-0.42, 0.42]) box(drawer, 0.09, 0.45, 1.3, x, 0.1, 0.46, oak);
    box(drawer, 0.71, 0.43, 1.1, 0, 0.12, 0.45, mat('#faeec5'));
    box(drawer, 0.3, 0.03, 0.99, 0, 0.56, 0.46, mat(number === 147 ? '#6799ea' : '#cb5231')).rotation.y = 0.16;
    box(drawer, 0.96, 0.63, 0.16, 0, 0, 1.14, frontPaint);
    box(drawer, 0.87, 0.39, 0.034, 0, 0.215, 1.227, brass);
    box(drawer, 0.83, 0.36, 0.05, 0, 0.23, 1.25, sign([{ text: String(number), size: 163, color: '#24181a' }], 0.83, 0.36, '#ffda8e'));
    box(drawer, 0.49, 0.08, 0.16, 0, 0.1, 1.29, brass);
    batchSolids(drawer, [oak, brass, frontPaint]);
  }
  if (first === 91) {
    const drawer = box(g, 0.94, 0.62, 0.36, -1.52, 2.3, 0.91, mat('#995d37'));
    drawer.name = 'drawer-w';
    box(g, 0.78, 0.42, 0.025, -1.52, 2.46, 1.1, sign([{ text: 'W', size: 228, color: '#312016' }], 0.78, 0.42, '#ffda8e'));
    box(g, 0.39, 0.06, 0.12, -1.52, 2.35, 1.14, mat('#e2b75a'));
  }
  return g;
}

/** Unclaimed luggage and studio equipment cases have a different silhouette from loot. */
export function suitcase(variant: number, face = '') {
  const g = new THREE.Group(), trim = mat('#342729'), fabric = mat(['#477174', '#884744', '#876a38'][variant % 3]!);
  g.name = 'suitcase';
  for (const x of [-0.45, 0.45]) {
    box(g, 0.18, 0.2, 0.24, x, 0, 0, trim);
    box(g, 0.055, 0.53, 0.07, x * 0.58, 1.6, -0.22, trim);
  }
  box(g, 1.28, 1.52, 0.72, 0, 0.16, 0, fabric).name = face;
  box(g, 1.01, 0.76, 0.12, 0, 0.36, 0.4, fabric);
  box(g, 1.04, 0.05, 0.14, 0, 1.04, 0.4, trim);
  box(g, 0.66, 0.11, 0.12, 0, 2.11, -0.22, trim);
  const tag = mat('#f9dfab');
  box(g, 0.27, 0.43, 0.04, 0.29, 1.34, 0.39, tag).rotation.z = -0.22;
  return batchSolids(g, [trim, fabric, tag]);
}

export function nightWindow() {
  const g = new THREE.Group(), enamel = mat('#28514f'), brass = mat('#bd8541'), walnut = mat('#693622');
  box(g, 7.7, 1.16, 1.42, 0, 0, 0, enamel);
  box(g, 7.8, 0.1, 1.48, 0, 0.14, 0, brass);
  box(g, 7.98, 0.18, 1.75, 0, 1.16, 0, walnut);
  for (const x of [-3.6, 3.6]) cyl(g, 0.075, 0.075, 2.95, x, 1.34, -0.6, brass, 8);
  box(g, 7.65, 0.92, 0.28, 0, 4.14, -0.6, enamel);
  const name = sign([{ text: 'LOST PROPERTY', size: 56, color: '#ffe0a6' }], 6.8, 0.8, '#193433');
  box(g, 6.8, 0.8, 0.04, 0, 4.2, -0.44, name);
  box(g, 7.35, 0.05, 0.17, 0, 4.08, -0.6, glow('#ffd588', 1.6));
  // The clock stopped at 8:46. Its minute hand points just above the nine.
  const clock = new THREE.Group();
  clock.position.set(0, 5.85, -0.6); g.add(clock);
  const rim = cyl(clock, 0.97, 0.97, 0.22, 0, -0.11, 0, brass, 32);
  const dial = cyl(clock, 0.86, 0.86, 0.03, 0, -0.015, 0.12, glow('#ffe6b6', 0.45), 32);
  rim.rotation.x = dial.rotation.x = Math.PI / 2;
  for (const [time, length, color] of [[46 / 60, 0.72, '#782725'], [(8 + 46 / 60) / 12, 0.48, '#161c1f']] as const) {
    const hand = new THREE.Group();
    box(hand, 0.075, length, 0.06, 0, -0.04, 0.17, mat(color));
    hand.rotation.z = -time * Math.PI * 2; clock.add(hand);
  }
  cyl(g, 0.16, 0.29, 0.2, -1.6, 1.34, 0.36, brass).name = 'service-bell';
  cyl(g, 0.055, 0.055, 0.1, -1.6, 1.54, 0.36, brass);
  // The watch and its claim card sit beside the bell.
  const watch = new THREE.Group();
  watch.name = 'unclaimed-minute';
  watch.position.set(-0.52, 1.34, 0.22);
  g.add(watch);
  cyl(watch, 0.35, 0.35, 0.11, 0, 0, 0, brass, 20);
  cyl(watch, 0.29, 0.29, 0.02, 0, 0.11, 0, glow('#fff3cd', 0.32), 20);
  box(watch, 0.22, 0.02, 0.035, -0.1, 0.13, -0.01, enamel);
  box(watch, 0.04, 0.02, 0.17, 0, 0.13, -0.08, enamel);
  box(watch, 0.56, 0.025, 0.035, 0.6, 0.025, 0, brass);
  box(watch, 1.25, 0.045, 0.68, 1.48, 0, 0, mat('#ffb4b5')).rotation.y = -0.12;
  box(g, 1.02, 0.06, 0.64, 2.3, 1.34, 0.18, mat('#f1d3a3')).rotation.y = 0.17;
  return g;
}

export function parcel() {
  const g = new THREE.Group(), red = mat('#bc3029'), metal = mat('#c9ac7b');
  g.name = 'lunch-tin';
  const boxPaint = mat('#314945'), wood = mat('#865031'), handle = mat('#25201c');
  box(g, 1.64, 0.92, 1.4, 0, 0, 0, boxPaint);
  box(g, 1.79, 0.12, 1.55, 0, 0.92, 0, wood);
  box(g, 1.04, 0.5, 0.66, 0, 1.04, 0, red);
  box(g, 1.07, 0.05, 0.69, 0, 1.45, 0, metal);
  for (const x of [-0.2, 0.2]) box(g, 0.05, 0.14, 0.08, x, 1.54, 0, metal);
  box(g, 0.46, 0.08, 0.08, 0, 1.66, 0, handle);
  return batchSolids(g, [red, metal, boxPaint, wood, handle]);
}

export function payphone(service?: 'platform' | 'message' | 'fixed') {
  const line = service === 'fixed' ? undefined : service;
  const red = line === 'message';
  const g = new THREE.Group(), enamel = mat(red ? '#c51d32' : '#21568c'), handset = mat(red ? '#ff3744' : '#3198dd'), black = mat('#11151b');
  g.name = line ? line + '-phone' : 'payphone';
  box(g, 1.55, 0.21, 1.4, 0, 0, 0, enamel);
  box(g, 0.38, 1.62, 0.38, 0, 0.2, -0.43, enamel);
  const casing = box(g, 1.66, 2, 0.5, 0, 1.04, -0.38, enamel);
  if (line) casing.name = 'enamel';
  const panel = mat('#acb6ac');
  box(g, 1.38, 1.32, 0.24, 0, 1.16, -0.05, panel);
  const chrome = mat('#d9d3be');
  box(g, 0.55, 0.78, 0.05, 0.28, 1.41, 0.1, black);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    box(g, 0.128, 0.13, 0.08, 0.115 + col * 0.165, 1.45 + row * 0.181, 0.15, chrome);
  }
  box(g, 0.45, 0.06, 0.05, 0.28, 2.27, 0.1, black);
  box(g, 0.44, 0.07, 0.32, -0.36, 2.03, 0.18, black);
  const receiver = new THREE.Group(), cord = new PhoneCord();
  receiver.name = line ? line + '-handset' : 'blue-receiver';
  box(receiver, 0.17, 0.81, 0.17, 0, -0.405, 0, handset);
  for (const y of [-0.35, 0.35]) {
    cyl(receiver, 0.16, 0.13, 0.27, 0, y - 0.135, -0.075, handset).rotation.x = -Math.PI / 2;
    cyl(receiver, 0.138, 0.138, 0.035, 0, y - 0.0175, -0.21, black).rotation.x = Math.PI / 2;
  }
  receiver.position.set(-0.36, 1.84, 0.37);
  cord.connect(receiver);
  if (service === 'fixed') {
    // Keep the resting curve of the working phone, baked into the casing.
    receiver.name = '';
    g.add(receiver);
    // The ends meet the hook or another segment, so omit the hidden caps.
    const wire = new THREE.CylinderGeometry(0.023, 0.023, 1, 5, 1, true);
    for (let i = 0; i < cord.count; i++) {
      const segment = new THREE.Mesh(wire, black);
      cord.getMatrixAt(i, segment.matrix);
      segment.matrixAutoUpdate = false;
      segment.castShadow = segment.receiveShadow = true;
      g.add(segment);
    }
  } else g.add(batchSolids(receiver, [handset, black]), cord);
  box(g, 1.71, 0.43, 0.86, 0, 2.63, -0.17, enamel);
  const text = line ? red ? ' MESSAGES' : ' PLATFORM' : 'LOCAL   10¢';
  const rate = new THREE.Mesh(new THREE.PlaneGeometry(1.59, 0.36), sign([{ text, size: 108 }], 1.59, 0.36, red ? '#83182c' : '#143360'));
  rate.position.set(0, 2.845, 0.265); g.add(rate);
  if (service) return batchSolids(g, [chrome, black, enamel, panel, handset]);
  // An old coat hook on the casing, just wide enough for Arthur’s watch.
  cyl(g, 0.044, 0.044, 0.21, 0.9, 2.02, -0.29, chrome, 8).rotation.z = Math.PI / 2;
  const watch = dial(true);
  watch.rotation.y = Math.PI / 2;
  watch.position.set(0.91, 1.86, -0.29);
  watch.scale.setScalar(1.34);
  watch.visible = false;
  g.add(watch);
  return batchSolids(g, [chrome, black, enamel, panel]);
}
