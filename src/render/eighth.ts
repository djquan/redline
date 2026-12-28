import * as THREE from 'three';
import { anchovy } from './plover';
import { box, glow, mat, sign } from './solids';
import { swatch } from './wardrobe';

const chalk = '#fff2bb', wood = '#bf7243', ink = '#282c3b', blue = '#226ac9', brass = '#ffbc4d';

export function boards(name: string, count: number) {
  const { panel, round, finish } = swatch(name);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) * 0.5) * 0.37, z = Math.sin(i * 13.95) * 0.13;
    panel(['#318372', '#44aa86', '#267566'][i % 3]!, 0.356, 0.11, 2.29, x, 0.056, z);
    for (const edge of [1, -1]) round(ink, 0.028, 0.026, 0.015, x, 0.115, z + edge * 1.02);
    panel('#73b78a', 0.037, 0.008, 0.79, x + 0.103, 0.113, z + 0.29, 0);
  }
  return finish();
}

export function marks(name: string) {
  const { panel, finish } = swatch(name);
  panel(wood, 0.42, 3.42, 0.11, 0, 1.71, 0);
  panel('#f5c57d', 0.33, 3.3, 0.09, 0, 1.7, 0.029);
  for (const [i, y] of [0.94, 1.53, 1.78, 2.04, 2.34, 2.51, 2.82].entries()) {
    panel(ink, 0.254, 0.045, 0.03, -0.038, y, 0.096, Math.sin(i * 2.7) * 0.072);
    panel(i === 0 ? ink : '#c13522', 0.05, 0.13, 0.023, 0.106, y + 0.069, 0.096, 0.39);
  }
  if (name === 'six-strip') panel(blue, 0.28, 0.059, 0.05, 0.035, 2.895, 0.087, -0.05);
  return finish();
}

export function scratches(name: string) {
  const { panel, finish } = swatch(name);
  for (let i = 0; i < 3; i++) panel(chalk, 0.032, 0.22 - i * 0.043, 0.024, 0.047 * i, i * 0.013, 0, -0.42);
  return finish();
}

function door() {
  const { panel, oval, finish } = swatch('salvage-door');
  panel(blue, 1.88, 3.5, 0.16, 0, 1.75, 0);
  for (const x of [-0.42, 0.42]) for (const y of [0.91, 2.52]) {
    panel('#1352a5', 0.71, 1.46, 0.076, x, y, 0.094);
    panel('#307bcc', 0.61, 1.36, 0.052, x, y, 0.134);
  }
  for (const y of [0.34, 3.04]) panel(brass, 0.16, 0.42, 0.1, -0.96, y, 0);
  panel(brass, 0.71, 0.13, 0.14, 0, 1.73, 0.086);
  oval(brass, 0.124, 0.124, 0.158, 0.73, 1.46, 0.26);
  panel(ink, 0.7, 0.6, 0.15, 0, 0.41, 0.15);
  panel(brass, 0.82, 0.085, 0.19, 0, 0.74, 0.16);
  const g = finish(), claw = scratches('paint-scratch');
  claw.position.set(0.63, 1.15, 0.17);
  box(g, 0.48, 0.59, 0.17, 0, 2.34, 0.1, sign([{ text: ' 6', size: 415 }], 0.48, 0.59, '#193244'));
  g.add(claw);
  return g;
}

function possessions() {
  const { panel, round, finish } = swatch('moving-day');
  const colors = ['#9c4538', '#d7a453', '#407172'];
  for (let i = 0; i < 3; i++) {
    const x = -1.5 - i * 0.59, y = (i === 2 ? 0.77 : 0);
    const z = i === 0 ? -0.08 : -0.97;
    panel(colors[i]!, 1.29, 0.77, 0.86, x, y + 0.385, z);
    panel(wood, 1.32, 0.088, 0.9, x, y + 0.56, z);
    for (const dx of [-0.45, 0.45]) panel(chalk, 0.093, 0.79, 0.915, x + dx, y + 0.4, z);
    panel(ink, 0.36, 0.14, 0.035, x, y + 0.42, z + 0.461);
  }
  for (let i = 0; i < 5; i++) {
    round(i % 2 ? chalk : '#f18867', 0.26, 0.26, 1.17, -1.39 + i * 0.17, 1, -0.28).rotation.x = -0.27;
  }
  const g = finish(), cat = anchovy(), floor = boards('salvage-plank', 7), frame = marks('salvage-strip'), front = door();
  g.rotation.y = 0.69;
  g.position.set(23.74, 0, 3.18);
  cat.position.set(0.33, 0.125, 0.54);
  cat.rotation.y = -0.37;
  floor.position.z = 0.06;
  frame.position.set(-0.44, 0, 0.06);
  frame.rotation.z = 0.21;
  front.position.set(0, 0, -0.34);
  front.rotation.x = -0.099;
  front.visible = floor.visible = frame.visible = false;
  g.add(cat, front, floor, frame);
  return g;
}

/** Through the four west windows. The first coach brakes in front of the laundry. */
export function streetLift(set: THREE.Group) {
  const { panel, oval, finish } = swatch('eighth-train');
  const lit = glow('#ffdf89', 0.89), lamps = glow('#fff9d6', 1.13);
  panel('#c8d3df', 19.4, 3.77, 0.29, 9.7, 3.68, -0.68);
  panel(ink, 19.31, 2.29, 0.11, 9.7, 3.94, -0.5);
  panel('#ee4226', 19.56, 0.195, 0.086, 9.7, 3.156, -0.087);
  panel(chalk, 19.56, 0.095, 0.086, 9.7, 3.302, -0.086);
  panel('#5c4850', 19.48, 0.19, 0.1, 9.7, 5.26, -0.49);
  for (const x of [1.12, 1.94]) oval(chalk, 0.28, 0.28, 0.15, x, 3.16, -0.41);
  for (let i = 0; i < 8; i++) {
    const x = i * 2.1 + 2.81;
    for (let j = 0; j < (i % 3 === 2 ? 1 : 2); j++) {
      const u = x + (j - 0.5) * 0.78, y = 3.92 + Math.sin(i * 3 + j) * 0.27;
      const coat = ['#28506b', '#8c3350', '#25706d', '#b4562c'][(i + j) % 4]!;
      oval(coat, 0.44, 0.54, 0.084, u, y - 0.58, -0.25);
      oval('#8d563f', 0.279, 0.31, 0.075, u, y, -0.23);
      oval(ink, 0.313, 0.19, 0.082, u, y + 0.184, -0.22);
      if (!j) {
        panel(coat, 0.15, 0.58, 0.13, u + 0.399, y - 0.15, -0.246, -0.33);
        oval('#995539', 0.112, 0.145, 0.072, u + 0.482, y + 0.178, -0.19);
      }
    }
  }
  const train = finish(), belongings = possessions();
  for (let i = 0; i < 8; i++) box(train, 1.84, 1.74, 0.05, 2.81 + i * 2.1, 3.04, -0.376, lit);
  for (const u of [0.4, 1.23]) box(train, 0.56, 0.35, 0.04, u, 3.41, -0.37, lamps);
  box(train, 1.42, 0.66, 0.04, 0.85, 4.09, -0.37, sign([{ text: '  01', size: 163 }], 1.42, 0.66, '#9d2114'));
  const back = new THREE.Group();
  box(back, 16.3, 4.43, 0.16, 8, 1.87, -1.08, mat('#172a46'));
  const beam = new THREE.PointLight('#fff8d1', 0, 11.8);
  beam.position.set(15, 4.27, 0.47);
  train.visible = belongings.visible = false;
  set.add(train, belongings, beam, back);
  return (t: number) => {
    train.visible = belongings.visible = true;
    train.position.x = 0.34 + (1 - t) ** 2 * 16;
    beam.position.x = train.position.x + 0.94;
    beam.intensity = 118 * Math.sin(t * Math.PI) ** 2;
  };
}

/** A view through an open front door. The bus runs under the new flat, the old
 * kitchen still has the small enamel toaster. Everything fits behind the hinge. */
function beyond(flat: boolean) {
  const { panel, oval, round, finish } = swatch(flat ? 'six-bus' : 'six-kitchen');
  const glass = '#74cce2';
  panel(flat ? '#33719b' : '#eea351', 1.91, 3.42, 0.018, 0, 1.75, 0);
  if (flat) {
    panel(ink, 1.87, 2.18, 0.02, 0, 1.33, 0.022);
    panel('#ce402e', 1.79, 2.03, 0.025, 0, 1.37, 0.039);
    panel(ink, 1.64, 1.24, 0.017, 0, 1.74, 0.074);
    for (const s of [-1, 1]) {
      panel(glass, 0.694, 0.78, 0.016, s * 0.381, 1.585, 0.09);
      panel(ink, 0.35, 0.31, 0.036, s * 0.57, 0.22, 0.063);
      oval(chalk, 0.146, 0.119, 0.018, s * 0.61, 0.69, 0.095);
    }
    panel(chalk, 1.8, 0.095, 0.019, 0, 1.01, 0.095);
    for (const y of [0.47, 0.57, 0.67]) panel(ink, 0.72, 0.045, 0.02, 0, y, 0.095);
    for (const x of [-0.74, -0.18, 0.25, 0.65]) {
      const h = 0.47 + Math.sin(x * 17) * 0.29;
      panel('#304668', 0.36, h, 0.033, x, 2.39 + h / 2, 0.036);
      for (const dx of [-0.083, 0.083]) panel(brass, 0.073, 0.097, 0.025, x + dx, 2.49, 0.06);
    }
  } else {
    panel('#37645c', 1.91, 1.32, 0.04, 0, 0.72, 0.039);
    panel(wood, 1.89, 0.13, 0.025, 0, 1.39, 0.085);
    for (const x of [-0.42, 0, 0.42]) {
      panel('#8ab69c', 0.38, 0.9, 0.03, x, 0.79, 0.07);
      oval(brass, 0.055, 0.049, 0.018, x, 1.08, 0.087);
    }
    panel(ink, 0.94, 0.7, 0.017, -0.13, 1.79, 0.051);
    panel('#db552d', 0.87, 0.61, 0.018, -0.13, 1.79, 0.073);
    for (const x of [-0.36, 0.086]) {
      panel(wood, 0.36, 0.246, 0.02, x, 2.26, 0.047);
      oval('#b36c38', 0.196, 0.113, 0.015, x, 2.36, 0.069);
    }
    round(ink, 0.034, 0.034, 0.55, 0.36, 3.187, 0.04);
    round('#28504b', 0.053, 0.383, 0.31, 0.36, 2.79, 0.04).scale.z = 0.14;
    oval(chalk, 0.14, 0.123, 0.014, 0.36, 2.64, 0.04);
  }
  const g = finish();
  if (flat) box(g, 1.12, 0.32, 0.028, 0, 1.99, 0.1, sign([{ text: '8   EIGHTH', size: 83 }], 1.12, 0.32, '#281d19'));
  return g;
}

export function numberSix(row: THREE.Group, door: THREE.Group) {
  const frame = marks('six-strip'), floor = boards('six-plank', 6), claws = scratches('six-door');
  const home = beyond(false), bus = beyond(true), cat = anchovy();
  const x = door.position.x + 0.94;
  for (const detail of [frame, floor, claws, home, bus, cat]) detail.visible = false;
  claws.position.set(1.55, 1.1, 0.18);
  door.add(claws);
  frame.position.set(x + 1.04, 0, -0.15);
  frame.scale.x = 0.75;
  floor.position.set(x, 0, 0.79);
  floor.scale.y = 0.72;
  for (const view of [home, bus]) view.position.set(x, 0, -0.533);
  cat.name = 'six-cat';
  cat.position.set(x, 0.11, -0.17);
  cat.rotation.y = 0.63;
  cat.scale.setScalar(0.56);
  row.add(cat, frame, floor, home, bus);
}
