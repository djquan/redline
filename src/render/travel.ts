import * as THREE from 'three';
import { swatch } from './wardrobe';

const gold = '#ffc956', iron = '#263342', silver = '#d3ebf3', hide = '#73302b';
const wool = '#28577f', lapel = '#5896bd', hem = '#132f4c';

/** The sleeves belong to the arms. The coat flares below the belt, with the
 * turnstile's three brass bars on the back where the player can see them. */
export function turnstileCoat(vest: boolean) {
  const { panel, round, finish } = swatch('turnstile-coat');
  round(wool, 0.464, 0.449, 0.51, 0, 0.009, 0);
  round(wool, 0.448, 0.549, 0.368, 0, -0.415, 0);
  round(hem, 0.546, 0.554, 0.047, 0, -0.59, 0);
  round(lapel, 0.532, 0.538, 0.023, 0, -0.543, 0);
  round(hem, 0.48, 0.475, 0.103, 0, -0.223, 0);
  for (const d of [-1, 1]) {
    const flap = panel(lapel, 0.209, 0.052, 0.06, d * 0.303, -0.384, 0.387, d * 0.17);
    flap.rotation.y = d * 0.655;
  }
  // The bus ticket in the lining, mentioned on the cab receipt.
  const ticket = panel('#ffe9af', 0.126, 0.114, 0.018, 0.302, -0.318, 0.39, 0.19);
  ticket.rotation.y = 0.656;
  panel('#ba3e32', 0.097, 0.023, 0.02, 0.305, -0.29, 0.396, 0.19).rotation.y = 0.656;
  panel(hem, 0.034, 0.358, 0.032, 0, -0.428, 0.5).rotation.x = -0.272;
  if (!vest) {
    round(lapel, 0.525, 0.447, 0.143, 0, 0.234, -0.034);
    panel(hem, 0.183, 0.372, 0.051, 0, 0.092, 0.458);
    for (const d of [-1, 1]) {
      panel(lapel, 0.146, 0.399, 0.086, d * 0.127, 0.108, 0.444, -d * 0.6);
      panel(hem, 0.236, 0.064, 0.474, d * 0.37, 0.244, -0.004, -d * 0.184);
      panel(gold, 0.057, 0.08, 0.477, d * 0.42, 0.236, -0.004, -d * 0.184);
      for (const y of [-0.003, -0.128]) round(gold, 0.031, 0.038, 0.039, d * 0.141, y, 0.479).rotation.x = Math.PI / 2;
    }
    panel(iron, 0.092, 0.092, 0.043, 0, 0.097, 0.495, Math.PI / 4);
    panel(gold, 0.192, 0.114, 0.043, 0, -0.223, 0.482);
    panel(hide, 0.122, 0.059, 0.047, 0.01, -0.223, 0.497);
    round(hem, 0.192, 0.19, 0.062, 0, 0.002, -0.451).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const a = 2 * Math.PI * i / 3;
      panel(gold, 0.043, 0.137, 0.052, Math.sin(a) * 0.082, Math.cos(a) * 0.082, -0.476, -a);
    }
    round(silver, 0.046, 0.046, 0.049, 0, 0, -0.494).rotation.x = Math.PI / 2;
  }
  return finish();
}

export function turnstileCuff() {
  const { round, finish } = swatch('brass-braid');
  round(wool, 0.169, 0.185, 0.256, 0, 0.114, 0);
  round(hem, 0.171, 0.175, 0.081, 0, 0.195, 0);
  for (const y of [0.17, 0.22]) round(gold, 0.177, 0.179, 0.021, 0, y, 0);
  return finish();
}

/** Folded for the train. The crook and the ferrule both clear the shoulders. */
export function umbrella() {
  const { panel, round, cord, finish } = swatch('lost-umbrella');
  const sea = '#007f84', fold = '#32dac1', lining = '#163450';
  round(iron, 0.04, 0.038, 1.57, 0, 0.033, 0);
  round(gold, 0.052, 0.017, 0.146, 0, -0.783, 0);
  round(sea, 0.175, 0.05, 1.07, 0, -0.169, 0);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const pleat = round(i % 2 ? fold : lining, 0.057, 0.006, 1.022 + (i % 2) * 0.064,
      0.105 * Math.sin(a), -0.158, 0.105 * Math.cos(a));
    pleat.rotation.set(Math.cos(a) * 0.122, 0, -Math.sin(a) * 0.122);
    round(gold, 0.023, 0.024, 0.076, 0.162 * Math.sin(a), 0.396, 0.162 * Math.cos(a));
  }
  panel(hide, 0.195, 0.108, 0.45, 0, 0.08, 0.276);
  round(hide, 0.197, 0.178, 0.124, 0, 0.078, 0);
  for (const y of [0.028, 0.129]) round(gold, 0.196, 0.196, 0.018, 0, y, 0);
  panel(gold, 0.075, 0.075, 0.037, 0, 0.08, -0.192, 0.785);
  round(gold, 0.068, 0.068, 0.103, 0, 0.552, 0);
  cord('#d8782d', 0.062, [[0, 0.598, 0], [0, 0.875, 0], [0.054, 0.978, 0], [0.167, 1, 0], [0.254, 0.938, 0], [0.258, 0.814, 0]]);
  round(gold, 0.067, 0.068, 0.059, 0.258, 0.806, 0);
  return finish();
}

export function railSpike(crossed: boolean) {
  const { panel, round, finish } = swatch('third-rail');
  panel(iron, 0.154, 1.295, 0.14, 0, 0.04, 0);
  for (const d of [-1, 1]) {
    panel('#7793ad', 0.048, 1.24, 0.153, d * 0.058, 0.039, 0);
    panel(silver, 0.032, 0.62, 0.16, d * 0.062, -0.273, 0);
  }
  round('#97afc4', 0.099, 0, 0.279, 0, -0.741, 0).scale.z = 0.71;
  panel('#546678', 0.347, 0.143, 0.307, -0.033, 0.691, 0);
  panel(silver, 0.372, 0.061, 0.327, -0.036, 0.744, 0);
  for (let i = 0; i < 4; i++) panel(i === 3 ? gold : '#ad4e24', 0.186, 0.06, 0.177, 0, 0.362 + i * 0.072, 0, 0.16);
  panel(hide, 0.199, 0.175, crossed ? 0.62 : 0.397, 0, -0.129, crossed ? 0.358 : 0.247);
  panel(hide, 0.243, 0.257, 0.219, 0, -0.129, 0);
  for (const y of [-0.235, -0.022]) panel(gold, 0.254, 0.039, 0.227, 0, y, 0);
  return finish();
}

export function whistle() {
  const { panel, round, cord, finish } = swatch('station-whistle');
  panel(hide, 0.116, 0.086, 0.324, 0, 0.182, -0.212);
  cord('#eb3142', 0.019, [[-0.099, 0.273, -0.073], [-0.1, 0.151, -0.017], [0.008, 0.022, 0], [0.084, 0.139, -0.033], [0.078, 0.227, -0.09]]);
  for (const [r, z, color] of [[0.118, 0, gold], [0.088, 0.052, '#a44b1c'], [0.054, 0.075, '#ffd876']] as const) {
    round(color, r, r, 0.077, 0, 0, z).rotation.x = Math.PI / 2;
  }
  panel(gold, 0.106, 0.212, 0.112, 0.044, -0.13, 0, 0.28);
  panel(iron, 0.071, 0.057, 0.121, 0.045, -0.137, 0, 0.28);
  panel('#fff191', 0.123, 0.037, 0.124, 0.068, -0.223, 0, 0.28);
  return finish();
}

/** A teal runner's scarf with the two broken arrows on the Rush Hour ticket. */
export function rushHour() {
  const { panel, round, finish } = swatch('rush-hour');
  const teal = '#059290', light = '#8effed';
  round(teal, 0.506, 0.562, 0.159, 0, 0.188, -0.015);
  round('#11bfb3', 0.542, 0.563, 0.04, 0, 0.126, -0.015);
  panel(teal, 0.198, 0.17, 0.2, 0.376, 0.155, -0.348, -0.29);
  for (const d of [-1, 1]) {
    panel(light, 0.132, 0.062, 0.068, 0.042 * d, 0.172, 0.536, d * 0.56);
    panel(light, 0.132, 0.062, 0.068, 0.042 * d, 0.172, -0.563, d * 0.56);
  }
  const collar = finish(), flutter = scarfEnds(collar);
  return { collar, flutter };
}

/** Two strips share a mesh. Step down the cloth at constant intervals so it
 * unfurls on a run without stretching or ever leaving the knot. */
function scarfEnds(collar: THREE.Group) {
  const seams = 10, edges: number[] = [], colors: number[] = [];
  const mesh = new THREE.BufferGeometry();
  for (const shade of ['#169d9e', '#12b8aa']) {
    const fabric = new THREE.Color(shade), thread = new THREE.Color('#a1ffde');
    for (let i = 0; i <= seams; i++) {
      const j = colors.length / 3;
      if (i < seams) edges.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
      const tint = i === seams - 1 ? thread : fabric;
      colors.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
    }
  }
  const positions = new THREE.BufferAttribute(new Float32Array(colors.length), 3).setUsage(THREE.DynamicDrawUsage);
  mesh.setAttribute('position', positions);
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mesh.setIndex(edges);
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.15);
  const tails = new THREE.Mesh(mesh, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  tails.name = 'scarf-ends';
  tails.position.set(0.374, 0.179, -0.364);
  collar.add(tails);
  let lift = 0, phase = 0, settled = false;
  function flutter(dt: number, moving: boolean, still: boolean) {
    if (still && settled) return;
    settled = still;
    lift = still ? 0 : THREE.MathUtils.damp(lift, moving ? 1 : 0, 6, dt);
    phase = still ? 0 : phase + dt * (3 + lift * 6);
    let j = 0;
    for (const d of [-1, 1]) {
      let x = 0, y = 0, z = 0;
      const stride = 0.069 + 0.012 * d;
      for (let i = 0; i <= seams; i++) {
        const a = i / seams, wave = Math.sin(phase - 5 * a + d);
        const bend = 0.83 - a * 0.54 + lift * 0.97 + wave * a * (0.14 + 0.35 * lift);
        const bearing = 0.61 + 0.268 * d - lift * 0.4 + a * 0.19 * wave;
        const w = Math.cos(bearing) * 0.084, b = Math.sin(bearing) * 0.084;
        positions.setXYZ(j++, x - w, y, z - b);
        positions.setXYZ(j++, x + w, y, z + b);
        x += stride * Math.sin(bend) * Math.sin(bearing);
        z -= stride * Math.sin(bend) * Math.cos(bearing);
        y -= stride * Math.cos(bend);
      }
    }
    positions.needsUpdate = true;
    mesh.computeVertexNormals();
  }
  flutter(0, false, true);
  return flutter;
}

export function glare() {
  const { panel, round, finish } = swatch('riders-glare');
  const rim = '#9747b6', violet = '#311848';
  panel(hide, 0.163, 0.159, 0.35, 0, 0, -0.158);
  panel(violet, 0.31, 0.319, 0.084, 0, 0, 0, 0.785);
  round(rim, 0.224, 0.216, 0.048, 0, 0, 0.039).rotation.x = Math.PI / 2;
  for (const d of [-1, 1]) {
    panel(violet, 0.304, 0.169, 0.058, d * 0.06, 0, 0.077, d * 0.19);
    panel('#f4ceff', 0.252, 0.114, 0.044, d * 0.063, 0, 0.11, d * 0.12);
  }
  round('#bf36ff', 0.101, 0.098, 0.029, 0, 0, 0.136).rotation.x = Math.PI / 2;
  panel(violet, 0.052, 0.149, 0.037, 0, 0, 0.153);
  panel('#fff5ff', 0.032, 0.032, 0.03, 0.023, 0.037, 0.163);
  return finish();
}

/** A little crossarm on the casting wrist, the copper wound between porcelain insulators. */
export function overhead() {
  const { panel, round, cord, finish } = swatch('overhead-wire');
  const copper = '#f08731';
  round(iron, 0.178, 0.176, 0.243, 0, 0.141, 0);
  for (const y of [0.046, 0.102, 0.204]) round(copper, 0.193, 0.193, 0.033, 0, y, 0);
  panel('#843929', 0.108, 0.22, 0.095, 0, 0.125, -0.181);
  panel(copper, 0.379, 0.082, 0.074, 0, 0.184, -0.222);
  for (const d of [-1, 1]) {
    round('#a4fff9', 0.051, 0.042, 0.084, 0.139 * d, 0.235, -0.223);
    round('#ffffff', 0.068, 0.068, 0.035, 0.139 * d, 0.266, -0.223);
  }
  cord('#69edff', 0.021, [[-0.149, 0.244, -0.222], [-0.093, 0.155, -0.264], [0, 0.114, -0.268], [0.139, 0.244, -0.222]]);
  return finish();
}

export function mirror() {
  const { panel, round, finish } = swatch('blind-spot');
  panel(hide, 0.158, 0.193, 0.16, 0, -0.147, -0.033);
  panel(gold, 0.073, 0.389, 0.077, 0, -0.023, 0);
  for (const [paint, r, z] of [['#6b417b', 0.194, 0], [gold, 0.174, 0.036], ['#63cbe8', 0.147, 0.058]] as const) {
    const disc = round(paint, r, r, 0.066, 0, 0.17, z);
    disc.rotation.x = Math.PI / 2;
    disc.scale.x = 1.23;
  }
  panel('#efffff', 0.043, 0.247, 0.015, 0.007, 0.167, 0.097, -0.69);
  panel('#c7ecff', 0.027, 0.165, 0.015, 0.081, 0.17, 0.097, -0.69);
  return finish();
}

export function punch() {
  const { panel, round, finish } = swatch('ticket-punch');
  panel(hide, 0.191, 0.258, 0.41, 0, 0.084, -0.159);
  for (const d of [-1, 1]) {
    panel('#8ea2ba', 0.072, 0.246, 0.083, d * 0.031, -0.021, 0.087, -d * 0.36);
    panel('#a52235', 0.087, 0.182, 0.104, d * 0.092, -0.191, 0.093, d * 0.37);
    panel(silver, 0.134, 0.06, 0.084, d * 0.083, 0.086, 0.087);
    panel(silver, 0.051, 0.093, 0.088, d * 0.042, 0.122, 0.084);
  }
  round(gold, 0.065, 0.065, 0.065, 0, 0, 0.14).rotation.x = Math.PI / 2;
  // A strip with the row of punched moons on the owner's receipt.
  panel('#ffe9b5', 0.109, 0.224, 0.029, 0.123, 0.095, 0.032, -0.18);
  for (let i = 0; i < 3; i++) {
    round(hide, 0.019, 0.019, 0.019, 0.144 + i * 0.011, 0.023 + i * 0.065, 0.046).rotation.x = Math.PI / 2;
  }
  return finish();
}

/** Two cherries and a bell, just like the owner's note in Lost Property. */
export function scratcher() {
  const { panel, round, finish } = swatch('scratch-off');
  panel(hide, 0.101, 0.15, 0.335, 0, 0.081, -0.129);
  panel('#822a93', 0.403, 0.29, 0.038, 0, 0, 0);
  panel('#fff1ae', 0.364, 0.136, 0.027, 0, -0.016, 0.026);
  for (const x of [-0.112, 0]) {
    panel('#318536', 0.024, 0.073, 0.02, x + 0.013, 0.015, 0.056, -0.47);
    round('#e52036', 0.045, 0.042, 0.044, x, -0.036, 0.046).rotation.x = Math.PI / 2;
  }
  round('#c46809', 0.026, 0.055, 0.069, 0.107, -0.014, 0.046);
  panel(gold, 0.112, 0.023, 0.069, 0.107, -0.045, 0.059);
  panel(hide, 0.101, 0.114, 0.066, 0, 0.113, 0.017);
  return finish();
}

export function exitMap() {
  const { panel, round, finish } = swatch('exit-map');
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.147, tilt = i === 1 ? 0.27 : -0.27;
    panel(i === 1 ? '#e0c68a' : '#fff3bd', 0.158, 0.369, 0.033, x, 0, 0).rotation.y = tilt;
    panel('#1d846e', 0.16, 0.062, 0.039, x, 0.156, 0.006).rotation.y = tilt;
    panel('#048f8c', 0.188, 0.031, 0.032, x, (i - 1) * 0.058, 0.038, i === 1 ? 0.62 : 0).rotation.y = tilt;
  }
  for (const d of [-1, 1]) round('#bb2431', 0.037, 0.037, 0.027, 0.154 * d, 0.058 * d, 0.059).rotation.x = Math.PI / 2;
  panel(hide, 0.147, 0.152, 0.372, 0, 0.074, -0.179);
  panel(hide, 0.48, 0.079, 0.13, 0, -0.139, 0);
  panel(gold, 0.076, 0.074, 0.034, 0, -0.131, 0.072);
  return finish();
}
