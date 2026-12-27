import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** Flat ink stays legible beneath the green light over the altar. */
function paper(draw: (g: CanvasRenderingContext2D) => void, width: number, height: number, panels = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 256;
  draw(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height, panels), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }));
}

/** A torn counterfoil caught inside the back of the chest. */
export function claimSlip() {
  const hole = { x: 160, y: 199 };
  const slip = paper(g => {
    g.fillStyle = '#ff91aa';
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(192, 0);
    for (let x = 192; x >= 0; x -= 12) g.lineTo(x, 241 + Math.sin(x * 0.28) * 13);
    g.fill();
    g.strokeStyle = '#8d2851'; g.lineWidth = 4;
    g.strokeRect(9, 9, 174, 209);
    g.fillStyle = '#622443'; g.textAlign = 'center';
    g.font = 'bold 32px monospace'; g.fillText('8:46', 96, 47);
    g.font = 'bold 21px monospace'; g.fillText('LOST PROPERTY', 96, 77, 156);
    g.strokeStyle = '#351532'; g.lineWidth = 15; g.lineJoin = 'round';
    for (const dx of [0, 5]) {
      g.beginPath(); g.moveTo(33 + dx, 99); g.lineTo(60 + dx, 195); g.lineTo(93, 124);
      g.lineTo(122, 192); g.lineTo(156 - dx, 95); g.stroke();
    }
    g.fillStyle = '#682a3c';
    g.beginPath(); g.arc(hole.x, hole.y, 11, 0, 2 * Math.PI); g.fill();
    g.strokeStyle = '#ffbd59'; g.lineWidth = 5; g.stroke();
  }, 0.55, 0.74);
  slip.name = 'fare-slip';
  const eye = new THREE.Object3D();
  eye.name = 'twine-hole';
  eye.position.set((hole.x / 192 - 0.5) * 0.55, (0.5 - hole.y / 256) * 0.74, 0.008);
  slip.add(eye);
  slip.visible = false;
  slip.position.set(0.37, 1.21, -0.29);
  slip.rotation.set(-0.42, 0.38, -0.16);
  return slip;
}

export function markRegister(sheet: THREE.Mesh, mark: 'first' | 'read') {
  const page = sheet.material;
  if (!(page instanceof THREE.MeshBasicMaterial) || !page.map) return;
  const paper = page.map.image;
  if (!(paper instanceof HTMLCanvasElement)) return;
  registerPage(paper.getContext('2d')!, mark);
  page.map.needsUpdate = true;
}

function registerPage(g: CanvasRenderingContext2D, mark?: 'first' | 'read') {
  g.fillStyle = '#f5dcab'; g.fillRect(0, 0, 192, 256);
  g.fillStyle = '#a73333'; g.fillRect(19, 16, 154, 9);
  g.fillRect(21, 36, 2, 207);
  for (let i = 0; i < 5; i++) {
    const y = 49 + i * 22;
    g.fillStyle = '#c29872'; g.fillRect(14, y + 6, 161, 2);
    g.fillStyle = '#332533'; g.fillRect(10, y - 5, 7, 7);
    g.lineWidth = 5; g.strokeStyle = '#3e2530';
    g.beginPath(); g.moveTo(30, y);
    for (let j = 1; j < 12 + i % 4 * 4; j++) g.lineTo(30 + 6 * j, y - (j % 5 ? 4 : 10) * (1 + Math.sin(i + j * 4)));
    g.stroke();
  }
  g.font = 'italic bold 26px serif';
  for (const [i, name] of ['Tomas', 'Ede', 'Lisbet'].entries()) {
    const y = 170 + i * 32;
    g.fillStyle = '#c29872'; g.fillRect(14, y + 5, 161, 2);
    g.fillStyle = '#372333';
    if (mark !== 'read') g.fillText(name, 27, y, 78);
  }
  if (mark !== 'read') {
    g.fillStyle = '#2b1932';
    for (const [x, y, r] of [[31, 152, 7], [37, 150, 4], [28, 158, 4], [23, 146, 2], [38, 141, 1.5]] as const) {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  }
  if (mark === 'first') {
    g.save();
    g.translate(108, 170); g.rotate(-0.09);
    g.fillStyle = '#881e27'; g.font = 'bold 23px serif'; g.fillText('FIRST', 0, 0, 79);
    g.fillRect(-2, 3, 81, 3);
    g.restore();
  }
}

export const CALLED_STOPS = [[39, 36], [39, 76], [55, 120]] as const;
export const SHADY_GROVE = [124, 210] as const;

/** The same print, pocket-sized. The two creases let it unfold from the hand. */
export function foldedRoute() {
  const sheet = paper(g => {
    routePage(g);
    for (const x of [64, 128]) {
      g.fillStyle = '#553c2128'; g.fillRect(x - 6, 0, 6, 256);
      g.fillStyle = '#fffae6cf'; g.fillRect(x, 0, 3, 256);
    }
  }, 0.96, 1.17, 3);
  sheet.name = 'toll-map';
  const vertices = sheet.geometry.getAttribute('position');
  return { sheet, unfold(amount: number) {
    const angle = 2.68 - 2.44 * amount;
    const x = 0.32 * Math.cos(angle), z = 0.32 * Math.sin(angle);
    for (const row of [0, 4]) {
      vertices.setX(row + 2, -0.16 + x); vertices.setZ(row + 2, z);
      vertices.setX(row + 3, 0.16 + x); vertices.setZ(row + 3, z);
    }
    vertices.needsUpdate = true;
  } };
}

function routePage(g: CanvasRenderingContext2D) {
  g.fillStyle = '#ffebc0'; g.fillRect(0, 0, 192, 256);
  g.lineWidth = 15;
  g.strokeStyle = '#217887'; g.beginPath(); g.moveTo(10, 165); g.lineTo(112, 63); g.lineTo(184, 63); g.stroke();
  g.strokeStyle = '#af0d31'; g.beginPath(); g.moveTo(39, 14); g.lineTo(39, 104);
  g.lineTo(124, 189); g.lineTo(124, 243); g.stroke();
  for (const [x, y] of [...CALLED_STOPS, [92, 157], SHADY_GROVE, [134, 63]] as const) {
    g.fillStyle = '#432533'; g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffe2'; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#3d2833'; g.font = 'bold 14px serif';
  g.fillText('Glenmont', 60, 40);
  g.fillText('Wheaton', 60, 85);
  g.fillText('Forest Glen', 78, 125);
  g.font = 'bold 18px serif';
  g.fillText('Shady Grove', 6, 216, 98);
}

/** Let the courses disappear into darkness below the walking surface. */
export function openGrave() {
  const g = new THREE.Group();
  const dark = mat('#100e17'), top = mat('#857570'), brass = mat('#bd8750');
  const courses = ['#51414a', '#372e39', '#241e2a'].map(color => mat(color));
  box(g, 4.2, 0.1, 4.2, 0, -2, 0, dark);
  for (let i = 0; i < 4; i++) {
    const wall = new THREE.Group();
    wall.rotation.y = i * Math.PI / 2;
    g.add(wall);
    box(wall, 4.18, 1.96, 0.15, 0, -1.94, -2.04, dark);
    for (const [row, stone] of courses.entries()) {
      const count = row % 2 ? 3 : 4;
      for (let j = 0; j < count; j++) {
        const x = 3.9 * ((j + 0.5) / count - 0.5);
        box(wall, 3.9 / count - 0.045, 0.46, 0.19, x, -0.5 * (row + 1), -1.96, stone);
      }
    }
    box(wall, 3.76, 0.14, 0.27, 0, 0, -2, top);
    box(wall, 3.76, 0.055, 0.085, 0, 0.013, -1.84, brass);
    box(wall, 0.43, 0.17, 0.43, -2, 0, -2, top);
    box(wall, 0.18, 0.04, 0.18, -2, 0.17, -2, brass).rotation.y = Math.PI / 4;
  }
  return batchSolids(g, [dark, top, brass, ...courses]);
}

/** A whole carriage pressing against the other side, painted in a single backlit layer. */
function passengers() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 400;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 400);
  sky.addColorStop(0, '#92d4d2'); sky.addColorStop(0.35, '#fff9cc'); sky.addColorStop(1, '#ffae68');
  g.fillStyle = sky; g.fillRect(0, 0, 512, 400);
  g.fillStyle = '#ffffe0'; g.fillRect(0, 9, 512, 16);
  g.fillStyle = '#518480'; g.fillRect(0, 36, 512, 7);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const coat = (x: number, y: number, width: number, color: string) => {
    g.fillStyle = color;
    g.beginPath(); g.ellipse(x, y, width * 0.7, width * 0.8, -0.17, 0, 2 * Math.PI); g.fill();
    g.fillRect(x - width * 0.32, y, width * 0.64, width * 1.5);
    g.beginPath();
    g.moveTo(x - width * 1.28, 400);
    g.lineTo(x - width, y + width * 1.2);
    g.quadraticCurveTo(x, y + width * 0.38, x + width, y + width * 1.2);
    g.lineTo(x + width * 1.28, 400); g.fill();
  };
  for (let i = 0; i < 8; i++) coat(i * 77, 198 + 42 * Math.sin(i * 2.7), 44, i % 2 ? '#a9aaa0' : '#94a7a0');
  for (const x of [68, 187, 306, 425]) {
    g.strokeStyle = '#405863'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(x, 42); g.lineTo(x, 66); g.lineTo(x - 19, 96);
    g.lineTo(x + 19, 96); g.lineTo(x, 66); g.stroke();
  }
  coat(279, 181, 55, '#476577');
  coat(457, 126, 74, '#2a3e52');
  coat(118, 153, 67, '#20364c');
  g.fillRect(55, 125, 130, 9);
  g.fillRect(81, 93, 73, 35);
  g.strokeStyle = '#20364c'; g.lineWidth = 28;
  g.beginPath(); g.moveTo(165, 255); g.lineTo(217, 183); g.lineTo(187, 104); g.stroke();
  g.fillRect(173, 86, 25, 28);
  coat(378, 225, 57, '#1d3648');
  coat(10, 206, 60, '#1c3046');
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const crowd = new THREE.Mesh(new THREE.PlaneGeometry(3.62, 2.91), new THREE.MeshBasicMaterial({ map }));
  crowd.name = 'crypt-passengers';
  crowd.position.set(0, 1.61, -0.14);
  return crowd;
}

/** One bay of the north wall. The station is visible only through the split in the stone. */
export function cryptDoors() {
  const wall = new THREE.Group(), inside = new THREE.Group();
  inside.name = 'crypt-gap';
  inside.visible = false;
  wall.add(inside);
  const stone = mat('#676477'), mortar = mat('#343240'), cap = mat('#48475c');
  const brass = mat('#ac8556', { metalness: 0.35 }), enamel = mat('#401d24');
  const lamp = glow('#ffdda1', 1.25), rail = mat('#988986', { metalness: 0.5 });
  box(inside, 3.92, 4, 0.16, 0, 0, -0.35, enamel);
  inside.add(passengers());
  box(inside, 3.68, 0.11, 0.85, 0, 0, 0.25, rail);
  box(inside, 3.66, 0.05, 0.1, 0, 0.11, 0.6, lamp);
  box(inside, 3.5, 0.7, 0.12, 0, 3.12, -0.12, sign([{ text: 'RD   8:47   GLENMONT', size: 43, color: '#ffb760' }], 3.5, 0.7, '#130e11'));
  for (const side of [-1, 1]) {
    box(inside, 0.09, 3.05, 0.12, side * 1.21, 0.07, 0.08, rail);
    const door = new THREE.Group();
    door.name = side < 0 ? 'crypt-left' : 'crypt-right';
    door.position.set(side, 0, 0.42);
    wall.add(door);
    box(door, 1.98, 4, 0.56, 0, 0, 0, mortar);
    for (let i = 0; i < 6; i++) {
      const split = (i % 2 ? 0.32 : -0.32) * side;
      box(door, 0.96 + split, 0.6, 0.1, (split - 1) / 2, 0.05 + i * 0.64, 0.29, stone);
      box(door, 0.96 - split, 0.6, 0.1, (split + 1) / 2, 0.05 + i * 0.64, 0.29, stone);
    }
    box(door, 1.98, 0.38, 0.92, 0, 3.75, 0, cap);
    box(door, 0.16, 3.78, 0.13, -side * 0.87, 0, 0.37, brass);
    box(door, 1.98, 0.16, 0.15, 0, 2.41, 0.38, enamel);
    cyl(door, 0.24, 0.24, 0.12, -side * 0.54, 2.43, 0.48, brass, 8).rotation.x = Math.PI / 2;
    batchSolids(door, [stone, cap, mortar, enamel]);
  }
  batchSolids(inside);
  return wall;
}

/** Two slabs move with the doorway. Both squares provide the same low cover as the shrines. */
export function registerAltar() {
  const g = new THREE.Group(), stone = mat('#514b55'), trim = mat('#b39d7e'), cloth = mat('#852439');
  const wax = mat('#ffe1a6'), flame = glow('#ffcc72', 1.5), gold = mat('#d79544');
  const binding = mat('#542435'), ink = mat('#211e38');
  for (const side of [-1, 1]) {
    const half = new THREE.Group();
    half.name = side < 0 ? 'altar-left' : 'altar-right';
    const x = 0.94 * side;
    box(half, 1.82, 0.21, 1.48, x, 0, 0, trim);
    box(half, 1.66, 1.02, 1.32, x, 0.21, 0, stone);
    box(half, 1.85, 0.18, 1.59, x, 1.23, 0, trim);
    box(half, 0.64, 0.03, 1.62, x, 1.41, 0, cloth);
    box(half, 0.64, 1, 0.05, x, 0.44, 0.81, cloth);
    box(half, 0.61, 0.07, 0.06, x, 0.5, 0.815, gold);
    box(half, 0.3, 0.3, 0.07, x, 0.81, 0.83, gold).rotation.z = Math.PI / 4;
    for (const [i, height] of [0.54, 0.28, 0.4].entries()) {
      const dx = x + side * (0.36 + (i % 2) * 0.24), z = -0.49 + i * 0.43;
      cyl(half, 0.16, 0.2, 0.05, dx, 1.41, z, wax, 7);
      cyl(half, 0.1, 0.12, height, dx, 1.42, z, wax, 8);
      cyl(half, 0.04, 0.024, height * 0.7, dx + 0.068, 1.41 + height * 0.3, z + 0.08, wax, 5);
      cyl(half, 0.004, 0.066, 0.19, dx, 1.42 + height, z, flame, 7).name = 'flame';
    }
    box(half, 0.96, 0.07, 1.31, 0.5 * side, 1.44, 0.03, binding);
    box(half, 0.88, 0.07, 1.2, 0.48 * side, 1.51, 0.03, trim);
    const sheet = paper(side < 0 ? routePage : registerPage, 0.89, 1.21);
    sheet.name = side < 0 ? 'vell-map' : 'vell-register';
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.set(0.48 * side, 1.585, 0.03);
    half.add(sheet);
    if (side > 0) {
      cyl(half, 0.13, 0.17, 0.19, 1.64, 1.41, 0.52, ink, 8);
      cyl(half, 0.12, 0.12, 0.04, 1.64, 1.6, 0.52, gold, 8);
      cyl(half, 0.01, 0.025, 0.76, 1.48, 1.58, 0.52, ink, 5).rotation.z = 0.43;
      cyl(half, 0, 0.11, 0.48, 1.39, 1.92, 0.52, wax, 5).rotation.z = 0.43;
    }
    g.add(batchSolids(half, [stone, trim, cloth, wax, gold, binding, ink]));
  }
  return g;
}

/** When the wall parts, carriage light and the first gust of air reach the old road. */
export function carriageDraft(gap: THREE.Object3D) {
  const previous = gap.getObjectByName('carriage-draft');
  if (previous) return;
  const draft = new THREE.Group();
  draft.name = 'carriage-draft';
  gap.add(draft);
  const c = document.createElement('canvas');
  c.width = 384; c.height = 512;
  const ink = c.getContext('2d')!;
  const glow = ink.createLinearGradient(0, 0, 0, 512);
  glow.addColorStop(0, '#fff5c3ec');
  glow.addColorStop(0.18, '#c4ffebb0');
  glow.addColorStop(0.55, '#86e2f458');
  glow.addColorStop(1, '#5892d300');
  ink.fillStyle = glow;
  ink.beginPath(); ink.moveTo(107, 0); ink.lineTo(277, 0);
  ink.lineTo(384, 512); ink.lineTo(0, 512); ink.fill();
  // Project the hatted passenger holding the strap, the smaller figure
  // to their right and the doorposts together so overlapping shadows don't stack.
  const shadows = new Path2D();
  for (const side of [-1, 1]) {
    shadows.moveTo(192 + side * 54, 0); shadows.lineTo(192 + side * 60, 0);
    shadows.lineTo(192 + side * 135, 512); shadows.lineTo(192 + side * 119, 512); shadows.closePath();
  }
  shadows.moveTo(124, 0); shadows.lineTo(169, 0); shadows.lineTo(163, 219);
  shadows.quadraticCurveTo(160, 260, 119, 262);
  shadows.quadraticCurveTo(88, 255, 80, 204); shadows.closePath();
  shadows.ellipse(117, 272, 26, 55, 0.14, 0, Math.PI * 2);
  shadows.rect(80, 301, 71, 12); shadows.rect(95, 301, 41, 32);
  shadows.moveTo(142, 194); shadows.lineTo(179, 242); shadows.lineTo(188, 309);
  shadows.lineTo(176, 315); shadows.lineTo(164, 264); shadows.lineTo(139, 240); shadows.closePath();
  shadows.moveTo(218, 0); shadows.lineTo(249, 0); shadows.lineTo(286, 138);
  shadows.quadraticCurveTo(295, 195, 256, 198);
  shadows.quadraticCurveTo(222, 192, 225, 128); shadows.closePath();
  shadows.ellipse(257, 208, 20, 42, -0.12, 0, Math.PI * 2);
  ink.globalCompositeOperation = 'destination-out';
  ink.filter = 'blur(2px)';
  ink.fillStyle = '#000e';
  ink.fill(shadows);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(8, 10).rotateX(-Math.PI / 2).translate(0, 0, 5),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.54, blending: THREE.AdditiveBlending, depthWrite: false }));
  spill.name = 'carriage-light';
  spill.position.set(0, 0.035, 0.61);
  spill.renderOrder = 2;
  draft.add(spill);

  const stock = paper(g => {
    g.fillStyle = '#ffe2b4'; g.fillRect(0, 0, 192, 256);
    g.fillStyle = '#b73035'; g.fillRect(0, 29, 192, 36);
    g.fillStyle = '#46333b'; g.font = 'bold 56px monospace'; g.fillText('8:46', 19, 151);
    for (let x = 9; x < 192; x += 18) g.fillRect(x, 196, 9, 5);
    g.fillRect(19, 213, 154, 20);
  }, 0.31, 0.52);
  const scraps = [[-1.38, 3.4, 0.61], [0.98, 5.6, -0.71], [1.47, 2.54, -0.28], [-1.07, 7.1, 1.1]] as const;
  stock.name = 'fare-stub';
  const tickets = scraps.map(() => stock.clone());
  draft.add(...tickets);
  draft.visible = false;
  return (t: number) => {
    const spread = THREE.MathUtils.smoothstep(t, 0.2, 0.98);
    draft.visible = spread > 0;
    spill.scale.set(spread, 1, 0.45 + 0.55 * spread);
    tickets.forEach((sheet, i) => {
      const [x, z, angle] = scraps[i]!;
      const k = THREE.MathUtils.clamp((t - 0.26 - i * 0.049) / 0.58, 0, 1);
      sheet.visible = k > 0;
      const flutter = Math.sin(k * Math.PI), travel = 1 - (1 - k) ** 2;
      sheet.position.set(x * travel + 0.29 * flutter * Math.cos(k * 7 + i),
        0.047 + (1 - k) * (1.34 + 0.37 * Math.sin(k * 12 + i)), 0.65 + (z - 0.65) * travel);
      sheet.rotation.set(-Math.PI / 2 + flutter * Math.sin(10 * k + i), 0, angle + Math.PI * (1 - k) * (i % 2 ? 1 : -1));
    });
  };
}
