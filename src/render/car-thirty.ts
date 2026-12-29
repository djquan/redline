import * as THREE from 'three';
import type { Look } from '../rules/look';
import type { MileSignal } from '../story/director';
import { closeup, printedFace } from './closeup';
import { box, sign } from './solids';
import { swatch } from './wardrobe';

const ink = '#211b2a', brass = '#e9a84f', red = '#db1637';

function doorway() {
  const { panel, round, finish } = swatch('car-thirty');
  const enamel = '#13786b';
  for (const side of [-1, 1]) {
    panel(enamel, 0.29, 3.12, 0.28, side * 1.86, 0, 0);
    panel(brass, 0.046, 2.94, 0.09, side * 1.73, 0, 0.18);
    panel(enamel, 4, 0.43, 0.26, 0, side * 1.39, 0.47);
    panel('#f7d896', 4, 0.066, 0.08, 0, side * 1.19, 0.62);
    for (const top of [-1, 1]) round(brass, 0.044, 0.044, 0.076, side * 1.85, top * 1.4, 0.613).rotation.x = Math.PI / 2;
  }
  const car = finish();
  const back = printedFace('car-thirty-window', new THREE.PlaneGeometry(3.6, 2.58), 720, 516, g => {
    const light = g.createRadialGradient(382, 48, 10, 382, 48, 434);
    light.addColorStop(0, '#fff3bf'); light.addColorStop(0.55, '#cc7545'); light.addColorStop(1, '#512c42');
    g.fillStyle = light; g.fillRect(0, 0, 720, 516);
    for (const x of [8, 535]) {
      g.fillStyle = '#542d2d'; g.fillRect(x, 111, 183, 294);
      g.fillStyle = '#232342'; g.fillRect(x + 8, 120, 167, 277);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = i % 3 ? '#ffcf80' : '#99afe2';
        g.fillRect(x + 14 + i * 59 % 150, 165 + i * 31 % 207, 8, 5);
      }
      g.fillStyle = '#fff4b3'; g.fillRect(x + 14, 64, 155, 15);
    }
  });
  back.position.z = -0.82;
  car.add(back);
  box(car, 1.42, 0.392, 0.04, 0, 1.201, 0.647, sign([{ text: 'CAR  30', size: 110 }], 1.42, 0.392, ink));
  return car;
}

function pupil({ skin, hair }: Look) {
  const { oval, cord, finish } = swatch('mila-at-the-door');
  oval(skin, 0.648, 0.673, 0.54, 0, 0, 0);
  oval(hair, 0.728, 0.645, 0.532, 0, 0.195, -0.123);
  oval(hair, 0.576, 0.224, 0.21, -0.232, 0.485, 0.316).rotation.z = 0.4;
  oval(hair, 0.36, 0.195, 0.18, 0.41, 0.451, 0.293).rotation.z = -0.64;
  for (const side of [-1, 1]) {
    oval(skin, 0.125, 0.164, 0.13, side * 0.622, -0.104, 0.015);
    oval('#170f1e', 0.065, 0.108, 0.048, side * 0.245, -0.051, 0.501);
    oval('#fff9d2', 0.022, 0.023, 0.013, side * 0.245 + 0.018, -0.018, 0.546);
    oval(hair, 0.137, 0.034, 0.023, side * 0.25, 0.128, 0.493).rotation.z = -side * 0.18;
  }
  cord(ink, 0.019, [[-0.105, -0.289, 0.486], [0, -0.323, 0.483], [0.105, -0.289, 0.486]]);
  // Compensate for the blue night fill outside. The driver's face is lit by the cabin.
  const face = finish();
  face.traverse(o => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
      o.material.color.multiply(new THREE.Color(3.1, 4.2, 1.82));
    }
  });
  return face;
}

function signalHand(mode: MileSignal, skin: string, hero: Look) {
  const { oval, panel, round, cord, finish } = swatch('signal-' + mode);
  const open = mode === 'hand';
  oval(red, 0.282, open ? 0.405 : 0.271, 0.16, 0, 0, 0);
  oval('#ff2142', 0.126, 0.208, 0.138, -0.256, -0.049, 0.016).rotation.z = 0.54;
  oval(skin, 0.103, 0.114, 0.087, -0.333, 0.076, 0.066).name = 'torn-thumb';
  panel('#ffa577', 0.203, 0.033, 0.061, -0.286, -0.018, 0.145, 0.54);
  const cuff = open ? -0.33 : -0.226;
  round('#9b1630', 0.242, 0.223, 0.14, 0, cuff, 0);
  for (const y of [cuff - 0.036, cuff + 0.036]) round('#ffe4a9', 0.241, 0.241, 0.02, 0, y, 0);
  if (mode === 'wire') {
    cord(ink, 0.097, [[-0.246, 0.505, -0.217], [0.045, 0.322, -0.203], [0, -0.229, -0.185], [-0.345, -0.404, 0.063]]);
    for (const [x, y, z] of [[-0.26, 0.5, -0.206], [-0.351, -0.399, 0.066]] as const) {
      oval(ink, 0.192, 0.211, 0.18, x, y, z);
      oval(brass, 0.098, 0.095, 0.045, x, y, z + 0.168);
    }
    cord('#f4bc37', 0.036, [[-0.335, -0.49, 0.108], [-0.2, -0.716, 0.204], [0.422, -0.613, 0.162], [0.53, -1.19, -0.1]]);
  } else if (mode === 'mirror') {
    panel(ink, 1.09, 1.09, 0.117, 0, 0.597, -0.146);
    panel(brass, 1.043, 1.043, 0.094, 0, 0.597, -0.11);
    panel('#93d0eb', 0.944, 0.944, 0.083, 0, 0.597, -0.089);
    panel('#4e6e94', 0.943, 0.15, 0.035, 0, 0.201, -0.037);
    // Both boots touch down before the player steps back from the door.
    round(hero.cloth, 0.141, 0.2, 0.307, 0, 0.521, -0.006);
    panel(hero.accent, 0.062, 0.276, 0.039, 0, 0.53, 0.155, -0.34);
    oval(hero.skin, 0.19, 0.189, 0.15, 0, 0.826, 0.001);
    oval(hero.hair, 0.2, 0.117, 0.142, 0, 0.943, 0.011);
    for (const side of [-1, 1]) {
      oval(ink, 0.022, 0.036, 0.024, side * 0.075, 0.81, 0.137);
      oval(ink, 0.089, 0.09, 0.096, side * 0.126, 0.309, 0.057);
      panel('#eaf9ff', 0.037, 0.28, 0.013, side * 0.329, 0.596 + side * 0.193, 0.008, -0.5);
    }
  } else if (mode === 'rope') {
    round('#e7a24c', 0.116, 0.092, 0.14, 0, 0.241, -0.029);
    cord('#cc2032', 0.054, [[0.13, -0.07, 0.06], [0.222, -0.266, 0.1], [0.234, -0.44, 0.07]]);
    oval('#ae1b34', 0.097, 0.092, 0.09, 0.234, -0.439, 0.074);
    for (let i = 0; i < 4; i++) panel('#ffcf82', 0.122, 0.022, 0.035, 0, 0.361 + i * 0.061, 0.081, 0.35);
  }
  return finish();
}

export function answerMila(mode: MileSignal, mila: Look, hero: Look) {
  const car = doorway(), head = pupil(mila), glove = signalHand(mode, mila.skin, hero);
  const { oval, panel, finish } = swatch('school-coat');
  oval(mila.cloth, 0.727, 0.625, 0.442, -0.437, -0.933, 0.012);
  panel(mila.accent, 0.135, 0.744, 0.059, -0.45, -0.82, 0.454, -0.42);
  oval(mila.cloth, 0.5, 0.249, 0.273, 0.276, -0.956, 0.112).rotation.z = -0.657;
  oval(mila.cloth, 0.294, 0.396, 0.313, -1.072, -0.937, 0.093);
  oval(red, 0.29, 0.202, 0.243, -1.012, -1.123, 0.594);
  oval(red, 0.142, 0.129, 0.152, -0.763, -1.162, 0.634);
  const arm = swatch('raised-sleeve');
  arm.round(mila.cloth, 0.204, 0.31, 1, 0, -0.5, -0.024);
  const sleeve = arm.finish();
  car.add(head, finish(), sleeve, glove);
  const line = mode === 'rope' ? box(car, 0.095, 1, 0.089, 0, 0, 0.428, new THREE.MeshStandardMaterial({ color: '#ef2633' })) : undefined;
  return closeup(car, true, (t, lift) => {
    const answer = THREE.MathUtils.smoothstep(t, 0.08, 0.72);
    const tug = THREE.MathUtils.smoothstep(t, 0.33, 0.62) - THREE.MathUtils.smoothstep(t, 0.62, 0.96);
    const phone = mode === 'wire', glass = mode === 'mirror';
    car.position.y = -0.36 * (1 - lift);
    head.position.set(-0.448, 0.162 - 0.084 * tug, 0.018);
    head.rotation.y = phone ? -0.86 * THREE.MathUtils.smoothstep(t, 0.58, 1) : 0.21 * (1 - answer);
    head.rotation.z = phone ? -0.17 : 0.054 * answer;
    const x = phone ? 0.527 : 0.883;
    const y = glass ? -0.856 + answer * 0.532 : phone ? -0.281 + 0.171 * answer : line ? 0.073 - 0.266 * tug : -0.632 + 0.906 * answer;
    glove.position.set(x, y, 0.467);
    glove.rotation.z = mode === 'hand' ? 0.22 * tug - 0.093 : glass ? 0.221 * (1 - answer) : 0;
    sleeve.position.set(x, y - 0.21, 0.373);
    sleeve.rotation.z = -0.292;
    sleeve.scale.y = 1.02 + y;
    if (line) {
      line.scale.y = 1.39 - y;
      line.position.set(x, y + line.scale.y / 2, 0.428);
    }
  });
}
