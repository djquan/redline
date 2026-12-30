import * as THREE from 'three';
import type { PrinterShot } from '../story/director';
import { closeup, printedFace, showPrint } from './closeup';
import { swatch } from './wardrobe';

const blue = '#2257ad', gold = '#ffb343', enamel = '#286059';

function paw(g: CanvasRenderingContext2D) {
  g.fillStyle = blue;
  for (let i = -2; i <= 2; i++) {
    g.beginPath(); g.ellipse(i * 25, i * i * 9 - 62, 10, 17, i * 0.3, 0, 2 * Math.PI); g.fill();
  }
  g.fill(new Path2D('M-42 13 Q-29 -38 -4 -32 Q30 -29 38 21 Q40 47 9 38 Q1 33 -24 40 Q-53 42 -42 13'));
}

export function drawerLabel(signed: boolean) {
  const paper = document.createElement('canvas');
  paper.width = 920; paper.height = 400;
  const g = paper.getContext('2d')!;
  g.fillStyle = '#ffe9ad'; g.fillRect(0, 0, 920, 400);
  g.strokeStyle = g.fillStyle = '#352546';
  g.lineWidth = 7; g.strokeRect(24, 22, 872, 356);
  g.lineWidth = 3; g.strokeRect(35, 33, 850, 334);
  g.fillRect(60, 55, 800, 85);
  g.textAlign = 'center'; g.font = 'bold 63px serif';
  g.fillStyle = '#ffe9ad'; g.fillText('PRINTER’S FEES', 460, 117);
  g.fillStyle = '#352546';
  g.font = 'bold 76px serif'; g.fillText('DRAWER', 242, 273);
  g.font = 'bold 172px serif'; g.fillText('148', 578, 302);
  if (signed) {
    g.translate(796, 264); g.rotate(0.36);
    paw(g);
  }
  return paper;
}

function mouse() {
  const { oval, cord, finish } = swatch('pica');
  const fur = '#bd6840', cream = '#ffe0a4', pink = '#ff9981', coal = '#291c2b';
  oval(fur, 0.41, 0.285, 0.261, -0.14, 0.313, 0);
  oval(cream, 0.31, 0.139, 0.226, -0.081, 0.19, 0);
  cord(pink, 0.026, [[-0.45,0.23,0],[-0.66,0.043,0.055],[-0.91,0.044,0.21],[-1.006,0.097,0.27],[-0.936,0.123,0.33]]);
  for (const s of [-1, 1]) {
    oval(pink, 0.15, 0.06, 0.07, -0.21, 0.057, 0.16 * s);
    oval(blue, 0.093, 0.053, 0.065, 0.213, 0.065, 0.14 * s);
  }
  const body = finish();
  const head = swatch('pica-head');
  head.oval(fur, 0.311, 0.265, 0.267, 0, 0, 0);
  head.oval(cream, 0.222, 0.131, 0.186, 0.182, -0.09, 0);
  for (const s of [-1, 1]) {
    head.oval(fur, 0.175, 0.205, 0.095, -0.093, 0.19, 0.19 * s);
    head.oval(pink, 0.131, 0.155, 0.067, -0.083, 0.192, 0.237 * s);
    head.oval(coal, 0.069, 0.089, 0.042, 0.16, 0.019, 0.213 * s);
    head.oval('#fff9d5', 0.023, 0.028, 0.014, 0.175, 0.053, 0.247 * s);
    for (let i = -1; i < 2; i++) head.cord('#fff0c1', 0.007, [[0.23,-0.081,0.16 * s],[0.32,-0.08 + 0.047 * i,0.246 * s],[0.43,-0.1 + 0.096 * i,0.37 * s]]);
  }
  head.oval('#f77376', 0.067, 0.055, 0.079, 0.39, -0.073, 0);
  const face = head.finish();
  face.position.set(0.16, 0.375, 0);
  face.rotation.y = -0.36;
  body.add(face);
  return { body, face };
}

function shoe() {
  // Pivot at the toe. The outer edge stays on the treadle as the heel lifts.
  const { round, oval, panel, cord, finish } = swatch('sutter-boot');
  const sole = '#2d202c', tan = '#a34d2f', leather = '#763232';
  panel(sole, 1.86, 0.106, 0.76, 0.95, 0.086, 0);
  panel('#d58643', 1.85, 0.045, 0.77, 0.95, 0.155, 0);
  oval(tan, 0.7, 0.242, 0.419, 0.708, 0.286, 0);
  oval(leather, 0.511, 0.486, 0.43, 1.4, 0.477, 0);
  round(tan, 0.515, 0.427, 0.95, 1.43, 0.886, 0);
  round('#27424c', 0.392, 0.432, 6.9, 1.43, 4.68, 0);
  round('#34746b', 0.55, 0.61, 0.47, 1.43, 1.475, 0);
  round(gold, 0.622, 0.62, 0.07, 1.43, 1.27, 0);
  panel(leather, 0.96, 0.18, 0.837, 1.39, 0.9, 0);
  panel(gold, 0.359, 0.249, 0.06, 1.42, 0.9, 0.436);
  panel(sole, 0.217, 0.126, 0.035, 1.42, 0.9, 0.47);
  for (let i = 0; i < 3; i++) {
    const x = 0.65 + 0.135 * i;
    cord('#edbb6d', 0.031, [[x,0.54,-0.13],[x,0.535,0.12],[x + 0.05,0.367,0.385]]);
  }
  for (let i = 0; i < 6; i++) oval('#45222c', 0.046, 0.03, 0.031, 1.2 + 0.1 * i, 0.338 + Math.sin(i * 2) * 0.081, 0.407);
  return finish();
}

function underfoot(beat: 'heel' | 'land' | 'crumb', wheel?: THREE.Object3D) {
  const set = new THREE.Group();
  const { panel, oval, finish } = swatch('skirting-board');
  panel('#884a31', 4.06, 0.183, 2, 0, -0.95, 0);
  panel('#df9053', 4.08, 0.047, 2.02, 0, -0.84, 0);
  panel('#88402f', 4.07, 0.59, 0.19, 0, -0.6, -0.86);
  panel('#b66338', 4.09, 0.092, 0.27, 0, -0.31, -0.86);
  // Brass toe plate and the nail heads holding down the skirting.
  panel('#522c2b', 1.86, 0.045, 1.14, -1.047, -0.79, -0.12);
  panel('#dfa043', 1.89, 0.032, 1.16, -1.047, -0.752, -0.12);
  for (const x of [-1.84, -0.8, 0.38, 1.976]) oval('#ef9f4a', 0.048, 0.046, 0.025, x, -0.52, -0.759);
  oval('#241927', 0.521, 0.533, 0.12, 1.358, -0.488, -0.68);
  panel('#241927', 1.04, 0.332, 0.14, 1.358, -0.65, -0.64);
  for (let i = 0; i < 8; i++) panel(i % 2 ? '#f1ac49' : '#ffe88d', 0.062, 0.06, 0.083, -0.51 + i * 0.27, -0.784, 0.31 + 0.2 * Math.sin(i * 7), 0.7 * i);
  const back = printedFace('pica-floor', new THREE.PlaneGeometry(4.05, 2.22), 620, 340, g => {
    g.fillStyle = '#2b595d'; g.fillRect(0, 0, 620, 340);
    g.fillStyle = '#437575';
    for (let x = 7; x < 620; x += 37) g.fillRect(x, 0, 9, 340);
  });
  back.position.z = -1;
  const { body, face } = mouse();
  const boot = shoe();
  const bread = new THREE.Mesh(new THREE.DodecahedronGeometry(0.095), new THREE.MeshStandardMaterial({ color: '#ffd574' }));
  face.add(bread); bread.position.set(0.39, -0.18, 0);
  const shade = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 6), new THREE.MeshBasicMaterial({ color: '#60281c', transparent: true, opacity: 0.6 }));
  shade.scale.set(0.57, 0.009, 0.29);
  set.add(finish(), back, body, boot, shade);
  let clock = 0;
  return closeup(set, true, (seconds, lift, dt, still) => {
    clock = still ? 0 : clock + dt;
    set.rotation.x = 0.128; set.position.y = -0.82 * (1 - lift);
    const step = still ? 1 : 0.5 + 0.5 * Math.cos(wheel?.rotation.x ?? 3.2 * clock);
    // Let the tail clear the toe plate before he lowers his heel.
    const land = beat === 'heel' ? 0 : beat === 'land' ? seconds : 1;
    const clear = THREE.MathUtils.smoothstep(land, 0, 0.56);
    boot.position.set(-1.66 - 0.29 * clear, -0.765, -0.14);
    boot.rotation.z = (0.46 + 0.13 * step) * (1 - THREE.MathUtils.smoothstep(land, 0.4, 1));
    const run = beat === 'crumb' ? (still ? 0.89 : Math.min(1, Math.max(0, (clock - 0.28) * 0.87))) : 0;
    body.position.set(0.044 + 0.987 * clear + 0.34 * run, -0.806 + 0.041 * Math.abs(Math.sin(12 * run)), 0.571 - 0.87 * run);
    shade.position.set(body.position.x - 0.064, -0.814, body.position.z);
    body.rotation.y = 1.3 * run;
    body.scale.setScalar(1 - 0.29 * run);
    face.rotation.z = beat === 'crumb' ? 0.15 : -0.31 + 0.15 * Math.cos(clock * 9.6);
    bread.visible = beat === 'crumb';
  });
}

/** Sid still builds his presses the way his teacher showed him. */
export function matchboxPress(name: string) {
  const { oval, panel, cord, finish } = swatch(name);
  panel('#7f3324', 3.75, 1.86, 0.48, 0, -0.23, -0.47);
  panel('#ebac63', 3.64, 1.71, 0.13, 0, -0.23, -0.18);
  panel(enamel, 3.48, 1.58, 0.14, 0, -0.23, -0.104);
  for (const x of [-1.06, 0, 1.06]) {
    panel('#263342', 0.997, 1.3, 0.2, x, -0.23, -0.016);
    panel('#a7753e', 0.947, 1.226, 0.21, x, -0.22, 0.034);
  }
  cord(gold, 0.069, [[1.716,-0.34,0.04],[1.888,0.1,0.02],[1.817,0.94,0.053]]);
  oval('#ce3134', 0.153, 0.163, 0.18, 1.814, 0.94, 0.053);
  return finish();
}

function littlePress() {
  const press = matchboxPress('matchbox');
  const type = printedFace('pica-type', new THREE.PlaneGeometry(3.12, 1.18), 936, 354, g => {
    g.translate(936, 0); g.scale(-1, 1); g.textAlign = 'center'; g.font = 'bold 306px serif';
    for (let i = 0; i < 3; i++) {
      const x = 148 + i * 320;
      g.fillStyle = '#403750'; g.fillRect(x - 137, 0, 274, 354);
      g.fillStyle = '#120f24'; g.fillText('148'[i]!, x - 9, 294);
      g.fillStyle = '#ffe99b'; g.fillText('148'[i]!, x, 280);
    }
  });
  type.material.transparent = true;
  type.position.set(0, -0.22, 0.176);
  const { body, face } = mouse();
  body.position.set(0.63, 0.696, 0);
  press.add(type, body);
  let clock = 0;
  return closeup(press, false, (_, __, dt, still) => {
    clock = still ? 0 : clock + dt;
    press.rotation.z = -0.05;
    face.rotation.z = -0.29 + 0.19 * Math.cos(clock * 6);
  });
}

export function printersMouse(beat: PrinterShot['pica'], wheel?: THREE.Object3D) {
  if (beat === 'type') return littlePress();
  if (beat === 'proof' || beat === 'apprentice') return showPrint(drawerLabel(beat === 'apprentice'), 'pica-paper', 3.75).view;
  return underfoot(beat, wheel);
}

export function apprentices() {
  const pair = new THREE.Group();
  const proof = printedFace('pica-paper', new THREE.PlaneGeometry(3.52, 1.53), 920, 400, g => g.drawImage(drawerLabel(true), 0, 0));
  proof.position.set(-0.08, 0.58, 0);
  proof.rotation.z = -0.046;
  const cloth = swatch('sids-cuff');
  cloth.panel('#df8218', 3.33, 1.2, 0.16, 0, 0, 0);
  cloth.panel('#ffc21b', 3.3, 1.12, 0.16, 0, 0, 0.04);
  cloth.oval('#894821', 0.17, 0.17, 0.08, -1.27, 0, 0.17);
  for (const x of [-1.31, -1.23]) cloth.oval('#f9c679', 0.023, 0.027, 0.015, x, 0, 0.25);
  for (let i = 0; i < 18; i++) for (const y of [-0.46, 0.46]) {
    cloth.panel('#ac5c15', 0.093, 0.021, 0.015, -1.51 + 0.178 * i, y, 0.123);
  }
  const cuff = cloth.finish();
  const stamp = printedFace('sids-paw', new THREE.PlaneGeometry(0.92, 0.92), 240, 240, g => {
    g.translate(120, 147); g.rotate(0.36); g.scale(1.57, 1.57);
    g.globalAlpha = 0.66;
    paw(g);
    for (let i = 0; i < 80; i++) g.clearRect(i * 43 % 116 - 58, i * 7 % 119 - 76, 5, 2);
  });
  stamp.material.transparent = true;
  stamp.position.set(1.18, 0, 0.14);
  cuff.add(stamp);
  pair.add(proof, cuff);
  return closeup(pair, true, (_, lift) => {
    cuff.position.set(0.04, -0.83 - 0.79 * (1 - lift), 0.21);
    cuff.rotation.set(-1.37 * (1 - lift), 0, 0.047);
  });
}

/** Read a line of movable type from the ink side before the impression. */
export function setNotice(bike: boolean) {
  const press = matchboxPress('sid-press');
  const letters = bike ? 'WANTED' : 'ENOCH SALT';
  const type = printedFace('notice-type', new THREE.PlaneGeometry(3.15, 1.17), 960, 356, g => {
    g.translate(960, 0); g.scale(-1, 1); g.textAlign = 'center';
    g.fillStyle = '#242539'; g.fillRect(0, 0, 960, 356);
    const step = 960 / letters.length;
    g.font = 'bold ' + (bike ? 156 : 99) + 'px Georgia, serif';
    for (let i = 0; i < letters.length; i++) {
      const x = step * (i + 0.5), y = bike ? 197 : 173;
      g.fillStyle = '#474554'; g.fillRect(i * step + 3, 13, step - 6, 203);
      g.fillStyle = '#150f21'; g.fillText(letters[i]!, x - 5, y + 6, step - 12);
      g.fillStyle = '#ffdc97'; g.fillText(letters[i]!, x, y, step - 12);
    }
    for (const y of [251, 302]) for (let i = 0; i < 24; i++) {
      g.fillStyle = i % 7 ? '#b18050' : '#433843'; g.fillRect(16 + i * 37, y, 28, 29);
    }
  });
  type.position.set(0, -0.22, 0.18);
  press.add(type);
  const stop = swatch('full-stop');
  stop.panel('#645267', 0.21, 0.21, 0.13, 0, 0, 0);
  stop.oval(gold, 0.061, 0.061, 0.046, 0, 0, 0.08);
  const point = stop.finish();
  press.add(point);
  return closeup(press, true, seconds => {
    press.rotation.set(-0.17, 0.09, -0.07);
    const t = THREE.MathUtils.smoothstep(seconds, 0.21, 0.78);
    point.position.set(-1.46, -0.68 - 0.37 * (1 - t), 0.24 + 1.01 * (1 - t));
    point.rotation.x = 0.78 * (1 - t);
  });
}

/** The second impression stays on Arthur’s drawer. On an unsigned copy
 * his pen fills the same corner Pica would have marked with her paw. */
export function filedLabel(mark: 'paw' | 'blank' | 'signed') {
  const { panel, cord, round, finish } = swatch('fees-drawer');
  panel('#164743', 3.92, 2.76, 0.22, 0, 0, -0.24);
  panel('#28645d', 3.77, 2.59, 0.08, 0, 0, -0.11);
  panel('#432623', 3.58, 1.62, 0.04, 0, 0.365, -0.039);
  for (const s of [-1, 1]) {
    panel(gold, 0.081, 1.62, 0.127, 1.75 * s, 0.365, 0.048);
    panel(gold, 3.56, 0.083, 0.127, 0, 0.365 + s * 0.777, 0.048);
    round(gold, 0.144, 0.144, 0.134, s * 0.82, -0.824, -0.005).rotation.x = Math.PI / 2;
  }
  cord(gold, 0.076, [[-0.82, -0.824, 0], [-0.76, -0.87, 0.25], [-0.54, -0.97, 0.31],
    [0.54, -0.97, 0.31], [0.76, -0.87, 0.25], [0.82, -0.824, 0]]);
  const drawer = finish();
  const card = printedFace('pica-paper', new THREE.PlaneGeometry(3.49, 1.53), 920, 400, g => {
    g.drawImage(drawerLabel(mark === 'paw'), 0, 0);
  });
  drawer.add(card);
  const name = mark === 'signed' ? printedFace('arthurs-hand', new THREE.PlaneGeometry(0.57, 0.25), 255, 112, g => {
    g.fillStyle = blue; g.font = 'italic bold 90px serif'; g.fillText('PICA', 4, 92, 241);
  }) : undefined;
  if (name) {
    name.material.transparent = true;
    name.position.set(1.24, 0.03, 0.022);
    name.rotation.z = 0.09;
    drawer.add(name);
  }
  return closeup(drawer, true, seconds => {
    drawer.rotation.set(0.057, -0.136, -0.026);
    const t = THREE.MathUtils.smoothstep(seconds, 0.06, 0.74);
    card.position.set(0, 0.365 + (name ? 0 : 0.42 * (1 - t)), 0);
    if (name) {
      name.scale.x = name.material.map!.repeat.x = t;
      name.position.x = 0.96 + t * 0.285;
    }
  });
}
