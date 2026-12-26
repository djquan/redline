import * as THREE from 'three';
import { swatch } from './wardrobe';

const brass = '#ffc856', bronze = '#b76a2d', steel = '#c3e1ec', ink = '#243146', leather = '#763931';
const cream = '#fff1c0', red = '#dc3344', sea = '#188579', mint = '#71e5c8';

/** The last car gives up its quilt when you finish the night shift. Leave
 * a square of the wearer's own shirt between the other riders' patches. */
export function quilt(shirt: string) {
  const { panel, round, finish } = swatch('night-ward');
  const rose = '#b62e52', peach = '#ffae72', bound = '#752541';
  const squares = [
    [rose, cream, sea, peach, rose],
    [peach, red, cream, sea, cream],
    [sea, cream, shirt, cream, rose],
    [rose, peach, cream, red, peach],
    [peach, rose, sea, cream, sea],
  ];
  for (const d of [-1, 1]) {
    panel(rose, 0.176, 0.119, 0.782, 0.316 * d, 0.211, -0.103, -0.12 * d);
    round(brass, 0.058, 0.058, 0.065, d * 0.317, 0.203, 0.283).rotation.x = Math.PI / 2;
  }
  const shoulder = finish();
  // Each patch puffs outward from a shared line of stitches. Ease the sides
  // toward the body and cut the hem a little shorter near each elbow.
  const vertices: number[] = [], colors: number[] = [], indices: number[] = [];
  const stitch = (x: number, t: number, shade: string, puff = 0) => {
    const fold = Math.cos(x * 2 * Math.PI) * (0.015 + 0.023 * t);
    vertices.push(x * (0.361 + 0.151 * t), -t * (0.969 - 0.132 * x * x),
      -0.296 * t + x * x * 0.129 - fold - puff);
    new THREE.Color(shade).toArray(colors, colors.length);
  };
  const xs = [-1, -0.922, -0.553, -0.184, 0.184, 0.553, 0.922, 1];
  const ys = [0, 0.055, 0.231, 0.407, 0.583, 0.759, 0.935, 0.957, 1];
  for (let i = 1; i < ys.length; i++) for (let j = 1; j < xs.length; j++) {
    const a = xs[j - 1]!, b = xs[j]!, c = ys[i - 1]!, d = ys[i]!;
    const patch = squares[i - 2]?.[j - 2], shade = patch ?? (i === 7 ? peach : bound);
    const first = colors.length / 3;
    stitch(a, c, shade); stitch(b, c, shade); stitch(b, d, shade); stitch(a, d, shade);
    stitch((a + b) / 2, (c + d) / 2, shade, patch ? 0.036 : 0.012);
    for (let k = 0; k < 4; k++) indices.push(first + k, first + (k + 1) % 4, first + 4);
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  const cloth = new THREE.Mesh(mesh, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  cloth.position.set(0, 0.211, -0.468);
  cloth.name = 'patchwork';
  cloth.castShadow = cloth.receiveShadow = true;
  shoulder.add(cloth);
  let speed = 0, phase = 0;
  function flutter(dt: number, moving: boolean, reduced: boolean) {
    if (!speed && (!moving || reduced)) return;
    speed = reduced ? 0 : THREE.MathUtils.damp(speed, moving ? 1 : 0, 7, dt);
    if (speed < 0.001) speed = 0;
    phase = speed ? phase + dt * 8 : 0;
    cloth.rotation.x = speed * (0.344 + 0.064 * Math.sin(phase));
    cloth.rotation.y = speed * 0.068 * Math.cos(phase);
  }
  return { shoulder, flutter };
}

export function mailTube() {
  const { panel, round, finish } = swatch('orchard-place');
  const blue = '#2769bf', cap = '#122e58';
  round(blue, 0.158, 0.158, 1.241, 0, 0, 0);
  for (const d of [-1, 1]) {
    round(cap, 0.178, 0.178, 0.105, 0, d * 0.582, 0);
    round(steel, 0.177, 0.177, 0.045, 0, d * 0.509, 0);
    round(brass, 0.124, 0.124, 0.032, 0, d * 0.637, 0);
    round(leather, 0.169, 0.169, 0.091, 0, d * 0.359, 0);
    panel(leather, 0.129, 0.103, 0.314, 0, d * 0.359, 0.221);
    panel(brass, 0.067, 0.066, 0.05, 0, d * 0.359, -0.164, Math.PI / 4);
  }
  panel(cream, 0.248, 0.367, 0.056, 0, 0, -0.147);
  for (const d of [-1, 1]) panel(ink, 0.169, 0.023, 0.014, -0.02, d * 0.069, -0.181, -d * 0.958);
  panel(red, 0.063, 0.063, 0.018, 0.05, 0, -0.189, 0.785);
  return finish();
}

/** Rosa clips this to your belt already tuned to channel four. */
export function radio() {
  const { panel, round, finish } = swatch('channel-four');
  panel(ink, 0.351, 0.422, 0.184, 0, 0, 0);
  panel('#567389', 0.315, 0.383, 0.07, 0, 0, 0.081);
  panel(ink, 0.264, 0.136, 0.05, 0, 0.083, 0.103);
  panel(mint, 0.028, 0.097, 0.022, 0.027, 0.083, 0.13);
  panel(mint, 0.028, 0.068, 0.022, -0.037, 0.102, 0.13);
  panel(mint, 0.099, 0.024, 0.022, 0, 0.071, 0.134);
  for (let i = 0; i < 3; i++) panel(ink, 0.134, 0.024, 0.026, -0.064, -0.051 - i * 0.047, 0.118);
  round(brass, 0.052, 0.052, 0.063, 0.085, -0.1, 0.129).rotation.x = Math.PI / 2;
  round(red, 0.046, 0.046, 0.074, 0.06, 0.23, 0);
  round(ink, 0.017, 0.033, 0.278, -0.142, 0.327, 0).rotation.z = 0.18;
  panel(leather, 0.127, 0.18, 0.177, 0, 0.142, -0.107);
  return finish();
}

export function thermos() {
  const { panel, cord, round, finish } = swatch('dellas-tea');
  round(sea, 0.152, 0.152, 0.431, 0, -0.041, 0);
  round(mint, 0.111, 0.154, 0.062, 0, 0.202, 0);
  round(steel, 0.129, 0.125, 0.115, 0, 0.267, 0);
  for (const y of [-0.234, 0.137, 0.233]) round(ink, 0.157, 0.157, 0.035, 0, y, 0);
  cord(steel, 0.032, [[0.137, 0.123, 0], [0.246, 0.095, 0], [0.241, -0.092, 0], [0.141, -0.146, 0]]);
  panel(leather, 0.121, 0.179, 0.142, 0, 0.107, -0.148);
  // Della's daughter stitched the same crooked cross into all her tags.
  panel(cream, 0.18, 0.171, 0.04, 0, -0.033, 0.137);
  for (const a of [0.24, 1.716]) panel(red, 0.127, 0.039, 0.024, 0, -0.033, 0.164, a);
  return finish();
}

export function spareCoil() {
  const { panel, round, cord, finish } = swatch('franks-coil');
  round(ink, 0.118, 0.118, 0.339, 0, 0, 0);
  for (const d of [-1, 1]) {
    round(bronze, 0.183, 0.183, 0.058, 0, d * 0.169, 0);
    round(brass, 0.162, 0.162, 0.034, 0, d * 0.198, 0);
    round(ink, 0.078, 0.078, 0.043, 0, d * 0.2, 0);
  }
  for (let i = 0; i < 5; i++) {
    round(i % 2 === 0 ? '#fb7733' : '#b34627', 0.139, 0.139, 0.052, 0, (i - 2) * 0.055, 0).rotation.z = 0.086;
  }
  cord('#57c4f4', 0.023, [[0.129, 0.088, 0.076], [0.193, -0.014, 0.108], [0.046, -0.089, 0.132]]);
  round(steel, 0.034, 0.028, 0.071, 0.03, -0.084, 0.133).rotation.z = 1.7;
  panel(leather, 0.144, 0.271, 0.161, 0, 0.07, -0.148);
  return finish();
}

export function lunchTin() {
  const { panel, finish } = swatch('hot-supper');
  panel(sea, 0.448, 0.299, 0.283, 0, -0.052, 0);
  panel(ink, 0.459, 0.055, 0.296, 0, -0.176, 0);
  panel(steel, 0.478, 0.062, 0.304, 0, 0.113, 0);
  panel(mint, 0.476, 0.025, 0.306, 0, 0.081, 0);
  for (const d of [-1, 1]) {
    panel(ink, 0.033, 0.122, 0.06, d * 0.113, 0.191, 0);
    panel(steel, 0.052, 0.343, 0.305, d * 0.156, -0.029, 0);
    panel(brass, 0.078, 0.08, 0.034, d * 0.156, 0.039, 0.162);
  }
  panel(leather, 0.266, 0.068, 0.082, 0, 0.229, 0);
  panel(ink, 0.269, 0.042, 0.218, 0, 0.182, -0.099);
  return finish();
}

/** The two brass dials share a case. The watch still reads 8:46. */
export function dial(watch: boolean) {
  const { panel, round, cord, finish } = swatch(watch ? 'whitlocks-minute' : 'cleos-compass');
  cord(watch ? leather : brass, 0.024, [[-0.05, 0.146, 0], [0, 0.228, -0.01], [0.05, 0.146, 0]]);
  round(bronze, 0.176, 0.176, 0.104, 0, 0, 0).rotation.x = Math.PI / 2;
  round(brass, 0.173, 0.174, 0.044, 0, 0, 0.047).rotation.x = Math.PI / 2;
  round(watch ? cream : '#093b4c', 0.14, 0.14, 0.031, 0, 0, 0.065).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    panel(watch ? bronze : mint, 0.022, 0.036, 0.014, Math.sin(a) * 0.116, Math.cos(a) * 0.116, 0.082, -a);
  }
  if (watch) {
    round(brass, 0.044, 0.04, 0.05, 0, 0.186, 0);
    for (const [fraction, length, color] of [[46 / 60, 0.134, red], [(8 + 46 / 60) / 12, 0.084, ink]] as const) {
      const angle = 2 * Math.PI * fraction;
      panel(color, 0.023, length, 0.019, Math.sin(angle) * length / 2, Math.cos(angle) * length / 2, 0.092, -angle);
    }
  } else {
    for (const d of [-1, 1]) {
      const needle = round(d > 0 ? red : cream, 0, 0.046, 0.135, d * 0.042, d * 0.052, 0.086);
      needle.rotation.z = (d > 0 ? 0 : Math.PI) - 0.68;
    }
  }
  round(brass, 0.029, 0.029, 0.029, 0, 0, 0.114).rotation.x = Math.PI / 2;
  return finish();
}

/** A key split lengthwise. The teeth face opposite ways. */
export function bellStreetKey(front: boolean) {
  const { panel, round, cord, finish } = swatch('bell-street');
  const side = front ? 1 : -1;
  const loop = front ? '#cf2537' : '#167f84';
  panel(leather, 0.125, 0.117, 0.215, 0, 0.155, -0.092);
  panel(ink, 0.144, 0.172, 0.079, 0, 0.144, 0);
  panel(loop, 0.119, 0.132, 0.034, 0, 0.173, 0.058);
  cord(brass, 0.029, [[0, 0.01, 0.078], [-0.086, 0.073, 0.078], [0, 0.153, 0.086], [0.086, 0.073, 0.078], [0, 0.01, 0.078]]);
  panel(brass, 0.051, 0.221, 0.067, 0, -0.081, 0.078);
  for (const [y, width] of [[-0.092, 0.066], [-0.158, 0.094]] as const) panel(brass, width, 0.042, 0.054, side * width / 2, y, 0.078);
  round(cream, 0.021, 0.021, 0.026, 0, 0.197, 0.079).rotation.x = Math.PI / 2;
  return finish();
}

export function mayBell() {
  const { panel, round, finish } = swatch('miss-may');
  panel(leather, 0.121, 0.101, 0.209, 0, 0.201, -0.089);
  panel(leather, 0.124, 0.282, 0.08, 0, 0.12, 0);
  panel('#de5935', 0.067, 0.259, 0.03, 0, 0.121, 0.041);
  round(brass, 0.035, 0.035, 0.034, 0, 0.166, 0.062).rotation.x = Math.PI / 2;
  round(bronze, 0.038, 0.044, 0.123, 0, 0.069, 0.072);
  round(brass, 0.066, 0.099, 0.123, 0, -0.022, 0.083);
  round(brass, 0.099, 0.158, 0.078, 0, -0.118, 0.083);
  round(bronze, 0.159, 0.159, 0.037, 0, -0.163, 0.083);
  round(ink, 0.137, 0.137, 0.025, 0, -0.178, 0.083);
  round(brass, 0.052, 0.045, 0.086, 0, -0.204, 0.087);
  return finish();
}

export function halfTicket() {
  const { panel, finish } = swatch('two-trains');
  panel('#533b85', 0.284, 0.252, 0.052, 0, 0.024, 0);
  panel('#a076db', 0.256, 0.226, 0.023, 0, 0.029, 0.027);
  panel(cream, 0.253, 0.043, 0.021, 0, 0.084, 0.044);
  for (const y of [-0.038, 0.013]) panel(ink, y < 0 ? 0.124 : 0.169, 0.02, 0.02, -0.021, y, 0.046);
  for (const d of [-1, 1]) panel('#533b85', 0.102, 0.102, 0.051, d * 0.069, -0.096, 0, Math.PI / 4);
  panel(brass, 0.091, 0.078, 0.095, 0, 0.166, 0.007);
  return finish();
}

export function earpiece() {
  const { panel, round, cord, finish } = swatch('studio-b');
  cord(ink, 0.028, [[0.084, 0.119, -0.011], [0.033, 0.237, 0.021], [-0.061, 0.196, 0.11], [-0.107, 0.04, 0.132]]);
  round(ink, 0.172, 0.167, 0.171, -0.013, 0, 0).rotation.z = Math.PI / 2;
  round(brass, 0.172, 0.162, 0.063, 0.091, 0, 0).rotation.z = Math.PI / 2;
  round(bronze, 0.133, 0.098, 0.072, 0.149, 0, 0).rotation.z = Math.PI / 2;
  round(ink, 0.079, 0.079, 0.039, 0.184, 0, 0).rotation.z = Math.PI / 2;
  panel(mint, 0.036, 0.063, 0.063, 0.2, 0, 0, 0.18);
  cord(leather, 0.023, [[0.058, -0.133, 0.041], [0.022, -0.239, 0.076], [-0.089, -0.314, 0.118], [-0.206, -0.279, 0.17]]);
  return finish();
}

/** The character rigs have mitten hands. Keep Sixpence's silver band on
 * the last knuckle even over gloves or linen. */
export function racingBand() {
  const { panel, round, finish } = swatch('sixpence');
  round(steel, 0.146, 0.152, 0.067, 0, 0.178, 0);
  round('#6083b6', 0.152, 0.154, 0.024, 0, 0.179, 0);
  for (const d of [-1, 1]) {
    panel(steel, 0.071, 0.096, 0.091, d * 0.142, 0.175, 0, Math.PI / 4);
    panel('#284bb8', 0.047, 0.057, 0.056, d * 0.174, 0.175, 0, Math.PI / 4);
  }
  return finish();
}

export function wraps(gloved: boolean) {
  const { panel, round, finish } = swatch('maes-wraps');
  const width = gloved ? 0.175 : 0.151;
  const linen = '#fff2c6', shade = '#dfb282';
  round(shade, width, width, 0.25, 0, 0.057, 0);
  for (const [i, angle] of [0.18, -0.24, 0.29].entries()) {
    round(linen, width + 0.013, width + 0.008, 0.069, 0, -0.026 + i * 0.082, 0).rotation.z = angle;
  }
  for (const d of [-1, 1]) {
    panel(red, 0.038, 0.149, 0.072, d * width, 0.027, 0, -0.12 * d);
    panel(linen, 0.051, 0.034, 0.086, d * width, 0.032, 0);
  }
  return finish();
}
