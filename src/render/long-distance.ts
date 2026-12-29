import * as THREE from 'three';
import { emInInk } from './window-ink';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

function palette() {
  const ink = mat('#192439'), red = mat('#ba3b2a'), jade = mat('#14625f'), cream = mat('#ffe7b5');
  const walnut = mat('#69362d'), brass = mat('#cf8c43'), gold = mat('#ffcf70');
  return { ink, red, jade, cream, walnut, brass, gold, paint: [ink, red, jade, cream, walnut, brass, gold] };
}

/** A ribbon microphone comes up through the counter for Em’s announcement. */
function microphone() {
  const stand = new THREE.Group(), ink = mat('#192439'), brass = mat('#cf8c43');
  const silver = mat('#dce3e6', { metalness: 0.28, roughness: 0.36 });
  cyl(stand, 0.28, 0.35, 0.14, 0, 0, 0, ink);
  cyl(stand, 0.08, 0.13, 0.95, 0, 0.14, 0, silver);
  for (const side of [-1, 1]) {
    box(stand, 0.08, 0.55, 0.09, 0.4 * side, 0.98, 0, brass);
    box(stand, 0.15, 0.1, 0.14, 0.36 * side, 1.49, 0, ink);
  }
  box(stand, 0.84, 0.08, 0.09, 0, 0.96, 0, brass);
  box(stand, 0.56, 0.85, 0.38, 0, 1.15, 0, silver);
  box(stand, 0.49, 0.61, 0.39, 0, 1.29, 0, ink);
  for (let i = 0; i < 5; i++) box(stand, 0.52, 0.05, 0.41, 0, 1.34 + 0.12 * i, 0, silver);
  box(stand, 0.09, 0.69, 0.42, 0, 1.24, 0, silver);
  const light = cyl(stand, 0.12, 0.16, 0.18, 0, 2, 0, glow('#ed000c', 0.68));
  light.name = 'distance-live';
  light.visible = false;
  stand.name = 'distance-mic';
  stand.visible = false;
  stand.position.set(1.2, 0.51, -0.39);
  return batchSolids(stand, [ink, brass]);
}

/** The glass catches the light at the ends, leaving a clear space for the caller's face. */
export function listeningWindow() {
  const g = new THREE.Group(), { brass, walnut, ink, jade, paint } = palette();
  const pearl = glow('#ffefb6', 0.73);
  // Leave room at the pane for two people to stand toe to toe.
  box(g, 1.8, 0.42, 0.24, 0, 0, 0, jade);
  box(g, 1.8, 0.09, 0.34, 0, 0.42, 0, brass);
  for (const side of [-1, 1]) {
    box(g, 3.04, 0.42, 1.08, 2.42 * side, 0, 0, jade);
    box(g, 3.08, 0.09, 1.41, 2.44 * side, 0.42, 0, brass);
    box(g, 0.34, 4.68, 0.73, 3.66 * side, 0, 0, walnut);
    box(g, 0.11, 4.17, 0.11, 3.67 * side, 0.41, 0.39, brass);
    for (const y of [0.54, 3.92, 4.33]) box(g, 0.58, 0.16, 0.92, 3.65 * side, y, 0, brass);
    box(g, 0.1, 3.45, 0.11, 2.52 * side, 0.5, 0.09, brass);
    for (let i = 0; i < 2; i++) box(g, 0.81, 0.81, 0.08, 3.03 * side, 1.63 + i * 0.21, 0.1 + i * 0.084, i ? jade : brass).rotation.z = Math.PI / 4;
    for (let i = 0; i < 2; i++) box(g, 0.024, 1.84, 0.015, side * (2.03 + i * 0.17), 0.67, 0.07, pearl).rotation.z = -0.23;
  }
  const cups = new THREE.Group();
  cups.name = 'distance-cups';
  cups.visible = false;
  const paper = mat('#fff2cd'), tea = mat('#a44115'), cocoa = mat('#502323');
  for (const side of [-1, 1]) {
    const x = -1.47 + side * 0.36;
    cyl(cups, 0.24, 0.17, 0.51, x, 0.51, 0.36, paper);
    cyl(cups, 0.23, 0.21, 0.15, x, 0.72, 0.36, side === 1 ? jade : walnut);
    cyl(cups, 0.22, 0.22, 0.02, x, 1.02, 0.36, side === 1 ? tea : cocoa);
  }
  g.add(emInInk(), microphone(), batchSolids(cups, [paper, tea, cocoa, jade, walnut]));
  const blind = new THREE.Group();
  blind.name = 'telephone-blind';
  for (let i = 0; i < 14; i++) {
    box(blind, 6.95, 0.25, 0.12, 0, 0.55 + i * 0.25, -0.09, jade);
    box(blind, 6.98, 0.044, 0.17, 0, 0.55 + i * 0.25, -0.07, i % 4 === 0 ? brass : ink);
  }
  box(blind, 2.65, 0.65, 0.14, 0, 1.79, 0.04, sign([{ text: ' LINE IN USE', size: 68 }], 2.65, 0.65, '#811c25', [], 0.2));
  g.add(batchSolids(blind, paint));
  blind.visible = false;
  const glass = mat('#79efff', { transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.3 });
  box(g, 7.12, 3.68, 0.04, 0, 0.48, 0, glass).castShadow = false;
  for (const side of [-1, 1]) {
    box(g, 1.45, 0.48, 0.86, 3.15 * side, 4.05, 0, ink);
    box(g, 1.31, 0.074, 0.09, 3.15 * side, 4.07, 0.44, pearl);
    box(g, 1.6, 0.14, 1.17, 3.15 * side, 4.56, 0, brass);
  }
  return batchSolids(g, paint);
}

/** Quarter-inch leads, paper tags and a different set of open jacks on each switch. */
export function callBank() {
  const g = new THREE.Group(), { jade, brass, gold, red, walnut, ink, cream, paint } = palette();
  const green = glow('#50ffcd', 0.74), amber = glow('#ffc551', 0.76);
  box(g, 5.88, 2.68, 1.32, 0, 0, 0, walnut);
  box(g, 5.94, 0.17, 1.49, 0, 2.67, 0, brass);
  box(g, 5.95, 0.21, 1.84, 0, 0.93, 0, jade);
  for (let i = 0; i < 4; i++) {
    const x = 1.44 * i - 2.16;
    box(g, 1.29, 1.28, 0.056, x, 1.24, 0.68, ink);
    box(g, 1.27, 0.63, 0.08, x, 0.17, 0.68, jade);
    box(g, 0.62, 0.14, 0.08, x, 0.54, 0.74, gold);
    box(g, 0.7, 0.17, 0.05, x, 2.21, 0.73, cream);
    for (let j = 0; j < 8; j++) {
      const dx = x - 0.44 + (j % 4) * 0.29, dy = 1.56 + Math.floor(j / 4) * 0.36;
      const lit = (i * 13 + j) % 5 === 1;
      cyl(g, 0.101, 0.101, 0.094, dx, dy, 0.75, lit ? i % 2 ? green : amber : brass, 8).rotation.x = 1.571;
      if (!lit) cyl(g, 0.054, 0.054, 0.04, dx, dy + 0.027, 0.81, ink, 7).rotation.x = 1.571;
    }
    const patch = new THREE.CatmullRomCurve3([new THREE.Vector3(x - 0.44, 1.94, 0.76),
      new THREE.Vector3(x - 0.45, 1.24, 0.98), new THREE.Vector3(x - 0.07, 0.5 + 0.11 * i, 1.01),
      new THREE.Vector3(x + 0.19, 1.12, 0.99), new THREE.Vector3(x + 0.14, 1.58, 0.78)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(patch, 16, 0.043, 5), i % 3 === 0 ? red : ink));
  }
  return batchSolids(g, paint);
}

function rotary() {
  const g = new THREE.Group(), { brass, gold, ink, red, cream, jade, paint } = palette();
  const dial = new THREE.Group(), rim = glow('#ffd486', 0.45);
  g.name = 'long-distance-dial';
  dial.name = 'number-wheel';
  g.add(dial);
  for (const [r, z, m] of [[4.08, 0, ink], [3.96, 0.21, brass], [3.74, 0.34, jade], [3.18, 0.48, cream], [2.98, 0.59, brass], [1.88, 0.7, ink], [1.65, 0.8, red]] as const) {
    cyl(g, r, r, 0.21, 0, -0.105, z, m, 64).rotation.x = 1.571;
  }
  const digit = (i: number) => sign([{ text: String(i), size: 341, color: '#251837' }], 0.58, 0.58, '#ffe5af', [], 0.08);
  for (let i = 0; i < 10; i++) {
    const a = -0.31 + i * 0.53;
    const x = Math.cos(a), y = Math.sin(a);
    cyl(dial, 0.49, 0.49, 0.11, x * 2.48, y * 2.48 - 0.055, 0.73, ink, 20).rotation.x = 1.571;
    cyl(dial, 0.376, 0.376, 0.08, x * 2.48, y * 2.48 - 0.04, 0.81, gold, 20).rotation.x = 1.571;
    cyl(dial, 0.32, 0.32, 0.07, x * 2.48, y * 2.48 - 0.035, 0.87, ink, 20).rotation.x = 1.571;
    const plate = new THREE.Mesh(new THREE.CircleGeometry(0.31, 20), digit((i + 1) % 10));
    plate.position.set(x * 3.44, y * 3.44, 0.54);
    g.add(plate);
    if (i === 1 || i === 6) {
      const hole = new THREE.Mesh(new THREE.RingGeometry(0.321, 0.391, 20), glow(i === 1 ? '#63e2ff' : '#ff7052', 1.3));
      hole.name = i === 1 ? 'distance-platform' : 'distance-home';
      hole.visible = false;
      hole.position.copy(plate.position);
      g.add(hole);
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    cyl(g, 0.06, 0.06, 0.09, 3.84 * Math.cos(a), 3.84 * Math.sin(a) - 0.045, 0.36, rim, 7).rotation.x = 1.571;
  }
  const needle = box(g, 1.34, 0.32, 0.17, 1.73, -2.27, 0.98, gold);
  needle.rotation.z = -0.84;
  box(g, 2.56, 0.81, 0.14, 0, -0.4, 0.95, sign([{ text: ' OPERATOR', size: 83 }], 2.56, 0.81, '#811c25', [], 0.21));
  for (const y of [-0.61, 0.54]) box(g, 1.96, 0.069, 0.14, 0, y, 0.95, rim);
  batchSolids(dial, paint);
  batchSolids(g, paint);
  return { face: g, dial };
}

/** A brass rotary exchange set into the far side of a window at Farragut North. */
export function longDistance() {
  const root = new THREE.Group(), { ink, walnut, brass, jade, gold, red, paint } = palette();
  const { face, dial } = rotary();
  face.position.set(22, 5.92, 0.1);
  root.add(face);
  box(root, 44, 4.74, 0.44, 22, -0.83, -0.31, jade);
  box(root, 44, 0.19, 0.81, 22, 3.81, -0.18, brass);
  const pearl = glow('#ffe1a2', 0.66), blue = glow('#51a5ef', 0.94);
  for (let i = 0; i < 22; i++) {
    const x = 1 + i * 2, d = Math.abs(x - 22), h = 4.1 + (d < 5 ? 6.4 : d < 9 ? 4.9 : d < 13 ? 3.61 : 2.27);
    box(root, 1.98, h - 3.86, 0.4, x, 3.86, -0.39, ink);
    box(root, 1.97, 0.17, 0.49, x, h, -0.37, brass);
    for (let j = 0; j < 5; j++) {
      const tint = j % 2 ? jade : (i + j) % 4 === 0 ? blue : pearl;
      box(root, 0.12, h - 4.43, 0.09, x - 0.68 + 0.34 * j, 4.15, -0.12, tint);
    }
    for (const y of [0, 2.93]) box(root, 1.78, 0.12, 0.17, x, y, 0, gold);
    box(root, 0.13, 3.79, 0.32, x - 1, 0, 0, walnut);
  }
  for (const side of [-1, 1]) {
    const x = 22 + side * 12;
    box(root, 8.14, 1.39, 0.41, x, 4.41, 0.16, walnut);
    box(root, 7.95, 1.19, 0.11, x, 4.51, 0.42, sign([{ text: side > 0 ? '  LONG DISTANCE' : ' FARRAGUT NORTH', size: 48 }], 7.95, 1.19, '#231725'));
    for (let i = 0; i < 4; i++) {
      const a = 22 + side * (3.62 + i * 0.28), z = 0.02 + i * 0.19;
      const wire = new THREE.CatmullRomCurve3([new THREE.Vector3(a, 7.9, z), new THREE.Vector3(x + side * 1.2, 7.24 - i * 0.28, z),
        new THREE.Vector3(x + side * 7, 7.73 - i * 0.31, z), new THREE.Vector3(22 + side * 21.8, 0, z)]);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 36, 0.083, 6), i === 2 ? red : ink));
    }
    for (let i = 0; i < 14; i++) {
      const h = 0.22 + 0.04 * Math.sin(i);
      box(root, 0.28, h, 1.99, 22 + side * 22, 0, 1 + i * 2, brass);
      box(root, 0.17, 0.06, 1.23, 22 + side * 22, h, 1 + i * 2, i % 3 === 1 ? pearl : blue);
    }
  }
  box(root, 44, 0.71, 0.28, 22, -0.75, 27.93, ink);
  batchSolids(root, paint);
  return { root, tick(t: number, still: boolean) {
    const phase = (t + 0.5) % 9;
    const turn = phase < 2 ? 0.5 - 0.5 * Math.cos(phase * Math.PI / 2) : phase < 3.8 ? 1 : Math.max(0, 1 - (phase - 3.8) / 2);
    dial.rotation.z = still ? 0 : -1.59 * turn;
  } };
}
