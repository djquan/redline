import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** Reuse the strip light, rails and reflections across all the windows. */
function carriageGlass() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 120;
  const g = canvas.getContext('2d')!;
  const color = g.createLinearGradient(0, 0, 0, 120);
  color.addColorStop(0, '#ffc375'); color.addColorStop(0.38, '#ffedc3'); color.addColorStop(1, '#d69259');
  g.fillStyle = color; g.fillRect(0, 0, 256, 120);
  g.fillStyle = '#fffee0'; g.fillRect(0, 6, 256, 7);
  g.fillStyle = '#6b364e40';
  for (const x of [65, 190]) {
    g.fillRect(x, 0, 6, 120);
    g.fillRect(x + 3, 0, 2, 120);
  }
  g.fillRect(0, 93, 256, 27);
  g.fillStyle = '#ffffdda0';
  for (const x of [55, 92, 232]) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 13, 0); g.lineTo(x - 53, 120); g.lineTo(x - 66, 120); g.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map });
}

/** The two moving leaves uncover the floor, far doors and poles of the vestibule. */
function vestibule() {
  const canvas = document.createElement('canvas');
  canvas.width = 192; canvas.height = 224;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#242333'; g.fillRect(0, 0, 192, 224);
  g.fillStyle = '#675247'; g.fillRect(9, 8, 174, 139);
  g.fillStyle = '#ffe4a4'; g.fillRect(10, 10, 172, 7);
  for (const x of [46, 98]) {
    g.fillStyle = '#93847b'; g.fillRect(x, 23, 48, 126);
    g.fillStyle = '#352c3a'; g.fillRect(x + 6, 30, 36, 61);
    g.fillStyle = '#bc6856'; g.fillRect(x, 100, 48, 8);
  }
  const floor = g.createLinearGradient(0, 145, 0, 224);
  floor.addColorStop(0, '#49404a'); floor.addColorStop(1, '#cda471');
  g.fillStyle = floor; g.fillRect(9, 149, 174, 75);
  for (const x of [21, 161]) {
    g.fillStyle = '#63616c'; g.fillRect(x, 18, 9, 173);
    g.fillStyle = '#ffe4aa'; g.fillRect(x + 2, 18, 3, 173);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map });
}

/** In the stalled car there are just three people, one beating on the glass.
 * Keep them apart from the shoulder-to-shoulder crowd on the return trip. */
function trappedRiders() {
  const people = new THREE.Group();
  people.name = 'trapped-riders';
  people.visible = false;
  const ink = mat('#292039'), coat = mat('#964230'), green = mat('#26504b');
  for (const [x, height, color] of [[-7.57, 0.44, coat], [-6.81, 0.29, ink], [-4.68, 0.41, green]] as const) {
    cyl(people, 0.15, 0.34, height, x, 0.56, 2.66, color, 8).scale.z = 0.14;
    cyl(people, 0.19, 0.2, 0.06, x, 0.68 + height, 2.66, ink, 12).rotation.x = Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    box(people, 0.12, 0.42, 0.05, -4.68 + side * 0.33, 0.72, 2.66, green).rotation.z = -side * 0.49;
    box(people, 0.16, 0.17, 0.05, -4.68 + side * 0.42, 1.09, 2.66, ink);
  }
  return batchSolids(people, [ink, coat, green]);
}

/** Two linked cars, one set of moving door panels and a separate layer of passengers.
 * The sleepers, the rails and the third rail cover stay behind when it pulls away. */
export function metroTrain(variant: number) {
  const tracks = new THREE.Group(), cars = new THREE.Group();
  cars.name = 'train-cars'; tracks.add(cars);
  const riders = new THREE.Group(), shadow = mat('#241d30'), faded = mat('#67454b');
  riders.name = 'crowded-windows';
  const left = new THREE.Group(), right = new THREE.Group();
  left.name = 'train-left'; right.name = 'train-right';
  const jammedLeft = new THREE.Group(), jammedRight = new THREE.Group();
  jammedLeft.name = 'rescue-left'; jammedRight.name = 'rescue-right';
  left.add(jammedLeft); right.add(jammedRight);
  const trim = mat('#acb8c3'), sill = glow('#efb85c', 0.45), glass = carriageGlass(), inside = vestibule();
  const steel = mat('#b4b9c6', { metalness: 0.42, roughness: 0.38 });
  const dark = mat('#1d202e'), brown = mat('#493536'), stripe = mat('#b7223d'), ivory = mat('#ede4d5');
  const roof = mat('#757985'), vent = mat('#494a59'), beam = mat('#473637');
  const palette = [trim, dark, brown, stripe, ivory, roof, vent];
  box(tracks, 64, 0.1, 5.6, 0, -1.7, 0, dark);
  for (let x = -31.5; x < 32; x += 1.25) {
    box(tracks, 0.32, 0.16, 4.3, x, -1.62, 0.3, beam);
  }
  for (const z of [-0.65, 1.75]) {
    box(tracks, 64, 0.19, 0.14, 0, -1.46, z, vent);
    box(tracks, 64, 0.05, 0.18, 0, -1.27, z, trim);
  }
  box(tracks, 64, 0.2, 0.27, 0, -1.31, -1.78, ivory);
  batchSolids(tracks, [dark, vent, trim, beam, ivory]);
  const destination = sign([{ text: variant === 3 ? 'RD  FORT TOTTEN' : 'RD  GLENMONT', size: 64, color: '#ffb541' }], 3.46, 0.54, '#0e0d14');
  for (const car of [0, 1]) {
    const x = -12.3 + car * 24.4;
    box(cars, 23.6, 3.5, 3.8, x, -1.1, 0.6, steel);
    box(cars, 23.6, 1.19, 3.84, x, 0.39, 0.6, brown);
    box(cars, 23.6, 0.13, 3.87, x, 0.22, 0.6, stripe);
    box(cars, 23.6, 0.04, 3.87, x, 0.35, 0.6, ivory);
    box(cars, 23, 0.7, 3.2, x, -1.6, 0.6, dark);
    box(cars, 23.2, 0.24, 3.42, x, 2.4, 0.6, roof);
    for (const z of [-1.06, 2.26]) box(cars, 23.21, 0.17, 0.11, x, 2.53, z, trim);
    for (let i = -5; i <= 5; i++) box(cars, 0.045, 0.025, 3.22, x + i * 1.95, 2.64, 0.6, vent);
    // Recessed service panels keep the long roof legible at the normal isometric angle.
    for (const dx of [-7.8, 0, 7.8]) {
      box(cars, 3.08, 0.21, 2.18, x + dx, 2.64, 0.6, trim);
      for (const side of [-1, 1]) {
        box(cars, 1.21, 0.036, 1.73, x + dx + side * 0.71, 2.85, 0.6, vent);
        for (let k = -2; k <= 2; k++) box(cars, 1.19, 0.05, 0.089, x + dx + side * 0.71, 2.89, 0.6 + 0.29 * k, roof);
      }
    }
    for (let i = 0; i < 9; i++) {
      const wx = x - 10.2 + i * 2.55;
      if (i % 4 === 1) {
        box(cars, 1.97, 2.64, 0.04, wx, -0.4, 2.55, dark);
        box(cars, 1.78, 2.04, 0.015, wx, 0.1, 2.58, inside);
        box(cars, 1.86, 0.09, 0.06, wx, 0.02, 2.57, sill);
        box(cars, 0.38, 0.12, 0.09, wx, 2.26, 2.56, sill);
        const jammed = car === 0 && i === 5;
        for (const [panel, dx] of [[jammed ? jammedLeft : left, -0.48], [jammed ? jammedRight : right, 0.48]] as const) {
          box(panel, 0.92, 2.6, 0.05, wx + dx, -0.4, 2.65, trim);
          box(panel, 0.74, 1.28, 0.035, wx + dx, 0.57, 2.69, dark);
          box(panel, 0.62, 1.15, 0.04, wx + dx, 0.64, 2.72, glass);
          box(panel, 0.91, 0.13, 0.04, wx + dx, 0.22, 2.69, stripe);
          box(panel, 0.05, 0.43, 0.04, wx + dx * 0.29, 0.29, 2.76, vent);
        }
        continue;
      }
      box(cars, 2.18, 1.02, 0.07, wx, 0.48, 2.55, dark);
      box(cars, 2, 0.87, 0.038, wx, 0.56, 2.61, glass);
      for (let j = -1; j <= 1; j++) {
        const head = wx + j * 0.62 + 0.05 * Math.sin(i + 2 * j + car);
        const height = 0.29 + 0.1 * Math.cos(3 * i + j * 4 + car);
        const color = (i + car + j) % 3 ? shadow : faded;
        cyl(riders, 0.14, 0.29, height, head, 0.56, 2.66, color, 8).scale.z = 0.15;
        cyl(riders, 0.19, 0.19, 0.07, head, 0.68 + height, 2.66, color, 10).rotation.x = Math.PI / 2;
      }
    }
    const dest = new THREE.Mesh(new THREE.PlaneGeometry(3.46, 0.54), destination);
    dest.name = 'route-display';
    dest.position.set(x - 1.26, 1.97, 2.545);
    cars.add(dest);
  }
  // Flexible gangway between cars.
  for (let i = 0; i < 5; i++) box(cars, 0.15, 3.15, 3.18, -0.42 + i * 0.16, -0.91, 0.6, i % 2 ? dark : vent);
  batchSolids(riders, [shadow, faded]);
  riders.visible = false;
  batchSolids(jammedLeft, palette); batchSolids(jammedRight, palette);
  cars.add(trappedRiders(), riders, batchSolids(left, palette), batchSolids(right, palette));
  batchSolids(cars, palette);
  return tracks;
}
