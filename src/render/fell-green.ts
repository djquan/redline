import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

type Paint = THREE.MeshStandardMaterial;

function lump(g: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, m: Paint) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), m);
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
}

/** Three ewes with brass ear tags. The hurdles stand after the flock leaves. */
export function hurdles() {
  const fence = new THREE.Group();
  const oak = mat('#a26e4f'), rail = mat('#775045');
  for (const x of [-2.82, 0, 2.82]) for (const z of [-1.6, 1.6]) box(fence, 0.16, 1.22, 0.17, x, 0, z, oak);
  for (const z of [-1.6, 1.6]) for (const y of [0.26, 0.78]) box(fence, 5.8, 0.14, 0.11, 0, y, z, rail);
  for (const x of [-2.82, 2.82]) for (const y of [0.26, 0.78]) box(fence, 0.11, 0.14, 3.28, x, y, 0, rail);
  const flock = ewes(false).flock;
  flock.name = 'fell-flock';
  fence.add(flock);
  return batchSolids(fence, [oak, rail]);
}

export function ewes(trotting: boolean) {
  const flock = new THREE.Group(), legs: { leg: THREE.Mesh; phase: number }[] = [];
  const coal = mat('#352b32'), eye = mat('#0f0e18'), tag = mat('#ffc542');
  const wool = [mat('#f9ead3'), mat('#cba982'), mat('#fffbe7')];
  for (const [i, fleece] of wool.entries()) {
    const e = new THREE.Group();
    e.position.set((i - 1) * 1.77, 0, i === 1 ? -0.6 : 0.29);
    e.rotation.y = [0.87, -0.55, -0.32][i]!;
    if (!trotting && i === 2) {
      // The oldest leans over the near rail. Keep her muzzle as a mark after batching.
      e.position.z = 0.68;
      const lip = new THREE.Object3D();
      lip.name = 'ewe-muzzle';
      lip.position.set(0, 0.98, 1.1);
      e.add(lip);
    }
    if (trotting) {
      e.name = 'ewe-' + i;
      e.position.set((i - 1) * 1.61, 0, i === 1 ? 0.73 : -0.34);
      e.rotation.y = 0.17;
    }
    for (const s of [-1, 1]) for (const f of [-1, 1]) {
      const leg = cyl(e, 0.095, 0.069, 0.59, s * 0.31, 0, f * 0.45, coal, 6);
      if (trotting) {
        leg.name = 'leg';
        leg.geometry.translate(0, -0.295, 0);
        leg.position.y += 0.295;
        legs.push({ leg, phase: 1.21 * i + (s === f ? 0 : Math.PI) });
      }
    }
    lump(e, 0, 0.82, 0, 0.61, 0.61, 0.88, fleece);
    for (let j = 0; j < 3; j++) for (const s of [-1, 1]) lump(e, s * 0.35, 1.02, (j - 1) * 0.39, 0.29, 0.36, 0.41, fleece);
    lump(e, 0, 1.02, -0.83, 0.2, 0.25, 0.2, fleece);
    lump(e, 0, 1.12, 0.78, 0.32, 0.43, 0.32, coal).rotation.x = -0.43;
    lump(e, 0, 1.49, 0.7, 0.35, 0.21, 0.32, fleece);
    for (const s of [-1, 1]) {
      lump(e, s * 0.4, 1.29, 0.66, 0.24, 0.08, 0.11, coal).rotation.z = -s * 0.3;
      lump(e, s * 0.21, 1.18, 1, 0.05, 0.065, 0.05, eye);
    }
    box(e, 0.12, 0.16, 0.05, 0.51, 1.07, 0.73, tag);
    flock.add(trotting ? batchSolids(e, [fleece, coal, eye, tag]) : e);
  }
  if (!trotting) batchSolids(flock, [...wool, coal, eye, tag]);
  return { flock, trot(t: number, strength: number) {
    for (const { leg, phase } of legs) leg.rotation.x = Math.sin(13 * t + phase) * strength * 0.52;
    for (const [i, body] of flock.children.entries()) body.position.y = Math.abs(Math.sin(13 * t + i * 1.21)) * 0.11 * strength;
  } };
}

/** Some of the clocks installed in old-world stations still have the little red hand for missed connections. */
export function fallenClock() {
  const roof = new THREE.Group(), head = new THREE.Group(), stone = mat('#766366'), slate = mat('#37374d');
  const brass = mat('#d59338'), blue = mat('#254259'), red = mat('#b63e30'), cream = glow('#fff1ae', 0.7);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.44;
    box(roof, 1.41, 2.38 + x * 0.21, 3.29, x, 0, 0, stone);
    for (const s of [-1, 1]) box(roof, 1.52, 0.22, 2.46, x, 2.43 + x * 0.21, s * 0.97, slate).rotation.set(s * 0.56, 0, 0.21);
  }
  head.position.set(0.32, 2.12, 0.42);
  head.rotation.z = 0.21;
  head.rotation.y = 0.32;
  for (const x of [-1.32, 1.32]) box(head, 0.31, 2.73, 0.37, x, 0, 0, blue);
  for (const [r, z, m] of [[2.04, 0, blue], [1.92, 0.26, brass], [1.8, 0.32, cream]] as const) {
    cyl(head, r, r, 0.44, 0, 2.33, z, m, 32).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    box(head, 0.11, 0.3, 0.09, 1.53 * Math.sin(a), 2.4 + 1.53 * Math.cos(a), 0.55, blue).rotation.z = -a;
  }
  for (const [a, len, m] of [[Math.PI / 3, 0.96, blue], [-Math.PI / 3, 1.35, blue], [Math.PI, 1.58, red]] as const) {
    box(head, m === red ? 0.05 : 0.12, len, 0.09, -len / 2 * Math.sin(a), 2.55 + len / 2 * (Math.cos(a) - 1), 0.65, m).rotation.z = a;
  }
  cyl(head, 0.19, 0.19, 0.3, 0, 2.4, 0.72, brass).rotation.x = Math.PI / 2;
  box(head, 4.24, 0.94, 0.12, 0, -0.34, 2.07, sign([{ text: 'LOW FELL', size: 78 }], 4.24, 0.94, '#184354'));
  const coat = new THREE.Group(), rain = mat('#db8231'), lining = mat('#4b303b');
  coat.name = 'fell-coat';
  coat.position.set(-1.85, 0.39, 2.26);
  coat.visible = false;
  for (const side of [-1, 1]) {
    box(coat, 0.52, 1.82, 0.19, side * 0.23, -1.72, 0, rain).rotation.z = side * 0.09;
    box(coat, 0.25, 1.1, 0.26, side * 0.55, -1.2, 0, rain).rotation.z = side * 0.19;
  }
  box(coat, 0.39, 0.57, 0.06, 0.26, -1.25, 0.15, mat('#f6eac3')).rotation.z = 0.12;
  box(coat, 0.58, 0.23, 0.35, 0, 0, 0, lining);
  head.add(batchSolids(coat, [rain, lining]));
  roof.add(head);
  return batchSolids(roof, [blue, red, stone, slate, brass]);
}

export function seedBins() {
  const g = new THREE.Group(), trays = new THREE.Group();
  const dark = mat('#483138'), oak = mat('#ad7550'), seed = mat('#c28b4a'), shoot = mat('#92ad58');
  for (const x of [-1.75, 1.75]) for (const z of [-0.64, 0.64]) box(g, 0.2, 0.94, 0.18, x, 0, z, dark);
  box(g, 3.96, 0.21, 1.94, 0, 0.85, 0, oak);
  for (const x of [-0.95, 0.95]) {
    box(trays, 1.83, 0.18, 1.67, x, 1.05, 0, dark);
    for (const s of [-1, 1]) {
      box(trays, 1.81, 0.34, 0.11, x, 1.16, s * 0.8, oak);
      box(trays, 0.1, 0.42, 1.65, x + s * 0.87, 1.16, 0, oak);
    }
    for (let i = 0; i < 9; i++) {
      const u = x + (i % 3 - 1) * 0.5, v = (Math.floor(i / 3) - 1) * 0.48;
      lump(trays, u, 1.45, v, 0.24, 0.23, 0.27, seed);
      lump(trays, u, 1.7, v, 0.085, 0.19, 0.065, shoot).rotation.z = 0.58;
    }
  }
  trays.name = 'fell-seed';
  g.add(batchSolids(trays, [dark, oak, seed, shoot]));
  return batchSolids(g, [dark, oak]);
}

export function fieldCamera() {
  const g = new THREE.Group(), plates = new THREE.Group();
  const bellows = new THREE.Group();
  bellows.name = 'fell-bellows';
  bellows.position.x = -0.82;
  g.add(bellows);
  const iron = mat('#242032'), brass = mat('#dda551'), rose = mat('#763e2c'), glass = mat('#61969e');
  for (const x of [-0.81, 0.81]) box(g, 0.11, 1.95, 0.11, x - 0.82, 0, 0, rose).rotation.z = x * 0.55;
  box(g, 0.11, 2.02, 0.11, -0.82, -0.01, -0.32, rose).rotation.x = 0.38;
  for (let i = 0; i < 8; i++) box(bellows, 1.25 - i * 0.05, 1.18 - i * 0.05, 0.14, 0, 1.71 + i * 0.025, i * 0.14 - 0.59, i % 2 ? iron : rose);
  for (const [z, r, m] of [[0.5, 0.46, brass], [0.6, 0.35, iron], [0.76, 0.25, glass]] as const) cyl(bellows, r, r, 0.24, 0, 2.17, z, m, 10).rotation.x = Math.PI / 2;
  batchSolids(bellows, [iron, rose, brass, glass]);
  box(g, 1.45, 0.8, 1.68, 1, 0, 0, rose);
  for (let i = 0; i < 9; i++) box(plates, 1.14, 1.16, 0.08, 1, 0.73 + (i % 3) * 0.08, i * 0.16 - 0.67, i % 2 ? glass : iron).rotation.x = -0.12;
  plates.name = 'fell-plates';
  g.add(batchSolids(plates, [glass, iron]));
  return batchSolids(g, [iron, rose, brass, glass]);
}
