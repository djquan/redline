import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import { box, cyl, glow, mat, sign } from './solids';

/** One continuous skyline behind the glass. A few of the houses have their lights on twice. */
function cityLights() {
  const canvas = document.createElement('canvas');
  const w = canvas.width = 2048, h = canvas.height = 160;
  const g = canvas.getContext('2d')!, rng = new SeededRng(847);
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0d1838'); sky.addColorStop(0.6, '#8670a1'); sky.addColorStop(1, '#ebb395');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffebbb';
  for (let i = 0; i < 190; i++) g.fillRect(rng.next() * w, rng.next() * 69, 2, 2);
  g.beginPath(); g.arc(1015, 48, 29, 0, Math.PI * 2); g.fill();
  for (const [color, base] of [['#45446d', 20], ['#1a213d', 55], ['#11172c', 87]] as const) {
    for (let x = 0; x < w;) {
      const y = base + Math.floor(rng.next() * 55), width = 18 + Math.floor(rng.next() * 31);
      g.fillStyle = color;
      g.fillRect(x, y, width, h - y);
      if (rng.next() < 0.4) g.fillRect(x + 6, y - 8, 6, 8);
      for (let i = x + 4; i < x + width - 5; i += 9) for (let j = y + 5; j < h; j += 11) {
        if (rng.next() > 0.34) continue;
        g.fillStyle = rng.next() < 0.83 ? '#ffca75' : '#70c5cd';
        g.fillRect(i, j, 5, 7);
      }
      x += width;
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 2;
  const view = new THREE.Mesh(new THREE.PlaneGeometry(72, 2.7), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  view.name = 'city-lights';
  view.position.set(0, 3.08, 0.65);
  return view;
}

/** The camera looks over a cutaway on the near side. The far wall sits outside the playable squares. */
export function lastCar() {
  const g = new THREE.Group(), lacquer = mat('#702532'), wall = mat('#184346'), iron = mat('#131625');
  const brass = mat('#cb923d', { metalness: 0.28, roughness: 0.42 }), lamp = glow('#ffca73', 1.5);
  const amber = glow('#ed7835', 0.7), pane = mat('#192640');
  const plate = sign([{ text: '8:47   LAST CAR', size: 51, color: '#ffce72' }], 4.5, 0.65, '#1a191e');
  box(g, 72, 6.18, 0.54, 0, -0.85, 0.34, wall);
  box(g, 72, 1.65, 0.26, 0, 0, 0.66, lacquer);
  g.add(cityLights());
  for (const y of [0.19, 1.48, 1.72, 4.36, 5.22]) box(g, 72, 0.08, 0.22, 0, y, 0.82, brass);
  box(g, 72, 0.27, 1.12, 0, 5.31, 0.54, iron);
  // The doors open into the gaps between the seats in the far row.
  const doors = [-31, -24, -16, -6, 4, 13, 22, 31];
  for (const [i, x] of doors.entries()) {
    box(g, 3.85, 4.52, 0.28, x, 0, 0.81, iron);
    for (const d of [-1, 1]) {
      const door = x + d * 0.92;
      const edge = doors[i + d] === undefined ? 36 * d : (x + doors[i + d]!) / 2;
      const width = Math.abs(edge - x) - 2, middle = x + d * (2 + width / 2);
      for (const post of [x + d * 2, edge - d * 0.14]) {
        box(g, 0.28, 5.18, 0.31, post, 0, 0.82, wall);
        box(g, 0.06, 5.18, 0.12, post, 0.08, 1, brass);
      }
      box(g, 1.76, 4.36, 0.18, door, 0.06, 0.93, lacquer);
      box(g, 1.31, 2.28, 0.09, door, 1.73, 1.03, brass);
      box(g, 1.16, 2.08, 0.1, door, 1.83, 1.04, pane);
      box(g, 0.12, 0.7, 0.13, x + d * 0.26, 1.13, 1.08, brass);
      box(g, width, 0.09, 0.25, middle, 3.98, 0.76, iron);
      box(g, width - 0.72, 0.26, 0.23, middle, 4.67, 0.79, lamp);
      for (let j = -1; j <= 1; j++) box(g, (width - 0.85) / 3, 0.83, 0.09, middle + j * ((width - 0.42) / 3), 0.4, 0.78, wall);
    }
    box(g, 4.4, 0.69, 0.13, x, 4.5, 1.04, iron);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(4.25, 0.62), plate);
    label.position.set(x, 4.84, 1.12); g.add(label);
    box(g, 3.8, 0.1, 0.7, x, 0.02, 1.28, brass);
  }
  box(g, 72, 0.96, 14.34, 0, -1, 8, iron);
  box(g, 72, 0.75, 0.21, 0, -0.75, 15.12, lacquer);
  for (const y of [-0.72, -0.14]) box(g, 72, 0.05, 0.25, 0, y, 15.16, brass);
  for (let x = -34; x < 36; x += 4) box(g, 0.45, 0.19, 0.14, x, -0.5, 15.25, amber);
  return g;
}

export function velvetSeat() {
  const g = new THREE.Group(), velvet = mat('#a72c40'), frame = mat('#372337'), trim = mat('#d49547');
  box(g, 3.7, 0.52, 1.39, 0, 0, 0, frame);
  box(g, 3.7, 1.1, 0.28, 0, 0.47, -0.65, frame);
  for (const x of [-0.88, 0.88]) {
    box(g, 1.65, 0.25, 1.29, x, 0.52, 0.08, velvet);
    box(g, 1.65, 0.82, 0.26, x, 0.76, -0.45, velvet);
  }
  for (const x of [-1.78, 1.78]) box(g, 0.11, 0.27, 1.18, x, 0.73, 0, trim);
  box(g, 3.71, 0.07, 0.46, 0, 1.57, -0.53, trim);
  return g;
}

export function handrail() {
  const g = new THREE.Group(), brass = mat('#e2aa51'), iron = mat('#322337');
  cyl(g, 0.28, 0.43, 0.29, 0, 0, 0, iron);
  cyl(g, 0.1, 0.14, 2.77, 0, 0.25, 0, brass);
  cyl(g, 0.19, 0.19, 0.65, 0, 1.27, 0, iron);
  cyl(g, 0.22, 0.13, 0.18, 0, 2.94, 0, brass);
  return g;
}
