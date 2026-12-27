import { steamRibbon } from './steam';
import { swatch } from './wardrobe';

export interface Cart {
  guest: 'supper';
  with: 'schoolgirl' | 'painter' | undefined;
  sunrise: boolean;
  menu: boolean;
  bell: boolean;
  places: 0 | 1 | 2;
}

const red = '#b83a31', dark = '#233147', butter = '#ffcf58', sea = '#1c716d', milk = '#ffedc2';

function menu() {
  const { panel, round, finish } = swatch('long-menu');
  round('#95542b', 0.033, 0.041, 1.46, 0, -0.43, -0.065);
  panel(dark, 0.553, 0.972, 0.083, 0, 0, 0);
  panel(milk, 0.496, 0.918, 0.022, 0, 0, 0.048);
  panel(red, 0.179, 0.073, 0.055, 0, 0.459, 0.078);
  for (let i = 0; i < 7; i++) {
    const y = 0.32 - i * 0.107;
    panel(i ? dark : red, i % 2 ? 0.172 : 0.249, 0.032, 0.014, -0.076, y, 0.066);
    panel(sea, 0.065, 0.041, 0.014, 0.156, y, 0.066);
  }
  return finish();
}

/** Tomas keeps the boy's painted sunrise and the bell on the return trip.
 * Solid wheels, soup, bread and the counter share one vertex-colour batch. */
export function lunchCart(plan: Cart) {
  const { panel, round, oval, cord, finish } = swatch(plan.sunrise ? 'sunrise-cart' : 'supper-cart');
  panel(sea, 1.84, 0.846, 0.949, 0, 0.777, 0);
  for (const y of [0.398, 1.107]) panel('#62aa94', 1.881, 0.081, 0.979, 0, y, 0);
  for (const x of [-0.678, 0.678]) {
    for (const [r, z, color] of [[0.307, 0.48, dark], [0.211, 0.56, '#b0c2b8'], [0.094, 0.59, red]] as const) {
      round(color, r, r, 0.12, x, 0.311, z).rotation.x = Math.PI / 2;
    }
    panel(dark, 0.116, 0.39, 0.12, x, 0.273, -0.332);
  }
  if (plan.sunrise) {
    round(butter, 0.24, 0.24, 0.043, 0, 0.618, 0.492).rotation.x = Math.PI / 2;
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.476;
      panel('#ffab44', 0.052, 0.131, 0.044, 0.35 * Math.sin(a), 0.618 + 0.35 * Math.cos(a), 0.499, -a);
    }
    panel(sea, 0.55, 0.241, 0.041, 0, 0.492, 0.521);
    panel(milk, 0.847, 0.043, 0.056, 0, 0.623, 0.53);
  } else {
    round(milk, 0.281, 0.281, 0.054, 0, 0.743, 0.48).rotation.x = Math.PI / 2;
    panel(red, 0.058, 0.328, 0.049, -0.035, 0.684, 0.52, -0.43);
    oval(red, 0.076, 0.099, 0.049, 0.063, 0.861, 0.531).rotation.z = -0.43;
  }
  panel('#8c462d', 2.084, 0.102, 1.122, 0, 1.215, 0);
  panel('#e9ad6f', 2.068, 0.056, 1.111, 0, 1.283, 0);
  cord(dark, 0.038, [[-0.922, 1.122, 0.318], [-1.22, 1.255, 0.33], [-1.22, 1.255, -0.33], [-0.922, 1.122, -0.318]]);
  if (plan.bell) {
    round(butter, 0.043, 0.144, 0.187, -1.22, 1.178, 0.31);
    oval('#b55229', 0.059, 0.07, 0.059, -1.22, 1.077, 0.31);
  }
  const px = 0.312;
  round(red, 0.353, 0.321, 0.402, px, 1.517, -0.08);
  round(dark, 0.366, 0.363, 0.054, px, 1.708, -0.08);
  round('#f88d32', 0.331, 0.331, 0.023, px, 1.731, -0.08);
  for (const side of [-1, 1]) panel(dark, 0.177, 0.054, 0.127, px + side * 0.4, 1.644, -0.08);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.72;
    panel(i % 2 ? milk : '#61a557', 0.091, 0.024, 0.074, px + 0.192 * Math.sin(a), 1.745, 0.182 * Math.cos(a) - 0.08).rotation.y = a;
  }
  panel('#99552b', 0.043, 0.591, 0.051, px + 0.177, 1.932, -0.133, -0.343);
  oval('#97522a', 0.05, 0.078, 0.052, px + 0.282, 2.194, -0.133);
  for (let i = 0; i < (plan.places || 3); i++) {
    const x = !plan.places || !i ? -0.578 : -0.118;
    const y = 1.402 + (plan.places ? 0 : i * 0.066);
    round(milk, 0.212, 0.118, 0.16, x, y, 0.255);
    round(sea, 0.222, 0.217, 0.035, x, y + 0.088, 0.255);
    round(plan.places ? '#f58f37' : '#faf1da', 0.189, 0.187, 0.02, x, y + 0.104, 0.255);
  }
  oval('#bd652e', 0.316, 0.117, 0.16, -0.48, 1.427, -0.168);
  for (let i = -1; i <= 1; i++) oval('#fee197', 0.031, 0.036, 0.117, -0.48 + 0.13 * i, 1.51, -0.168).rotation.y = 0.24;
  const cart = finish();
  if (plan.menu) {
    const sheet = menu();
    sheet.position.set(0.867, 2.384, -0.381);
    sheet.rotation.y = -0.262;
    cart.add(sheet);
  }
  const curl = steamRibbon(cart, 'soup-steam', px, 1.75, 0);
  cart.getObjectByName('soup-steam')!.scale.setScalar(0.62);
  return { cart, curl };
}

export function specials(writing: boolean) {
  const { panel, round, finish } = swatch(writing ? 'order-pad' : 'paintbrush');
  if (writing) {
    panel('#64342a', 0.389, 0.497, 0.07, 0, 0, 0);
    panel(milk, 0.33, 0.448, 0.027, 0, 0, 0.044);
    panel(sea, 0.175, 0.082, 0.059, 0, 0.203, 0.071);
    for (let i = 0; i < 4; i++) panel(i ? dark : red, 0.204 - (i % 3) * 0.023, 0.027, 0.018, -0.016, 0.09 - i * 0.081, 0.068);
  } else {
    round(dark, 0.051, 0.029, 0.551, 0, 0.043, 0);
    panel('#b0c3cb', 0.196, 0.171, 0.087, 0, 0.289, 0);
    for (let i = -1; i <= 1; i++) {
      panel(butter, 0.074, i ? 0.171 : 0.202, 0.067, i * 0.069, 0.441, 0, i * -0.071);
    }
  }
  return finish();
}
