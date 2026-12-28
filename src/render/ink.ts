import * as THREE from 'three';
import type { Stamp } from '../rules/stamps';

/** One set of dies for the glove box, the gear itself and its inventory slip.
 * Work on a 48-unit face, with a little missing ink on the outside rim. */
const dies: Record<Stamp, string> = {
  dawn: 'M10 28H38V31H10ZM14 25A10 10 0 0 1 34 25ZM22 9H26V13H22ZM10 16L13 13L17 17L14 20ZM31 17L35 13L38 16L34 20ZM16 34H32V37H16Z',
  sprint: 'M10 12H18L27 24L18 36H10L19 24ZM23 12H30L39 24L30 36H23L32 24Z',
  aid: 'M20 10H28V20H38V28H28V38H20V28H10V20H20Z',
  cargo: 'M22 8Q32 14 31 22L35 18Q43 34 27 39Q31 34 24 26Q24 31 20 33L20 39Q7 35 13 20L17 24Q24 17 22 8Z',
  porter: 'M11 18H18V13Q18 11 20 11H28Q30 11 30 13V18H37V34H11ZM21 18H27V14H21ZM15 21V31H18V21ZM30 21V31H33V21Z',
  hush: 'M31 12A11.7 11.7 0 1 0 36 31A14.2 14.2 0 1 1 31 12ZM31 14L33 20L39 22L33 24L31 30L29 24L23 22L29 20Z',
};

export function impression(stamp: Stamp) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  canvas.dataset.stamp = stamp;
  canvas.setAttribute('aria-hidden', 'true');
  const c = canvas.getContext('2d')!;
  c.scale(128 / 48, 128 / 48);
  c.fillStyle = '#321921';
  c.beginPath();
  c.arc(24, 24, 24, 0, 2 * Math.PI);
  c.fill();
  c.strokeStyle = '#ff9a41';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(24, 24, 20.7, 0.55, 6.78);
  c.stroke();
  c.fillStyle = '#ffab53';
  c.fill(new Path2D(dies[stamp]), 'evenodd');
  return canvas;
}

// Local to the piece, so the print goes with a cuff, tool or shoulder strap
// even as the character casts a spell or hands the item to another rider.
const placement: Record<string, [x: number, y: number, z: number, width: number, yaw?: number]> = {
  kingfisher: [0, -0.116, 0.106, 0.094],
  snail: [-0.042, 0.024, 0.109, 0.074],
  fastclock: [0, -0.085, 0.079, 0.061],
  planetarium: [0, -0.137, 0.216, 0.089],
  bellows: [0, -0.057, 0.107, 0.09],
  'rescue-lamp': [0, -0.162, 0.171, 0.089],
  pencil: [0.045, 0.056, 0.062, 0.067],
  boxcamera: [-0.153, -0.032, 0.113, 0.078],
  theatre: [0, -0.154, 0.122, 0.091],
  alleycat: [0, -0.071, 0.071, 0.066],
  bandstand: [0, -0.15, 0.215, 0.085],
  pilot: [0, -0.088, 0.074, 0.075],
  stormjar: [0, 0.005, 0.168, 0.125],
  glasshouse: [0, -0.156, 0.139, 0.09],
  mitt: [0.014, -0.156, 0.094, 0.089],
  vest: [-0.25, -0.029, 0.484, 0.172, -0.545],
  coat: [-0.284, -0.385, 0.446, 0.181, -0.61],
  dash: [-0.29, 0.182, 0.486, 0.155, -0.55],
  spark: [-0.224, 0.157, 0, 0.137, -Math.PI / 2],
  overhead: [0.201, 0.126, 0.024, 0.141, 1.45],
  gloves: [-0.168, 0.044, 0, 0.128, -Math.PI / 2],
  umbrella: [0, 0.072, -0.216, 0.175, Math.PI],
  maul: [0, -0.132, -0.121, 0.174, Math.PI],
  token: [0.19, -0.189, 0.092, 0.232],
  badge: [0.126, -0.014, 0.095, 0.107],
  deadman: [0.446, 0, 0.11, 0.205],
  whistle: [-0.071, -0.073, 0.116, 0.104],
  transfer: [-0.122, 0.058, 0.068, 0.116],
  sneer: [0.114, -0.135, 0.109, 0.113],
  scratcher: [0.126, 0.082, 0.05, 0.092],
  blindspot: [0, -0.083, 0.057, 0.142],
  shoulder: [0.09, -0.097, 0.118, 0.125],
  kit: [0.153, 0.11, 0.13, 0.159],
  lantern: [0, 0.103, 0.166, 0.132],
  punch: [0, 0, 0.177, 0.112],
  exits: [-0.147, -0.112, 0.075, 0.136],
};

function print(stamp: Stamp, width: number) {
  const map = new THREE.CanvasTexture(impression(stamp));
  map.colorSpace = THREE.SRGBColorSpace;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(width, width), new THREE.MeshBasicMaterial({
    map, toneMapped: false, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -1,
  }));
  mark.name = 'ink-' + stamp;
  return mark;
}

/** Before the player has paid, only the registration point goes on the tray. */
export function inkFind(piece: THREE.Group, id: string, stamp?: Stamp) {
  const where = placement[id];
  if (!where) return;
  const [x, y, z, width, yaw = 0] = where;
  const mark = stamp ? print(stamp, width) : new THREE.Object3D();
  mark.position.set(x, y, z);
  mark.rotation.set(0, yaw, -0.12);
  piece.add(mark);
  return mark;
}
