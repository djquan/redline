import type { Look } from '../rules/look';
import { swatch } from './wardrobe';

/** Maren still wears the same eleven buckles in the memory of the bridge.
 * Five on the baldric, six on the two shoulder straps. */
export function captainsHarness() {
  const { panel, finish } = swatch('eleven-buckles');
  const leather = '#672f2c', brass = '#ebb258';
  function buckle(x: number, y: number, z: number, a: number) {
    panel(brass, 0.113, 0.084, 0.032, x, y, z, a);
    panel(leather, 0.069, 0.043, 0.036, x, y, z + 0.004, a);
  }
  panel(leather, 0.133, 0.865, 0.115, 0, -0.066, 0.35, 0.774);
  for (let i = -2; i <= 2; i++) buckle(-i * 0.127, -0.066 + i * 0.129, 0.415, 0.774);
  for (const d of [-1, 1]) {
    panel(leather, 0.155, 0.426, 0.19, d * 0.363, 0.12, 0.223, -0.21 * d);
    for (const y of [-0.019, 0.106, 0.231]) buckle(d * (0.345 + y * 0.21), y, 0.337, -0.21 * d);
  }
  return finish();
}

export function pipPockets() {
  const { panel, round, finish } = swatch('labelled-pockets');
  const hide = '#7d4326', flap = '#ab6037', brass = '#ffbf4b';
  round(hide, 0.437, 0.446, 0.153, 0, -0.192, 0);
  for (const d of [-1, 1]) {
    const x = d * 0.292, y = d > 0 ? -0.259 : -0.322;
    for (const z of [-1, 1]) {
      panel(hide, 0.299, 0.324, 0.215, x, y, z * 0.33, 0.1 * d);
      panel(flap, 0.321, 0.142, 0.236, x, y + 0.105, z * 0.34, 0.1 * d);
      panel(brass, 0.067, 0.067, 0.041, x, y + 0.073, z * 0.462, Math.PI / 4);
      panel('#fff1c7', 0.134, 0.072, 0.024, x + 0.056, y - 0.047, z * 0.45, -0.46);
    }
  }
  panel('#eeb94d', 0.152, 0.135, 0.048, 0, -0.205, 0.441);
  panel(hide, 0.096, 0.072, 0.052, 0, -0.205, 0.445);
  return finish();
}

export function smithsBeard() {
  const { round, panel, finish } = swatch('forge-braids');
  for (const d of [-1, 1]) {
    const x = d * 0.253;
    round('#a29b91', 0.085, 0.117, 0.35, x, -0.074, 0.421).rotation.z = -0.15 * d;
    round('#c66e36', 0.109, 0.113, 0.114, x, -0.221, 0.431);
    for (const y of [-0.183, -0.259]) round('#f7c368', 0.116, 0.116, 0.021, x, y, 0.431);
    round('#746761', 0.116, 0.058, 0.17, x, -0.36, 0.424);
    panel('#4f2b28', 0.042, 0.039, 0.03, x, -0.218, 0.537, Math.PI / 4);
  }
  return finish();
}

export function sidePlaits({ hair, accent }: Look) {
  const { oval, round, finish } = swatch('side-plaits');
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const lean = (i % 2 ? -1 : 1) * side;
      const x = side * (0.46 + 0.016 * i) + lean * 0.016;
      oval(hair, 0.112 - i * 0.005, 0.136, 0.114, x, 0.39 - i * 0.134, 0.045 + 0.034 * i).rotation.z = lean * 0.44;
    }
    const x = side * 0.546;
    round(accent, 0.102, 0.091, 0.068, x, -0.368, 0.231);
    oval(hair, 0.084, 0.108, 0.086, x, -0.457, 0.24);
    for (const d of [-1, 1]) oval(accent, 0.08, 0.052, 0.044, x + 0.062 * d, -0.36, 0.308).rotation.z = d * 0.34;
  }
  return finish();
}

export function scholarsHat(look: Look) {
  const { round, panel, finish } = swatch('scholar_Hat');
  const braid = '#edb65b', shade = '#38255b';
  round(shade, 0.968, 0.995, 0.062, 0, 0.834, 0);
  round(braid, 0.987, 0.993, 0.027, 0, 0.875, 0);
  round(look.cloth, 0.66, 0.98, 0.109, 0, 0.942, 0);
  round(look.cloth, 0.324, 0.652, 0.531, -0.032, 1.213, 0).rotation.z = 0.116;
  round(look.accent, 0.531, 0.65, 0.175, -0.017, 1.062, 0);
  round(look.cloth, 0.137, 0.341, 0.416, -0.159, 1.638, -0.034).rotation.z = 0.39;
  round(look.cloth, 0.023, 0.157, 0.304, -0.34, 1.856, -0.057).rotation.z = 1.01;
  round(braid, 0.052, 0.052, 0.111, -0.493, 1.891, -0.057);
  panel(braid, 0.19, 0.19, 0.063, 0.124, 1.07, 0.596, Math.PI / 4);
  panel('#b2f1e7', 0.118, 0.118, 0.05, 0.124, 1.07, 0.642, Math.PI / 4);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    panel(braid, 0.061, 0.061, 0.038, Math.cos(a) * 0.795, 0.967, Math.sin(a) * 0.795).rotation.set(Math.PI / 2, 0, Math.PI / 4);
  }
  const hat = finish();
  hat.rotation.x = -0.214;
  hat.position.z = 0.127;
  return hat;
}

export function trackersMantle() {
  const { round, panel, finish } = swatch('trackers-mantle');
  round('#71503b', 0.493, 0.591, 0.191, 0, 0.097, 0);
  for (let i = 0; i < 15; i++) {
    const a = i * Math.PI * 2 / 15, x = 0.53 * Math.cos(a), z = 0.53 * Math.sin(a);
    const tuft = round(i % 2 ? '#a9744b' : '#c49164', 0.13, 0.024, 0.26 + 0.047 * (i % 3), x, -0.029, z);
    tuft.rotation.set(-z * 0.54, 0, x * 0.54);
  }
  for (const d of [-1, 1]) {
    panel('#2ca69f', 0.128, 0.126, 0.072, d * 0.116, 0.044, 0.592, 0.76);
    round('#ffdfab', 0.073, 0.014, 0.261, d * 0.115, -0.142, 0.591);
  }
  return finish();
}

/** Strap the instrument across Fizzwick's back so both hands remain free. */
export function travellingLute() {
  const { round, panel, finish } = swatch('travelling-lute');
  const rosewood = '#69332c', spruce = '#eeb253', wire = '#ffedc0';
  round(rosewood, 0.402, 0.353, 0.228, 0, 0, 0).rotation.x = Math.PI / 2;
  round(spruce, 0.359, 0.36, 0.039, 0, 0, -0.129).rotation.x = Math.PI / 2;
  round('#302339', 0.12, 0.12, 0.056, 0, 0.081, -0.132).rotation.x = Math.PI / 2;
  panel(rosewood, 0.225, 0.057, 0.05, 0, -0.19, -0.157);
  panel(rosewood, 0.134, 0.82, 0.182, 0, 0.679, -0.067);
  panel('#ae5731', 0.173, 0.245, 0.2, 0, 1.133, -0.064);
  for (const x of [-0.036, 0, 0.036]) panel(wire, 0.009, 1.371, 0.014, x, 0.505, -0.183);
  for (const y of [1.069, 1.19]) panel(spruce, 0.311, 0.05, 0.05, 0, y, -0.075);
  const lute = finish();
  lute.rotation.z = -0.786;
  lute.position.set(-0.222, -0.281, -0.599);
  return lute;
}
