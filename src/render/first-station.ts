import * as THREE from 'three';
import { numberSix } from './eighth';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

const lines = ['#64d3fd', '#72e6a4', '#ff9c44', '#ded8ff'];

/** The leaded lights in the roof and their reflection in the marble use the same pattern. */
function rose(g: CanvasRenderingContext2D, radius: number) {
  g.save();
  g.scale(radius, radius);
  const ring = (r: number, color: string) => {
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * Math.PI);
    g.fillStyle = color;
    g.fill();
    g.stroke();
  };
  g.strokeStyle = '#2b1f39';
  g.lineWidth = 0.021;
  ring(0.99, '#e8993d');
  ring(0.93, '#303359');
  for (let i = 0; i < 24; i++) {
    g.rotate(Math.PI / 12);
    g.beginPath();
    g.moveTo(-0.05, -0.28);
    g.lineTo(-0.091, -0.78);
    g.lineTo(0, -0.92);
    g.lineTo(0.091, -0.78);
    g.lineTo(0.05, -0.28);
    g.fillStyle = i % 2 ? lines[Math.floor(i / 6)]! : '#ffe7a2';
    g.fill();
    g.stroke();
    g.beginPath();
    g.ellipse(0, -0.43, 0.056, 0.21, 0, 0, 2 * Math.PI);
    g.fillStyle = i % 2 ? '#fcf3b1' : '#d43e49';
    g.fill();
    g.stroke();
  }
  ring(0.32, '#ef7242');
  ring(0.24, '#ffffba');
  g.restore();
}

function windowGlass() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const g = canvas.getContext('2d')!;
  g.translate(384, 384);
  rose(g, 384);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.48 }));
  glass.position.set(22, 11.58, -0.27);
  return glass;
}

export function concourseFloor(g: CanvasRenderingContext2D, tile: number) {
  g.save();
  g.scale(tile, tile);
  const edge = (border: number, width: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.strokeRect(border, border, 22 - border * 2, 14 - border * 2);
  };
  edge(0.88, 0.78, '#223048b8');
  for (const inset of [0.5, 0.71, 1.25]) edge(inset, 0.054, '#e8b750');
  g.translate(11, 6.25);
  g.globalAlpha = 0.62;
  g.transform(1, 0, 0.4, 1.2, 0, 0);
  rose(g, 3.75);
  g.restore();
}

export function firstStation() {
  const g = new THREE.Group();
  const iron = mat('#252637'), tile = mat('#255266'), brick = mat('#773e37'), gilt = mat('#d69947'), enamel = mat('#f7daae');
  const paint = ['#a23336', '#e08536', '#3e8574', '#68335d', '#4d7949', '#2165b1', '#704440', '#b86577'].map(color => mat(color));
  const amber = glow('#ffcf79', 0.82), palette = [iron, tile, brick, gilt, enamel, ...paint];
  const wall = (row: THREE.Group, count: number, start: number, length: number) => {
    const step = length / count;
    box(row, length, 9.45, 0.6, length / 2, 0, -1.3, brick);
    box(row, length, 4.9, 0.45, length / 2, 0, -0.89, tile);
    for (const y of [0.18, 4.51, 5.13, 9.23]) {
      box(row, length, 0.37, 0.7, length / 2, y - 0.18, -0.81, iron);
      box(row, length, 0.12, 0.73, length / 2, y - 0.06, -0.8, gilt);
    }
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * step, number = start + i;
      const color = paint[(number - 1) % paint.length]!;
      box(row, step - 0.34, 3.1, 0.1, x, 5.62, -0.92, amber);
      for (const side of [-1, 1]) {
        box(row, 0.077, 3.43, 0.23, x + side * 0.52, 5.45, -0.79, iron);
        box(row, 0.14, 3.6, 0.28, x + side * 1.03, 0, -0.41, enamel);
      }
      box(row, step, 0.1, 0.25, x, 7.92, -0.74, iron);
      box(row, 2.24, 0.18, 0.45, x, 3.55, -0.41, enamel);
      box(row, 1.96, 0.33, 0.18, x, 3.81, -0.47, amber);
      box(row, 1.96, 3.55, 0.09, x, 0, -0.59, number === 6 ? glow('#ffb361', 1.22) : iron);
      const door = new THREE.Group();
      door.position.set(x - 0.94, 0, -0.38);
      box(door, 1.88, 3.5, 0.16, 0.94, 0, 0, color);
      for (const u of [0.52, 1.36]) for (const y of [0.23, 1.84]) {
        box(door, 0.66, 1.37, 0.11, u, y, 0.089, color);
        box(door, 0.67, 0.034, 0.12, u, y + 1.37, 0.1, gilt);
      }
      box(door, 0.71, 0.13, 0.14, 0.94, 1.66, 0.086, gilt);
      cyl(door, 0.105, 0.085, 0.25, 1.67, 1.35, 0.26, gilt, 8).rotation.x = Math.PI / 2;
      if (number === 6) {
        door.name = 'first-hinge';
        box(door, 0.7, 0.6, 0.15, 0.94, 0.11, 0.15, iron);
        box(door, 0.82, 0.085, 0.19, 0.94, 0.7, 0.16, gilt);
        box(door, 0.48, 0.59, 0.17, 0.94, 2.34, 0.1, sign([{ text: ' 6', size: 415 }], 0.48, 0.59, '#193244'));
        batchSolids(door, palette);
        numberSix(row, door);
      }
      row.add(door);
    }
  };
  wall(g, 18, 1, 44);
  const west = new THREE.Group();
  wall(west, 12, 19, 28);
  west.position.z = 28;
  west.rotation.y = Math.PI / 2;
  g.add(west);
  // Stepped stone surround above the lintels.
  for (let i = 0; i < 7; i++) {
    box(g, 18.4 - i * 1.55, 1.57, 0.61, 22, 8.45 + i * 1.41, -1.25, tile);
  }
  for (const x of [0, 14.67, 29.33, 44]) {
    const high = x === 0 || x === 44 ? 10.3 : 15.35;
    box(g, 0.61, high - 4.5, 0.9, x, 4.51, -0.65, iron);
    for (const side of [-1, 1]) box(g, 0.12, high - 5.38, 0.28, x + side * 0.25, 4.98, -0.19, gilt);
    for (let k = 0; k < 4; k++) box(g, 0.91 - k * 0.2, 0.39, 0.92, x, high + k * 0.35, -0.63, k % 2 ? gilt : tile);
  }
  g.add(windowGlass());
  box(g, 9.26, 1.34, 0.4, 22, 4.68, -0.09, gilt);
  box(g, 9, 1.14, 0.32, 22, 4.78, 0, sign([{ text: 'F I R S T   S T A T I O N', size: 43, color: '#ffdf91' }], 9, 1.14, '#162445'));
  return batchSolids(g, palette);
}

export function callPoint() {
  const g = new THREE.Group();
  const red = mat('#be3035'), iron = mat('#24283a'), gold = mat('#daa046'), porcelain = mat('#ffe4ce');
  cyl(g, 0.48, 0.7, 0.36, 0, 0, 0, iron);
  cyl(g, 0.21, 0.32, 1.44, 0, 0.28, 0, gold);
  box(g, 1.24, 2.08, 0.68, 0, 1.19, 0, red);
  for (const y of [1.16, 3.17]) box(g, 1.34, 0.16, 0.78, 0, y, 0, iron);
  box(g, 0.8, 0.58, 0.16, 0, 2.41, 0.35, iron);
  for (let i = 0; i < 5; i++) box(g, 0.82, 0.046, 0.14, 0, 2.46 + i * 0.114, 0.39, gold);
  for (const [r, z, m] of [[0.35, 0.36, iron], [0.28, 0.48, porcelain], [0.18, 0.56, red]] as const) {
    cyl(g, r, r, 0.16, 0, 1.78, z, m).rotation.x = Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    const horn = cyl(g, 0.56, 0.105, 1.06, side * 0.53, 3.08, 0, gold);
    horn.rotation.z = -side * 1.14;
    cyl(g, 0.48, 0.48, 0.033, side * 1.015, 3.82, 0, iron).rotation.z = horn.rotation.z;
  }
  const alarm = cyl(g, 0.17, 0.24, 0.49, 0, 3.58, 0, glow('#ff2427', 3));
  alarm.name = 'first-alarm';
  alarm.visible = false;
  return batchSolids(g, [iron, gold, red, porcelain]);
}
