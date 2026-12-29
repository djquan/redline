import * as THREE from 'three';
import type { BootShot } from '../story/director';
import { closeup } from './closeup';
import { swatch } from './wardrobe';

const leather = { hero: '#367aa5', em: '#b44932', mended: '#b44932', green: '#52bc69', spare: '#b88234' };

/** Looking straight down. The inner toe sweeps towards the other foot. */
function boot(owner: keyof typeof leather, side: 'left' | 'right') {
  const { panel, oval, cord, finish } = swatch(owner + '-' + side);
  const facing = side === 'left' ? 1 : -1, color = leather[owner];
  const rim = owner === 'green' ? '#fff5d3' : '#542538', gold = '#ffd665';
  for (const sole of [true, false]) {
    const paint = sole ? '#251d30' : color, z = sole ? -0.12 : 0;
    oval(paint, sole ? 0.45 : 0.41, sole ? 0.74 : 0.7, 0.22, 0, 0.24, z);
    oval(paint, sole ? 0.52 : 0.48, sole ? 0.7 : 0.65, 0.32, 0.1 * facing, -0.46, z)
      .rotation.z = 0.28 * facing;
  }
  oval(rim, 0.477, 0.51, 0.18, 0, 0.51, 0.25);
  oval('#291c2e', 0.38, 0.419, 0.14, 0, 0.51, 0.34);
  oval('#643240', 0.308, 0.346, 0.125, 0, 0.51, 0.37);
  // A maker's stamp inside each heel makes the mistake legible even on a phone.
  const stamp = '#ffedbe';
  panel(stamp, 0.072, 0.393, 0.04, -0.104, 0.51, 0.51);
  if (side === 'left') panel(stamp, 0.245, 0.067, 0.04, 0, 0.35, 0.51);
  else {
    cord(stamp, 0.037, [[-0.11,0.67,0.51],[0.073,0.66,0.51],[0.117,0.59,0.51],[0.069,0.51,0.51],[-0.104,0.5,0.51]]);
    panel(stamp, 0.07, 0.25, 0.045, 0.038, 0.421, 0.51, 0.72);
  }
  for (let i = 0; i < 3; i++) {
    const y = -0.087 - i * 0.17, x = facing * (i * 0.036);
    if (owner === 'green') {
      panel(stamp, 0.52, 0.066, 0.06, x, y, 0.353, 0.1 * facing);
    } else {
      panel(rim, 0.742, 0.114, 0.066, x, y, 0.33, 0.086 * facing);
      panel(gold, 0.153, 0.145, 0.053, x - 0.221 * facing, y - 0.019, 0.37);
      panel('#652b27', 0.078, 0.071, 0.025, x - 0.221 * facing, y - 0.019, 0.408);
    }
  }
  if (owner === 'mended') {
    panel('#e59a4b', 0.37, 0.294, 0.044, 0.02, -0.741, 0.303, -0.21);
    for (const i of [-1, 0, 1]) panel(stamp, 0.037, 0.103, 0.03, i * 0.114, -0.615 - i * 0.024, 0.335, -0.25);
  }
  cord('#ffca94', 0.017, [[-0.27*facing,-0.65,0.206],[-0.18*facing,-0.862,0.227],[-0.026*facing,-0.965,0.205]]);
  return finish();
}

export function twoLeft(shot: BootShot) {
  const g = new THREE.Group(), trade = shot === 'swap', repair = shot === 'mended';
  g.name = 'market-shoes';
  if (trade || repair) {
    g.add(boot('hero', 'left'), boot(repair ? 'mended' : 'em', repair ? 'right' : 'left'), boot('em', 'left'), boot('hero', 'right'));
    g.scale.setScalar(0.78);
  } else if (shot === 'green') g.add(boot('green', 'left'), boot('green', 'right'));
  else g.add(boot('em', 'left'), shot === 'spare' ? boot('spare', 'right') : boot('em', 'left'));
  if (g.children.length === 2) g.scale.setScalar(1.32);
  return closeup(g, true, (seconds, lift) => {
    const pass = THREE.MathUtils.smootherstep(seconds, 0.09, 0.77);
    for (const [i, shoe] of g.children.entries()) {
      const left = i % 2 === 0, row = i < 2 ? -1 : 1;
      const x = (left ? -0.685 : 0.685) + (trade || repair ? 1.36 * row : 0);
      const arc = trade && !left ? Math.sin(pass * Math.PI) : 0;
      const step = repair ? Math.sin(seconds * Math.PI * 4) * (left ? 1 : -1) * row : 0;
      shoe.position.set(x - (trade && !left ? 2.72 * row * (1 - pass) : 0),
        0.061 + arc * 0.86 * row + 0.43 * step - (1 - lift) * 0.52, arc * 0.88 * row);
      shoe.rotation.z = (shoe.name.endsWith('left') ? -0.08 : 0.08) + 0.18 * step + arc * 0.46;
      shoe.rotation.x = 0.12 + 0.26 * step;
    }
  });
}
