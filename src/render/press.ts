import * as THREE from 'three';
import { BOONS } from '../rules/boons';
import type { Stamp } from '../rules/stamps';
import { closeup } from './closeup';
import { inkFind } from './ink';
import { swatch } from './wardrobe';
import { looseFind } from './worn';

const brass = '#e8a23b', gold = '#ffd777', bronze = '#945127', iron = '#282233';
const enamel = '#ffc52c', pad = '#205056', bakelite = '#a12924';

/** The checkerboard comes from the cab door. The two posts are runners
 * for the type head, with a replaceable pad under the selected find. */
function bed() {
  const { panel, round, finish } = swatch('glove-box');
  panel(iron, 3.46, 2.83, 0.38, 0, 0, -0.31);
  panel(enamel, 3.39, 2.78, 0.22, 0, 0.012, -0.172);
  panel(bronze, 3.01, 2.71, 0.153, 0, 0.022, -0.114);
  panel(brass, 2.87, 2.653, 0.144, 0, 0.03, -0.085);
  panel(iron, 2.61, 2.162, 0.095, 0, 0.222, -0.044);
  panel(pad, 2.516, 2.071, 0.038, 0, 0.226, 0);
  for (const d of [-1, 1]) {
    const x = d * 1.563;
    for (let i = 0; i < 10; i++) {
      panel(iron, 0.101, 0.1, 0.058, x + (i % 2 ? 0.096 : 0), 0.49 - i * 0.1, -0.064);
    }
    panel(iron, 0.185, 1.917, 0.18, d * 1.36, 0.377, 0.174);
    panel(brass, 0.054, 1.822, 0.068, d * 1.36, 0.33, 0.275);
    for (const y of [-1.112, 1.181]) {
      round(bronze, 0.097, 0.097, 0.15, d * 1.586, y, -0.021).rotation.x = Math.PI / 2;
      round(gold, 0.071, 0.072, 0.037, d * 1.586, y, 0.061).rotation.x = Math.PI / 2;
      panel(iron, 0.099, 0.016, 0.03, d * 1.586, y, 0.076, y * d);
    }
    for (const y of [-0.637, 1.197]) {
      panel(bronze, 0.216, 0.185, 0.396, d * 1.354, y, 0.154);
      panel(gold, 0.218, 0.043, 0.404, d * 1.354, y, 0.154);
    }
    for (let j = 0; j < 3; j++) panel(gold, 0.247 - j * 0.061, 0.038, 0.092, d * 1.362, -1.005 - j * 0.086, 0);
  }
  panel(iron, 2.389, 0.428, 0.092, 0, -1.115, 0.025);
  return finish();
}

function carriage() {
  const { panel, round, finish } = swatch('press-carriage');
  panel(iron, 2.89, 0.24, 0.192, 0, 0, 0);
  panel(brass, 2.8, 0.15, 0.114, 0, 0, 0.071);
  panel(bronze, 2.688, 0.044, 0.084, 0, 0, 0.11);
  for (const d of [-1, 1]) {
    const x = 1.356 * d;
    panel(brass, 0.309, 0.449, 0.24, x, 0, 0.011);
    panel(gold, 0.327, 0.078, 0.276, x, 0.132, 0.041);
    round(iron, 0.104, 0.108, 0.125, x, -0.032, 0.123).rotation.x = Math.PI / 2;
    round(bronze, 0.062, 0.062, 0.055, x, -0.032, 0.198).rotation.x = Math.PI / 2;
  }
  return finish();
}

function plunger() {
  const { panel, round, finish } = swatch('press-die');
  round(iron, 0.257, 0.247, 0.114, 0, 0, -0.141).rotation.x = Math.PI / 2;
  round(bronze, 0.239, 0.253, 0.197, 0, 0, -0.021).rotation.x = Math.PI / 2;
  round(brass, 0.312, 0.286, 0.132, 0, 0, 0.116).rotation.x = Math.PI / 2;
  round(iron, 0.239, 0.247, 0.055, 0, 0, 0.202).rotation.x = Math.PI / 2;
  round(bakelite, 0.172, 0.209, 0.124, 0, 0, 0.279).rotation.x = Math.PI / 2;
  round('#ef5035', 0.136, 0.162, 0.032, 0, 0, 0.351).rotation.x = Math.PI / 2;
  panel('#ff956d', 0.088, 0.022, 0.014, -0.027, 0.071, 0.37, 0.34);
  return finish();
}

function nameplate(name: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 96;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#241928';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#ffe096';
  c.font = '700 65px Overpass, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(name, 320, 52, 600);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(2.319, 0.35), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
}

/** The mark and the head use the same point on the actual equipment.
 * There is no separate inventory model or animation wait in the story. */
export function brassPress(id: string, stamp: Stamp | undefined, animate: boolean) {
  const item = looseFind(id);
  if (!item) return;
  const mark = inkFind(item, id, stamp)!;
  mark.visible = false;
  item.quaternion.copy(mark.quaternion).invert();
  // Seat long tools diagonally so their tips clear the parked die.
  const angle = id === 'maul' || id === 'umbrella' ? -0.973 : 0;
  item.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), angle);
  const bounds = new THREE.Box3().setFromObject(item, true), size = bounds.getSize(new THREE.Vector3());
  // Press soft clothing flat on the felt, keeping the face of the print round.
  const scale = Math.min(2.24 / size.x, 1.594 / size.y);
  const depth = Math.min(scale, 0.91 / size.z);
  const tray = new THREE.Group();
  tray.add(item);
  tray.scale.set(scale, scale, depth);
  const center = bounds.getCenter(new THREE.Vector3());
  tray.position.set(-center.x * scale, 0.002 - center.y * scale, 0.037 - bounds.min.z * depth);
  item.name = 'in-press-' + id;
  const hit = mark.getWorldPosition(new THREE.Vector3());
  const press = bed(), bar = carriage(), die = plunger();
  const label = nameplate(BOONS[id]!.name);
  label.position.set(0, -1.115, 0.081);
  press.add(tray, bar, die, label);
  const apron = swatch('felt-shadow');
  const shade = apron.round('#122d36', 0.47, 0.47, 0.01, 0, -0.022, 0.029);
  shade.rotation.x = Math.PI / 2;
  if (angle) {
    shade.scale.set(0.47, 1, size.x * scale / Math.abs(Math.sin(angle)));
    shade.rotateY(angle);
  } else shade.scale.set(size.x * scale, 1, size.y * scale);
  press.add(apron.finish());
  const high = size.z * depth + 0.416;
  const view = closeup(press, animate, (time, lift) => {
    const travel = stamp ? THREE.MathUtils.smoothstep(time, 0, 0.267) - THREE.MathUtils.smoothstep(time, 0.527, 0.918) : 0;
    const strike = stamp ? THREE.MathUtils.smoothstep(time, 0.267, 0.354) - THREE.MathUtils.smoothstep(time, 0.422, 0.527) : 0;
    bar.position.set(0, THREE.MathUtils.lerp(1.176, hit.y, travel), high);
    die.position.set(hit.x, bar.position.y, THREE.MathUtils.lerp(high + 0.078, hit.z + 0.207, strike));
    mark.visible = !!stamp && time >= 0.354;
    press.rotation.set(stamp ? 0.117 : 0.117 + (1 - lift) * 0.962, -0.113, -0.028);
    press.position.set(0.065, stamp ? -0.042 * strike : -1.776 * (1 - lift), 0);
  });
  view.group.userData.item = id;
  return view;
}
