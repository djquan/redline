import * as THREE from 'three';
import type { Recipe } from '../story/recipes';
import { portion } from './plating';
import { CAMP_DETAILS, type CampDetail } from '../world/camp';
import { leftBehind } from './partings';
import { steamRibbon } from './steam';
import type { Scene } from '../world/scenes';
import { encroachingPlatform, UNIT } from './ground';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** The taxi is a shop. Its notice, coin slot and active fare meter face the player. */
export function cabDetails() {
  const cab = new THREE.Group();
  cab.name = 'cab-details';
  const black = mat('#1e1929'), silver = mat('#c6c7b4'), brass = mat('#d58b30');
  const enamel = mat('#ffefc6'), ink = mat('#a13324');
  const lamps = glow('#fff3b2', 1.6);
  const roof = sign([{ text: 'TAXI', size: 145, color: '#2e1720' }], 1.15, 0.4, '#ffd876');
  const meter = sign([{ text: '$215.00', size: 112, color: '#ff6249' }], 0.8, 0.23, '#140c12');
  box(cab, 0.35, 0.41, 1.16, 0, 1.51, -0.37, black);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.13, 0.37), roof);
  label.rotation.y = Math.PI / 2;
  label.position.set(0.18, 1.73, -0.37);
  cab.add(label);
  for (const side of [-1, 1]) {
    box(cab, 0.39, 0.19, 0.05, side * 0.68, 0.23, 2.33, lamps);
    box(cab, 0.18, 0.11, 0.22, side * 1.01, 0.69, 0.57, black);
    for (let i = -4; i <= 4; i++) {
      box(cab, 0.026, 0.1, 0.106, side * 0.951, 0.43 + (i % 2 ? 0.1 : 0), i * 0.106, black);
    }
  }
  box(cab, 0.06, 0.24, 0.35, 0.958, 0.1, -0.54, brass);
  box(cab, 0.04, 0.055, 0.23, 0.982, 0.2, -0.54, black);
  // The glass slopes in two directions. Keep the display just proud of the windscreen.
  const glass = new THREE.Group();
  glass.position.set(0, 1.065, 0.666);
  glass.rotation.x = -0.47;
  cab.add(glass);
  const fare = new THREE.Mesh(new THREE.PlaneGeometry(0.81, 0.24), meter);
  fare.name = 'taxi-meter';
  fare.position.set(0.27, 0.07, 0.012);
  glass.add(fare);
  box(glass, 0.47, 0.58, 0.02, -0.34, -0.28, 0.012, enamel).rotation.z = -0.06;
  for (let i = 0; i < 4; i++) box(glass, i % 2 ? 0.27 : 0.33, 0.031, 0.01, -0.35, 0.17 - 0.082 * i, 0.025, ink);
  box(glass, 1.48, 0.044, 0.034, 0, -0.24, 0.05, black).rotation.z = -0.09;
  box(cab, 0.5, 0.15, 0.05, 0, -0.02, 2.344, silver);
  return batchSolids(cab, [black, silver, brass, enamel, ink]);
}

export function sockBoard() {
  const board = new THREE.Group();
  board.name = 'sock-board';
  board.position.set(0, 1.91, -0.37);
  board.rotation.y = Math.PI / 4;
  const bronze = mat('#824616'), gold = mat('#ffc347');
  box(board, 3.3, 1.36, 0.18, 0, 0, 0, bronze);
  const face = box(board, 3.17, 1.25, 0.06, 0, 0.06, 0.1, sign([
    { text: 'ODD SOCKS', size: 84, weight: 900, color: '#fff2bf' },
    { text: 'OUR SPECIALTY', size: 59, weight: 900, color: '#ffbc46' },
  ], 3.17, 1.25, '#291727', [], 0.095));
  face.name = 'odd-socks';
  for (const x of [-1.78, 1.78]) {
    const tint = mat(x < 0 ? '#d63348' : '#1ca5a0');
    box(board, 0.52, 0.13, 0.16, x, 1.16, 0, gold);
    box(board, 0.39, 0.79, 0.19, x, 0.38, 0, tint);
    box(board, 0.61, 0.33, 0.2, x + Math.sign(x) * 0.12, 0.21, 0, tint);
    for (const y of [0.81, 0.99]) box(board, 0.403, 0.073, 0.21, x, y, 0, gold);
  }
  return board;
}

/** The sleepers run just below the lip. The far side falls away into the violet sky. */
function sidetrack() {
  const g = new THREE.Group();
  g.name = 'siding-rails';
  const stone = mat('#433549'), dark = mat('#271e32'), oak = mat('#3c2732'), steel = mat('#69657f');
  g.position.set(24, 0, 30);
  box(g, 57, 2.28, 0.22, 0, -2.3, -0.11, stone);
  box(g, 57, 0.18, 0.23, 0, -0.27, 0.01, dark);
  for (let i = -17; i <= 17; i++) {
    const x = i * 1.6;
    box(g, 0.37, 0.24, 3.84, x, -2.45, 2.24, oak);
    if (i % 2 === 0) box(g, 0.23, 1.96, 0.36, x, -2.23, -0.14, dark);
  }
  for (const z of [1.06, 3.33]) {
    box(g, 57, 0.21, 0.16, 0, -2.22, z, dark);
    box(g, 57, 0.06, 0.18, 0, -2.01, z, steel);
  }
  return batchSolids(g, [stone, dark, oak, steel]);
}

/** Gear stays within the footprints of the three benches, lamps and beds. */
function campKit(scene: Scene) {
  const kit = new THREE.Group(), cups = new THREE.Group();
  kit.name = 'camp-kit'; cups.name = 'camp-cups';
  const cream = mat('#f8e3b6'), teal = mat('#366968'), leather = mat('#6b3729'), sole = mat('#332333');
  const red = mat('#943840'), amber = mat('#cb8434'), tin = mat('#a3b6bc'), brown = mat('#89523b');
  const palette = [cream, teal, leather, sole, red, amber, tin, brown];
  for (const prop of scene.props) {
    const x = UNIT * (prop.x + 0.5), z = UNIT * (prop.y + 0.5);
    if (prop.prop === 'bed') {
      const cloth = prop.x === 2 ? teal : red;
      // A striped foot blanket and a pair of unlaced boots.
      box(kit, 1.19, 0.075, 0.69, x, 0.675, z + 1.1, cloth);
      for (const side of [-1, 1]) {
        box(kit, 0.064, 0.39, 0.69, x + side * 0.57, 0.3, z + 1.1, cloth);
        for (const line of [0.19, 0.26]) box(kit, 1.2, 0.014, 0.038, x, 0.75, z + 1.1 + side * line, cream);
        const bx = x - 0.93 + side * 0.158;
        box(kit, 0.27, 0.09, 0.54, bx, 0, z + 0.65, sole);
        box(kit, 0.26, 0.15, 0.51, bx, 0.09, z + 0.65, leather);
        cyl(kit, 0.15, 0.139, 0.28, bx, 0.22, z + 0.53, leather, 7);
        cyl(kit, 0.124, 0.12, 0.014, bx, 0.5, z + 0.53, sole, 7);
      }
    }
    if (prop.prop !== 'bench') continue;
    const seat = new THREE.Group(), place = new THREE.Group();
    for (const part of [seat, place]) {
      part.position.set(x, 0, z);
      part.rotation.y = -(prop.turn ?? 0) * Math.PI / 2;
    }
    kit.add(seat); cups.add(place);
    if (prop.x === 7) {
      // A green pack with a rolled blanket tied across the flap.
      box(seat, 0.81, 0.78, 0.48, -0.42, 0.51, 0, teal);
      box(seat, 0.62, 0.45, 0.15, -0.42, 0.61, -0.27, leather);
      cyl(seat, 0.19, 0.19, 1.02, -0.42, 0.91, 0, red, 9).rotation.z = Math.PI / 2;
      for (const dx of [-0.28, 0.28]) {
        box(seat, 0.085, 0.55, 0.38, -0.42 + dx, 0.86, 0, leather);
        box(seat, 0.1, 0.12, 0.12, -0.42 + dx, 0.91, -0.34, amber);
        cyl(seat, 0.205, 0.205, 0.085, -0.42 + dx, 1.37, 0, leather, 9).rotation.z = Math.PI / 2;
      }
    } else if (prop.x === 10) {
      // Split wood stays by the back bench even on the last night.
      for (let i = 0; i < 5; i++) {
        const dz = i < 3 ? -0.96 + 0.32 * i : -0.8 + 0.32 * (i - 3), y = i < 3 ? 0.17 : 0.45;
        cyl(seat, 0.157, 0.16, 1.54, 0, y - 0.77, dz, brown, 7).rotation.z = Math.PI / 2;
        cyl(seat, 0.127, 0.127, 0.03, 0.78, y - 0.015, dz, amber, 7).rotation.z = Math.PI / 2;
      }
      cyl(seat, 0.2, 0.26, 0.43, -0.61, 0.5, 0, teal, 9);
      cyl(seat, 0.1, 0.2, 0.14, -0.61, 0.93, 0, teal, 9);
      cyl(seat, 0.09, 0.1, 0.16, -0.61, 1.07, 0, cream, 9);
    } else {
      box(seat, 0.72, 0.04, 0.83, -0.38, 0.5, 0, red);
      for (const side of [-1, 1]) {
        box(seat, 0.72, 0.31, 0.044, -0.38, 0.23, 0.398 * side, red);
        box(seat, 0.72, 0.035, 0.05, -0.38, 0.29, 0.401 * side, cream);
        const spoon = new THREE.Group();
        spoon.position.set(-0.38, 0.56 + side * 0.014, 0);
        spoon.rotation.y = side * 0.74;
        box(spoon, 0.06, 0.025, 0.63, 0, 0, 0, tin);
        cyl(spoon, 0.105, 0.066, 0.065, 0, -0.03, 0.28, tin, 8);
        seat.add(spoon);
      }
    }
    const glaze = prop.x === 11 ? teal : cream;
    cyl(place, 0.19, 0.16, 0.34, 0.59, 0.5, 0, glaze, 9);
    cyl(place, 0.2, 0.2, 0.038, 0.59, 0.84, 0, tin, 9);
    cyl(place, 0.169, 0.169, 0.014, 0.59, 0.876, 0, sole, 9);
    for (const y of [0.57, 0.77]) box(place, 0.14, 0.045, 0.05, 0.807, y, 0, glaze);
    box(place, 0.06, 0.23, 0.05, 0.87, 0.57, 0, glaze);
  }
  batchSolids(kit, palette);
  batchSolids(cups, palette);
  cups.visible = false;
  kit.add(cups);
  return kit;
}

/** Twelve warm flecks in one draw. The edges shrink to nothing before each ember loops. */
function firelight() {
  const count = 12;
  const geometry = new THREE.BufferGeometry();
  const vertices = new THREE.BufferAttribute(new Float32Array(count * 9), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', vertices);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.4, 0), 2.6);
  const flecks = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: '#ffbc53', toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, forceSinglePass: true,
  }));
  flecks.position.set(9.5 * UNIT, 0, 7.5 * UNIT);
  flecks.name = 'brazier-embers';
  const tick = (time: number, still: boolean) => {
    flecks.visible = !still;
    if (still) return;
    for (let i = 0; i < count; i++) {
      const age = (time * (0.42 + (i % 4) * 0.045) + i * 0.37) % 1;
      const x = Math.sin(i * 2.4) * 0.66 + Math.sin(age * 6 + i) * 0.28;
      const y = 1.06 + age * (2.25 + Math.cos(i) * 0.78);
      const z = Math.cos(i * 2.4) * 0.56 - age * age * 0.94;
      const size = 0.045 * Math.sin(age * Math.PI);
      vertices.setXYZ(i * 3, x - size, y, z + size);
      vertices.setXYZ(i * 3 + 1, x + size, y, z - size);
      vertices.setXYZ(i * 3 + 2, x + size * 0.4, y + 3 * size, z);
    }
    vertices.needsUpdate = true;
  };
  return { flecks, tick };
}

export function siding(scene: Scene) {
  const group = new THREE.Group(), pines = new THREE.Group();
  pines.name = 'siding-pines';
  const { flecks, tick: flicker } = firelight();
  group.add(flecks, pines, campKit(scene), sidetrack());
  let paving: ReturnType<typeof encroachingPlatform> | undefined;
  function pave(visible: boolean) {
    pines.visible = !visible;
    if (visible && !paving) {
      paving = encroachingPlatform(scene);
      group.add(paving);
    }
    if (paving) paving.visible = visible;
  }
  let smoke: ReturnType<typeof steamRibbon> | undefined;
  function detail(item: CampDetail, visible: boolean, owner: string) {
    const old = group.getObjectByName(item);
    if (old) { old.visible = visible; return; }
    if (!visible) return;
    if (item === 'burnt-stew') {
      const pot = supperPot(true), { x, y } = CAMP_DETAILS[item];
      pot.position.set(x * UNIT, 0, y * UNIT);
      smoke = steamRibbon(pot, 'black-smoke', -0.34, 2.28, 0, [0.038, 0.018, 0.023]);
      group.add(pot);
    } else group.add(leftBehind(item, owner));
  }
  function tick(time: number, still: boolean) {
    flicker(time, still);
    if (!still) smoke?.(time);
  }
  return { group, pines, pave, detail, tick };
}

function lidCard(lid: THREE.Object3D, name: string, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = 384; canvas.height = 240;
  const g = canvas.getContext('2d')!;
  draw(g);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.53, 0.97), new THREE.MeshBasicMaterial({ map, alphaTest: 0.4 }));
  card.name = name;
  card.rotation.x = Math.PI / 2;
  card.position.set(0, -0.025, 0.58);
  lid.add(card);
  return card;
}

/** The lettering is part of the lining, so it travels with the lid when it swings. */
export function markTrunk(lid: THREE.Object3D, owner: string) {
  if (lid.getObjectByName('bakery-print')) return;
  lidCard(lid, 'bakery-print', g => {
    g.fillStyle = '#703f32'; g.fillRect(0, 0, 384, 240);
    g.strokeStyle = '#c28950'; g.lineWidth = 5; g.strokeRect(5, 5, 374, 230);
    g.fillStyle = '#ffedc9';
    g.save(); g.translate(110, 112); g.rotate(-0.28);
    g.beginPath(); g.ellipse(0, 0, 42, 35, 0, 0, Math.PI * 2); g.fill();
    for (const [x, y, tilt] of [[-46, -38, -0.3], [-19, -55, -0.17], [8, -59, 0.1], [32, -48, 0.22], [51, 4, 1.02]] as const) {
      g.beginPath(); g.ellipse(x, y, 9, 24, tilt, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    g.fillStyle = '#703f3266';
    for (let i = 0; i < 480; i++) g.fillRect(100 + Math.sin(i * 5.1) * 77, 100 + Math.sin(i * 2.03) * 87, 3, 3);
    g.fillStyle = '#f9daaa'; g.font = 'italic bold 51px serif'; g.textAlign = 'center';
    g.fillText(owner, 192, 207, 339);
  });
  const pencil = lidCard(lid, 'bess-note', g => {
    g.fillStyle = '#ffeabe'; g.font = 'italic bold 65px serif';
    g.translate(202, 124); g.rotate(-0.19); g.fillText('Bess?', 0, 0, 157);
    g.fillStyle = '#e59355aa'; g.beginPath(); g.ellipse(144, -13, 16, 22, -0.3, 0, Math.PI * 2); g.fill();
  });
  pencil.position.y = -0.035;
  pencil.visible = false;
}

export function bellTrunk() {
  const g = new THREE.Group(), lid = new THREE.Group();
  const wood = mat('#21514f'), brass = mat('#d69c47'), oak = mat('#70381f'), paper = mat('#ffebc6');
  box(g, 1.78, 0.42, 1.16, 0, 0, 0, oak);
  for (const side of [-1, 1]) {
    box(g, 1.8, 0.74, 0.1, 0, 0, 0.53 * side, wood);
    box(g, 0.1, 0.74, 1, 0.85 * side, 0, 0, wood);
    box(g, 0.11, 0.74, 1.2, 0.62 * side, 0, 0, brass);
    box(lid, 0.11, 0.24, 1.2, 0.62 * side, -0.01, 0.58, brass);
  }
  box(g, 0.23, 0.21, 0.06, 0, 0.52, 0.6, brass);
  // A letter and the bakery key sit just below the rim.
  box(g, 1.22, 0.04, 0.79, 0, 0.53, 0, paper).rotation.y = 0.05;
  const key = mat('#ce7621');
  for (const back of [false, true]) {
    const cut = new THREE.Group();
    cut.name = back ? 'spare-key' : 'bakery-key';
    cut.position.set(0, 0.64, back ? 0.21 : -0.12);
    cut.rotation.y = back ? 0.12 : -0.1;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.119, 0.044, 6, 10), key);
    bow.position.set(-0.36, 0, 0); bow.rotation.x = Math.PI / 2;
    cut.add(bow);
    box(cut, 0.69, 0.066, 0.083, 0.09, -0.033, 0, key);
    for (const x of [0.25, 0.39]) box(cut, 0.072, 0.07, 0.13, x, -0.035, 0.062, key);
    g.add(batchSolids(cut));
    cut.visible = !back;
  }
  lid.name = 'chest_lid';
  lid.position.set(0, 0.74, -0.58);
  box(lid, 1.8, 0.22, 1.16, 0, 0, 0.58, wood);
  box(lid, 0.15, 0.28, 0.07, 0, -0.08, 1.19, brass);
  box(lid, 1.56, 0.02, 0.99, 0, -0.02, 0.58, oak);
  g.add(lid);
  batchSolids(lid, [wood, brass, oak]);
  return batchSolids(g, [wood, brass, oak, paper]);
}

function supperPot(burnt = false) {
  const pot = new THREE.Group();
  pot.name = burnt ? 'burnt-stew' : 'supper-pot';
  pot.visible = burnt;
  const iron = mat('#372f37'), enamel = mat('#396365'), lip = mat('#f6c785');
  for (const x of [-0.87, 0.87]) {
    const upright = box(pot, 0.08, 3.12, 0.08, x, 0, 0, iron);
    upright.rotation.z = x * 0.12;
    box(pot, 0.28, 0.12, 0.18, 0.8 * x, 2, 0, iron);
  }
  box(pot, 1.78, 0.11, 0.12, 0, 3.02, 0, iron);
  box(pot, 0.07, 0.27, 0.08, 0, 2.79, 0, iron);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 6, 10, Math.PI), iron);
  handle.position.y = 2.1;
  pot.add(handle);
  cyl(pot, 0.68, 0.36, 0.25, 0, 1.55, 0, iron);
  cyl(pot, 0.67, 0.68, 0.4, 0, 1.8, 0, enamel);
  cyl(pot, 0.69, 0.69, 0.06, 0, 2.2, 0, lip);
  const stew = mat(burnt ? '#221922' : '#db6e28');
  cyl(pot, 0.62, 0.62, 0.03, 0, 2.24, 0, stew);
  if (!burnt) return batchSolids(pot, [iron, enamel, lip, stew]);
  const herb = mat('#733621');
  for (const side of [-1, 1]) box(pot, 0.19, 0.035, 0.09, side * 0.24, 2.27, -side * 0.19, herb).rotation.y = 0.44;

  for (const [x, z] of [[0.32, 0.18], [-0.19, -0.33], [-0.28, 0.19]] as const) {
    cyl(pot, 0.11, 0.17, 0.09, x, 2.25, z, herb, 8);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    cyl(pot, 0.09, 0.08, 0.11 + i % 3 * 0.019, Math.cos(a) * 0.52, 2.23, Math.sin(a) * 0.52, stew, 7);
  }
  box(pot, 0.084, 0.86, 0.085, 0.46, 2.12, 0.23, herb).rotation.z = -0.62;
  for (const x of [-0.21, -0.12, 0.034]) {
    const h = 0.24 + 0.15 * Math.cos(x * 20);
    box(pot, 0.098, h, 0.064, x, 2.27 - h, 0.671 - x * x, stew);
  }
  return batchSolids(pot, [iron, enamel, lip, stew, herb]);
}

function breadPan() {
  const pan = new THREE.Group();
  pan.name = 'bread-pan';
  pan.visible = false;
  const iron = mat('#2e2933');
  for (const x of [-0.55, 0.55]) for (const z of [-0.46, 0.46]) {
    box(pan, 0.12, 1.67, 0.12, x, 0, z, iron);
  }
  cyl(pan, 0.88, 0.8, 0.16, 0, 1.65, 0, iron);
  box(pan, 0.88, 0.09, 0.16, 1.23, 1.72, 0, iron);
  box(pan, 0.45, 0.13, 0.19, 1.5, 1.7, 0, mat('#71412e'));
  return batchSolids(pan, [iron]);
}

export function fillCookware(set: THREE.Object3D, vessel: 'bread-pan' | 'supper-pot', visible: boolean, id?: Recipe['id']) {
  const pot = set.getObjectByName(vessel);
  if (!pot) return;
  pot.visible = visible;
  if (!visible || !id || pot.getObjectByName('portion-' + id)) return;
  const food = portion(id);
  const pan = vessel === 'bread-pan';
  food.position.y = pan ? 1.82 : 2.26;
  food.scale.set(pan ? 2.54 : 1.92, 1.4, pan ? 2.54 : 1.92);
  pot.add(food);
}

export function campKitchen(fire: THREE.Object3D) {
  const pot = supperPot();
  fire.add(pot, breadPan());
  return steamRibbon(pot, 'supper-steam', 0.24, 2.28, 0);
}

export function brazier() {
  const g = new THREE.Group();
  g.name = 'camp-brazier';
  const iron = mat('#302931'), rim = mat('#995636'), bark = mat('#48221b');
  for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) {
    const leg = box(g, 0.12, 0.44, 0.12, x, 0, z, iron);
    leg.rotation.set(-z * 0.65, 0, x * 0.65);
  }
  cyl(g, 0.78, 0.46, 0.42, 0, 0.24, 0, iron, 10);
  cyl(g, 0.82, 0.82, 0.09, 0, 0.64, 0, rim, 10);
  cyl(g, 0.72, 0.72, 0.04, 0, 0.73, 0, glow('#ed410d'), 10);
  // The same three logs are still burning when the party returns.
  for (const z of [-0.24, 0.24]) box(g, 1.25, 0.19, 0.22, 0, 0.76, z, bark);
  box(g, 0.24, 0.2, 1.3, 0.12, 0.94, 0, bark).rotation.y = 0.4;
  const orange = glow('#ff761a', 1.6), gold = glow('#ffd95a', 2);
  for (const [x, z, h] of [[-0.34, 0, 0.72], [0, -0.14, 1.16], [0.36, 0, 0.58], [0, 0.26, 0.8]] as const) {
    const flame = cyl(g, 0, 0.26, h, x, 0.85, z, z > 0 ? gold : orange, 6);
    flame.rotation.z = -0.18;
    flame.castShadow = false;
    flame.name = 'flame';
  }
  return batchSolids(g, [iron, rim, bark]);
}
