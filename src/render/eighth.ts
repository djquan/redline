import * as THREE from 'three';
import { release } from './assets';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { marks } from './height-marks';
import { anchovy } from './plover';
import { batchSolids, box, glow, mat, sign } from './solids';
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
  g.position.set(23.94, 0, 3.54);
  cat.position.set(0.39, 0, 0.61);
  cat.rotation.y = 0.26;
  floor.position.z = 0.06;
  frame.position.set(-0.44, 0, 0.06);
  frame.rotation.z = 0.21;
  front.position.set(0, 0, -0.34);
  front.rotation.x = -0.099;
  front.visible = floor.visible = frame.visible = false;
  g.add(cat, front, floor, frame);
  g.visible = false;
  return {
    group: g,
    reveal() {
      cat.position.y = floor.visible ? 0.115 : 0;
      g.visible = true;
    },
  };
}

/** The same door, measuring stick or floor that will arrive at the laundry. */
export function movingDay(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D,
  choice: 'door' | 'strip' | 'plank') {
  const ada = cast.get('extra-ada')?.actor;
  if (!ada) return;
  const { panel, round, finish } = swatch('bus-to-eighth');
  const red = '#c2382e', glass = '#426879', cream = '#f7deb1';
  panel(ink, 11.2, 4.17, 0.18, -0.84, 2.69, -2.43);
  panel('#724c36', 11.2, 0.29, 2.39, -0.84, 0.79, -1.12);
  panel(red, 11.4, 0.3, 2.66, -0.84, 4.85, -1.2);
  panel(cream, 11.2, 0.39, 0.19, -0.84, 4.55, -0.11);
  for (const side of [-1, 1]) {
    const w = side < 0 ? 4.84 : 3.16, x = side * (1.6 + w * 0.5);
    panel(red, w, 1.89, 0.15, x, 1.5, -0.1);
    panel(cream, w, 0.12, 0.18, x, 2.19, -0.1);
    panel(ink, w, 1.96, 0.11, x, 3.39, -0.12);
    const count = side < 0 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const center = side * (1.6 + w / count * (i + 0.5));
      panel(glass, w / count - 0.14, 1.69, 0.09, center, 3.41, -0.04);
      panel('#a5c0c4', w / count - 0.14, 0.086, 0.09, center, 3.96, 0.009);
    }
    round(brass, 0.054, 0.054, 3.78, side * 1.54, 2.61, 0.05);
    for (const [r, hue] of [[0.84, ink], [0.46, '#959baa'], [0.26, ink]] as const) {
      round(hue, r, r, 0.24, side * 3.39, 0.84, 0.19 - 0.17 * r).rotation.x = Math.PI / 2;
    }
  }
  for (let i = 0; i < 3; i++) {
    panel(ink, 3.18, 0.27, 0.46, 0, 0.79 - i * 0.25, 0.21 + i * 0.44);
    panel(brass, 3.18, 0.058, 0.052, 0, 0.87 - i * 0.25, 0.44 + i * 0.44);
  }
  for (const end of [-6.44, 4.76]) {
    panel(red, 0.12, 4.12, 2.44, end, 2.65, -1.21);
    panel(ink, 0.15, 1.91, 2.23, end, 3.41, -1.21);
    panel(glass, 0.18, 1.72, 2.04, end, 3.41, -1.21);
    panel(ink, 0.2, 0.19, 2.48, end, 0.77, -1.21);
    panel(cream, 0.15, 0.12, 2.46, end, 2.19, -1.21);
    for (const z of [-2.08, -0.34]) round(cream, 0.176, 0.176, 0.24, end, 1.46, z).rotation.z = Math.PI / 2;
    for (let j = 0; j < 3; j++) panel(ink, 0.16, 0.095, 1.08, end, 1.3 + j * 0.17, -1.21);
  }
  const bus = finish();
  box(bus, 2.61, 0.56, 0.12, 0, 4.4, 0.094, sign([{ text: '  EIGHTH', size: 91, color: '#ffcb62' }], 2.61, 0.56, ink));
  const load = choice === 'door' ? door() : choice === 'plank' ? boards('salvage-plank', 7) : marks('salvage-strip');
  const hinge = new THREE.Group();
  hinge.position.set(-1.42, 0.94, -0.04);
  load.position.x = choice === 'strip' ? 0.51 : 1;
  if (choice === 'plank') {
    load.rotation.x = -Math.PI / 2;
    load.position.set(1.26, 1.3, -0.49);
  }
  hinge.add(load);
  const cat = anchovy();
  cat.name = 'bus-cat';
  cat.position.set(-0.85, 0.43, 1.07);
  cat.rotation.y = 0.85;
  bus.add(hinge, cat);
  bus.position.set(12, 0, 13.1);
  bus.rotation.y = 0.27;
  set.add(bus);
  const step = bus.localToWorld(new THREE.Vector3(0.94, 0, 0.69));
  const reset = ada.takeMark(step.x, step.z, -0.22, {});
  ada.root.position.y = 0.675;
  const look = turn(ada, 'head', e(-0.28, -0.71), e(0.14, -0.36, 0.08));
  at.set(12.19, 2.31, 13.28);
  let t = 0;
  return closeUp(cast, [ada], {
    featured: bus, framing: frame(7.5, 6.48),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const open = THREE.MathUtils.smoothstep(t, 0.18, 1.21);
      if (choice === 'door') hinge.rotation.y = open * 0.43;
      look(THREE.MathUtils.smoothstep(t, 0.86, 1.39));
      cat.rotation.y = 0.85 + 0.43 * open;
    },
    dispose() { reset(); bus.removeFromParent(); release(bus); },
  });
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
  const skin = ['#a26140', '#d88c56', '#713f33', '#edb185'];
  const sleeve = swatch('window-wave');
  const shoulder = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    const x = i * 2.1 + 2.81;
    for (let j = 0; j < (i % 3 === 2 ? 1 : 2); j++) {
      const u = x + (j - 0.5) * 0.78, y = 3.95 + Math.sin(i * 3 + j) * 0.21;
      const face = skin[(i + 3 * j) % 4]!;
      const coat = ['#28506b', '#8c3350', '#25706d', '#b4562c'][(i + j) % 4]!;
      oval(coat, 0.44, 0.54, 0.084, u, y - 0.58, -0.25, 8);
      oval(face, 0.279, 0.31, 0.075, u, y, -0.23, 8);
      const hair = [ink, '#ccaf94', '#3a2534', '#9c532f'][(i + 2 * j) % 4]!;
      const hat = i === 2;
      oval(hat ? '#e6952e' : hair, 0.318, 0.174, 0.098, u, y + 0.211, -0.22, 8);
      if (hat) {
        panel('#ffe391', 0.66, 0.078, 0.12, u, y + 0.126, -0.159);
        oval('#ffe391', 0.093, 0.078, 0.068, u - 0.072, y + 0.4, -0.23, 6);
      } else if (j) {
        oval(hair, 0.115, 0.26, 0.072, u + 0.235, y + 0.06, -0.22, 7);
      } else {
        panel(chalk, 0.41, 0.096, 0.076, u, y - 0.31, -0.155, i % 2 ? -0.18 : 0.16);
      }
      for (const side of [-1, 1]) oval('#201b2b', 0.036, 0.052, 0.024, u + side * 0.108, y - 0.045, -0.153, 6);
      if (i === 2) {
        shoulder.set(u + 0.318, y - 0.408, -0.185);
        sleeve.panel(coat, 0.152, 0.56, 0.115, 0, 0.24, 0);
        sleeve.panel('#fcb131', 0.166, 0.081, 0.117, 0, 0.48, 0);
        sleeve.oval(face, 0.121, 0.146, 0.072, 0, 0.63, 0, 7);
        sleeve.oval(face, 0.066, 0.086, 0.063, -0.093, 0.586, 0, 6);
      }
    }
  }
  const train = finish(), belongings = possessions();
  const wave = sleeve.finish();
  wave.position.copy(shoulder);
  wave.rotation.z = -0.52;
  train.add(wave);
  for (let i = 0; i < 8; i++) box(train, 1.84, 1.74, 0.05, 2.81 + i * 2.1, 3.04, -0.376, lit);
  for (const u of [0.4, 1.23]) box(train, 0.56, 0.35, 0.04, u, 3.41, -0.37, lamps);
  box(train, 1.42, 0.66, 0.04, 0.85, 4.09, -0.37, sign([{ text: '  01', size: 163 }], 1.42, 0.66, '#9d2114'));
  const back = new THREE.Group();
  box(back, 16.3, 4.43, 0.16, 8, 1.87, -1.08, mat('#172a46'));
  const beam = new THREE.PointLight('#fff8d1', 0, 11.8);
  beam.position.set(15, 4.27, 0.47);
  batchSolids(train);
  train.visible = false;
  set.add(train, belongings.group, beam, back);
  return (t: number) => {
    train.visible = true;
    belongings.reveal();
    train.position.x = -0.12 + (1 - t) ** 2 * 16;
    beam.position.x = train.position.x + 0.94;
    beam.intensity = 118 * Math.sin(t * Math.PI) ** 2;
  };
}

export function windowWave(at: THREE.Vector3, set: THREE.Object3D) {
  const arm = set.getObjectByName('window-wave');
  if (!arm) return;
  arm.getWorldPosition(at);
  at.y += 0.41;
  const start = arm.rotation.z;
  let time = 0;
  return {
    framing: frame(6.94, 4.8),
    tick(dt: number, still: boolean) {
      time += dt;
      arm.rotation.z = still ? start : start + Math.sin(time * 10) * 0.42 * (1 - THREE.MathUtils.smoothstep(time, 1.4, 2.6));
    },
    dispose() { arm.rotation.z = start; },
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
