import * as THREE from 'three';
import { footprintOf, type Placed } from '../world/props';
import { ridersHand } from './handwriting';
import { closeup } from './closeup';
import { UNIT } from './ground';
import { littleCrown } from './coronation';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

// Vane's broadside and the traveler's cramped red pencil have to read in the same close-up.
function broadside() {
  const paper = document.createElement('canvas');
  paper.width = 512;
  paper.height = 448;
  const g = paper.getContext('2d')!;
  const fold = g.createLinearGradient(0, 0, 0, 448);
  for (const [at, color] of [[0, '#e4ab62'], [0.48, '#ffebb7'], [0.5, '#dfb880'], [0.51, '#fff1c8'], [1, '#eeb773']] as const) fold.addColorStop(at, color);
  g.fillStyle = fold;
  g.fillRect(0, 0, 512, 448);
  g.strokeStyle = '#915c34';
  g.lineWidth = 5;
  g.strokeRect(15, 15, 482, 418);
  g.fillStyle = '#371e1c';
  g.textAlign = 'center';
  g.font = 'bold 163px Georgia, serif';
  g.fillText('WORK', 256, 187, 440);
  g.strokeStyle = '#ab1821';
  g.lineWidth = 17;
  g.lineCap = g.lineJoin = 'round';
  g.transform(0.92, -0.056, -0.16, 1.08, 94, 263);
  ridersHand(g, 'PLEASE');
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.45 });
}

/** The strip of the Kettle door the passenger remembers from the train. */
export function borrowedPencil() {
  const memory = new THREE.Group();
  memory.name = 'kettle-plea';
  const paper = broadside();
  paper.emissiveIntensity = 0.62;
  const oak = mat('#562817'), rim = mat('#381c1a'), red = mat('#c72426'), gold = mat('#ffc472');
  box(memory, 3.82, 3.11, 0.1, 0, -1.555, -0.2, rim);
  for (let i = -2; i <= 2; i++) box(memory, 0.73, 3.06, 0.14, i * 0.75, -1.53, -0.09, oak);
  const sheet = new THREE.Group();
  sheet.rotation.z = -0.08;
  memory.add(sheet);
  box(sheet, 3.14, 2.75, 0.04, 0, -1.375, 0.08, paper).name = 'hob-notice';
  box(sheet, 0.16, 0.13, 0.06, 0, 1.12, 0.12, rim);
  const pencil = new THREE.Group();
  pencil.name = 'borrowed-pencil';
  cyl(pencil, 0.076, 0.076, 1.26, 0, 0.26, 0, red, 6);
  cyl(pencil, 0.076, 0.022, 0.19, 0, 0.07, 0, gold, 6);
  cyl(pencil, 0.022, 0.003, 0.07, 0, 0, 0, red, 6);
  cyl(pencil, 0.075, 0.075, 0.01, 0, 1.52, 0, gold, 6);
  pencil.rotation.z = -2.59;
  sheet.add(pencil);
  return closeup(memory, true, (t, lift) => {
    memory.rotation.set(0.03, -0.08 + 0.04 * lift, 0.024);
    const away = THREE.MathUtils.smoothstep(t, 0.23, 0.95);
    pencil.position.set(1.04 + 0.13 * away, -0.52 - 0.13 * away, 0.19 + 0.16 * away);
    pencil.rotation.x = -0.64 - 0.22 * away;
  });
}

/** A little of Tollgate beyond the leaded windows, seen through the actual stone arches. */
export function nightGlass(moon: boolean) {
  const sky = document.createElement('canvas');
  sky.width = sky.height = 256;
  const g = sky.getContext('2d')!;
  const dusk = g.createLinearGradient(0, 0, 0, 256);
  dusk.addColorStop(0, '#21325f');
  dusk.addColorStop(0.58, '#729cc5');
  dusk.addColorStop(1, '#bcaaa0');
  g.fillStyle = dusk;
  g.fillRect(0, 0, 256, 256);
  if (moon) {
    g.fillStyle = '#d5eaff';
    g.beginPath();
    g.arc(144, 110, 21, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#283759';
  g.fill(new Path2D('M0 170 L76 101 L140 163 L192 121 L214 137 V97 H232 V151 L256 171 V256 H0Z'));
  g.fillStyle = '#ffc273';
  for (const x of [62, 78, 185]) g.fillRect(x, 151, 11, 19);
  g.lineWidth = 5;
  g.strokeStyle = '#182139';
  for (let x = -192; x < 448; x += 84) {
    g.beginPath();
    g.moveTo(x - 168, 256); g.lineTo(x, 0); g.lineTo(x + 168, 256);
    g.stroke();
  }
  const map = new THREE.CanvasTexture(sky);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map });
}

export function innWindow(glass: THREE.Material) {
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), glass);
  pane.name = 'tollgate-at-night';
  pane.position.set(0, 2.27, 0.14);
  return pane;
}

/** A door between the tavern shelves and the last pair of barrels. */
export function kettleNotice() {
  const door = new THREE.Group();
  door.name = 'kettle-door';
  const oak = mat('#773922'), pine = mat('#91532c'), rim = mat('#402324'), iron = mat('#413842'), gold = mat('#d9a039');
  for (const side of [-1, 1]) {
    const x = side * 1.76;
    box(door, 0.26, 4.1, 0.49, x, 0, 0, rim);
    for (const y of [0, 3.67]) box(door, 0.35, 0.29, 0.57, x, y, 0, oak);
  }
  box(door, 4.16, 0.29, 0.68, 0, 3.95, 0, rim);
  box(door, 4.28, 0.07, 0.7, 0, 4.24, 0, pine);
  box(door, 3.51, 0.09, 0.68, 0, 0, 0.31, oak);
  // The bracket and hood cast shadows. The glass lets the lamplight through.
  const lamp = new THREE.Group();
  lamp.position.set(-2.59, 2.67, 0.68);
  door.add(lamp);
  const light = new THREE.PointLight('#ffae51', 24, 7, 1.7);
  light.name = 'kettle-lamp';
  light.position.set(0, -0.07, 0.16);
  lamp.add(light);
  box(lamp, 0.23, 0.93, 0.22, 0, -0.11, -0.81, rim);
  box(lamp, 0.11, 0.11, 1.04, 0, 0.71, -0.38, iron);
  cyl(lamp, 0.05, 0.05, 0.25, 0, 0.49, 0, gold, 6);
  cyl(lamp, 0.09, 0.5, 0.29, 0, 0.27, 0, rim, 8);
  cyl(lamp, 0.48, 0.45, 0.065, 0, 0.24, 0, gold, 8);
  cyl(lamp, 0.32, 0.25, 0.63, 0, -0.39, 0, glow('#ffb432', 2.8), 8).castShadow = false;
  cyl(lamp, 0.37, 0.26, 0.16, 0, -0.55, 0, rim, 8);
  cyl(lamp, 0.25, 0.07, 0.12, 0, -0.67, 0, gold, 8);
  for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) {
    box(lamp, 0.055, 0.66, 0.055, x, -0.4, z, iron);
  }
  box(door, 3.48, 4.1, 0.21, 0, 0, 0, rim);
  for (let i = -2; i <= 2; i++) box(door, 0.57, 3.74, 0.2, i * 0.6, 0.05, 0.16, i % 2 ? oak : pine);
  for (const y of [0.48, 3.37]) {
    box(door, 2.98, 0.19, 0.11, 0, y, 0.32, iron);
    for (const x of [-1.21, 1.21]) box(door, 0.08, 0.08, 0.06, x, y + 0.055, 0.39, gold);
  }
  box(door, 0.33, 0.46, 0.14, 1.2, 1.36, 0.3, iron);
  cyl(door, 0.13, 0.15, 0.2, 1.2, 1.5, 0.43, gold, 8).rotation.x = Math.PI / 2;
  const page = new THREE.Group();
  page.position.set(0, 2.35, 0.31);
  page.rotation.z = -0.08;
  door.add(page);
  box(page, 2.13, 1.88, 0.04, 0, -0.94, 0, broadside());
  box(page, 0.12, 0.1, 0.07, 0, 0.76, 0.04, iron);
  const ink = mat('#572616');
  cyl(page, 0.06, 0.14, 0.16, 0, -0.74, 0.025, ink).scale.z = 0.1;
  box(page, 0.34, 0.035, 0.04, 0, -0.76, 0.03, ink);
  box(page, 0.05, 0.05, 0.04, 0, -0.81, 0.03, ink);
  return batchSolids(door, [oak, pine, rim, iron, gold, ink]);
}

/** One batch across the room. The bar still has a clear spot for the little crown. */
export function lastOrders(props: Placed[]) {
  const room = new THREE.Group();
  room.name = 'last-orders';
  const brass = mat('#d59b4f', { metalness: 0.24 }), clay = mat('#98442c'), glaze = mat('#336261');
  const ivory = mat('#f4d29b'), wine = mat('#8d233d'), dark = mat('#301f22');
  const flame = glow('#ffb247', 1.8);
  function mug(g: THREE.Group, x: number, z: number, full: boolean | 'kept') {
    const body = full ? glaze : clay;
    cyl(g, 0.2, 0.23, 0.41, x, 0, z, body, 10);
    for (const y of [0.04, 0.39]) cyl(g, 0.216, 0.216, 0.048, x, y, z, brass, 10);
    cyl(g, 0.179, 0.179, 0.02, x, 0.427, z, full === true ? ivory : dark, 10);
    for (const y of [0.08, 0.29]) box(g, 0.17, 0.06, 0.07, x + 0.26, y, z, body);
    box(g, 0.06, 0.2, 0.07, x + 0.33, 0.11, z, body);
  }
  function candle(g: THREE.Group, x: number, z: number) {
    cyl(g, 0.25, 0.19, 0.07, x, 0, z, brass, 10);
    cyl(g, 0.105, 0.13, 0.47, x, 0.07, z, ivory, 8);
    const wick = cyl(g, 0, 0.075, 0.23, x, 0.54, z, flame, 6);
    wick.castShadow = false;
    wick.name = 'flame';
  }
  for (const p of props) {
    if (p.prop !== 'bar' && p.prop !== 'table-bare') continue;
    const [w, h] = footprintOf(p);
    const top = new THREE.Group();
    top.position.set((p.x + w / 2) * UNIT, p.prop === 'bar' ? 1.21 : 1, (p.y + h / 2) * UNIT);
    top.rotation.y = -(p.turn ?? 0) * Math.PI / 2;
    room.add(top);
    if (p.prop === 'bar') {
      // Hob's open tab and the ale he kept overnight.
      box(top, 12, 0.055, 0.07, 0, -0.07, 0.799, brass);
      for (const x of [-4.2, 0, 4.2]) box(top, 0.1, 0.11, 0.4, x, -0.93, 0.8, dark);
      box(top, 11.2, 0.1, 0.11, 0, -0.87, 0.96, brass);
      for (const x of [-4.6, -3.94, -2.97]) mug(top, x, 0.27, false);
      candle(top, -1.78, -0.28);
      const kept = new THREE.Group();
      kept.name = 'first-ale';
      kept.position.set(2.72, 0, 0.34);
      mug(kept, 0, 0, 'kept');
      cyl(kept, 0.18, 0.18, 0.015, 0, 0.448, 0, ivory, 10).name = 'froth';
      batchSolids(kept, [glaze, brass, dark]);
      top.add(kept);
      const book = new THREE.Group();
      book.position.set(4.38, 0, -0.13);
      book.rotation.y = -0.13;
      top.add(book);
      box(book, 1.55, 0.065, 1.04, 0, 0, 0, wine);
      for (const side of [-1, 1]) {
        box(book, 0.67, 0.11, 0.93, side * 0.37, 0.06, 0, ivory);
        for (let i = 0; i < 4; i++) box(book, 0.46 - 0.12 * (i % 2), 0.006, 0.037, side * 0.37, 0.17, -0.29 + i * 0.15, clay);
      }
      box(book, 0.07, 0.018, 0.62, 0.08, 0.174, 0.32, wine);
    } else if (p.y === 5) {
      // Only Maren is drinking. Her shield keeps the seat across from her.
      box(top, 0.96, 0.024, 4.08, 0, 0.002, 0, wine);
      for (const z of [-1.85, 1.85]) box(top, 0.96, 0.01, 0.07, 0, 0.026, z, brass);
      mug(top, 0.61, 0.77, false);
      const second = new THREE.Group();
      mug(second, 0, 0, true);
      batchSolids(second, [glaze, ivory, brass]);
      second.name = 'second-drink';
      second.position.set(-0.69, 0.01, 0.08);
      second.rotation.y = Math.PI;
      second.visible = false;
      top.add(second);
      cyl(top, 0.29, 0.2, 0.48, -0.36, 0.026, -1.22, glaze, 9);
      cyl(top, 0.12, 0.29, 0.21, -0.36, 0.5, -1.22, glaze, 9);
      cyl(top, 0.13, 0.11, 0.21, -0.36, 0.71, -1.22, glaze, 9);
      cyl(top, 0.14, 0.14, 0.05, -0.36, 0.92, -1.22, brass, 9);
      candle(top, 0.62, -1.46);
    } else if (p.x === 9) {
      // The bell interrupted a hand of cards.
      box(top, 1.76, 0.024, 2.6, 0, 0, 0, glaze);
      for (let i = 0; i < 5; i++) {
        const card = new THREE.Group();
        card.position.set(i < 3 ? -0.56 + i * 0.24 : 0.44, 0.026 + i * 0.015, i < 3 ? -0.78 : 0.57 + (i - 3) * 0.2);
        card.rotation.y = i < 3 ? (i - 1) * -0.29 : 1.17 + i * 0.11;
        top.add(card);
        box(card, 0.41, 0.012, 0.59, 0, 0, 0, ivory);
        box(card, 0.14, 0.006, 0.14, 0, 0.012, -0.08, i % 2 ? wine : dark).rotation.y = Math.PI / 4;
      }
      for (let i = 0; i < 7; i++) cyl(top, 0.099, 0.099, 0.045, Math.sin(i * 2) * 0.29, 0.026, Math.cos(i * 2) * 0.18, brass, 8);
      mug(top, -0.47, 1.53, false);
      candle(top, 0.5, -1.63);
    } else {
      // Someone has laid out the north road in counters.
      box(top, 1.58, 0.02, 2.16, 0, 0, 0, ivory);
      for (const z of [-1.08, 1.08]) cyl(top, 0.12, 0.12, 1.6, 0, -0.67, z, ivory, 8).rotation.z = Math.PI / 2;
      for (let i = 0; i < 6; i++) {
        const x = Math.sin(i * 1.26) * 0.33, z = 0.84 - i * 0.34;
        cyl(top, 0.125, 0.125, 0.065, x, 0.023, z, i === 5 ? wine : glaze, 8);
      }
      mug(top, -0.32, 1.55, false);
    }
  }
  return batchSolids(room, [clay, glaze, ivory, wine, dark]);
}

/** The room's namesake, hung on a hook just over the coals. */
function copperKettle() {
  const g = new THREE.Group(), copper = mat('#bb572a', { metalness: 0.32 }), lip = mat('#ff995d'), iron = mat('#352323');
  const wax = mat('#ffdfa1'), wick = glow('#ffbe5b', 1.5);
  box(g, 0.07, 0.4, 0.07, 0, 1.8, -0.56, iron);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.055, 6, 10, Math.PI), iron);
  hoop.position.set(0, 1.35, -0.56);
  g.add(hoop);
  cyl(g, 0.56, 0.38, 0.19, 0, 0.82, -0.56, copper);
  cyl(g, 0.51, 0.56, 0.37, 0, 1.01, -0.56, copper);
  cyl(g, 0.54, 0.53, 0.06, 0, 1.38, -0.56, lip);
  cyl(g, 0.17, 0.52, 0.12, 0, 1.44, -0.56, copper);
  cyl(g, 0.08, 0.09, 0.11, 0, 1.56, -0.56, iron);
  cyl(g, 0.09, 0.18, 0.55, 0.63, 1.05, -0.56, copper).rotation.z = -0.92;
  cyl(g, 0.11, 0.09, 0.14, 0.87, 1.45, -0.56, lip).rotation.z = -0.4;
  for (const side of [-1, 1]) {
    const log = cyl(g, 0.14, 0.14, 1.9, 0, -0.64, -0.69, iron, 7);
    log.rotation.set(0, side * 0.22, Math.PI / 2 + side * 0.08);
    for (const x of [1.28, 1.62]) {
      const height = x === 1.28 ? 0.29 : 0.5;
      cyl(g, 0.1, 0.11, height, side * x, 2.7, -0.5, wax, 8);
      cyl(g, 0.01, 0.058, 0.16, side * x, 2.7 + height, -0.5, wick, 6).name = 'flame';
    }
  }
  return g;
}

export function counter(service = 0) {
  const bar = new THREE.Group(), wood = mat('#4a2c1a'), top = mat('#7b4c2a', { roughness: 0.5 });
  bar.name = service ? 'club-sideboard' : 'kettle-counter';
  box(bar, 11.6, 1.05, 1.2, 0, 0, 0, wood);
  box(bar, 12, 0.16, 1.6, 0, 1.05, 0, top);
  for (let i = -5; i <= 5; i++) box(bar, 0.12, 0.8, 0.08, i * 1.05, 0.12, 0.62, top);
  if (service) {
    const cloth = mat('#942341'), china = mat('#fff2d9'), glass = mat('#206454'), brass = mat('#d7aa59');
    box(bar, 11.6, 0.02, 1.06, 0, 1.21, 0, cloth);
    for (const side of [-1, 1]) {
      for (const x of [2.4, 3.4]) {
        for (let i = 0; i < (x < 3 ? 3 : 5); i++) cyl(bar, 0.41, 0.28, 0.16, side * x, 1.23 + i * 0.13, 0, china, 8);
      }
      for (const x of [4.45, 5]) {
        cyl(bar, 0.16, 0.18, 0.58, side * x, 1.23, 0, glass, 8);
        cyl(bar, 0.075, 0.16, 0.16, side * x, 1.81, 0, glass, 8);
        cyl(bar, 0.075, 0.075, 0.26, side * x, 1.97, 0, brass, 8);
      }
    }
    return batchSolids(bar, [wood, cloth, china, glass, brass]);
  }
  const crown = littleCrown();
  crown.position.set(0.6, 1.21, 0);
  crown.visible = false;
  bar.add(crown);
  return bar;
}

export function hearth(furnace = 0) {
  const g = new THREE.Group(), mortar = mat('#393033'), iron = mat('#322327');
  const brick = mat('#874733'), red = mat('#9e5742'), stone = mat('#76605a'), cap = mat('#ae8670');
  box(g, 2.2, 0.16, 1.55, 0, 0, 0, iron);
  for (const side of [-1, 1]) {
    box(g, 0.86, 2.24, 1.54, side * 1.5, 0, 0, mortar);
    for (let i = 0; i < 5; i++) {
      box(g, 0.94, 0.41, i % 2 ? 1.64 : 1.72, side * 1.5, 0.44 * i, 0, i % 2 ? stone : cap);
    }
    box(g, 1.1, 0.2, 1.86, side * 1.5, 0, 0, stone);
  }
  box(g, 4.2, 0.36, 1.8, 0, 2.2, 0, stone);
  box(g, 4.38, 0.14, 1.98, 0, 2.56, 0, cap);
  box(g, 2.54, 2.43, 1.16, 0, 2.7, 0.14, mortar);
  for (let row = 0; row < 7; row++) {
    const count = row % 2 ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const half = count === 4 && (i === 0 || i === 3);
      const x = (i - (count - 1) / 2) * 0.9 * (half ? 5 / 6 : 1);
      box(g, half ? 0.414 : 0.864, 0.32, 1.22, x, 2.7 + row * 0.35, 0.14, (i + row) % 3 ? brick : red);
    }
  }
  box(g, 2.92, 0.2, 1.5, 0, 5.15, 0.14, stone);
  box(g, 2.38, 0.04, 0.91, 0, 5.35, 0.14, iron);
  if (furnace) {
    const brass = mat('#eab25b'), steel = mat('#514952');
    const plate = sign([{ text: 'Nº ' + furnace, size: 212, color: '#ffe1a4' }], 2.1, 1.14, '#251f28');
    box(g, 2.29, 1.33, 0.15, 0, 3.23, 0.79, brass);
    box(g, 2.1, 1.14, 0.06, 0, 3.33, 0.87, plate).name = 'furnace-' + furnace;
    for (const y of [2.78, 4.84]) box(g, 2.71, 0.18, 1.38, 0, y, 0.14, iron);
    for (const side of [-1, 1]) {
      cyl(g, 0.14, 0.14, 2.42, side * 1.52, 0.13, 0.87, steel, 8);
      for (const y of [0.4, 1.93]) cyl(g, 0.19, 0.19, 0.15, side * 1.52, y, 0.87, brass, 8);
    }
    box(g, 2.21, 1.9, 0.15, 0, 0.16, -0.5, glow('#db3911', 0.9)).castShadow = false;
    for (let i = -1; i <= 1; i++) {
      const flame = cyl(g, 0.04, 0.42, i ? 1.1 : 1.61, i * 0.62, 0.17, 0.11, glow(i ? '#ff841e' : '#ffcb55', 1.6), 6);
      flame.castShadow = false;
      flame.name = 'flame';
    }
    for (let i = -2; i <= 2; i++) box(g, 0.11, 1.05, 0.13, i * 0.43, 0.14, 0.69, iron);
    box(g, 2.25, 0.17, 0.22, 0, 0.85, 0.69, iron);
    return batchSolids(g, [mortar, iron, brick, red, stone, cap, steel, brass]);
  }
  const coal = glow('#fd651c', 1.8), fire = glow('#ffb831', 2.2);
  for (let i = -2; i <= 2; i++) {
    const flame = cyl(g, 0.02, 0.27, 0.55 + Math.cos(i * 1.7) * 0.21, i * 0.37, 0.22, -0.39, i % 2 ? coal : fire, 6);
    flame.castShadow = false;
    flame.name = 'flame';
  }
  g.add(copperKettle());
  return batchSolids(g, [mortar, iron, brick, red, stone, cap]);
}
