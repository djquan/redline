import * as THREE from 'three';
import type { Look } from '../rules/look';
import { swatch } from './wardrobe';
import { batchSolids, box, cyl, mat, sign } from './solids';

/** Tailored to the bare skeleton rig. The cuffs ride the forearms so he can
 * draw his blade or lift his ledger without either hand cutting through a sleeve. */
export function stationCoat(bones: ReadonlyMap<string, THREE.Object3D>, look: Look) {
  const wool = mat(look.cloth), braid = mat(look.accent), facing = mat('#475563');
  const leather = mat('#1b1622'), red = mat('#b22443'), ivory = mat('#dfd3b4');
  const palette = [wool, braid, facing, leather, red, ivory];
  const coat = new THREE.Group(), hat = new THREE.Group();
  hat.name = 'toll-cap';
  cyl(hat, 0.55, 0.446, 0.26, 0, 0.68, 0, wool, 16);
  cyl(hat, 0.56, 0.55, 0.044, 0, 0.93, 0, facing, 16);
  cyl(hat, 0.468, 0.452, 0.073, 0, 0.67, 0, leather, 16);
  cyl(hat, 0.486, 0.475, 0.037, 0, 0.74, 0, braid, 16);
  const visor = cyl(hat, 0.4, 0.41, 0.057, 0, 0.648, 0.36, leather, 14);
  visor.scale.z = 0.63; visor.rotation.x = 0.06;
  box(hat, 0.15, 0.15, 0.043, 0, 0.743, 0.515, braid).rotation.z = Math.PI / 4;
  box(hat, 0.068, 0.086, 0.044, 0, 0.775, 0.54, red);
  hat.rotation.x = -0.18; hat.position.set(0, 0.026, 0.085);
  bones.get('head')?.add(batchSolids(hat, palette));
  coat.name = 'station-coat';
  cyl(coat, 0.44, 0.38, 0.48, 0, -0.22, 0, wool, 12);
  cyl(coat, 0.38, 0.45, 0.37, 0, -0.59, 0, wool, 12);
  cyl(coat, 0.39, 0.405, 0.087, 0, -0.29, 0, leather, 12);
  cyl(coat, 0.435, 0.446, 0.094, 0, 0.17, 0, facing, 12);
  box(coat, 0.15, 0.18, 0.04, 0, 0.066, 0.42, ivory);
  box(coat, 0.061, 0.2, 0.045, 0, 0.016, 0.449, red);
  box(coat, 0.14, 0.085, 0.04, 0, -0.29, 0.405, braid);
  for (const side of [-1, 1]) {
    box(coat, 0.102, 0.32, 0.075, 0.135 * side, -0.067, 0.399, facing).rotation.z = -side * 0.53;
    for (const y of [-0.16, -0.048]) box(coat, 0.047, 0.047, 0.033, side * 0.105, y, 0.409, braid);
  }
  bones.get('chest')?.add(batchSolids(coat, palette));
  for (const side of ['l', 'r']) {
    const sleeve = new THREE.Group(), cuff = new THREE.Group();
    cyl(sleeve, 0.14, 0.17, 0.29, 0, -0.02, 0, wool, 10);
    cyl(cuff, 0.12, 0.14, 0.29, 0, 0, 0, wool, 10);
    for (const y of [0.19, 0.24]) cyl(cuff, 0.131, 0.134, 0.025, 0, y, 0, braid, 10);
    bones.get('upperarm' + side)?.add(sleeve);
    bones.get('lowerarm' + side)?.add(batchSolids(cuff, palette));
  }
}

/** The same cap can change hands in the story or be left on the fare gate. */
export function operatorCap(look: Look) {
  const { round, panel, finish } = swatch('operator-cap');
  const navy = look.cloth, braid = look.accent;
  round(navy, 0.66, 0.56, 0.26, 0, 0.98, 0);
  round('#3b4966', 0.665, 0.655, 0.031, 0, 1.105, 0);
  round('#151526', 0.584, 0.572, 0.098, 0, 0.83, 0);
  round(braid, 0.59, 0.58, 0.039, 0, 0.858, 0);
  round('#141522', 0.41, 0.41, 0.047, 0, 0.79, 0.421).rotation.x = 0.16;
  panel('#face64', 0.153, 0.153, 0.044, 0, 0.946, 0.618, Math.PI / 4);
  panel('#bd2847', 0.071, 0.083, 0.028, 0, 0.946, 0.649);
  for (const side of [-1, 1]) {
    for (const y of [0.93, 0.983]) panel(braid, 0.145, 0.028, 0.042, side * 0.142, y, 0.595);
  }
  return finish();
}

export function serviceBadge() {
  const { panel, finish } = swatch('service-badge');
  panel('#fff0b0', 0.147, 0.15, 0.037, 0, 0, 0, Math.PI / 4);
  panel('#a32b40', 0.072, 0.084, 0.041, 0, 0, 0.012);
  panel('#d8ae55', 0.185, 0.038, 0.039, 0, -0.118, 0);
  const badge = finish();
  badge.position.set(0.214, 0.128, 0.337);
  badge.rotation.y = 0.42;
  return badge;
}

/** The shield, crossbar and notch match Pip's tin badge in the pack. */
export function tinRelief() {
  const { panel, round, finish } = swatch('tin-relief');
  const tin = '#d6e4ed', blue = '#24384e';
  panel(tin, 0.46, 0.29, 0.062, 0, 0.065, 0);
  panel(tin, 0.32, 0.32, 0.061, 0, -0.058, 0, Math.PI / 4);
  panel(blue, 0.282, 0.282, 0.018, 0, -0.044, 0.029, Math.PI / 4);
  for (const side of [-1, 1]) {
    panel(tin, 0.243, 0.082, 0.055, side * 0.107, 0.212, 0, -side * 0.29);
    round('#b7924a', 0.024, 0.024, 0.03, 0, side * 0.157, 0.044).rotation.x = Math.PI / 2;
  }
  panel(tin, 0.55, 0.19, 0.04, 0, 0.014, 0.048);
  const pin = finish();
  const letters = sign([{ text: 'RELIEF', size: 126, weight: 900 }], 0.526, 0.164, blue);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.526, 0.164), letters);
  strip.position.set(0, 0.014, 0.07);
  pin.add(strip);
  return pin;
}

export function pinRelief(chest: THREE.Object3D) {
  const pin = tinRelief();
  pin.scale.setScalar(0.71);
  pin.position.set(-0.197, 0.012, 0.417);
  pin.rotation.y = -0.34;
  chest.add(pin);
  return pin;
}

/** The Motorman checks the same minute every night. */
export function pocketWatch() {
  const watch = new THREE.Group(), gold = mat('#e9ac40'), face = mat('#fff4cf'), ink = mat('#2f2730');
  watch.name = 'pocket-watch';
  cyl(watch, 0.249, 0.242, 0.08, 0, -0.045, 0, gold, 20);
  cyl(watch, 0.204, 0.204, 0.019, 0, 0.036, 0, face, 20);
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    box(watch, 0.012, 0.009, 0.033, Math.sin(angle) * 0.176, 0.056, -Math.cos(angle) * 0.176, ink).rotation.y = -angle;
  }
  for (const [angle, length] of [[(8 + 47 / 60) * Math.PI / 6, 0.107], [47 * Math.PI / 30, 0.152]] as const) {
    box(watch, 0.019, 0.009, length, Math.sin(angle) * length / 2, 0.064, -Math.cos(angle) * length / 2, ink).rotation.y = -angle;
  }
  cyl(watch, 0.028, 0.028, 0.021, 0, 0.064, 0, gold);
  box(watch, 0.089, 0.062, 0.068, 0, -0.03, -0.262, gold);
  watch.add(new THREE.Mesh(new THREE.TorusGeometry(0.069, 0.016, 5, 12).rotateX(Math.PI / 2).translate(0, 0, -0.32), gold));
  watch.rotation.x = 0.38;
  return batchSolids(watch, [gold, face, ink]);
}
