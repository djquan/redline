import * as THREE from 'three';
import { box, cyl, glow, mat, sign } from './solids';

/** The back of the studio. The city is on the wrong side of the glass. */
export function controlRoom() {
  const g = new THREE.Group(), wood = mat('#66372c'), felt = mat('#29404b'), dark = mat('#16212b');
  const blue = glow('#24516c', 0.44), cream = glow('#ffe4a6', 0.92), amber = glow('#f09451', 0.75);
  box(g, 19.9, 5.4, 0.6, 0, 0, 0, wood);
  for (let i = -9; i <= 9; i++) box(g, 0.89, 5.1, 0.25, i, 0.15, 0.35, felt);
  box(g, 13, 3.75, 0.2, 0, 1.2, 0.51, dark);
  box(g, 12.6, 3.4, 0.09, 0, 1.35, 0.65, blue);
  for (let i = -7; i <= 7; i++) {
    const floors = 2 + (i * i + 2 * i + 4) % 6;
    box(g, 0.84, floors * 0.39, 0.05, i * 0.84, 1.36, 0.72, dark);
    for (let j = 0; j < floors; j++) for (const side of [-1, 1]) {
      if ((i * i + j + side) % 3) box(g, 0.17, 0.14, 0.04, i * 0.84 + side * 0.17, 1.47 + j * 0.39, 0.76, j % 3 ? cream : amber);
    }
  }
  for (const x of [-4.9, -2.5, 0, 2.5, 4.9]) box(g, 0.1, 3.5, 0.13, x, 1.35, 0.84, wood);
  box(g, 13.6, 0.22, 0.63, 0, 1.13, 0.74, wood);
  for (const x of [-8, 8]) {
    box(g, 2.1, 3.2, 0.6, x, 1, 0.54, dark);
    for (const [y, radius] of [[3.3, 0.42], [2, 0.75]] as const) {
      cyl(g, radius, radius, 0.19, x, y, 0.94, wood, 24).rotation.x = Math.PI / 2;
      cyl(g, radius * 0.83, radius * 0.83, 0.21, x, y, 1, dark, 24).rotation.x = Math.PI / 2;
    }
  }
  box(g, 5.72, 1.6, 0.21, 0, 4.27, 0.94, sign([{ text: 'PRIVATE', size: 91, color: '#b0e0eb' }], 5.72, 1.6, '#193746'));
  const live = new THREE.Group();
  live.name = 'on-air';
  box(live, 5.6, 1.48, 0.1, 0, 4.33, 1.1, sign([{ text: 'ON  AIR', size: 103 }], 5.6, 1.48, '#bc203b'));
  const lamp = new THREE.PointLight('#f5315b', 53, 15, 1.7);
  lamp.position.set(0, 4, 2.8);
  live.add(lamp);
  g.add(live);
  return g;
}

/** The receiver on the hood of the Siding cab. */
export function taxiRadio() {
  const radio = new THREE.Group();
  radio.name = 'taxi-radio';
  radio.visible = false;
  radio.position.set(0, 0.7, 1.5);
  radio.rotation.y = Math.PI / 5;
  const brass = mat('#e0ac67'), trim = mat('#432d27');
  box(radio, 1.36, 0.83, 0.49, 0, 0, 0, mat('#8e3026'));
  box(radio, 1.24, 0.67, 0.03, 0, 0.08, 0.26, trim);
  for (let i = 0; i < 6; i++) box(radio, 0.53, 0.045, 0.03, -0.29, 0.18 + i * 0.09, 0.29, brass);
  box(radio, 0.49, 0.2, 0.05, 0.29, 0.44, 0.29, glow('#ffb640', 1.6));
  box(radio, 0.035, 0.2, 0.02, 0.21, 0.44, 0.32, trim);
  for (const x of [0.15, 0.43]) cyl(radio, 0.11, 0.11, 0.09, x, 0.26, 0.29, brass, 12).rotation.x = Math.PI / 2;
  const aerial = cyl(radio, 0.018, 0.025, 0.95, -0.45, 0.79, 0, brass, 8);
  aerial.rotation.z = 0.35;
  radio.add(new THREE.PointLight('#ffb331', 1.5, 3, 1.5));
  return radio;
}

export function mixingDesk() {
  const g = new THREE.Group(), wood = mat('#8e4b35'), ink = mat('#252734'), teal = mat('#3d6261');
  g.name = 'mixing-desk';
  const white = mat('#ffedce'), red = glow('#ff4434', 0.95), light = glow('#ffbc58', 1.4);
  box(g, 7.9, 1.2, 1.8, 0, 0, 0, wood);
  box(g, 7.6, 0.14, 1.72, 0, 1.2, 0, teal);
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 0.32;
    box(g, 0.07, 0.04, 1.02, x, 1.34, 0.16, ink);
    box(g, 0.23, 0.12, 0.17, x, 1.38, 0.5 - (i * i + i) % 7 * 0.11, i % 4 ? white : red);
    cyl(g, 0.09, 0.1, 0.14, x, 1.34, -0.59, i % 3 ? ink : light);
  }
  for (const x of [-2.92, 2.92]) {
    cyl(g, 0.74, 0.75, 0.13, x, 1.35, 0, ink, 32);
    cyl(g, 0.25, 0.25, 0.06, x, 1.48, 0, red);
    cyl(g, 0.08, 0.08, 0.12, x, 1.5, 0, white);
  }
  for (const x of [-2, 2]) {
    cyl(g, 0.07, 0.09, 1.7, x, 1.33, -0.65, ink);
    box(g, 0.5, 0.7, 0.48, x, 2.48, -0.65, white);
    for (let i = 0; i < 5; i++) box(g, 0.44, 0.06, 0.06, x, 2.57 + i * 0.12, -0.41, ink);
  }
  return g;
}
