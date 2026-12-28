import { swatch } from './wardrobe';

const brass = '#efad45', cream = '#ffedbf', navy = '#193447', strap = '#773338';

/** A propagation case in a stout brass frame. The white marks are reflections on the panes. */
function glasshouse() {
  const { panel, round, oval, finish } = swatch('potting-case');
  const rim = '#147165';
  panel(rim, 0.43, 0.084, 0.24, 0, -0.162, 0);
  panel('#673731', 0.387, 0.051, 0.185, 0, -0.1, 0);
  panel('#50bda2', 0.364, 0.265, 0.041, 0, 0.051, -0.068);
  for (const s of [-1, 1]) {
    for (const z of [-0.089, 0.089]) {
      panel(brass, 0.024, 0.3, 0.023, 0.195 * s, 0.026, z);
      panel(brass, 0.253, 0.025, 0.024, 0.1 * s, 0.236, z, -0.58 * s);
    }
    panel(rim, 0.231, 0.021, 0.169, 0.1 * s, 0.231, 0, -0.58 * s);
    panel(cream, 0.012, 0.084, 0.012, 0.14 * s, 0.093, 0.102, -0.46);
    panel(strap, 0.049, 0.4, 0.055, 0.099 * s, 0, -0.12);
    for (let i = 0; i < 2; i++) {
      oval(i ? '#c1f269' : '#519f39', 0.074, 0.034, 0.032, 0.06 * s, -0.017 + i * 0.098, 0.033).rotation.z = 0.55 * s;
    }
  }
  panel('#3b943c', 0.018, 0.25, 0.028, 0, 0.042, 0.024);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * i / 3;
    oval('#ff5764', 0.033, 0.033, 0.031, 0.051 * Math.cos(a), 0.158 + 0.051 * Math.sin(a), 0.049);
  }
  round(cream, 0.033, 0.033, 0.028, 0, 0.158, 0.091).rotation.x = Math.PI / 2;
  panel(brass, 0.129, 0.093, 0.018, 0, -0.156, 0.127);
  return finish();
}

function mitt() {
  const { panel, oval, cord, finish } = swatch('fielders-mitt');
  const leather = '#bd592d', hide = '#dc8542';
  oval(leather, 0.184, 0.162, 0.074, 0, -0.034, 0);
  panel(strap, 0.26, 0.091, 0.143, 0.014, -0.16, 0);
  panel(hide, 0.23, 0.064, 0.022, 0.014, -0.156, 0.077);
  oval('#8d3821', 0.117, 0.1, 0.042, -0.02, 0.022, 0.047);
  oval(hide, 0.075, 0.156, 0.087, -0.144, 0.031, 0.077).rotation.z = 0.48;
  for (let i = 0; i < 4; i++) {
    const x = i * 0.073 - 0.082, h = 0.141 - 0.009 * i;
    oval(i % 2 ? leather : hide, 0.049, h, 0.059, x, 0.101, -0.018).rotation.z = 0.13 - 0.131 * i;
    oval(cream, 0.013, 0.016, 0.011, x, 0.064 + h, 0.033);
    panel(cream, 0.023, 0.009, 0.013, x, -0.106, 0.061, -0.38);
  }
  for (const y of [0.111, 0.15]) cord(strap, 0.015, [[-0.2, y, 0.1], [-0.155, y - 0.02, 0.03], [-0.075, y + 0.022, 0]]);
  cord(navy, 0.016, [[-0.09, -0.168, -0.04], [-0.025, -0.095, -0.1], [0.136, -0.12, -0.04]]);
  return finish();
}

export const workBags = [['glasshouse', glasshouse], ['mitt', mitt]] as const;
