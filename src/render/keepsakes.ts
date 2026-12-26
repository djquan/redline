import { swatch } from './wardrobe';

export function handle() {
  const { round, panel, finish } = swatch('dead-mans-handle');
  const leather = '#833925', brass = '#ffbd56', iron = '#333345';
  round(iron, 0.08, 0.115, 0.54, -0.29, -0.285, 0);
  for (const y of [-0.46, -0.33, -0.2]) round(brass, 0.122, 0.122, 0.048, -0.29, y, 0);
  round(iron, 0.16, 0.16, 0.14, -0.29, -0.065, 0);
  round(leather, 0.087, 0.087, 1.17, 0.02, 0, 0).rotation.z = Math.PI / 2;
  for (const x of [-0.56, -0.24, 0.18, 0.59]) round(brass, 0.118, 0.118, 0.05, x, 0, 0).rotation.z = Math.PI / 2;
  for (const x of [-0.49, -0.42, -0.35, 0.27, 0.36, 0.45, 0.54]) round(iron, 0.094, 0.094, 0.025, x, 0, 0).rotation.z = Math.PI / 2;
  panel('#e82e37', 0.29, 0.079, 0.128, -0.39, 0.108, 0);
  return finish();
}

/** Fluorescent cloth over mail. The shoulder and waist stripes wrap round the back. */
export function safetyVest() {
  const { panel, round, finish } = swatch('safety-vest');
  const yellow = '#f8ec17', orange = '#ff7619', silver = '#fffde6';
  round(yellow, 0.51, 0.49, 0.65, 0, -0.05, 0);
  for (const d of [-1, 1]) {
    const x = d * 0.294;
    panel(yellow, 0.29, 0.19, 0.76, x, 0.24, 0);
    panel(orange, 0.18, 0.2, 0.78, x, 0.244, 0);
    panel(silver, 0.089, 0.21, 0.79, x, 0.25, 0);
    for (const z of [-0.4, 0.4]) {
      panel(yellow, 0.31, 0.61, 0.12, x, -0.013, z).rotation.y = Math.sign(z) * d * 0.51;
      panel(orange, 0.182, 0.605, 0.07, x, -0.009, z * 1.16).rotation.y = Math.sign(z) * d * 0.51;
      panel(silver, 0.084, 0.61, 0.055, x, -0.008, z * 1.2).rotation.y = Math.sign(z) * d * 0.51;
    }
  }
  round(orange, 0.57, 0.57, 0.164, 0, -0.227, 0);
  round(silver, 0.577, 0.577, 0.069, 0, -0.227, 0);
  panel('#353645', 0.054, 0.63, 0.038, 0, -0.062, 0.51);
  panel('#b42837', 0.19, 0.112, 0.051, 0.2, -0.061, 0.56);
  return finish();
}

export function token() {
  const { panel, round, finish } = swatch('lucky-token');
  round('#f29b2d', 0.36, 0.36, 0.115, 0, 0, 0).rotation.x = Math.PI / 2;
  for (const d of [-1, 1]) {
    round('#844228', 0.305, 0.305, 0.018, 0, 0, d * 0.06).rotation.x = Math.PI / 2;
    // Both sides have his good profile, right down to the pointed ear.
    const gold = '#ffdb65';
    round(gold, 0.155, 0.155, 0.045, 0, 0.033, d * 0.073).rotation.x = Math.PI / 2;
    const ear = round(gold, 0, 0.078, 0.202, -0.148 * d, 0.073, d * 0.081);
    ear.rotation.z = 1.16 * d;
    round('#67341b', 0.032, 0.032, 0.021, 0.086 * d, 0.065, d * 0.103).rotation.x = Math.PI / 2;
    for (const x of [-0.09, -0.04, 0.01]) panel(gold, 0.063, 0.087, 0.038, x * d, 0.168, d * 0.083, 0.4 * d);
    panel(gold, 0.114, 0.077, 0.05, 0.15 * d, 0.016, d * 0.078, -0.41 * d);
    panel(gold, 0.215, 0.097, 0.05, -0.025 * d, -0.148, d * 0.08);
  }
  return finish();
}
