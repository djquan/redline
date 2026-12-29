import * as THREE from 'three';
import type { Effects } from './fx';
import { LITTLE_BEAR } from './star-show';
import { swatch } from './wardrobe';

const brass = '#efad45', cream = '#ffedbf', navy = '#193447', strap = '#773338';

/** A propagation case in a stout brass frame. The white marks are reflections on the panes. */
export function glasshouse(seedling = false) {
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
    if (!seedling) for (let i = 0; i < 2; i++) {
      oval(i ? '#c1f269' : '#519f39', 0.074, 0.034, 0.032, 0.06 * s, -0.017 + i * 0.098, 0.033).rotation.z = 0.55 * s;
    }
  }
  if (seedling) return finish();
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

export const workPins = [['fastclock', fastClock], ['pilot', pilotPin], ['snail', snailPin], ['alleycat', catPin], ['pencil', pencil]] as const;
export const workBags = [['planetarium', planetarium], ['bellows', bellows], ['rescue-lamp', rescueLamp], ['boxcamera', boxCamera], ['theatre', theatre], ['bandstand', bandstand], ['glasshouse', glasshouse], ['mitt', mitt], ['kingfisher', kingfisher], ['stormjar', stormJar]] as const;

function planetarium() {
  const { round, oval, finish } = swatch('seven-holes');
  const violet = '#443979';
  round(strap, 0.182, 0.213, 0.076, 0, -0.147, 0);
  round(brass, 0.204, 0.207, 0.024, 0, -0.107, 0);
  round(violet, 0.171, 0.173, 0.181, 0, -0.01, 0);
  oval(violet, 0.171, 0.131, 0.171, 0, 0.081, 0);
  round(brass, 0.174, 0.174, 0.021, 0, 0.086, 0);
  round(brass, 0.035, 0.049, 0.027, 0, 0.212, 0);
  for (const [x, y] of LITTLE_BEAR) {
    const angle = x * 0.69;
    oval(cream, 0.015, 0.015, 0.015, 0.173 * Math.sin(angle), y * 0.097, 0.173 * Math.cos(angle));
  }
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    oval(brass, 0.009, 0.009, 0.009, 0.134 * Math.sin(a), 0.161, 0.134 * Math.cos(a));
  }
  return finish();
}

function fastClock() {
  const { round, oval, panel, finish } = swatch('the-three-oclock-train');
  round('#106666', 0.181, 0.181, 0.071, 0, 0, 0).rotation.x = Math.PI / 2;
  round(brass, 0.163, 0.163, 0.018, 0, 0, 0.041).rotation.x = Math.PI / 2;
  round(cream, 0.144, 0.144, 0.013, 0, 0, 0.051).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    panel(navy, 0.009, 0.021, 0.01, -Math.sin(a) * 0.121, Math.cos(a) * 0.121, 0.061, a);
  }
  panel(navy, 0.013, 0.113, 0.013, -0.031, 0.048, 0.068, 0.59);
  panel('#b13638', 0.09, 0.024, 0.015, 0.043, 0.022, 0.076, 0.53);
  panel('#b13638', 0.023, 0.038, 0.016, 0.04, 0.036, 0.077, 0.53);
  for (const x of [0.034, 0.071]) oval(navy, 0.009, 0.009, 0.01, x, x * 0.54 - 0.017, 0.083);
  // White terrier waiting at three.
  oval(navy, 0.026, 0.019, 0.009, 0.119, -0.002, 0.071);
  oval('#ffffff', 0.022, 0.015, 0.009, 0.119, -0.001, 0.077);
  panel('#ffffff', 0.015, 0.012, 0.01, 0.111, 0.014, 0.077, -0.22);
  oval(navy, 0.006, 0.005, 0.005, 0.097, 0.002, 0.087);
  oval(navy, 0.003, 0.004, 0.004, 0.113, 0.005, 0.088);
  oval(brass, 0.019, 0.019, 0.014, 0, 0, 0.089);
  return finish();
}

function rescueLamp() {
  const { cord, oval, round, panel, finish } = swatch('rescue-lamp');
  const sea = '#108877';
  round(sea, 0.153, 0.168, 0.072, 0, -0.169, 0);
  round(brass, 0.155, 0.154, 0.022, 0, -0.119, 0);
  round('#ffbd41', 0.107, 0.114, 0.227, 0, -0.001, 0);
  oval('#fff7c5', 0.072, 0.096, 0.046, -0.016, -0.001, 0.075);
  round(brass, 0.173, 0.17, 0.024, 0, 0.111, 0);
  round(sea, 0.102, 0.163, 0.072, 0, 0.151, 0);
  round(navy, 0.068, 0.072, 0.029, 0, 0.195, 0);
  for (const s of [-1, 1]) {
    panel(sea, 0.025, 0.239, 0.058, 0.132 * s, 0, 0);
    panel(navy, 0.016, 0.314, 0.014, 0, 0, 0.124, s * 0.78);
  }
  cord(navy, 0.014, [[-0.135,0.08,0],[-0.142,0.193,0],[0,0.288,0],[0.142,0.193,0],[0.135,0.08,0]]);
  cord('#e23942', 0.013, [[-0.1,0.264,0],[-0.032,0.285,0],[0.015,0.289,0]]);
  return finish();
}

function bellows() {
  const { oval, round, panel, finish } = swatch('north-wind');
  const mahogany = '#99412d', russet = '#c95b39';
  for (const side of [-1, 1]) {
    panel(mahogany, 0.064, 0.167, 0.092, 0.083 * side, 0.185, 0, -0.34 * side);
    panel(brass, 0.076, 0.026, 0.098, 0.105 * side, 0.241, 0, -0.34 * side);
  }
  for (const z of [-0.054, 0, 0.054]) {
    oval(z ? mahogany : strap, 0.181, 0.181, 0.046, 0, 0.023, z);
  }
  oval(russet, 0.151, 0.155, 0.025, 0, 0.023, 0.074);
  for (let i = 0; i < 9; i++) {
    const a = 0.2 + i * 0.654;
    oval(brass, 0.014, 0.014, 0.013, 0.131 * Math.cos(a), 0.02 + 0.132 * Math.sin(a), 0.094);
  }
  oval(brass, 0.053, 0.034, 0.01, 0, 0.05, 0.106);
  oval(brass, 0.026, 0.036, 0.011, -0.036, 0.075, 0.106);
  panel(cream, 0.029, 0.012, 0.011, -0.069, 0.081, 0.105, 0.17);
  oval(navy, 0.006, 0.006, 0.004, -0.043, 0.088, 0.118);
  for (let i = 0; i < 3; i++) {
    panel(brass, 0.055, 0.013, 0.012, 0.055, 0.054 + 0.013 * i, 0.105, 0.29 + 0.3 * i);
    oval('#d42723', 0.008, 0.012, 0.009, -0.049 + i * 0.013, 0.111, 0.104);
  }
  panel(brass, 0.012, 0.031, 0.013, 0, 0.011, 0.104);
  round(brass, 0.082, 0.032, 0.11, 0, -0.193, 0);
  round(navy, 0.037, 0.037, 0.032, 0, -0.252, 0);
  round(brass, 0.046, 0.046, 0.022, 0, -0.27, 0);
  return finish();
}

function pencil() {
  const { panel, round, finish } = swatch('proofreader');
  const part = (color: string, top: number, base: number, y: number, height: number) => {
    const piece = round(color, top, base, height, 0.63 * y, 0.78 * y, 0);
    piece.rotation.z = -0.68;
  };
  part('#cd3441', 0.039, 0.039, -0.038, 0.217);
  part('#f2c692', 0.039, 0.009, -0.178, 0.069);
  part('#990f3c', 0.011, 0, -0.221, 0.021);
  part(brass, 0.048, 0.048, 0.112, 0.131);
  part(cream, 0.049, 0.049, 0.166, 0.012);
  part('#c43f59', 0.041, 0.041, 0.195, 0.037);
  panel(navy, 0.019, 0.134, 0.03, -0.007, 0.088, 0, -0.68);
  panel(brass, 0.026, 0.124, 0.036, -0.014, 0.094, 0, -0.68);
  return finish();
}

function boxCamera() {
  const { panel, oval, round, cord, finish } = swatch('you-were-here');
  const sea = '#205561';
  cord(strap, 0.019, [[-0.214,0,0],[-0.224,0.152,-0.062],[0,0.236,-0.039],[0.246,0.149,-0.063],[0.214,0,0]]);
  panel(sea, 0.447, 0.251, 0.192, 0, -0.02, 0);
  panel(brass, 0.459, 0.025, 0.201, 0, -0.156, 0);
  panel(cream, 0.461, 0.061, 0.203, 0, 0.084, 0);
  panel(navy, 0.101, 0.049, 0.109, 0, 0.138, 0);
  panel('#85d7ec', 0.078, 0.026, 0.02, 0, 0.138, 0.059);
  round('#e1384c', 0.036, 0.036, 0.038, -0.149, 0.131, 0);
  round(brass, 0.05, 0.05, 0.062, 0.138, 0.131, 0);
  for (const [color, radius, depth] of [[brass,0.113,0.116],[navy,0.102,0.149],[cream,0.091,0.166],['#2c2c5d',0.078,0.181]] as const) {
    round(color, radius, radius, 0.04, 0, -0.019, depth).rotation.x = Math.PI / 2;
  }
  oval('#65bdda', 0.047, 0.048, 0.018, 0, -0.02, 0.195);
  oval(cream, 0.017, 0.017, 0.008, -0.02, 0.002, 0.212);
  panel(cream, 0.069, 0.034, 0.012, 0.157, -0.071, 0.101, -0.13);
  return finish();
}

function theatre() {
  const { panel, round, oval, finish } = swatch('man-in-the-moon');
  const velvet = '#a01a43', indigo = '#302659';
  panel(velvet, 0.42, 0.326, 0.114, 0, -0.018, -0.026);
  panel(indigo, 0.372, 0.238, 0.021, 0, 0.003, 0.042);
  round(cream, 0.064, 0.064, 0.009, 0.047, 0.04, 0.058).rotation.x = Math.PI / 2;
  round(indigo, 0.055, 0.055, 0.009, 0.071, 0.053, 0.065).rotation.x = Math.PI / 2;
  panel(brass, 0.453, 0.028, 0.194, 0, -0.122, 0.007);
  panel(velvet, 0.411, 0.058, 0.083, 0, -0.165, 0.067);
  panel(brass, 0.44, 0.026, 0.171, 0, 0.139, 0);
  for (const side of [-1, 1]) {
    panel(strap, 0.049, 0.327, 0.029, 0.093 * side, -0.025, -0.095);
    panel(brass, 0.237, 0.023, 0.143, 0.105 * side, 0.193, 0, -side * 0.385);
    panel(velvet, 0.199, 0.057, 0.104, 0.086 * side, 0.172, 0, -side * 0.231);
    panel(brass, 0.017, 0.254, 0.046, side * 0.202, 0.003, 0.081);
    for (let j = 0; j < 3; j++) {
      panel(j === 1 ? '#df4352' : velvet, 0.033, 0.164, 0.032, side * (0.173 - 0.024 * j), 0.057, 0.071, -side * 0.218 * j);
    }
    panel(velvet, 0.066, 0.091, 0.032, side * 0.158, -0.07, 0.075, side * 0.14);
    panel(brass, 0.076, 0.017, 0.023, side * 0.162, -0.021, 0.093);
  }
  oval(cream, 0.022, 0.022, 0.013, -0.061, -0.018, 0.073);
  panel(cream, 0.032, 0.071, 0.022, -0.064, -0.072, 0.077);
  panel(cream, 0.077, 0.012, 0.015, -0.039, -0.039, 0.073, 0.6);
  return finish();
}

function catPin() {
  const { panel, oval, cord, finish } = swatch('the-cupboard-cat');
  const fur = '#202035', jade = '#93ff9b';
  oval(brass, 0.124, 0.154, 0.026, 0, -0.012, -0.013);
  oval(fur, 0.082, 0.091, 0.054, 0, -0.076, 0.012);
  oval(fur, 0.117, 0.085, 0.049, 0, 0.051, 0.023);
  for (const side of [-1, 1]) {
    panel(fur, 0.068, 0.063, 0.041, side * 0.077, 0.115, 0.012, 0.54 * side);
    oval(jade, 0.022, 0.015, 0.009, side * 0.051, 0.054, 0.07).rotation.z = 0.36 * side;
    oval(navy, 0.005, 0.012, 0.007, side * 0.05, 0.055, 0.078);
  }
  oval('#f78276', 0.012, 0.007, 0.009, 0, 0.028, 0.073);
  panel('#d23233', 0.145, 0.024, 0.024, 0, -0.028, 0.049);
  cord(fur, 0.023, [[-0.02,-0.125,0.033],[0.087,-0.143,0.028],[0.142,-0.092,0.022],[0.144,-0.017,0.024],[0.182,-0.014,0.022]]);
  return finish();
}

export function bandstand() {
  const { round, panel, oval, finish } = swatch('little-drummer');
  const scarlet = '#c83a3b', green = '#076659';
  round(green, 0.201, 0.212, 0.068, 0, -0.155, 0);
  round(brass, 0.205, 0.205, 0.018, 0, -0.117, 0);
  for (const sign of [-1, 1]) {
    for (const z of [-0.085, 0.085]) round(brass, 0.012, 0.012, 0.25, 0.14 * sign, 0.009, z);
    panel(strap, 0.046, 0.283, 0.035, 0.073 * sign, -0.017, -0.143);
    panel(navy, 0.036, 0.067, 0.047, 0.035 * sign, -0.076, 0);
    panel(cream, 0.041, 0.025, 0.073, 0.035 * sign, -0.094, 0.018);
    panel(brass, 0.012, 0.09, 0.011, 0.055 * sign, 0.016, 0.103, -sign * 0.53);
  }
  round(scarlet, 0.063, 0.054, 0.1, 0, -0.014, 0);
  oval(cream, 0.045, 0.043, 0.045, 0, 0.061, 0);
  round(navy, 0.058, 0.055, 0.033, 0, 0.093, 0);
  round(brass, 0.072, 0.072, 0.067, 0, -0.036, 0.078);
  round(cream, 0.071, 0.071, 0.013, 0, 0.001, 0.078);
  round(scarlet, 0.028, 0.239, 0.096, 0, 0.19, 0);
  round(cream, 0.111, 0.158, 0.022, 0, 0.19, 0);
  round(brass, 0.23, 0.23, 0.022, 0, 0.132, 0);
  oval(brass, 0.028, 0.032, 0.028, 0, 0.245, 0);
  return finish();
}

export function snailPin() {
  const { round, panel, oval, cord, finish } = swatch('tin-snail');
  const mint = '#5ec59b';
  oval(mint, 0.196, 0.046, 0.062, -0.004, -0.089, 0);
  oval(mint, 0.054, 0.074, 0.052, 0.13, -0.036, 0);
  for (const s of [-1, 1]) {
    panel(mint, 0.012, 0.081, 0.012, 0.13 + s * 0.032, 0.056, 0, -0.32 * s);
    oval(navy, 0.019, 0.019, 0.019, 0.13 + s * 0.044, 0.097, 0);
  }
  round(brass, 0.117, 0.117, 0.118, -0.042, 0.024, 0).rotation.x = Math.PI / 2;
  round('#b1473d', 0.099, 0.099, 0.018, -0.042, 0.024, 0.067).rotation.x = Math.PI / 2;
  cord(cream, 0.011, [[0.047,0.026,0.08],[0.032,0.071,0.08],[-0.03,0.11,0.08],[-0.11,0.067,0.08],[-0.11,0,0.08],[-0.041,-0.041,0.08],[0.002,0,0.08],[-0.019,0.057,0.08],[-0.061,0.031,0.08]]);
  return finish();
}

function pilotPin() {
  const { round, panel, finish } = swatch('pilot-shield');
  round(brass, 0.175, 0.175, 0.063, 0, 0, 0).rotation.x = Math.PI / 2;
  round('#306094', 0.148, 0.148, 0.02, 0, 0, 0.036).rotation.x = Math.PI / 2;
  panel(cream, 0.21, 0.05, 0.017, 0, 0.006, 0.052);
  panel(cream, 0.126, 0.061, 0.018, -0.014, 0.057, 0.052);
  for (let i = 0; i < 3; i++) panel(navy, 0.018, 0.022, 0.016, 0.037 * i - 0.052, 0.056, 0.067);
  panel('#d44136', 0.047, 0.035, 0.018, -0.031, 0.103, 0.049);
  panel('#5cf5d9', 0.192, 0.018, 0.013, 0, -0.033, 0.051);
  panel(brass, 0.103, 0.081, 0.026, 0, -0.087, 0.058);
  panel(navy, 0.206, 0.033, 0.03, 0, 0.003, -0.046);
  return finish();
}

function stormJar() {
  const { round, panel, cord, finish } = swatch('summer-storm');
  round('#48367c', 0.128, 0.132, 0.291, 0, -0.026, 0);
  round('#9067d3', 0.093, 0.128, 0.055, 0, 0.139, 0);
  round(strap, 0.093, 0.092, 0.085, 0, 0.186, 0);
  for (const h of [-0.155, 0.126, 0.179]) round(brass, 0.147, 0.147, 0.033, 0, h, 0);
  for (const s of [-1, 1]) {
    panel('#93c8ff', 0.011, 0.155, 0.011, 0.112 * s, 0.015, 0.07);
    cord('#ffda64', 0.013, [[0.039, 0.125, s * 0.132], [-0.07, -0.011, s * 0.14],
      [0.055, 0.005, s * 0.14], [-0.032, -0.128, s * 0.134]]);
  }
  panel('#3c2257', 0.122, 0.127, 0.013, 0, 0.005, 0.156);
  return finish();
}

function kingfisher() {
  const { oval, round, panel, finish } = swatch('golden-wing');
  const blue = '#1ea0b9', sea = '#16437e';
  oval(blue, 0.141, 0.147, 0.094, 0, 0, 0);
  oval('#f78833', 0.109, 0.106, 0.074, -0.018, -0.03, 0.025);
  oval(sea, 0.109, 0.107, 0.106, -0.051, 0.135, 0);
  round(brass, 0, 0.052, 0.186, -0.204, 0.114, 0).rotation.z = 1.55;
  for (const s of [-1, 1]) {
    oval(cream, 0.041, 0.041, 0.023, -0.082, 0.159, 0.093 * s);
    oval(navy, 0.026, 0.027, 0.019, -0.093, 0.16, 0.109 * s);
    panel(blue, 0.155, 0.05, 0.041, 0.167, -0.061, s * 0.035, -0.48);
    round(brass, 0.014, 0.017, 0.064, s * 0.048, -0.137, 0);
  }
  panel(brass, 0.206, 0.028, 0.065, 0, -0.176, 0.012);
  panel(sea, 0.12, 0.095, 0.025, 0, -0.116, 0.09);
  const bird = finish();
  for (const s of [-1, 1]) {
    const wing = swatch(s < 0 ? 'left-wing' : 'right-wing');
    for (let j = 0; j < 4; j++) wing.oval(j === 2 ? brass : j % 2 ? sea : blue, 0.072, 0.033, 0.113 - j * 0.009,
      0.05 + 0.032 * j, 0, s * (0.018 + 0.045 * j)).rotation.y = s * 0.41;
    const blade = wing.finish();
    blade.position.set(0, 0.061, s * 0.067);
    blade.rotation.x = s * 0.93;
    bird.add(blade);
  }
  return bird;
}

export function swoop(fx: Effects, start: THREE.Vector3, end: THREE.Vector3, still: boolean) {
  const bird = kingfisher();
  bird.name = 'swooping-kingfisher';
  bird.scale.setScalar(3.25);
  const left = bird.getObjectByName('left-wing')!, right = bird.getObjectByName('right-wing')!;
  const yaw = Math.atan2(end.z - start.z, start.x - end.x);
  function flap(u: number) {
    const t = still ? 1 : Math.min(1, u * 1.3);
    bird.position.lerpVectors(start, end, t);
    bird.position.y += 1.75 * t + 2.4 * Math.sin(t * Math.PI);
    bird.rotation.y = yaw;
    bird.rotation.z = still ? 0 : -0.48 * Math.cos(t * Math.PI);
    left.rotation.x = still ? 0.25 : Math.sin(u * Math.PI * 10) * 0.89;
    right.rotation.x = -left.rotation.x;
  }
  flap(0);
  fx.track(bird, still ? 0.41 : 0.85, flap);
}
