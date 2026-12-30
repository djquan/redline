import * as THREE from 'three';
import type { MillArrival, MillBank } from '../story/director';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { schoolCar } from './depot';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { dressCars, seatDrivers } from './school-train';
import { silver } from './two-silver';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;
const orange = '#da7b2d', wool = '#592933', cuff = '#ffd477';

/** Sela's first sewing project. The clasp is a little brass fishhook. */
export function millPurse() {
  const purse = swatch('mill-purse');
  const felt = '#128890', seam = '#fbd58c', fin = '#e65c37';
  for (const side of [-1, 1]) {
    purse.oval(fin, 0.57, 0.23, 0.13, -1.25, side * 0.25, 0).rotation.z = -side * 0.61;
    purse.oval('#ffa844', 0.37, 0.08, 0.08, -1.26, side * 0.25, 0.095).rotation.z = -side * 0.61;
  }
  purse.oval(fin, 0.59, 0.26, 0.11, -0.15, 0.61, 0).rotation.z = -0.17;
  purse.oval(felt, 1.2, 0.73, 0.31, 0.09, 0, 0, 24);
  purse.oval('#71e9ca', 0.37, 0.14, 0.06, 0.36, -0.25, 0.29).rotation.z = 0.53;
  for (let i = 0; i < 22; i++) {
    const a = i * Math.PI / 12 + 0.38;
    purse.panel(seam, 0.098, 0.024, 0.048, 0.09 + 1.14 * Math.cos(a), 0.68 * Math.sin(a), 0.11, a + Math.PI / 2);
  }
  // Scalloped scales and a four-hole button.
  for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
    const x = 0.12 - 0.32 * i, y = 0.21 * side + 0.04, z = 0.331 - i * 0.012;
    purse.cord('#86e2c7', 0.028, [[x - 0.13, y + 0.15, z - (side > 0 ? 0.045 : 0)], [x, y, z], [x - 0.13, y - 0.15, z]]);
  }
  purse.oval(seam, 0.185, 0.185, 0.063, 0.75, 0.2, 0.256);
  purse.oval('#26233c', 0.145, 0.145, 0.054, 0.75, 0.2, 0.29);
  for (const x of [0.7, 0.8]) for (const y of [0.15, 0.25]) purse.oval(seam, 0.022, 0.022, 0.023, x, y, 0.342);
  purse.oval(wool, 0.11, 0.23, 0.11, 1.23, -0.055, 0.045);
  purse.cord('#ffb43c', 0.041, [[1.23, 0.13, 0.12], [1.41, 0.12, 0.1], [1.5, 0.28, 0.08], [1.4, 0.33, 0.08]]);
  const fish = purse.finish(), group = new THREE.Group();
  group.add(fish);
  const fare = silver('bus-fare');
  const coins = Array.from({ length: 9 }, (_, i) => i ? fare.clone() : fare);
  group.add(...coins);
  return closeup(group, true, (t, lift) => {
    fish.position.set(0.03, 0.45, 0);
    fish.rotation.z = -0.14 - Math.sin(t * Math.PI) * 0.37;
    group.position.y = -0.62 * (1 - lift);
    coins.forEach((coin, i) => {
      const drop = THREE.MathUtils.clamp((t - 0.22 - i * 0.045) / 0.375, 0, 1);
      coin.scale.setScalar(1.77 * Math.min(1, drop * 5));
      coin.rotation.set(1.28 + (1 - drop) * 5, 0.24 * Math.cos(i), i * 2.1, 'ZXY');
      const mouth = 0.39 + 1.23 * Math.sin(fish.rotation.z);
      coin.position.set(1.21 - (2.55 - i * 0.34) * drop, mouth - (mouth + 0.98 + 0.21 * Math.sin(i * 4)) * drop * drop, 0.14 + i * 0.11 * drop);
    });
  });
}

/** The last outcrop above the mill. Keep the same drivers and windowsills as in the yard. */
export function millArrival(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, shot: MillArrival) {
  const bank = swatch('mill-ledge');
  // Flooded rooftops continue beyond the edge of the playable map.
  bank.panel('#315166', 142, 0.14, 48, 22, 0.04, -35.6);
  for (let i = 0; i < 160; i++) {
    const x = -14 + i * 1.63 % 92, z = -15.9 - (i * 7.14 % 19);
    bank.panel(i % 3 ? '#537b87' : '#719a9d', 0.59 + i * 0.51 % 2.4, 0.037, 0.089, x, 0.146, z);
  }
  for (const [x, z, span, h, slate] of [
    [5, -22, 6, -0.24, '#663a42'], [13, -30, 5, 0.6, '#37435b'], [18, -19, 7.7, -0.5, '#473f59'],
    [23, -27, 5.3, 0.54, '#523039'], [34, -21, 7, -0.23, '#26374f'], [42, -31, 5.4, 0, '#49505e'],
  ] as const) {
    for (const side of [-1, 1]) {
      bank.panel(slate, span, 0.29, 3.15, x, 0.89 + h, z + side * 1.14).rotation.x = side * 0.69;
      for (let r = 0; r < 3; r++) {
        bank.panel('#524758', span, 0.135, 0.23, x, 1.77 + h - 0.53 * r, z + side * (0.4 + r * 0.64));
      }
      bank.panel('#92b3ac', span + 0.1, 0.05, 0.18, x, 0.17, z + side * (2.15 + h));
    }
    if (h > 0) {
      bank.panel('#cd8f63', span - 0.76, h + 0.45, 4, x, h / 2, z);
      for (const d of [-1, 1]) bank.panel('#442331', 0.83, h, 0.11, x + d * span / 4, 0.27, z + 2);
    }
    const stack = x + (h > 0 ? -1.36 : 1.74);
    bank.panel('#765249', 0.93, 2.95, 0.82, stack, 1.49 + h, z - 0.64);
    bank.panel('#ac856d', 1.15, 0.32, 1.05, stack, 2.96 + h, z - 0.64);
    bank.panel('#393449', 0.67, 0.15, 0.57, stack, 3.08 + h, z - 0.64);
    bank.panel('#aa6351', span, 0.24, 0.33, x, 1.95 + h, z);
  }
  for (let i = -7; i < 24; i++) {
    const x = i * 3.1;
    const d = 6.4 + Math.sin(i * 4.7) * 0.73;
    bank.panel(i % 2 ? '#655363' : '#796172', 3.21, 5.16, d, x, 2.52, -12);
    bank.panel('#9e7a73', 3.21, 0.42, d + 0.14, x, 5.02, -12);
    bank.panel('#544659', 2.91, 0.41, 0.54, x + 0.22, 1.53 + 0.51 * Math.cos(i * 7.83), -12 + d / 2);
    bank.panel('#876463', 1.96, 0.19, 0.39, x - 0.26, 3.64 + 0.39 * Math.sin(i * 5.19), -12 + d / 2);
    bank.panel('#554052', 3.21, 0.27, d + 0.31, x, 4.69, -12);
  }
  for (let i = -18; i < 68; i++) bank.panel('#502f28', 0.42, 0.14, 4.32, i, 5.29, -12);
  for (const z of [-13.54, -10.46]) bank.panel('#42435a', 86, 0.16, 0.16, 24.5, 5.42, z);
  // The rest of the train is still inside the cutting.
  for (const side of [-1, 1]) {
    bank.panel('#433747', 26, 7.42, 1.32, -6.4, 8.88, -12 + side * 3.16);
    bank.panel('#8c695c', 0.71, 7.55, 1.6, 6.79, 8.92, -12 + side * 3.16);
    bank.panel('#c59062', 0.82, 0.43, 1.71, 6.87, 11.82, -12 + side * 3.16);
  }
  bank.panel('#4f475b', 26.64, 2, 7.86, -6.4, 14.36, -12);
  bank.panel('#936957', 0.66, 1.28, 7.88, 6.86, 13.72, -12);
  bank.panel('#b9825e', 0.73, 0.57, 8.17, 6.94, 14.58, -12);
  const rock = bank.finish();
  const train = new THREE.Group();
  for (const i of [1, 2]) {
    const car = schoolCar(i);
    car.position.x = -12 * (i - 1);
    train.add(car);
  }
  seatDrivers(train, shot.arriving);
  if (shot.pears) dressCars(train, 'dashboard-pears');
  rock.add(train);
  set.add(rock);
  at.set(21.3, 7.41, -10.85);
  let t = 0;
  return closeUp(cast, [], {
    framing: frame(23.5, 19.2),
    tick(dt, still) {
      t = still ? 1 : Math.min(1, t + dt / 1.54);
      train.position.set(21.78 - 5.7 * (1 - t) ** 2, 5.36, -12);
    },
    dispose() { rock.removeFromParent(); release(rock); },
  });
}

export function foldedCoat() {
  const coat = swatch('selas-raincoat');
  coat.panel(orange, 0.77, 0.89, 0.28, 0, -0.29, 0);
  coat.round(wool, 0.154, 0.154, 0.77, 0, 0.12, 0).rotation.z = Math.PI / 2;
  for (const d of [-1, 1]) {
    coat.panel('#ec933b', 0.235, 0.79, 0.17, d * 0.33, -0.27, 0.11, d * 0.26);
    coat.panel(cuff, 0.232, 0.07, 0.18, d * 0.4, -0.53, 0.11, d * 0.26);
    coat.panel('#ffc165', 0.31, 0.17, 0.16, d * 0.146, 0.069, 0.13, d * 0.65);
  }
  for (const y of [-0.14, -0.33, -0.52]) coat.oval(wool, 0.035, 0.035, 0.027, 0, y, 0.146);
  return coat.finish();
}

export function millBank(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, hero: string, shot: MillBank['bank']) {
  const wide = shot === 'water', box = shot === 'bus', family = shot === 'niece';
  const left = cast.get(shot === 'towels' || shot === 'gate' ? 'extra-driver' : family ? 'extra-sela' : hero)?.actor;
  const right = cast.get(shot === 'sela' || box ? 'extra-sela' : 'extra-pella')?.actor;
  if (!left || !right) return;
  const x = box ? 21.6 : 16.93, z = box ? 22.24 : 12.21;
  const soaked = !box && shot !== 'sela';
  const a = left.takeMark(x - 0.81, z + (box ? 0.81 : 1.25), 1.61, { 'head.quaternion': e(left.look.scale < 0.8 ? -0.47 : -0.15, 0.21) });
  const b = right.takeMark(x + 0.81, z - 0.81, 0.07, { 'head.quaternion': e(-0.21, -0.29) });
  right.root.position.y = soaked ? -0.34 : 0;
  const coat = soaked ? foldedCoat() : undefined;
  if (coat) {
    coat.scale.setScalar(0.84);
    set.add(coat);
  }
  const hold = reachWith(right, 'r', new THREE.Vector3(0.27, -1, -0.8));
  const indicate = reachWith(right, 'l', new THREE.Vector3(1, -1, 0.6));
  const eyes = turn(right, 'head', e(-0.21, -0.29), e(-0.12, 0.92));
  const point = new THREE.Vector3();
  let time = 0;
  if (wide) at.set(20.3, 2.06, 8.89);
  else at.set(x, 1.02, z);
  return closeUp(cast, wide ? [right] : [left, right], {
    framing: wide ? frame(16.8, 13.4) : frame(5.33, 4.48), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2 : Math.min(2, time + dt);
      if (!coat) return;
      const lift = wide ? 1 : 0;
      hold(point.set(x + 0.28, 0.64 + lift * 1.35, z - 0.36));
      right.grip('main')!.getWorldPosition(coat.position);
      coat.rotation.set(-lift * 1.25, 0.35, -0.09);
      if (wide) { coat.position.set(x + 0.81, 2.18, z - 1.02); coat.scale.set(1.8, 1.56, 1.42); }
      if (shot === 'gate') {
        const t = THREE.MathUtils.smoothstep(time, 0.09, 0.62);
        indicate(point.set(x + 1.29 + t * 0.51, 0.31 + 0.89 * t, z - 0.64 - 0.44 * t));
        eyes(t);
      }
    },
    dispose() {
      a(); b();
      if (coat) { coat.removeFromParent(); release(coat); }
    },
  });
}

function schoolLetters(g: CanvasRenderingContext2D) {
  const strokes: Record<string, string> = {
    F: 'M7 78L4 4L41 5M5 40L36 38', O: 'M23 3C-7 3 -1 79 21 78C56 80 51 -1 20 4',
    R: 'M6 78L5 5Q68 -4 40 34Q32 43 7 41L43 77', T: 'M1 5L45 3M22 5L24 76',
    H: 'M4 4L7 77M40 4L41 76M6 38L40 41', E: 'M41 6L7 4L4 76L41 75M5 39L32 38',
    P: 'M6 77L4 6C60 -8 51 54 7 43', L: 'M7 3L5 76L41 74', W: 'M1 4L10 76L24 36L36 78L45 3',
    C: 'M40 12C-8 -30 -9 111 43 70', M: 'M3 77L4 3L22 49L41 4L43 78', N: 'M4 77L6 3L42 76L40 4',
    I: 'M8 4L38 6M22 5L24 78M6 78L38 76', V: 'M2 5L24 77L44 4',
    G: 'M41 12C-5 -28 -12 106 41 71L41 43L24 44', S: 'M38 10C8 -13 -9 31 21 40C63 53 32 98 2 68',
  };
  g.strokeStyle = '#402e48'; g.lineWidth = 9;
  for (const [row, line] of ['FOR THE PEOPLE', 'WHO COME WHEN', 'THE RIVER GETS IN'].entries()) {
    const step = row === 2 ? 49 : 55;
    for (const [i, ch] of [...line].entries()) {
      if (ch === ' ') continue;
      g.save();
      g.translate(468 + step * (i - line.length / 2), 72 + row * 114 + Math.sin(i + row) * 5);
      g.rotate(0.067 * Math.cos(i * 3.2 + row));
      g.scale(row === 2 ? 0.86 : 1, 1 + Math.sin(i * 7) * 0.08);
      g.stroke(new Path2D(strokes[ch]!));
      g.restore();
    }
  }
}

/** Read the sewn name and the six-year-old's note at the same scale, even in landscape. */
export function millCloth(collar: boolean) {
  const cloth = new THREE.Group();
  const width = 936, height = collar ? 398 : 596;
  const face = printedFace(collar ? 'sela-stitches' : 'mill-silk', new THREE.PlaneGeometry(3.82, 3.82 * height / width), width, height, g => {
    const field = g.createLinearGradient(0, 0, width, height * 0.3);
    const colors = collar ? ['#9f451d', '#f2973f', '#efac50', '#b9581d'] : ['#d7b573', '#fff6c6', '#f6e5b5', '#e0bf81'];
    colors.forEach((paint, i) => field.addColorStop(i / 3, paint));
    g.fillStyle = field; g.fillRect(0, 0, width, height);
    if (collar) {
      g.fillStyle = '#572d35'; g.fillRect(63, 36, 810, 326);
      g.fillStyle = '#fff1c8'; g.fillRect(85, 56, 766, 285);
    }
    g.lineWidth = 3;
    g.strokeStyle = collar ? '#ba6130' : '#9d5941';
    g.setLineDash([14, 9]); g.strokeRect(collar ? 102 : 16, collar ? 73 : 16, collar ? 732 : width - 32, collar ? 251 : height - 32);
    g.setLineDash([]);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (collar) {
      const letters = new Path2D('M306 141 C284 91 163 113 195 174 S339 203 295 257 S165 269 175 239 M465 118 L362 118 L365 276 L464 272 M364 196 L443 196 M521 115 L519 273 L612 273 M637 277 L699 113 L764 275 M657 223 L742 220');
      g.strokeStyle = '#125e46'; g.lineWidth = 17; g.stroke(letters);
      g.strokeStyle = '#4c9964'; g.lineWidth = 8; g.setLineDash([12, 6]); g.stroke(letters); g.setLineDash([]);
    } else {
      schoolLetters(g);
      g.strokeStyle = '#b25434'; g.lineWidth = 9;
      g.stroke(new Path2D('M393 514 L393 453 L461 415 L529 453 L529 514 M370 465 L461 408 L549 464 M477 513 L477 475 L445 475 L445 513'));
      g.strokeStyle = '#236886'; g.lineWidth = 8;
      for (const y of [512, 535]) {
        g.beginPath(); g.moveTo(225, y);
        for (let i = 0; i < 8; i++) g.quadraticCurveTo(255 + 60 * i, y + (i % 2 ? 22 : -22), 285 + 60 * i, y);
        g.stroke();
      }
    }
    for (let i = 0; i < height; i += 4) { g.fillStyle = '#7c38120f'; g.fillRect(0, i, width, 1); }
  });
  cloth.add(face);
  return closeup(cloth, true, (_, lift) => {
    cloth.position.y = -0.64 * (1 - lift);
    cloth.rotation.set(-0.41 * (1 - lift), 0.12 * (1 - lift), collar ? 0.04 : -0.04);
  });
}
