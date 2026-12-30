import * as THREE from 'three';
import { STONES } from '../world/recess';
import { SeededRng } from '../rules/core';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** Canvas coordinates in squares. The actors follow this same trail. */
export function stride(n: number) {
  return { x: 5.42 + 0.95 * n, z: 4.28 - Math.sin(n * 0.31) * 1.49, angle: 1.52 - 0.56 * Math.cos(n * 0.31) };
}

export function playground(g: CanvasRenderingContext2D, px: number) {
  const rng = new SeededRng(43776);
  g.save();
  g.scale(px, px);
  g.lineJoin = g.lineCap = 'round';
  const path = (points: [number, number][], color: string, width: number) => {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.stroke();
  };
  const white = '#ffecd6bf';
  // The stick and its three stops are visible before the snail close-up.
  g.save();
  g.translate(4.5, 10.5);
  g.rotate(-Math.PI / 4);
  g.fillStyle = '#497384';
  g.beginPath(); g.ellipse(0, 0, 1.12, 0.65, 0, 0, 7); g.fill();
  path([[-0.36, 0.46], [-0.04, 0.46]], '#9bcada', 0.045);
  path([[0.11, 0.38], [0.39, 0.38]], '#84c2dd', 0.046);
  path([[-0.84, 0.12], [0, -0.48], [0.84, 0.12], [-0.84, 0.12]], '#dd9754', 0.1);
  g.fillStyle = '#93bd5f';
  g.beginPath(); g.ellipse(-0.7, 0.14, 0.32, 0.17, -0.39, 0, 7); g.fill();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    path([[0.72, 0.12], [0.72 + 0.17 * Math.cos(a), 0.12 + 0.17 * Math.sin(a)]], '#fff4e7', 0.145);
  }
  g.fillStyle = '#ffbd39';
  g.beginPath(); g.arc(0.72, 0.12, 0.1, 0, 7); g.fill();
  g.restore();
  for (let n = 0; n < 2; n++) {
    const gap = 3 + 0.48 * n;
    path([[10.5 - gap, 8.5], [10.5, 8.5 - gap], [10.5 + gap, 8.5], [10.5, 8.5 + gap], [10.5 - gap, 8.5]], white, 0.075);
  }
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(10.5, 8.5);
    g.rotate(i * Math.PI / 2);
    for (let j = 0; j < 9; j++) {
      const x = -2.55 + j * 0.26, y = -3.23 - x;
      path([[x - 0.23, y - 0.23], [x + 0.23, y + 0.23]], '#ffead4a6', 0.069);
    }
    g.restore();
  }
  for (const { id, at, chalk } of STONES) {
    g.save();
    g.translate(at.x + 0.5, at.y + 0.5);
    g.rotate((rng.next() - 0.5) * 0.21);
    g.fillStyle = '#333743';
    g.beginPath(); g.arc(0, 0, 1.07, 0, 7); g.fill();
    g.strokeStyle = chalk; g.lineWidth = 0.09; g.stroke();
    if (id === 'star') {
      path(Array.from({ length: 6 }, (_, i) => [0.73 * Math.sin(i * Math.PI * 0.8), -0.73 * Math.cos(i * Math.PI * 0.8)]), chalk, 0.1);
    } else if (id === 'fish') {
      path([[-0.74, 0], [-0.42, -0.31], [-0.05, -0.4], [0.66, 0.32], [0.66, -0.36], [-0.04, 0.41], [-0.46, 0.28], [-0.74, 0]], chalk, 0.105);
      path([[-0.38, -0.08], [-0.37, -0.07]], chalk, 0.14);
    } else if (id === 'key') {
      g.beginPath(); g.arc(-0.26, -0.29, 0.34, 0, 7); g.stroke();
      path([[-0.03, -0.05], [0.52, 0.56], [0.74, 0.34]], chalk, 0.115);
      path([[0.29, 0.28], [0.49, 0.09]], chalk, 0.105);
    } else {
      path([[-0.51, -0.6], [0.11, -0.6], [0.09, 0.03], [0.59, 0.28], [0.61, 0.51], [-0.54, 0.51], [-0.51, -0.6]], chalk, 0.1);
      path([[-0.26, -0.26], [0.14, -0.26]], chalk, 0.09);
    }
    g.restore();
  }
  for (let n = 0; n < 80; n++) {
    const x = rng.next() * 21, y = (rng.next() ** 2) * 5;
    g.fillStyle = ['#9d3523aa', '#ec8e47bb', '#bb962dcc'][n % 3]!;
    g.beginPath(); g.ellipse(x, y, 0.15, 0.067, rng.next() * Math.PI, 0, 7); g.fill();
  }
  for (let n = 0; n < 9; n++) {
    g.save();
    const { x, z, angle } = stride(n);
    g.translate(x, z);
    g.rotate(angle);
    // The left foot is bare. The right leaves a row of tiny printing blocks.
    g.translate(-0.18, 0);
    g.fillStyle = '#fff2debb';
    g.beginPath(); g.ellipse(-0.044, 0.027, 0.073, 0.139, -0.14, 0, 7); g.fill();
    for (const [x, y, radius] of [[0, 0.14, 0.105], [-0.04, -0.076, 0.14], [0.05, -0.26, 0.065], [-0.061, -0.274, 0.041], [-0.143, -0.243, 0.034], [-0.2, -0.194, 0.029], [-0.232, -0.133, 0.026]] as const) {
      g.beginPath(); g.arc(x, y, radius, 0, 7); g.fill();
    }
    g.translate(0.4, -0.44);
    g.fillStyle = '#c78557bb';
    g.beginPath(); g.roundRect(-0.15, -0.27, 0.3, 0.52, 0.115); g.fill();
    g.fillStyle = '#542f25dd';
    for (const y of [-0.16, -0.07, 0.02]) g.fillRect(-0.103, y, 0.206, 0.049);
    path([[-0.057, 0.114], [0, 0.17], [0.057, 0.114]], '#542f25dd', 0.043);
    g.restore();
  }
  g.restore();
}

export function winners() {
  const group = new THREE.Group();
  for (const { id, at, chalk } of STONES) {
    const mark = new THREE.Group();
    mark.name = 'hop-' + id;
    mark.position.set(2 * at.x + 1, 0.07, 2 * at.y + 1);
    mark.visible = false;
    group.add(mark);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.31, 0.085, 6, 36), glow(chalk, 1.37));
    ring.rotation.x = Math.PI / 2;
    mark.add(ring);
  }
  return group;
}

export function swings() {
  const g = new THREE.Group(), red = mat('#bd3f26'), gold = mat('#fcaa36'), steel = mat('#373542'), wood = mat('#237b6e');
  for (const x of [-3.4, 3.4]) for (const side of [-1, 1]) {
    cyl(g, 0.115, 0.15, 5.36, x, -0.13, side * 0.87, red, 9).rotation.x = -side * 0.33;
  }
  cyl(g, 0.17, 0.17, 7.83, 0, 1.08, 0, gold).rotation.z = Math.PI / 2;
  for (const x of [-1.64, 1.64]) {
    box(g, 1.93, 0.16, 0.89, x, 1.02, 0, wood);
    for (const dx of [-0.83, 0.83]) {
      cyl(g, 0.047, 0.047, 3.92, x + dx, 1.13, 0, steel, 7);
      cyl(g, 0.081, 0.081, 0.6, x + dx, 1.13, 0, gold, 7);
    }
  }
  return batchSolids(g, [red, gold, steel, wood]);
}

export function slide() {
  const g = new THREE.Group(), steel = mat('#556682'), yellow = mat('#ffc331'), floor = mat('#27678d'), steps = mat('#d24a28');
  box(g, 2.26, 0.3, 2.24, -2.39, 3.4, 0, steps);
  for (const side of [-1, 1]) {
    cyl(g, 0.104, 0.104, 4.68, -3.4, 0, side, steel);
    cyl(g, 0.103, 0.103, 4.68, -1.38, 0, side, steel);
    box(g, 2.21, 0.17, 0.15, -2.4, 4.6, side, yellow);
    box(g, 6.08, 0.54, 0.14, 1.13, 1.73, side, yellow).rotation.z = -0.58;
  }
  box(g, 6.14, 0.16, 2, 1.11, 1.79, 0, floor).rotation.z = -0.58;
  for (let i = 0; i < 6; i++) box(g, 0.36, 0.11, 2.1, -3.44, 0.39 + 0.52 * i, 0, steps);
  return batchSolids(g, [steel, yellow, floor, steps]);
}
