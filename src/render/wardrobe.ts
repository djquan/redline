import * as THREE from 'three';
import { batchSolids, box, cyl, mat } from './solids';

/** Pieces in a single swatch are rigid relative to the same bone. A striped
 * jacket, its pockets and the stitching along the zip can share one draw. */
export function swatch(name: string) {
  const g = new THREE.Group(), paints = new Map<string, THREE.MeshStandardMaterial>();
  g.name = name;
  const paint = (color: string) => {
    let m = paints.get(color);
    if (!m) { m = mat(color); paints.set(color, m); }
    return m;
  };
  return {
    panel: (color: string, w: number, h: number, d: number, x: number, y: number, z: number, angle = 0) => {
      const piece = box(g, w, h, d, x, y - h / 2, z, paint(color));
      piece.rotation.z = angle;
      return piece;
    },
    round: (color: string, top: number, base: number, h: number, x: number, y: number, z: number) =>
      cyl(g, top, base, h, x, y - h / 2, z, paint(color), 12),
    oval: (color: string, w: number, h: number, d: number, x: number, y: number, z: number, segments = 12) => {
      const part = new THREE.Mesh(new THREE.SphereGeometry(1, segments, Math.round(segments * 2 / 3)), paint(color));
      part.position.set(x, y, z);
      part.scale.set(w, h, d);
      part.castShadow = part.receiveShadow = true;
      g.add(part);
      return part;
    },
    cord: (color: string, radius: number, knots: [number, number, number][]) => {
      const path = new THREE.CatmullRomCurve3(knots.map(v => new THREE.Vector3(...v)));
      const strand = new THREE.Mesh(new THREE.TubeGeometry(path, knots.length * 2, radius, 5), paint(color));
      strand.castShadow = strand.receiveShadow = true;
      g.add(strand);
      return strand;
    },
    finish: () => batchSolids(g, [...paints.values()]),
  };
}

export function yellowMitten() {
  const { oval, finish } = swatch('yellow-mitten');
  oval('#ffca18', 0.18, 0.23, 0.17, 0, 0, 0);
  oval('#ffe059', 0.085, 0.11, 0.09, 0.13, 0.05, 0);
  return finish();
}

export function radioVest() {
  const { panel, round, cord, finish } = swatch('station-radio');
  const navy = '#24314e', vest = '#df5228', tape = '#f9eda8', rubber = '#191822';
  round(navy, 0.437, 0.423, 0.48, 0, -0.058, 0);
  for (const d of [-1, 1]) {
    const x = 0.243 * d;
    for (const z of [-0.349, 0.349]) {
      const strip = panel(vest, 0.275, 0.55, 0.14, x, -0.003, z);
      strip.rotation.y = Math.sign(z) * d * 0.48;
      panel(tape, 0.082, 0.53, 0.037, x, -0.014, z * 1.19).rotation.y = strip.rotation.y;
    }
    panel(vest, 0.24, 0.13, 0.66, d * 0.307, 0.234, 0);
    panel(tape, 0.068, 0.035, 0.67, d * 0.307, 0.302, 0);
  }
  round(vest, 0.462, 0.45, 0.17, 0, -0.2, 0);
  round(tape, 0.47, 0.46, 0.068, 0, -0.19, 0);
  panel('#c6d2db', 0.22, 0.14, 0.038, 0.206, 0.047, 0.448);
  panel('#bf113e', 0.204, 0.044, 0.022, 0.206, 0.088, 0.474);
  // The speaker clips to her shoulder so both hands can turn the crank.
  panel(rubber, 0.255, 0.32, 0.18, -0.357, 0.13, 0.353, -0.15);
  for (const y of [0.066, 0.114, 0.162]) panel('#758598', 0.148, 0.017, 0.025, -0.35, y, 0.448, -0.15);
  panel('#6ff5b1', 0.059, 0.041, 0.03, -0.387, 0.23, 0.451);
  round(rubber, 0.021, 0.027, 0.32, -0.45, 0.411, 0.341).rotation.z = 0.28;
  panel(rubber, 0.24, 0.32, 0.2, -0.326, -0.317, 0.237);
  cord(rubber, 0.028, [[-0.41, 0, 0.386], [-0.46, -0.19, 0.418], [-0.395, -0.39, 0.395], [-0.26, -0.35, 0.33]]);
  return finish();
}

/** May travelled in both coats so there would be room for the jars. */
export function spareCoat() {
  const { panel, round, finish } = swatch('spare-coat');
  const rust = '#bb5c32', wool = '#1e676c', check = '#77b8aa', thread = '#ffcc73';
  round(rust, 0.453, 0.49, 0.76, 0, -0.15, 0);
  round('#773229', 0.505, 0.512, 0.081, 0, -0.53, 0);
  round(wool, 0.497, 0.553, 0.64, 0, -0.07, 0);
  panel(rust, 0.36, 0.64, 0.094, 0, -0.07, 0.506);
  for (const side of [-1, 1]) {
    panel(wool, 0.31, 0.61, 0.68, side * 0.35, -0.072, 0.012);
    panel(check, 0.128, 0.48, 0.105, side * 0.206, 0.065, 0.531, -0.42 * side);
    panel(wool, 0.19, 0.37, 0.074, side * 0.278, -0.172, 0.435);
    panel(thread, 0.173, 0.026, 0.057, side * 0.292, -0.18, 0.475);
  }
  for (const y of [0.071, -0.092, -0.255]) panel(thread, 0.055, 0.058, 0.051, 0, y, 0.565);
  return finish();
}

export function driverJacket() {
  const { panel, round, finish } = swatch('driver-jacket');
  const wool = '#243447', piping = '#e8b752';
  round(wool, 0.49, 0.446, 0.5, 0, -0.034, 0);
  round(wool, 0.451, 0.485, 0.23, 0, -0.35, 0);
  round(piping, 0.471, 0.48, 0.044, 0, -0.414, 0);
  panel('#c6e3e1', 0.182, 0.33, 0.059, 0, 0.071, 0.463);
  panel('#841b33', 0.072, 0.293, 0.038, 0, 0.051, 0.508);
  for (const d of [-1, 1]) {
    panel('#41546c', 0.115, 0.373, 0.09, 0.113 * d, 0.014, 0.491, -0.46 * d);
    for (const y of [-0.163, -0.264]) panel(piping, 0.043, 0.043, 0.039, 0.092 * d, y, 0.465);
    panel(wool, 0.299, 0.107, 0.54, 0.453 * d, 0.176, 0);
    for (const dx of [0.404, 0.47, 0.537]) panel(piping, 0.034, 0.114, 0.55, dx * d, 0.178, 0);
  }
  return finish();
}

/** The paper side cap folds flat in Joe Thursday’s pocket. */
export function cookHat() {
  const { panel, finish } = swatch('cook-hat');
  const paper = '#fff2db', fold = '#e6cbb9', piping = '#a12431';
  panel(fold, 0.75, 0.3, 0.81, 0, 0.97, -0.025);
  for (const side of [-1, 1]) {
    panel(paper, 0.51, 0.12, 0.85, 0.22 * side, 1.115, -0.025, side * 0.21);
    panel(paper, 0.95, 0.26, 0.045, 0, 1.026, side * 0.438 - 0.025);
    for (const y of [0.938, 1.098]) panel(piping, 0.954, 0.028, 0.048, 0, y, side * 0.438 - 0.025);
    panel(paper, 0.055, 0.28, 0.9, side * 0.455, 1.033, -0.025, -side * 0.08);
    for (const y of [0.938, 1.098]) panel(piping, 0.059, 0.028, 0.9, side * (0.455 + (y - 1.033) * 0.08), y, -0.025, -side * 0.08);
  }
  const cap = finish();
  cap.position.y = -0.071;
  cap.rotation.y = 0.43;
  cap.rotation.z = -0.107;
  return cap;
}

export function apron(kind: 'kettle-apron' | 'market-apron') {
  const { panel, round, finish } = swatch(kind);
  const market = kind === 'market-apron';
  const canvas = market ? '#fffef3' : '#d9b781', tie = market ? '#167358' : '#805035';
  for (const d of [-1, 1]) panel(tie, 0.074, 0.33, 0.08, d * 0.201, 0.091, 0.386, -d * 0.26);
  panel(canvas, 0.487, 0.465, 0.105, 0, -0.077, 0.41);
  round(canvas, 0.42, 0.474, 0.421, 0, -0.462, 0);
  round(tie, 0.446, 0.45, 0.093, 0, -0.228, 0);
  panel(market ? '#abc8b9' : '#ab835c', 0.329, 0.165, 0.052, -0.049, -0.382, 0.442);
  panel('#efac3f', 0.033, 0.194, 0.033, -0.12, -0.276, 0.442, -0.19);
  panel('#f4ead4', 0.195, 0.42, 0.077, 0.262, -0.424, 0.359, 0.13);
  for (const y of [-0.532, -0.58]) panel('#953942', 0.19, 0.023, 0.08, 0.28, y, 0.362, 0.13);
  return finish();
}

export function academicStole() {
  const { panel, round, finish } = swatch('academy-stole');
  round('#58112d', 0.444, 0.547, 0.177, 0, 0.135, 0);
  round('#efb64b', 0.54, 0.558, 0.038, 0, 0.07, 0);
  for (const d of [-1, 1]) {
    const x = d * 0.189;
    panel('#52204b', 0.179, 0.68, 0.078, x, -0.136, 0.428, d * 0.09);
    panel('#ffce67', 0.034, 0.68, 0.028, x * 0.69, -0.136, 0.474, d * 0.09);
    for (const y of [-0.418, -0.354]) panel('#ffce67', 0.176, 0.028, 0.034, x * 1.11, y, 0.475, d * 0.09);
  }
  panel('#edc04e', 0.185, 0.185, 0.069, 0, 0.044, 0.528, Math.PI / 4);
  panel('#296e75', 0.11, 0.11, 0.035, 0, 0.044, 0.575, Math.PI / 4);
  return finish();
}

export function rainHat() {
  const { round, finish } = swatch('wet-hat');
  round('#3b2a3a', 0.754, 0.794, 0.078, 0, 0.793, 0.036);
  round('#513c51', 0.483, 0.61, 0.395, 0, 0.988, 0);
  round('#936455', 0.601, 0.622, 0.112, 0, 0.869, 0);
  round('#617c92', 0.753, 0.756, 0.023, 0, 0.829, 0.036);
  const hat = finish();
  hat.rotation.set(-0.125, 0, 0.09);
  return hat;
}

export function oilskin(print: boolean) {
  const { panel, round, finish } = swatch('milo-coat');
  const yellow = '#ffc21b', piping = '#db7523';
  round(yellow, 0.417, 0.533, 0.775, 0, -0.211, 0);
  round(piping, 0.533, 0.538, 0.054, 0, -0.582, 0);
  round(yellow, 0.645, 0.42, 0.278, 0, 0.155, -0.136);
  round('#ffdf51', 0.648, 0.625, 0.046, 0, 0.296, -0.136);
  panel(piping, 0.047, 0.71, 0.085, 0, -0.199, 0.489);
  for (const y of [0.015, -0.169, -0.357]) panel('#67432d', 0.16, 0.048, 0.072, 0, y, 0.534);
  if (print) {
    const ink = '#572570';
    panel(ink, 0.19, 0.131, 0.067, 0.21, -0.29, 0.446, -0.3);
    for (const [x, y] of [[0.122, -0.151], [0.207, -0.109], [0.296, -0.145]] as const) panel(ink, 0.057, 0.072, 0.072, x, y, 0.433);
  }
  return finish();
}

/** Green wool, a double row of brass buttons and a leather dispatch pouch. */
export function postCoat() {
  const { panel, round, finish } = swatch('dispatch-coat');
  const wool = '#17745d', piping = '#e3ab57', strap = '#633926';
  round(wool, 0.421, 0.416, 0.57, 0, -0.095, 0);
  round(wool, 0.42, 0.52, 0.34, 0, -0.495, 0);
  round('#154035', 0.404, 0.48, 0.13, 0, 0.191, 0);
  for (const side of [-1, 1]) {
    panel('#298775', 0.141, 0.34, 0.052, side * 0.12, 0.066, 0.424, -0.51 * side);
    for (const y of [0, -0.13, -0.26]) panel(piping, 0.057, 0.057, 0.04, side * 0.152, y, 0.407);
    panel(strap, 0.097, 0.95, 0.057, -0.057, -0.153, 0.429 * side, 0.8);
  }
  const bag = panel(strap, 0.32, 0.41, 0.52, 0.432, -0.425, -0.09);
  bag.rotation.x = -0.18;
  panel('#ac6539', 0.36, 0.16, 0.55, 0.438, -0.31, -0.12);
  panel(piping, 0.06, 0.098, 0.089, 0.614, -0.392, -0.11);
  return finish();
}

export function hardHat() {
  const { panel, round, oval, finish } = swatch('hard-hat');
  const plastic = '#ed991f', lip = '#ffbe39';
  round(plastic, 0.537, 0.599, 0.21, 0, 0.79, 0);
  round(plastic, 0.373, 0.537, 0.118, 0, 0.954, 0);
  round(plastic, 0.187, 0.373, 0.038, 0, 1.032, 0);
  round(lip, 0.639, 0.656, 0.067, 0, 0.669, 0);
  oval(lip, 0.514, 0.035, 0.335, 0, 0.653, 0.447);
  oval(lip, 0.115, 0.138, 0.48, 0, 0.942, 0);
  panel('#3d3441', 0.237, 0.182, 0.1, 0, 0.816, 0.544);
  panel('#fff5d6', 0.17, 0.107, 0.053, 0, 0.816, 0.602);
  for (const x of [-0.61, 0.61]) panel('#ffecab', 0.03, 0.075, 0.336, x, 0.719, 0.04);
  return finish();
}

export function mailCap(wool: string) {
  const { panel, round, finish } = swatch('mail-cap');
  round('#232029', 0.58, 0.54, 0.113, 0, 0.69, 0);
  round(wool, 0.657, 0.563, 0.19, 0, 0.816, 0);
  round('#e8b65c', 0.636, 0.661, 0.034, 0, 0.918, 0);
  round(wool, 0.573, 0.637, 0.066, 0, 0.961, 0);
  const bill = round('#261f25', 0.44, 0.44, 0.064, 0, 0.635, 0.43);
  bill.scale.z = 0.72;
  bill.rotation.x = 0.11;
  panel('#eab464', 0.211, 0.145, 0.037, 0, 0.801, 0.614);
  for (const side of [-1, 1]) panel('#743722', 0.13, 0.023, 0.03, 0.049 * side, 0.828, 0.643, side * 0.58);
  return finish();
}

/** Mae ties her hair back high, out of the way of the pads. */
export function boxingBand(hair: string, cloth: string) {
  const { round, oval, panel, finish } = swatch('boxing-band');
  oval(hair, 0.348, 0.314, 0.341, -0.072, 1.016, -0.246);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * i / 3;
    oval(hair, 0.144, 0.223, 0.153, Math.sin(a) * 0.222 - 0.072, 0.982, Math.cos(a) * 0.221 - 0.246);
  }
  round(cloth, 0.201, 0.244, 0.075, -0.072, 0.844, -0.246);
  round(cloth, 0.572, 0.574, 0.144, 0, 0.659, 0);
  round('#ffc582', 0.576, 0.576, 0.028, 0, 0.644, 0);
  for (const side of [-1, 1]) {
    panel('#fff4d6', 0.109, 0.046, 0.035, side * 0.048, 0.644, 0.581, side * 0.477);
    oval('#988278', 0.053, 0.146, 0.054, side * 0.504, 0.459, 0.209).rotation.z = side * 0.19;
  }
  return finish();
}

/** The Rush-Hour Dead still have a train to catch. The cord broke at the plug. */
export function commuterKit(tie: string) {
  const phones = swatch('rush-hour-headphones');
  const rubber = '#201d29', steel = '#95878b', red = '#c32236', brass = '#e9b455';
  const band: [number, number, number][] = [
    [-0.56, 0.39, -0.048], [-0.513, 0.764, -0.062], [-0.326, 0.955, -0.079],
    [0, 1.019, -0.103], [0.326, 0.955, -0.079], [0.513, 0.764, -0.062], [0.56, 0.39, -0.048],
  ];
  phones.cord(rubber, 0.067, band);
  phones.cord(red, 0.052, band.map(([x, y, z]) => [x, y + 0.025, z - 0.041]));
  for (const side of [-1, 1]) {
    const pad = (color: string, radius: number, width: number, x: number) => {
      phones.round(color, radius, radius, width, x * side, 0.35, -0.018).rotation.z = Math.PI / 2;
    };
    pad(rubber, 0.193, 0.155, 0.527);
    pad(steel, 0.18, 0.044, 0.605);
    pad(red, 0.168, 0.073, 0.643);
    pad(rubber, 0.083, 0.014, 0.682);
    pad(brass, 0.036, 0.015, 0.691);
  }
  phones.cord(rubber, 0.016, [[0.618, 0.206, -0.032], [0.653, 0.039, -0.011], [0.532, -0.178, 0.153], [0.581, -0.283, 0.173]]);
  phones.round(brass, 0.022, 0.015, 0.087, 0.581, -0.307, 0.173);

  const bag = swatch('commuter-bag');
  const leather = '#704029', flap = '#a35732', seam = '#442027', cream = '#f4deab';
  bag.panel(tie, 0.131, 0.453, 0.043, 0.014, -0.073, 0.37, 0.076);
  bag.panel(tie, 0.142, 0.137, 0.049, 0.032, -0.285, 0.372, 0.86);
  bag.panel(tie, 0.158, 0.124, 0.066, 0, 0.127, 0.378);
  bag.panel(leather, 0.094, 0.704, 0.064, 0.028, -0.09, 0.385, -0.77);
  bag.panel(brass, 0.125, 0.066, 0.08, 0.165, 0.042, 0.368, -0.77);
  bag.panel(leather, 0.096, 0.783, 0.084, 0.023, -0.076, -0.334, -0.91);
  bag.panel(leather, 0.11, 0.09, 0.745, 0.293, 0.173, 0.015);
  bag.panel(seam, 0.585, 0.41, 0.249, -0.238, -0.232, -0.401, -0.137);
  bag.panel(leather, 0.593, 0.353, 0.183, -0.238, -0.236, -0.47, -0.137);
  bag.panel(cream, 0.278, 0.256, 0.066, -0.345, -0.01, -0.427, 0.115);
  bag.panel(red, 0.276, 0.024, 0.008, -0.354, 0.071, -0.461, 0.115);
  bag.panel(steel, 0.168, 0.013, 0.008, -0.393, 0.032, -0.461, 0.115);
  bag.panel(flap, 0.612, 0.173, 0.19, -0.205, -0.125, -0.512, -0.137);
  for (const x of [-0.41, -0.068]) {
    const y = -0.247 - x * 0.137;
    bag.panel(seam, 0.069, 0.268, 0.048, x, y, -0.598, -0.137);
    bag.panel(brass, 0.088, 0.081, 0.054, x, y - 0.036, -0.61, -0.137);
  }
  // The punched fare card is clipped to the strap rather than hidden under the flap.
  bag.panel(cream, 0.159, 0.203, 0.031, -0.118, -0.233, 0.416, -0.131);
  bag.panel(red, 0.161, 0.046, 0.035, -0.113, -0.193, 0.417, -0.131);
  bag.oval(steel, 0.025, 0.026, 0.015, -0.093, -0.146, 0.434);
  return { headphones: phones.finish(), bag: bag.finish() };
}

export function instantCamera() {
  const { cord, panel, round, finish } = swatch('instant-camera');
  const black = '#242037', ivory = '#ffebbf';
  cord(black, 0.023, [[-0.24, 0.03, 0.5], [-0.33, 0.28, 0], [0, 0.3, -0.25], [0.33, 0.28, 0], [0.24, 0.03, 0.5]]);
  panel(ivory, 0.66, 0.38, 0.25, 0, -0.06, 0.5);
  panel(black, 0.66, 0.11, 0.29, 0, -0.2, 0.51);
  panel(ivory, 0.48, 0.018, 0.02, 0, -0.19, 0.66);
  panel('#e34d38', 0.115, 0.07, 0.08, -0.21, 0.14, 0.51);
  panel('#efad45', 0.13, 0.1, 0.05, 0.22, 0.04, 0.63);
  round(black, 0.135, 0.135, 0.1, 0, -0.02, 0.65).rotation.x = Math.PI / 2;
  round('#497399', 0.086, 0.086, 0.04, 0, -0.02, 0.7).rotation.x = Math.PI / 2;
  return finish();
}

export function crayons() {
  const { round, panel, finish } = swatch('crayon-pocket');
  for (const [x, y, color] of [[0.18, -0.16, '#cf2437'], [0.26, -0.09, '#3e84b7'], [0.34, -0.14, '#438157']] as const) {
    round(color, 0.038, 0.038, 0.22, x, y, 0.469);
    round(color, 0.006, 0.038, 0.068, x, y + 0.144, 0.469);
    round('#f6d597', 0.039, 0.039, 0.035, x, y + 0.04, 0.469);
  }
  panel('#df7124', 0.322, 0.269, 0.159, 0.256, -0.283, 0.453);
  panel('#ffcc5b', 0.332, 0.059, 0.18, 0.256, -0.166, 0.453);
  return finish();
}

/** Nine brass keys with a pearl at the tip of each. */
export function lockCrown() {
  const { round, oval, panel, finish } = swatch('lock-crown');
  const band = '#efae38', pearl = '#fffada';
  round(band, 0.47, 0.44, 0.174, 0, 0.88, 0);
  round('#046667', 0.425, 0.423, 0.06, 0, 0.98, 0);
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI * 2 / 9, x = Math.sin(a), z = Math.cos(a);
    const h = i % 3 ? 0.25 : 0.4;
    round(band, 0.04, 0.106, h, x * 0.42, 0.96 + h / 2, z * 0.42);
    oval(pearl, 0.06, 0.064, 0.06, x * 0.42, 0.96 + h, z * 0.42);
    panel('#00b7b3', 0.09, 0.09, 0.045, x * 0.46, 0.88, z * 0.46).rotation.set(0, a, Math.PI / 4, 'YXZ');
  }
  const crown = finish();
  crown.rotation.z = 0.122;
  return crown;
}
