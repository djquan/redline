import * as THREE from 'three';
import type { End } from '../story/letters';
import { closeup, printedFace } from './closeup';
import { swatch } from './wardrobe';

const green = '#28615d', gold = '#e5ad50', brown = '#5c3524', cream = '#fff2c5', blue = '#223556';
type Pen = CanvasRenderingContext2D;
const smooth = THREE.MathUtils.smoothstep;

/** The lettering belongs to this traveller, including names shorter than the lock. */
export function luggageLock(letters: string[]) {
  const body = swatch('case-lock');
  body.panel(green, 3.7, 2.22, 0.55, 0, -0.08, -0.27);
  body.panel('#142729', 3.71, 0.11, 0.6, 0, 0.17, -0.27);
  for (const x of [-1.53, 1.53]) {
    body.panel(brown, 0.29, 2.27, 0.65, x, -0.08, -0.27);
    for (const y of [-1, 0.75]) body.oval(gold, 0.066, 0.066, 0.03, x, y, 0.06);
  }
  body.cord(brown, 0.083, [[-0.69, 1, -0.23], [-0.56, 1.35, -0.23], [0.55, 1.35, -0.23], [0.69, 1, -0.23]]);
  for (const x of [-0.69, 0.69]) body.panel(gold, 0.26, 0.12, 0.29, x, 1.03, -0.23);
  body.panel(gold, 2.46, 1.05, 0.11, 0, -0.13, 0.1);
  body.panel('#302521', 2.32, 0.92, 0.08, 0, -0.13, 0.17);
  for (const x of [-0.72, 0, 0.72]) {
    const drum = body.round('#a67134', 0.426, 0.426, 0.62, x, -0.13, 0.21);
    drum.scale.z = 0.056;
    drum.rotation.z = Math.PI / 2;
  }
  const bag = body.finish();
  const wheels = [-0.72, 0, 0.72].map((x, i) => {
    const wheel = printedFace('lock-letter-' + i, new THREE.PlaneGeometry(0.62, 0.86), 186, 258, g => {
      const shine = g.createLinearGradient(0, 0, 0, 258);
      shine.addColorStop(0, '#795231'); shine.addColorStop(0.3, '#fff0b3');
      shine.addColorStop(0.65, '#efbf6f'); shine.addColorStop(1, '#744320');
      g.fillStyle = shine; g.fillRect(0, 0, 186, 258);
      g.font = 'bold 176px Overpass, sans-serif'; g.fillStyle = '#231e1d'; g.textAlign = 'center';
      g.fillText(letters[i]?.toUpperCase() ?? '·', 93, 189, 162);
    });
    wheel.userData.letter = letters[i]?.toUpperCase() ?? '';
    wheel.position.set(x, -0.13, 0.24);
    bag.add(wheel);
    return wheel;
  });
  const latch = swatch('spring-catch');
  latch.panel(gold, 0.7, 0.21, 0.24, 0, 0, 0);
  latch.panel(brown, 0.5, 0.052, 0.03, 0, 0, 0.13);
  const catchBar = latch.finish();
  bag.add(catchBar);
  return closeup(bag, true, (t, lift) => {
    bag.rotation.set(-0.09 - 0.42 * (1 - lift), 0.13, -0.06);
    for (const [i, wheel] of wheels.entries()) wheel.rotation.x = -1.48 * (1 - smooth(t, 0.06 + i * 0.15, 0.35 + i * 0.15));
    catchBar.position.set(0, 0.51 + 0.24 * smooth(t, 0.65, 0.76), 0.14);
  });
}

function page(id: string, width: number, height: number, paint: (g: Pen) => void) {
  const leaf = printedFace(id, new THREE.PlaneGeometry(width, height), 960, 640, paint);
  const group = new THREE.Group();
  group.add(leaf);
  return group;
}

function strip() {
  const seal = swatch('door-rubber');
  seal.panel('#22212b', 3.32, 0.9, 0.38, 0, 0, 0);
  for (const y of [-0.48, 0.48]) seal.panel('#555165', 3.34, 0.14, 0.49, 0, y, 0);
  const rubber = seal.finish();
  const prints = printedFace('thumbs', new THREE.PlaneGeometry(3.32, 0.9), 996, 270, g => {
    g.fillStyle = '#292630'; g.fillRect(0, 0, 996, 270);
    for (const [x, angle] of [[336, -0.53], [501, -0.18], [642, 0.32]] as const) {
      g.save(); g.translate(x, 138); g.rotate(angle);
      g.strokeStyle = '#dcc8ac9c'; g.lineWidth = 5;
      for (let i = 1; i < 10; i++) {
        g.beginPath(); g.ellipse(0, 0, 10 * i, 14 * i, 0, 0.29 * i, 6.21 + 0.24 * i); g.stroke();
      }
      g.restore();
    }
  });
  prints.position.z = 0.192; rubber.add(prints);
  return rubber;
}

function battery() {
  const cell = swatch('torch-cell');
  cell.round('#223654', 0.55, 0.55, 2.3, 0, 0, 0);
  cell.round('#d96a27', 0.56, 0.56, 0.72, 0, 0.83, 0);
  for (const y of [-1.13, 0.47, 1.16]) cell.round(cream, 0.566, 0.566, 0.072, 0, y, 0);
  cell.round('#aea391', 0.207, 0.22, 0.17, 0, 1.26, 0);
  cell.panel(cream, 0.34, 0.076, 0.045, 0, 0.82, 0.55);
  cell.panel(cream, 0.076, 0.33, 0.044, 0, 0.82, 0.55);
  cell.panel(cream, 0.3, 0.064, 0.045, 0, -0.87, 0.55);
  for (const y of [-0.42, 0]) cell.panel(gold, 0.16, 0.61, 0.067, 0, y, 0.55, -0.61);
  return cell.finish();
}

function cloth() {
  const fabric = swatch('seat-cloth');
  fabric.panel('#8b2730', 2.27, 1.65, 0.21, -0.32, 0.14, 0);
  for (let i = 0; i < 8; i++) {
    const x = -1.39 + 0.29 * i;
    fabric.panel(i % 2 ? '#ee9b50' : '#d73d3d', 0.13, 1.65, 0.05, x, 0.14, 0.11);
    fabric.cord('#de974a', 0.024, [[x, -0.65, 0], [x + 0.01, -0.73, 0], [x + 0.11, -0.83 - i % 3 * 0.058, 0]]);
  }
  for (let i = 0; i < 5; i++) fabric.panel('#541c30', 2.27, 0.057, 0.041, -0.32, -0.52 + 0.32 * i, 0.14);
  const thread = fabric.cord('#ffb358', 0.042, [[0.8, 0.76, 0], [1.47, 0.45, 0], [1.07, 0.11, 0], [0.93, 0.47, 0.16], [1.34, 0.31, 0.16], [1.45, -0.36, 0.02], [0.45, -1.08, 0.03]]);
  thread.name = 'loose-thread';
  return fabric.finish();
}

function pencil() {
  const lead = swatch('drivers-pencil');
  lead.round('#ec9a21', 0.191, 0.191, 2.37, 0, 0, 0);
  lead.panel('#a74b2f', 0.059, 2.28, 0.022, -0.12, 0, 0.149);
  lead.round('#fac58b', 0.191, 0.048, 0.39, 0, -1.38, 0);
  lead.round('#30252e', 0.052, 0.012, 0.13, 0, -1.64, 0);
  lead.round('#a9bdc2', 0.2, 0.2, 0.31, 0, 1.31, 0);
  lead.round('#bd524f', 0.17, 0.17, 0.23, 0, 1.56, 0);
  for (const y of [1.19, 1.26, 1.41]) lead.round('#556778', 0.204, 0.204, 0.03, 0, y, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lead.oval('#753d2a', 0.029, 0.052, 0.03, 0.07 * s, 0.7 + i * 0.104, 0.163);
  return lead.finish();
}

function cup() {
  const mug = swatch('paper-cup');
  mug.round('#a8283c', 0.91, 0.61, 1.77, 0, -0.06, 0);
  mug.round(cream, 0.803, 0.72, 0.45, 0, -0.12, 0);
  for (const y of [-0.91, 0.826]) mug.round(cream, y < 0 ? 0.65 : 0.96, y < 0 ? 0.65 : 0.96, 0.12, 0, y, 0);
  const group = mug.finish();
  const rim = printedFace('eighteen-names', new THREE.CircleGeometry(0.89, 40), 680, 680, g => {
    const shade = g.createRadialGradient(340, 383, 151, 340, 320, 327);
    shade.addColorStop(0, '#c5996d'); shade.addColorStop(0.15, '#936047'); shade.addColorStop(0.19, '#d6a976'); shade.addColorStop(1, '#fff1cb');
    g.fillStyle = shade; g.fillRect(0, 0, 680, 680);
    g.translate(340, 340); g.strokeStyle = '#493142'; g.lineWidth = 4;
    for (let i = 0; i < 18; i++) {
      g.rotate(Math.PI / 9);
      g.save(); g.translate(-40, -249); g.rotate(0.06 * (i % 4));
      g.stroke(new Path2D('M1 0 Q-12 -9 5 -32 Q14 -45 9 -1 L23 -21 Q9 16 33 -4 Q42 -18 37 -4 T53 -6 Q87 -22 71 -4 L50 5'));
      if (i % 2) g.stroke(new Path2D('M-11 6 L80 1 M46 -9 l14 -24'));
      g.restore();
    }
  });
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.89; group.add(rim);
  return group;
}

function flaskLid() {
  const lid = swatch('flask-lid');
  lid.round('#194867', 1.01, 0.87, 0.8, 0, 0, 0);
  for (const y of [-0.36, 0.27, 0.39]) lid.round('#b2d3ce', 0.963 + y * 0.2, 0.96 + y * 0.2, 0.092, 0, y, 0);
  lid.round('#314458', 0.934, 0.934, 0.04, 0, 0.437, 0);
  lid.round('#bdc5ac', 0.841, 0.841, 0.04, 0, 0.46, 0);
  lid.round('#897269', 0.66, 0.66, 0.02, 0, 0.488, 0);
  lid.round('#cbc9b6', 0.61, 0.61, 0.02, 0, 0.5, 0);
  lid.round('#ba8841', 0.148, 0.35, 0.7, 1.16, 0.371, 0).rotation.z = -1.16;
  lid.round('#4c3830', 0.113, 0.113, 0.031, 1.49, 0.515, 0).rotation.z = -1.16;
  for (let i = 0; i < 9; i++) {
    const r = i * 0.7;
    lid.oval('#adabb4', 0.086, 0.062, 0.084, 0.937, 0.26 + Math.sin(r) * 0.2, Math.cos(r) * 0.34);
  }
  return lid.finish();
}

function peg() {
  const wood = swatch('tuning-peg');
  wood.round(brown, 0.25, 0.17, 1.97, 0, -0.59, 0);
  wood.oval('#603529', 0.71, 0.66, 0.25, 0, 0.98, 0);
  wood.oval('#88563c', 0.505, 0.485, 0.083, 0, 0.99, 0.181);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    wood.oval('#c1844f', 0.06, 0.149, 0.019, -Math.sin(angle) * 0.22, 0.99 + Math.cos(angle) * 0.22, 0.249).rotation.z = angle;
  }
  wood.oval(gold, 0.075, 0.075, 0.02, 0, 0.99, 0.263);
  for (const y of [0.14, 0.31]) wood.round(gold, 0.324, 0.324, 0.1, 0, y, 0);
  for (let i = 0; i < 7; i++) wood.round('#371f21', 0.217, 0.217, 0.043, 0, -0.87 - 0.057 * i, 0);
  wood.oval('#190e11', 0.065, 0.067, 0.01, 0, -1.36, 0.18);
  return wood.finish();
}

// Leave the names to the reader. Each traveller signs in a different hand.
function scrawl(g: Pen, i: number) {
  const shapes = [
    'M-98 2 Q-68 -78 -89 -31 Q-106 -2 -58 -33 Q-77 28 -28 -31 Q-44 15 -1 -17 T23 -28 Q0 29 66 -32 Q40 12 96 -16',
    'M-102 -38 C-69 -58 -49 -48 -93 -7 T-46 -26 L-55 -8 Q-44 -27 -26 -5 L-13 -8 M6 -44 Q46 -58 22 1 L39 -32 Q38 -5 52 -13 T98 -9',
    'M-114 -3 Q-33 -28 -104 -49 L-66 4 Q-19 -55 -35 -15 Q-50 12 -14 -6 T28 -3 T92 -16 L-76 10',
    'M-76 -1 L-89 -47 L-72 -13 L-61 -45 L-46 -10 Q-28 -45 -38 -9 T-9 -18 M13 -3 Q60 -69 18 -45 Q3 -18 84 -9 L85 -33 L94 -1',
    'M-107 -37 Q-98 -5 -33 -43 L-77 6 Q-23 -34 -28 -1 T17 -29 L13 -5 L43 -21 L41 -2 L66 -31 Q53 -10 101 1',
    'M-105 3 Q-72 -89 -33 -5 C-46 18 -42 -17 -10 -9 Q90 -44 30 -49 Q-4 -53 12 -17 T65 -5 Q67 -33 62 -13 T101 -9 M-88 7 H111',
  ];
  g.stroke(new Path2D(shapes[i % shapes.length]));
}

function attendance() {
  return page('attendance', 3.56, 2.34, g => {
    g.fillStyle = '#793638'; g.fillRect(0, 0, 960, 640);
    const paper = g.createLinearGradient(20, 0, 940, 0);
    for (const [t, color] of [[0, '#daad73'], [0.26, '#fff6d8'], [0.45, '#f6dfb8'], [0.5, '#986339'], [0.55, '#edd199'], [0.73, '#fff3cd'], [1, '#d8aa79']] as const) paper.addColorStop(t, color);
    g.fillStyle = paper; g.fillRect(17, 16, 926, 605);
    g.fillStyle = blue; g.font = 'bold 51px Alegreya, serif';
    g.fillText('ATTENDANCE', 52, 86); g.fillText('Absent', 536, 86);
    g.fillStyle = '#a22f31'; g.fillRect(520, 62, 190, 6);
    g.font = 'italic bold 53px Alegreya, serif'; g.fillText('Home', 738, 79);
    for (let i = 0; i < 6; i++) {
      const y = 159 + i * 77;
      g.fillStyle = '#31789081'; g.fillRect(36, y + 14, 881, 3);
      g.fillStyle = blue; g.font = 'italic 48px Alegreya, serif';
      g.fillText(['past the school', 'up the hill', 'round the back', 'over the bridge', 'by the river', 'last door'][i]!, 535, y, 372);
      g.save(); g.translate(221 - i % 3 * 22, y); g.scale(1.52 - i % 3 * 0.18, 1);
      g.strokeStyle = '#463631'; g.lineWidth = 4;
      scrawl(g, i);
      g.restore();
    }
  });
}

function photo() {
  return page('photo-signatures', 3.4, 2.28, g => {
    g.fillStyle = '#fbebcf'; g.fillRect(0, 0, 960, 640);
    g.strokeStyle = '#aa895e'; g.lineWidth = 3; g.strokeRect(18, 18, 924, 604);
    for (let i = 0; i < 6; i++) {
      g.save(); g.translate(168 + 309 * (i % 3), 154 + 286 * Math.floor(i / 3));
      g.rotate((i % 3 - 0.8) * 0.15);
      g.lineWidth = 7; g.strokeStyle = g.fillStyle = [blue, '#175e53', '#9b4535'][i % 3]!;
      g.beginPath(); g.ellipse(0, 0, 68 + i % 3 * 5, 79, 0, 0, Math.PI * 2); g.stroke();
      g.stroke(new Path2D('M-29 -9v14 M28 -9v14 M-22 26Q-8 47 26 25'));
      if (i === 1 || i === 5) for (const x of [-29, 28]) { g.beginPath(); g.arc(x, -3, 22, 0, Math.PI * 2); g.stroke(); }
      if (i % 2) g.fill(new Path2D('M-84 21 Q-107 -91 0 -92 Q100 -101 78 37 L50 -36 L23 -13 L29 -42 L-18 -18 L-15 -46 L-66 -24 Z'));
      if (i === 2) g.stroke(new Path2D('M-105 -41 H108 M-67 -42L-51 -95 L50 -91 L68 -42'));
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(-110, 146); g.lineTo(108, 146); g.stroke();
      if (i === 0) g.stroke(new Path2D('M-52 39 Q-40 137 51 45 M-54 40 Q-2 101 52 44'));
      if (i === 3) g.stroke(new Path2D('M-56 -12 Q-122 100 -63 73 M55 -10 Q120 110 68 81'));
      g.translate(0, 137);
      if (i !== 4) scrawl(g, i);
      g.restore();
    }
  });
}

const contents: Record<End, [() => THREE.Group, number, number]> = {
  open: [strip, 0.13, -0.28], dark: [battery, 0.24, -0.96], exchange: [cloth, -0.15, -0.12],
  relieved: [pencil, 0.03, -1.12], nonstop: [cup, 0.89, 0.36], seated: [flaskLid, 0.86, 0.33],
  terminus: [peg, 0.14, -1.02], dean: [attendance, 0, 0.062], forward: [photo, 0, -0.063],
};

/** One keepsake, from the case at the Night Window to the last look in your pocket. */
export function trainKeepsake(ending: End) {
  const [make, pitch, angle] = contents[ending];
  const item = make();
  item.name = 'train-' + ending;
  const thread = item.getObjectByName('loose-thread') as THREE.Mesh<THREE.TubeGeometry> | undefined;
  return closeup(item, true, (seconds, lift) => {
    if (thread) {
      const { tubularSegments, radialSegments } = thread.geometry.parameters;
      const rows = Math.ceil(tubularSegments * (0.14 + 0.86 * smooth(seconds, 0.1, 1)));
      thread.geometry.setDrawRange(0, rows * radialSegments * 6);
    }
    item.rotation.set(pitch - 0.36 * (1 - lift), 0.37 * (1 - lift), angle + (1 - lift) * 0.17, 'ZXY');
    item.position.y = -0.35 * (1 - lift);
  });
}
