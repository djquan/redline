import * as THREE from 'three';
import { swatch } from './wardrobe';

export interface NightShift {
  guest: 'nightshift';
  with: 'luz';
  yellow: boolean;
  nursery: boolean;
  key: boolean;
  moon: boolean;
}

/** Luz's childhood handset has a long black aerial and a single talk button. */
export function yellowRadio() {
  const { panel, oval, round, finish } = swatch('yellow-radio');
  panel('#fba929', 0.384, 0.55, 0.216, 0, 0, 0);
  panel('#ffe672', 0.35, 0.46, 0.04, 0, 0.017, 0.103);
  for (const y of [0.063, 0.119, 0.175]) panel('#412741', 0.208, 0.027, 0.036, 0, y, 0.128);
  round('#303047', 0.022, 0.044, 0.321, 0.084, 0.409, 0).rotation.z = -0.09;
  oval('#2d3041', 0.041, 0.051, 0.041, 0.099, 0.575, 0);
  round('#ac403c', 0.093, 0.093, 0.061, 0, -0.092, 0.12).rotation.x = Math.PI / 2;
  round('#ea5444', 0.065, 0.065, 0.035, 0, -0.092, 0.161).rotation.x = Math.PI / 2;
  return finish();
}

export function houseKey() {
  const { oval, panel, cord, finish } = swatch('luz-key');
  const gold = '#ffce52';
  cord('#7e3446', 0.025, [[-0.25, 0.231, 0.345], [0, -0.055, 0.493], [0.228, 0.23, 0.361]]);
  oval(gold, 0.086, 0.084, 0.033, 0, -0.072, 0.482);
  oval('#985039', 0.04, 0.042, 0.031, 0, -0.072, 0.492);
  panel(gold, 0.048, 0.238, 0.036, 0, -0.249, 0.482);
  for (const y of [-0.31, -0.247]) panel(gold, 0.111, 0.034, 0.038, 0.04, y, 0.482);
  return finish();
}

/** A folded paper moon swings from the set's handle. */
export function paperMoon() {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.178, 0.92, 2 * Math.PI - 0.92, false);
  shape.bezierCurveTo(-0.103, -0.145, -0.103, 0.145, 0.108, 0.142);
  const cut = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.028, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: '#ffe581' }));
  cut.name = 'paper-moon';
  cut.rotation.z = -0.41;
  return cut;
}

export function cradle() {
  const { oval, cord, finish } = swatch('night-nursery');
  const teal = '#267e85', blanket = '#85d9ca', dark = '#472330';
  oval(teal, 0.612, 0.269, 0.268, 0, 0, 0);
  oval(blanket, 0.445, 0.26, 0.281, -0.174, 0.03, 0.029);
  oval('#fff6da', 0.279, 0.263, 0.241, 0.326, 0.062, 0.07);
  oval('#c98559', 0.214, 0.216, 0.146, 0.332, 0.073, 0.219);
  for (const x of [0.262, 0.4]) {
    cord(dark, 0.012, [[x - 0.037, 0.097, 0.348], [x, 0.08, 0.361], [x + 0.031, 0.097, 0.343]]);
  }
  oval('#8b3a3e', 0.024, 0.014, 0.011, 0.337, 0.014, 0.364);
  oval('#e9943c', 0.227, 0.126, 0.171, 0.361, 0.224, 0.193);
  oval('#ffd46f', 0.072, 0.071, 0.07, 0.421, 0.351, 0.194);
  cord('#ffe2a0', 0.026, [[0.16, 0.217, 0.258], [0.363, 0.177, 0.361], [0.576, 0.167, 0.209]]);
  cord('#e1fcdb', 0.042, [[-0.179, -0.238, 0.139], [-0.072, -0.042, 0.301], [0.174, 0.236, 0.112]]);
  for (const [x, y] of [[-0.421, 0.058], [-0.304, 0.146], [-0.247, -0.065], [0.087, -0.091]] as const) {
    oval('#e2f9e4', 0.034, 0.039, 0.026, x, y, 0.293 - Math.abs(x + 0.16) * 0.171);
  }
  return finish();
}
