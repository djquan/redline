import * as THREE from 'three';
import { batchSolids, box, cyl, mat } from './solids';
import { truckBook } from './truck-book';
import { gardenRake, raisedPermit } from './georgetown';
import { loadModel } from './assets';
import { swatch } from './wardrobe';

const FILES: Record<string, [path: string, scale?: number]> = {
  sword: ['sword_1handed'], shortsword: ['sword_1handed', 0.75], greatsword: ['sword_2handed'], axe: ['axe_1handed'], greataxe: ['axe_2handed'], dagger: ['dagger'], staff: ['staff'], crossbow: ['crossbow_2handed'], wand: ['wand'],
  buckler: ['shield_round', 0.65], 'wooden-shield': ['shield_round'], 'steel-shield': ['shield_badge', 1.1],
};
const wood = new THREE.MeshStandardMaterial({ color: '#6b4629', roughness: 0.8 });
const steel = new THREE.MeshStandardMaterial({ color: '#aeb4bd', roughness: 0.35, metalness: 0.6 });
const bone = new THREE.MeshStandardMaterial({ color: '#d9d2bd', roughness: 0.8 });
const gold = new THREE.MeshStandardMaterial({ color: '#c79a3a', roughness: 0.4, metalness: 0.6 });

type Part = [geometry: THREE.BufferGeometry, material: THREE.Material, y: number, rx?: number, x?: number];
const rod = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 8);
/** Weapons without a CC0 model. Grips sit at the origin and blades point up, like the kit's. */
const SHAPES: Record<string, () => Part[]> = {
  notices: () => [[rod(0.134, 1.04), bone, 0.14], [rod(0.14, 0.055), wood, 0.39], [rod(0.14, 0.055), wood, -0.12]],
  chalk: () => [[rod(0.055, 0.51), new THREE.MeshBasicMaterial({ color: '#fffdeb' }), 0.11]],
  club: () => [[new THREE.CylinderGeometry(0.15, 0.07, 1.3, 8), wood, 0.4]],
  mace: () => [[rod(0.05, 1.1), wood, 0.3], [new THREE.IcosahedronGeometry(0.2, 0), steel, 0.95]],
  hammer: () => [[rod(0.05, 1.2), wood, 0.35], [new THREE.BoxGeometry(0.62, 0.28, 0.28), steel, 0.95]],
  maul: () => [[rod(0.06, 2), wood, 0.5], [new THREE.BoxGeometry(0.9, 0.42, 0.42), steel, 1.5]],
  spear: () => [[rod(0.045, 2.5), wood, 0.4], [new THREE.ConeGeometry(0.11, 0.42, 6), steel, 1.85]],
  rapier: () => [[rod(0.03, 1.5), steel, 0.85], [new THREE.TorusGeometry(0.13, 0.03, 6, 12), gold, 0.12, Math.PI / 2], [rod(0.04, 0.3), wood, -0.05]],
  'shift-card': () => [
    [new THREE.BoxGeometry(0.56, 0.81, 0.07), new THREE.MeshBasicMaterial({ color: '#ffe7ab' }), 0.33],
    [new THREE.BoxGeometry(0.565, 0.15, 0.08), new THREE.MeshBasicMaterial({ color: '#b12922' }), 0.61],
    [new THREE.BoxGeometry(0.35, 0.064, 0.08), wood, 0.34],
  ],
  'lit-phone': () => [
    [new THREE.BoxGeometry(0.24, 0.45, 0.082), wood, 0.16],
    [new THREE.BoxGeometry(0.213, 0.35, 0.091), new THREE.MeshBasicMaterial({ color: '#e0ffff' }), 0.16],
    [new THREE.SphereGeometry(0.072, 7, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0.42],
  ],
  'frying-pan': () => [
    [rod(0.073, 0.93), wood, 0.25], [rod(0.091, 0.14), gold, 0.52],
    [new THREE.CylinderGeometry(0.59, 0.48, 0.175, 12), steel, 1.14, Math.PI / 2],
    [rod(0.519, 0.202), new THREE.MeshStandardMaterial({ color: '#232a38' }), 1.14, Math.PI / 2],
  ],
  ladle: () => [
    [rod(0.05, 1.27), steel, 0.47], [rod(0.072, 0.51), wood, 0.012],
    [new THREE.SphereGeometry(0.29, 9, 6, 0, 2 * Math.PI, 0, Math.PI / 2), steel, 1.18, Math.PI / 2],
  ],
  cleaver: () => [
    [rod(0.063, 0.53), wood, 0.043], [new THREE.BoxGeometry(0.44, 0.68, 0.085), steel, 0.61, 0, 0.161],
    [new THREE.BoxGeometry(0.049, 0.68, 0.052), bone, 0.61, 0, 0.389],
  ],
  'pipe-wrench': () => [
    [new THREE.BoxGeometry(0.128, 0.91, 0.129), wood, 0.104],
    [new THREE.BoxGeometry(0.19, 0.44, 0.176), steel, 0.62],
    [new THREE.BoxGeometry(0.46, 0.132, 0.197), steel, 0.69, 0, 0.086],
    [new THREE.BoxGeometry(0.152, 0.48, 0.171), steel, 0.92, 0, -0.108],
    [new THREE.BoxGeometry(0.47, 0.142, 0.19), steel, 1.149, 0, 0.045],
    [rod(0.134, 0.14), gold, 0.509],
  ],
  'toll-book': () => [
    [new THREE.BoxGeometry(0.48, 0.78, 0.19), bone, 0.24],
    ...[-1, 1].map((side): Part => [new THREE.BoxGeometry(0.57, 0.86, 0.04).translate(0, 0, 0.11 * side), wood, 0.24]),
    [new THREE.BoxGeometry(0.075, 0.84, 0.25), wood, 0.24, 0, -0.24],
    [new THREE.BoxGeometry(0.58, 0.09, 0.28), gold, 0.25],
  ],
  'toll-keys': () => [
    [new THREE.TorusGeometry(0.28, 0.045, 6, 18), gold, 0.23],
    ...[-1, 0, 1].flatMap((i): Part[] => [
      [rod(0.042, 0.48), gold, 0.71 - 0.07 * Math.abs(i), 0, i * 0.21],
      [new THREE.BoxGeometry(0.15, 0.12, 0.085), gold, 0.92 - 0.07 * Math.abs(i), 0, i * 0.21 + 0.036],
    ]),
  ],
  'bone-blade': () => [[new THREE.CylinderGeometry(0.03, 0.11, 1.4, 5), bone, 0.6]],
  bomb: () => [[new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#d5672a', emissive: '#d5672a', emissiveIntensity: 0.5 }), 0]],
};

/** The edge bows out from the shaft, then comes back to the centre line
 * at the tip, where the attack trail and the contact point meet. */
function glaive() {
  const { round, panel, finish } = swatch('glaive');
  const brass = '#e5aa58', iron = '#393347', wrap = '#a33037';
  round('#673529', 0.05, 0.053, 2.2, 0, 0.3, 0);
  round(iron, 0.069, 0.045, 0.158, 0, -0.77, 0);
  round(iron, 0.056, 0.056, 0.65, 0, 0.095, 0);
  round(iron, 0.086, 0.061, 0.312, 0, 1.298, 0);
  for (const y of [-0.708, -0.235, 0.404, 1.158, 1.38]) round(brass, 0.078, 0.078, 0.043, 0, y, 0);
  round(wrap, 0.085, 0.078, 0.1, 0, 1.276, 0);
  panel(wrap, 0.083, 0.42, 0.025, 0.105, 1.097, 0, 0.42);
  panel('#d64139', 0.063, 0.316, 0.032, 0.14, 1.173, 0, 0.81);
  panel(brass, 0.317, 0.07, 0.158, -0.027, 1.446, 0, -0.138);
  const pole = finish();
  // Height, edge, ridge and spine of each cross section.
  const profile = [
    [1.43, -0.096, 0, 0.07], [1.569, -0.212, -0.087, 0.086], [1.816, -0.271, -0.166, 0.077],
    [2.014, -0.23, -0.146, 0.036], [2.184, -0.14, -0.081, 0.01], [2.325, 0, 0, 0],
  ] as const;
  const vertices: number[] = [], indices: number[] = [], colors: number[] = [];
  for (const [i, [y, edge, ridge, back]] of profile.entries()) {
    const depth = i === profile.length - 1 ? 0 : 0.046;
    vertices.push(edge, y, 0, ridge, y, depth, back, y, 0, ridge, y, -depth);
    for (const color of ['#f4ffff', '#9ab9c3', '#3b485e', '#9ab9c3']) colors.push(...new THREE.Color(color).toArray());
    if (!i) continue;
    for (let j = 0; j < 4; j++) {
      const a = 4 * i + j, b = 4 * i + (j + 1) % 4;
      indices.push(a - 4, b - 4, a);
      if (depth) indices.push(b - 4, b, a);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const blade = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.32, metalness: 0.29 }));
  blade.castShadow = true;
  pole.add(blade);
  return pole;
}

/** The kit's left-hand slot runs from wrist to knuckles along Y. The grip is
 * the origin, with the string behind the hand joining the two limb tips. */
export function longbow(strung = true) {
  const g = new THREE.Group();
  g.name = 'bow';
  const limb = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.85, -0.38, 0), new THREE.Vector3(-0.61, -0.16, 0),
    new THREE.Vector3(-0.22, -0.015, 0), new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.22, -0.015, 0), new THREE.Vector3(0.61, -0.16, 0), new THREE.Vector3(0.85, -0.38, 0),
  ]);
  const stave = new THREE.Mesh(new THREE.TubeGeometry(limb, 18, 0.046, 7), wood);
  stave.name = 'stave';
  stave.castShadow = true;
  g.add(stave, new THREE.Mesh(rod(0.057, 0.29).rotateZ(Math.PI / 2), gold));
  if (strung) {
    const cord = new THREE.Mesh(rod(0.011, 1.7).rotateZ(Math.PI / 2), bone);
    cord.name = 'bowstring';
    cord.position.y = -0.38;
    g.add(cord);
  }
  return g;
}

function pastePail() {
  const g = new THREE.Group(), enamel = mat('#c4472e'), rim = mat('#263048'), paste = mat('#fff4cf'), bristle = mat('#efbc76');
  g.name = 'paste-pail';
  cyl(g, 0.279, 0.221, 0.36, 0, -0.61, 0, enamel);
  cyl(g, 0.29, 0.29, 0.048, 0, -0.285, 0, rim);
  cyl(g, 0.26, 0.26, 0.022, 0, -0.247, 0, paste);
  cyl(g, 0.23, 0.23, 0.033, 0, -0.616, 0, rim);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.023, 6, 12, Math.PI), rim);
  bail.position.y = -0.28;
  bail.castShadow = bail.receiveShadow = true;
  g.add(bail);
  const brush = new THREE.Group();
  brush.position.set(0, -0.26, 0.14); brush.rotation.x = 0.81;
  box(brush, 0.07, 0.39, 0.07, 0, 0, 0, bristle);
  box(brush, 0.18, 0.096, 0.082, 0, 0.38, 0, rim);
  box(brush, 0.18, 0.13, 0.081, 0, 0.476, 0, bristle);
  box(brush, 0.19, 0.054, 0.089, 0, 0.579, 0, paste);
  g.add(brush);
  return batchSolids(g, [enamel, rim, paste, bristle]);
}

export async function buildGear(model: string): Promise<THREE.Object3D | null> {
  if (model === 'bow') return longbow();
  if (model === 'glaive') return glaive();
  if (model === 'paste-pail') return pastePail();
  if (model === 'truck-book') return truckBook();
  if (model === 'permit-sign') return raisedPermit();
  if (model === 'green-apple') {
    const fruit = swatch('green-apple');
    for (const x of [-0.083, 0.083]) fruit.oval('#a4cf27', 0.21, 0.266, 0.22, x, 0.15, 0.03);
    fruit.round('#7a4727', 0.025, 0.035, 0.17, 0, 0.457, 0.03).rotation.z = 0.24;
    fruit.oval('#238542', 0.127, 0.045, 0.067, 0.092, 0.473, 0.03).rotation.z = 0.33;
    return fruit.finish();
  }
  if (model === 'garden-rake') return gardenRake();
  const file = FILES[model];
  if (file) { const g = await loadModel(`adventurers/${file[0]}`); g.scale.setScalar(file[1] ?? 1); return g; }
  const parts = SHAPES[model]?.();
  if (!parts) return null;
  const g = new THREE.Group();
  g.name = model;
  for (const [geometry, material, y, rx = 0, x = 0] of parts) { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, 0); m.rotation.x = rx; m.castShadow = true; g.add(m); }
  return g;
}
