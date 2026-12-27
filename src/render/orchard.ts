import * as THREE from 'three';
import { mailTube } from './mementos';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

function cord(parent: THREE.Group, points: number[][], green: THREE.Material) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  parent.add(new THREE.Mesh(new THREE.TubeGeometry(path, points.length * 5, 0.037, 6), green));
}

/** Drawer 41 runs on two rails. Its two halves slide over the adjacent files. */
export function orchardDoor(bank: THREE.Object3D) {
  const root = new THREE.Group();
  root.position.set(0.97, 0, 0.76);
  bank.add(root);
  const brass = mat('#ffbd54'), shade = mat('#391d18'), red = mat('#ae271d'), panel = mat('#da4826');
  const light = glow('#ffb736', 1.35), seam = glow('#ff3226', 1.5), green = glow('#7dff55', 0.72);
  const number = (digits: string) => sign([{ text: digits, size: 369, color: '#321c16' }], 0.85, 0.59, '#ffd67c', [], 0.03);
  const door = new THREE.Group();
  root.add(door);
  box(door, 2.8, 3.68, 0.08, 0, 0, 0.05, shade);
  box(door, 2.56, 3.52, 0.09, 0, 0.07, 0.1, red);
  for (const side of [-1, 1]) {
    box(door, 0.1, 3.54, 0.09, side * 1.33, 0.08, 0.13, brass);
    for (const y of [0.29, 1.73]) {
      box(door, 1.02, 0.87, 0.04, side * 0.58, y, 0.15, shade);
      box(door, 0.95, 0.81, 0.06, side * 0.58, y + 0.034, 0.17, panel);
    }
  }
  for (let i = -1; i <= 1; i++) box(door, 0.66, 0.62, 0.06, i * 0.75, 2.79, 0.15, light);
  box(door, 0.85, 0.59, 0.08, 0, 1.91, 0.25, number('14')).name = 'orchard-14';
  box(door, 1.18, 0.32, 0.12, 0, 1.3, 0.19, brass);
  box(door, 1, 0.15, 0.05, 0, 1.39, 0.25, shade);
  cyl(door, 0.14, 0.14, 0.14, 0.96, 1.4, 0.25, brass).rotation.x = Math.PI / 2;
  box(door, 2.82, 0.11, 0.34, 0, 0.04, 0.18, light);
  batchSolids(door, [brass, red, panel, shade]);

  const drawers = [-1, 1].map(side => {
    const g = new THREE.Group(), teal = mat('#396460'), trim = mat('#243838');
    box(g, 1.45, 3.72, 0.09, 0, 0, 0, trim);
    for (let i = 0; i < 5; i++) {
      box(g, 1.39, 0.69, 0.06, 0, i * 0.74 + 0.03, 0.06, teal);
      box(g, 0.63, 0.1, 0.13, 0, i * 0.74 + 0.18, 0.14, brass);
      box(g, 0.7, 0.19, 0.04, 0, i * 0.74 + 0.41, 0.11, brass);
    }
    box(g, 0.055, 3.68, 0.04, side * 0.694, 0.02, 0.1, seam);
    for (const y of [0.04, 3.61]) box(g, 1.42, 0.055, 0.04, 0, y, 0.1, seam);
    root.add(g);
    return batchSolids(g, [brass, teal, trim]);
  });
  const tag = new THREE.Group();
  root.add(tag);
  box(tag, 0.85, 0.59, 0.09, 0, 2.22, 0.7, number('41')).name = 'orchard-handle';
  box(tag, 1.14, 0.61, 0.05, 0, 1.43, 0.82, mat('#ffedb6')).rotation.set(-0.71, 0, -0.1);
  cyl(tag, 0.12, 0.12, 0.08, -0.02, 1.72, 0.86, red).rotation.x = 0.86;

  const gifts = new THREE.Group();
  root.add(gifts);
  box(gifts, 2.58, 0.1, 0.73, 0, 0.39, 0.51, shade);
  const tube = mailTube();
  tube.name = 'orchard-tube';
  tube.position.set(-0.75, 0.99, 0.49);
  tube.rotation.z = -0.21;
  tube.scale.setScalar(0.86);
  gifts.add(tube);
  const lace = new THREE.Group();
  lace.name = 'orchard-lace';
  lace.position.set(0.62, 0.89, 0.53);
  gifts.add(lace);
  for (const d of [-1, 1]) cord(lace, [
    [0.32 * d, -0.43, 0.26], [0, 0, 0], [0.45 * d, 0.12, 0.03],
    [0.39 * d, 0.32, 0], [0, 0, 0], [0.1 * d, -0.43, 0.25],
  ], green);
  const key = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.038, 6, 16), brass);
  key.position.set(-0.16, 1.07, 0.55);
  gifts.add(key);
  box(gifts, 0.07, 0.52, 0.08, -0.16, 0.46, 0.55, brass);
  box(gifts, 0.2, 0.09, 0.08, -0.1, 0.52, 0.55, brass);
  const trail = new THREE.Group();
  cord(trail, [[0.94, 1.5, 0.36], [1.25, 1.1, 0.43], [1.36, 0.15, 0.44], [1.92, 0.06, 0.8], [5.8, 0.06, 0.42]], green);
  root.add(trail);
  trail.visible = false;
  let time = 0;
  function pose() {
    const t = THREE.MathUtils.smoothstep(time, 0, 1);
    drawers.forEach((drawer, i) => drawer.position.set((2 * i - 1) * (0.725 + t * 1.48), 0, 0.43));
    gifts.position.z = -0.9 * (1 - t);
    gifts.visible = t > 0.67 && tube.visible;
  }
  door.visible = false;
  pose();
  return {
    tick(dt: number, still: boolean) {
      if (!door.visible || time === 1) return;
      time = still ? 1 : Math.min(1, time + dt * 1.6);
      pose();
    },
    show(name: string, animate: boolean) {
      if (name === 'orchard-seam') return;
      door.visible = true;
      tag.visible = false;
      if (name === 'orchard-post' || name === 'orchard-line') {
        trail.visible = name === 'orchard-line';
        tube.visible = lace.visible = false;
      }
      if (!animate) time = 1;
      pose();
    },
  };
}
