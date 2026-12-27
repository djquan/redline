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
  const yellow = '#e4e631', orange = '#fb6628', silver = '#fffde6', binding = '#273749';
  round(yellow, 0.474, 0.507, 0.548, 0, -0.066, 0);
  round(binding, 0.478, 0.473, 0.047, 0, 0.185, 0);
  round(binding, 0.507, 0.515, 0.047, 0, -0.331, 0);
  for (const d of [-1, 1]) {
    const x = d * 0.25;
    panel(yellow, 0.214, 0.108, 0.718, x, 0.21, 0, -d * 0.122);
    panel(orange, 0.132, 0.103, 0.761, x, 0.227, 0, -d * 0.122);
    panel(silver, 0.057, 0.107, 0.814, x, 0.233, 0, -d * 0.122);
    for (const z of [-1, 1]) {
      panel(yellow, 0.225, 0.437, 0.076, x, 0.022, z * 0.377).rotation.y = z * d * 0.545;
      panel(orange, 0.143, 0.46, 0.062, x, 0.026, z * 0.426).rotation.y = z * d * 0.545;
      panel(silver, 0.06, 0.464, 0.039, x, 0.026, z * 0.448).rotation.y = z * d * 0.545;
    }
  }
  round(orange, 0.509, 0.518, 0.132, 0, -0.217, 0);
  round(silver, 0.518, 0.524, 0.049, 0, -0.217, 0);
  panel(binding, 0.044, 0.558, 0.044, 0, -0.065, 0.516);
  panel('#ffc659', 0.064, 0.107, 0.052, 0, 0.117, 0.539);
  panel(binding, 0.199, 0.143, 0.071, 0.169, -0.036, 0.484).rotation.y = 0.37;
  for (const z of [0.18, 1.751]) panel('#ff5651', 0.106, 0.039, 0.027, 0.17, -0.032, 0.528, z).rotation.y = 0.37;
  return finish();
}

export function token(chocolate = false) {
  const { panel, round, finish } = swatch(chocolate ? 'chocolate-coin' : 'lucky-token');
  round(chocolate ? '#bc6944' : '#f29b2d', 0.36, 0.36, 0.115, 0, 0, 0).rotation.x = Math.PI / 2;
  for (const d of [-1, 1]) {
    round(chocolate ? '#6f3629' : '#844228', 0.305, 0.305, 0.018, 0, 0, d * 0.06).rotation.x = Math.PI / 2;
    // Both sides have his good profile, right down to the pointed ear.
    const gold = chocolate ? '#c47751' : '#ffdb65';
    round(gold, 0.155, 0.155, 0.045, 0, 0.033, d * 0.073).rotation.x = Math.PI / 2;
    const ear = round(gold, 0, 0.078, 0.202, -0.148 * d, 0.073, d * 0.081);
    ear.rotation.z = 1.16 * d;
    round('#67341b', 0.032, 0.032, 0.021, 0.086 * d, 0.065, d * 0.103).rotation.x = Math.PI / 2;
    for (const x of [-0.09, -0.04, 0.01]) panel(gold, 0.063, 0.087, 0.038, x * d, 0.168, d * 0.083, 0.4 * d);
    panel(gold, 0.114, 0.077, 0.05, 0.15 * d, 0.016, d * 0.078, -0.41 * d);
    if (chocolate && d === 1) {
      for (const x of [0.102, 0.159]) panel('#51261d', 0.046, 0.039, 0.012, x, 0.33 - 0.45 * x * x, 0.059, -0.32);
    }
    panel(gold, 0.215, 0.097, 0.05, -0.025 * d, -0.148, d * 0.08);
  }
  return finish();
}
