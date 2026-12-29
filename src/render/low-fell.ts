import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** The same carpenter framed the small houses and the mill. The old high-water marks run below the sills. */
function frame(width: number, depth: number, h: number, variant: number) {
  const g = new THREE.Group(), beams = mat('#482f35'), stone = mat('#726477'), oak = mat('#8c5441');
  const wall = mat(['#e1af7e', '#e4ccb2', '#c67e57'][variant % 3]!);
  const slate = [mat('#26314a'), mat('#3b4763'), mat('#35465c')], glass = glow('#ffbd62', 0.7), chalk = mat('#e6d8a7');
  const w = width / 2, d = depth / 2;
  box(g, width, 1.26, depth, 0, 0, 0, stone);
  box(g, width - 0.08, h - 1.26, depth - 0.08, 0, 1.26, 0, wall);
  const half = (width - 0.3) / 2;
  for (const x of [-half, 0, half]) box(g, 0.26, h, depth + 0.05, x, 0, 0, beams);
  for (const y of [1.17, h - 0.24]) box(g, width + 0.18, 0.26, depth + 0.16, 0, y, 0, beams);
  for (const side of [-1, 1]) {
    const x = side * w * 0.48;
    box(g, 1.39, 1.71, 0.17, x, h - 2.32, d, beams);
    box(g, 1.12, 1.42, 0.1, x, h - 2.2, d + 0.1, glass);
    box(g, 0.09, 1.55, 0.08, x, h - 2.2, d + 0.18, beams);
    box(g, 1.14, 0.09, 0.09, x, h - 1.47, d + 0.18, beams);
    box(g, 1.65, 0.12, 0.48, x, h - 2.41, d + 0.18, oak);
    box(g, 0.18, 1.35, 0.21, side * (w - 0.57), h - 1.43, d, beams).rotation.z = -side * 0.6;
    for (let i = 0; i < 6; i++) box(g, i % 3 ? 0.16 : 0.32, 0.048, 0.08, side * (w - 0.43), 0.32 + 0.22 * i, d + 0.09, chalk);
    box(g, 0.12, 2.42, 0.16, side * w, 1.28, -d * 0.48, beams).rotation.x = 0.48;
  }
  // Timber gable and overlapping runs of slate, pitched toward the camera.
  const pitch = 0.69, run = d + 0.46, rise = Math.tan(pitch) * run;
  for (let i = 0; i < 9; i++) box(g, width, rise / 9, depth * (1 - i / 9), 0, h + rise * i / 9, 0, i % 2 ? oak : beams);
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const z = (i + 0.5) * run / 7;
    const y = h + rise - Math.tan(pitch) * z + 0.05;
    box(g, width + 0.83, 0.17, run / (7 * Math.cos(pitch)) + 0.15, 0, y, side * z, slate[(i + variant) % 3]!).rotation.x = side * pitch;
  }
  box(g, width + 0.91, 0.25, 0.41, 0, h + rise, 0, beams);
  box(g, 0.88, 2.46, 0.86, w * 0.56, h + rise - 1.01, -0.63, stone);
  box(g, 1.06, 0.22, 1.04, w * 0.56, h + rise + 1.43, -0.63, beams);
  return batchSolids(g, [...slate, beams, stone, oak, wall, chalk]);
}

export function fellHouse(variant: number) {
  const g = frame(5.64, 3.68, 4.24 + variant % 2 * 0.51, variant);
  const paint = mat(['#455763', '#295d50', '#89392d'][variant % 3]!);
  box(g, 1.34, 2.43, 0.23, 0, 0.05, 1.91, paint);
  box(g, 1.62, 0.17, 0.64, 0, 2.43, 2.04, paint);
  box(g, 0.16, 0.17, 0.16, 0.45, 1.18, 2.05, mat('#dda75a'));
  return g;
}

export function mill() {
  const g = frame(10.78, 4.22, 5.86, 1), oak = mat('#854d34'), tar = mat('#342734'), brass = mat('#c88231');
  const iron = mat('#273549'), trim = mat('#b88355');
  g.name = 'low-fell-mill';
  const wheel = new THREE.Group();
  wheel.name = 'mill-wheel';
  wheel.position.set(2.28, 2.61, 3.33);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const x = Math.sin(a), y = Math.cos(a);
    box(wheel, 0.21, 2.48, 0.27, x * 1.19, y * 1.19 - 1.24, 0, oak).rotation.z = -a;
    box(wheel, 0.92, 0.14, 1.54, x * 2.55, y * 2.55 - 0.07, 0, i % 3 ? oak : trim).rotation.z = -a + 0.2;
    for (const z of [-0.67, 0.67]) {
      box(wheel, 1.33, 0.26, 0.19, x * 2.24, y * 2.24 - 0.13, z, tar).rotation.z = -a;
      if (z < 0) box(wheel, 0.11, 0.11, 0.21, x * 2.24, y * 2.24 - 0.055, z, brass);
      else cyl(wheel, 0.103, 0.091, 0.63, x * 2.24, y * 2.24 - 0.315, 0.97, brass, 7).rotation.x = Math.PI / 2;
    }
  }
  cyl(wheel, 0.62, 0.62, 2.48, 0, -1.24, -0.19, iron, 12).rotation.x = Math.PI / 2;
  cyl(wheel, 0.39, 0.39, 0.48, 0, -0.24, 0.96, brass, 10).rotation.x = Math.PI / 2;
  g.add(batchSolids(wheel, [iron, brass, oak, tar, trim]));
  for (const x of [-4.78, -0.59]) {
    box(g, 0.49, 5.56, 0.78, x, 0, 3.2, tar);
    for (const y of [0.53, 2.76, 5.08]) box(g, 0.55, 0.24, 0.88, x, y, 3.2, brass);
  }
  box(g, 5.13, 0.39, 0.89, -2.68, 4.71, 3.2, tar);
  box(g, 4.42, 0.95, 0.12, -2.68, 4.52, 3.74, sign([{ text: 'LOW FELL MILL', size: 64 }], 4.42, 0.95, '#663320'));
  box(g, 3.91, 3.4, 0.39, -2.68, 0, 2.28, iron);
  const gate = new THREE.Group();
  gate.name = 'mill-gate';
  for (let i = 0; i < 7; i++) box(gate, 0.51, 3.19, 0.43, -4.3 + i * 0.54, 0, 3.16, i % 3 ? oak : trim);
  for (const y of [0.3, 2.56]) {
    box(gate, 4.03, 0.28, 0.16, -2.68, y, 3.45, iron);
    for (const x of [-4.23, -1.11]) box(gate, 0.13, 0.13, 0.22, x, y + 0.06, 3.54, brass);
  }
  // The hitch on the moving leaf reaches out past the jamb, level with the pins.
  box(gate, 0.42, 0.48, 0.85, -1.17, 1.93, 3.81, iron);
  box(gate, 1.03, 0.16, 0.19, -0.89, 2.09, 4.16, brass);
  box(gate, 0.16, 0.38, 0.19, -0.45, 2.18, 4.16, brass);
  box(gate, 0.17, 0.26, 0.19, -0.52, 2.46, 4.16, brass).rotation.z = 0.66;
  g.add(batchSolids(gate, [iron, brass, oak, trim]));
  return batchSolids(g, [oak, tar, brass, trim, iron]);
}

/** Strands of foam mark the flow. The wheel turns freely once the floodgate is raised. */
export function millRace(world: THREE.Group, rows: readonly string[]) {
  const wheel = world.getObjectByName('mill-wheel')!, gate = world.getObjectByName('mill-gate')!;
  const r = new SeededRng(1980), vertices: number[] = [];
  const chalk = new THREE.MeshBasicMaterial({ color: '#89d3d6', transparent: true, opacity: 0.63, depthWrite: false });
  for (const [y, row] of rows.entries()) for (const [x, ch] of [...row].entries()) {
    if (ch !== '~') continue;
    for (let i = 0; i < 4; i++) {
      const a = x * 2 + 0.07 + r.next() * 1.23, b = a + 0.15 + r.next() * 0.47;
      const z = y * 2 + r.next() * 1.83, end = z + r.next() * 0.06 + 0.025, h = 0.035;
      vertices.push(a, h, z, a, h, end, b, h, z, a, h, end, b, h, end, b, h, z);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const wakes = new THREE.Mesh(shape, chalk);
  wakes.renderOrder = -1;
  world.add(wakes);
  return (t: number, dt: number) => {
    wheel.rotation.z += dt * (-0.21 + gate.position.y * 0.4);
    wakes.position.x = 0.035 + 0.18 * Math.sin(t * 1.26);
    chalk.opacity = 0.51 + 0.16 * Math.sin(t * 2.52);
  };
}

/** Shallow water over the cobbles. Keep the centre of every difficult square covered
 * and break up the outside corners with a wet, light-catching edge. */
export function highWater(g: CanvasRenderingContext2D, at: (x: number, y: number) => string,
  px: number, left: number, top: number, right: number, bottom: number) {
  const r = new SeededRng(440), sheet = new Path2D();
  g.save();
  g.scale(px, px);
  for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
    if (at(x, y) !== '~') continue;
    const cx = x + 0.5, cy = y + 0.5;
    sheet.moveTo(cx, cy);
    sheet.ellipse(cx, cy, 0.61 + r.next() * 0.17, 0.55 + r.next() * 0.09, 0, 0, 2 * Math.PI);
    if (at(x + 1, y) === '~') sheet.rect(cx, y, 1, 1);
    if (at(x, y + 1) === '~') sheet.rect(x, cy, 1, 1);
    if (at(x + 1, y) === '~' && at(x, y + 1) === '~' && at(x + 1, y + 1) === '~') sheet.rect(cx, cy, 1, 1);
  }
  g.lineJoin = 'round';
  g.lineWidth = 0.32; g.strokeStyle = '#243e48ae'; g.stroke(sheet);
  g.lineWidth = 0.105; g.strokeStyle = '#a2c9b8c9'; g.stroke(sheet);
  const gradient = g.createLinearGradient(0, 0, 4, 14);
  gradient.addColorStop(0, '#395367'); gradient.addColorStop(0.43, '#497686');
  gradient.addColorStop(0.61, '#508281'); gradient.addColorStop(1, '#314f6d');
  g.fillStyle = gradient;
  g.fill(sheet);
  g.clip(sheet);
  for (let i = 0; i < 4700; i++) {
    const x = left + r.next() * (right - left), y = top + r.next() * (bottom - top);
    g.fillStyle = i % 4 === 0 ? '#acd4c937' : i % 3 ? '#1432421f' : '#7cc6d433';
    g.beginPath();
    g.ellipse(x, y, 0.06 + r.next() * 0.79, 0.01 + r.next() * 0.1, r.next() * 0.2 - 0.1, 0, 7);
    g.fill();
  }
  for (const [x, y] of [[6.1, 3.77], [13.9, 4.24], [15.1, 10.71], [3.51, 11.18], [19.7, 12.67]] as const) {
    g.save();
    g.translate(x, y); g.rotate(r.next() * 0.84 - 0.46);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = '#22333f8c'; g.fillRect(-0.52, -0.08, 0.93, 0.16);
      g.fillStyle = i % 2 ? '#af7942' : '#865737'; g.fillRect(-0.49, -0.11, 0.9, 0.12);
      g.fillStyle = '#e0b462'; g.fillRect(-0.48, -0.095, 0.79, 0.018);
      g.translate(r.next() * 0.46 - 0.23, 0.2); g.rotate(r.next() * 0.6 - 0.3);
    }
    g.restore();
  }
  g.restore();
}
