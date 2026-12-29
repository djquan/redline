import * as THREE from 'three';
import type { LectureShot } from '../story/director';
import { e, frame, turn, type Performance, type Performer } from './performance';
import { batchSolids, box, cyl, glow, mat } from './solids';

function chalkLettering() {
  const slate = document.createElement('canvas');
  slate.width = 512; slate.height = 384;
  const g = slate.getContext('2d')!;
  g.fillStyle = '#193033'; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#f2eddb';
  g.font = 'italic 76px Georgia, serif';
  ['Shady Grove', 'Rockville', 'Twinbrook'].forEach((name, i) => {
    g.save();
    g.translate(13 + i * 15, 92 + i * 111);
    g.rotate(i === 1 ? 0.017 : -0.023);
    g.fillText(name, 0, 0, 475);
    g.restore();
  });
  for (let i = 0; i < 2200; i++) {
    g.fillStyle = i % 3 ? '#0f292b47' : '#d1e5e218';
    g.fillRect((i * 241) % 512, (i * i * 73 + i) % 383, 3 + i % 5, 1.5);
  }
  const map = new THREE.CanvasTexture(slate);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map });
}

export function blackboard() {
  const wall = new THREE.Group(), oak = mat('#85583c'), chalk = mat('#dddaca'), edge = mat('#d2995a');
  const gap = new THREE.Group();
  gap.name = 'lecture-gap';
  gap.visible = false;
  wall.add(gap);
  box(gap, 3.4, 4.5, 0.07, 0, 0, -0.84, glow('#905bde', 1.6));
  const silhouettes = mat('#25193b');
  for (const [x, height] of [[-1.24, 2.28], [-0.6, 2.55], [0.64, 2.36], [1.27, 2.74]] as const) {
    cyl(gap, 0.34, 0.43, height - 0.81, x, 0, -0.64, silhouettes, 8);
    cyl(gap, 0.16, 0.37, 0.22, x, height - 0.81, -0.64, silhouettes, 8);
    cyl(gap, 0.31, 0.25, 0.53, x, height - 0.59, -0.64, silhouettes, 8);
    cyl(gap, 0.19, 0.32, 0.12, x, height - 0.08, -0.64, silhouettes, 8);
  }
  cyl(gap, 0.44, 0.44, 0.08, -0.6, 2.41, -0.64, silhouettes, 10);
  for (const side of [-1, 1]) {
    box(gap, 0.1, 4.5, 0.12, side * 1.6, 0, -0.22, glow('#dfc4ff', 2));
    const board = new THREE.Group();
    board.name = side < 0 ? 'chalk-left' : 'chalk-right';
    board.position.set(side * 2.1, 0, -0.32);
    wall.add(board);
    box(board, 4.2, 4.34, 0.22, 0, 0.22, 0, oak);
    box(board, 3.97, 4, 0.12, 0, 0.4, 0.13, mat('#183131'));
    box(board, 4.2, 0.12, 0.45, 0, 0.28, 0.2, oak);
    box(board, 4.2, 0.14, 0.37, 0, 4.51, 0, oak);
    box(board, 4.2, 0.045, 0.06, 0, 4.51, 0.19, edge);
    for (const x of [-2, 2]) {
      box(board, 0.18, 4.44, 0.28, x, 0, 0.08, oak);
      for (const y of [0.38, 4.18]) box(board, 0.22, 0.24, 0.09, x, y, 0.21, edge);
    }
    box(board, 0.26, 0.055, 0.055, 0.6, 0.4, 0.32, chalk);
    if (side < 0) {
      box(board, 3.7, 2.78, 0.02, 0, 1.02, 0.21, chalkLettering());
    } else {
      const route = mat('#d16965');
      box(board, 0.11, 3.6, 0.06, 0, 0.6, 0.22, route).rotation.z = -0.7;
      for (let i = -2; i <= 2; i++) {
        cyl(board, 0.14, 0.14, 0.07, i * 0.5, 2.37 + i * 0.59, 0.28, chalk).rotation.x = Math.PI / 2;
      }
    }
    batchSolids(board, [oak, edge, chalk]);
  }
  batchSolids(gap);
  return wall;
}

export function stairRail() {
  const g = new THREE.Group(), oak = mat('#714029'), wood = mat('#ad764d'), gold = mat('#e5b45a'), pile = mat('#395175');
  g.name = 'academy-stairs';
  for (let i = 0; i < 4; i++) {
    const z = i * 0.48 - 0.72, y = 0.25 * (i + 1);
    box(g, 1.93, y, 0.48, 0, 0, z, oak);
    box(g, 1.96, 0.07, 0.53, 0, y - 0.07, z, wood);
    box(g, 1.2, 0.24, 0.52, 0, y - 0.23, z, pile);
    for (const x of [-0.51, 0.51]) box(g, 0.05, 0.03, 0.52, x, y - 0.01, z, gold);
    box(g, 0.12, 1.1, 0.12, -0.87, y, z, oak);
    cyl(g, 0.11, 0.11, 0.12, -0.87, y + 0.83, z, gold, 6);
  }
  box(g, 0.17, 0.14, 2.16, -0.87, 1.65, 0, wood).rotation.x = -0.48;
  for (const z of [-0.89, 0.89]) {
    const y = 1.76 + z * 0.52;
    cyl(g, 0.15, 0.18, y, -0.87, 0, z, oak, 8);
    cyl(g, 0.19, 0.19, 0.09, -0.87, y, z, gold, 8);
    cyl(g, 0.06, 0.18, 0.22, -0.87, y + 0.09, z, wood, 8);
  }
  return batchSolids(g, [wood, oak, gold, pile]);
}

/** The rain moves behind the mullions. All four lights share a single
 * repeating sheet so there is no particle work or canvas painting per frame. */
export function rainWindows() {
  const group = new THREE.Group(), oak = mat('#533332'), edge = mat('#aa7354'), iron = mat('#1c293f');
  const skyline = document.createElement('canvas');
  skyline.width = 128; skyline.height = 256;
  const paint = skyline.getContext('2d')!;
  const clouds = paint.createLinearGradient(0, 0, 0, 256);
  clouds.addColorStop(0, '#26385b');
  clouds.addColorStop(0.67, '#87b3c9');
  clouds.addColorStop(1, '#c7b4ad');
  paint.fillStyle = clouds;
  paint.fillRect(0, 0, 128, 256);
  paint.fillStyle = '#344363';
  paint.fill(new Path2D('M0 172 L46 213 L92 157 H114 V192 L128 172 V256 H0Z'));
  paint.fillStyle = '#f3b978';
  for (const x of [8, 20, 76, 88, 100]) paint.fillRect(x, 211, 6, 14);
  const view = new THREE.CanvasTexture(skyline);
  view.colorSpace = THREE.SRGBColorSpace;
  const glass = new THREE.MeshBasicMaterial({ map: view });
  const sky = document.createElement('canvas');
  sky.width = 128; sky.height = 256;
  const g = sky.getContext('2d')!;
  g.strokeStyle = '#cce8ff';
  for (let i = 0; i < 95; i++) {
    const x = (i * 37) % 128, y = (i * i * 17 + i * 43) % 257;
    g.globalAlpha = 0.18 + 0.09 * (i % 5);
    g.lineWidth = i % 3 ? 1.5 : 2.5;
    for (const top of [y, y - 256]) {
      g.beginPath(); g.moveTo(x, top); g.lineTo(x - 2, top + 4 + i % 14); g.stroke();
    }
  }
  const rain = new THREE.CanvasTexture(sky);
  rain.wrapT = THREE.RepeatWrapping;
  rain.colorSpace = THREE.SRGBColorSpace;
  const shower = new THREE.MeshBasicMaterial({ map: rain, transparent: true, depthWrite: false });
  for (const x of [11.2, 13.77, 28.23, 30.8]) {
    box(group, 2.5, 5.22, 0.48, x, 0.57, -0.02, oak);
    box(group, 2.21, 4.81, 0.07, x, 0.79, 0.25, glass);
    const drops = new THREE.Mesh(new THREE.PlaneGeometry(2.21, 4.81), shower);
    drops.name = 'academy-rain';
    drops.position.set(x, 3.195, 0.3);
    group.add(drops);
    for (const dx of [-0.56, 0, 0.56]) box(group, 0.055, 4.85, 0.09, x + dx, 0.77, 0.37, iron);
    for (const y of [1.52, 2.98, 4.44]) box(group, 2.3, 0.09, 0.14, x, y, 0.39, iron);
    for (const side of [-1, 1]) box(group, 0.12, 1.5, 0.13, x + side * 0.54, 4.24, 0.38, iron).rotation.z = side * Math.PI / 4;
    for (const y of [0.62, 5.62]) box(group, 2.56, 0.19, 0.86, x, y, 0.16, edge);
  }
  return { group: batchSolids(group, [oak, edge, iron]), rain };
}

export function openBook(binding: string, writing: boolean, schedule = false) {
  const book = new THREE.Group();
  const leather = mat(binding), pages = mat('#ffe6af'), ink = mat('#664139'), gilt = mat('#d99745');
  for (const side of [-1, 1]) {
    const half = new THREE.Group();
    half.rotation.z = side * 0.16;
    box(half, 0.49, 0.045, 0.72, side * 0.245, 0, 0, leather);
    box(half, 0.453, 0.07, 0.66, side * 0.226, 0.04, 0, pages);
    if (schedule && side < 0) {
      box(half, 0.077, 0.012, 0.58, -0.21, 0.112, 0, mat('#ce133d'));
      for (let i = -1; i <= 1; i++) cyl(half, 0.052, 0.052, 0.014, -0.21, 0.121, 0.21 * i, pages, 10);
    } else for (let i = 0; i < (side < 0 && writing ? 2 : 5); i++) {
      box(half, i === 4 ? 0.19 : 0.32, 0.009, 0.023, side * 0.22, 0.112, 0.18 - i * 0.09, ink);
    }
    book.add(half);
  }
  box(book, 0.074, 0.02, 0.29, 0.07, 0.12, -0.29, gilt);
  if (writing) {
    const quill = new THREE.Group();
    quill.rotation.set(0.97, -0.14, 0.46);
    quill.position.set(-0.23, 0.13, 0.13);
    cyl(quill, 0.027, 0.015, 0.7, 0, 0, 0, gilt, 5);
    for (const side of [-1, 1]) box(quill, 0.11, 0.43, 0.055, side * 0.046, 0.37, 0, pages).rotation.z = -0.13;
    book.add(quill);
  }
  return batchSolids(book, [leather, pages, ink, gilt]);
}

export function lapBook(pose: 'reader' | 'scribe' | 'bench' | 'timetable', color: string) {
  const group = new THREE.Group();
  group.name = 'bench-seat';
  if (pose !== 'bench') {
    const book = openBook(color, pose === 'scribe', pose === 'timetable');
    book.name = pose === 'scribe' ? 'vell-notes' : pose === 'timetable' ? 'red-line-timetable' : 'library-book';
    book.position.set(0, 0.63, 0.18);
    book.rotation.x = -0.38;
    group.add(book);
  }
  return group;
}

export function lectureDesk() {
  const desk = new THREE.Group();
  desk.name = 'lecture-notes';
  desk.position.set(28, 1.01, 5);
  const notes = openBook('#71243c', true);
  notes.rotation.y = -0.28;
  notes.position.x = -0.86;
  notes.scale.setScalar(1.22);
  desk.add(notes);
  const paper = mat('#e7cfac'), leather = mat('#913736'), green = mat('#225352'), gold = mat('#d3a883');
  for (let i = 0; i < 3; i++) {
    const stack = new THREE.Group();
    stack.position.set(1.16, i * 0.23, -0.24);
    stack.rotation.y = -0.16 + i * 0.19;
    for (const y of [0, 0.19]) box(stack, 0.86, 0.04, 1.15, 0, y, 0, i === 1 ? leather : green);
    box(stack, 0.79, 0.17, 1.09, 0, 0.035, 0, paper);
    box(stack, 0.1, 0.23, 1.15, -0.38, 0, 0, i === 1 ? leather : green);
    box(stack, 0.08, 0.052, 0.24, 0, 0.15, 0.59, gold);
    desk.add(stack);
  }
  cyl(desk, 0.14, 0.21, 0.25, 0.12, 0, 0.47, green, 8);
  cyl(desk, 0.16, 0.16, 0.06, 0.12, 0.25, 0.47, gold, 8);
  return batchSolids(desk, [leather, green, paper, gold]);
}

/** Leave the other readers in their seats while we follow Ilyrene's gaze. */
export function atTheLecture(shot: LectureShot, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>): Performance | undefined {
  const notes = shot === 'vell-writing', alone = shot === 'on-the-stairs', door = shot === 'through-the-slate';
  const elf = cast.get('ilyrene');
  const listener = cast.get(notes ? 'extra-scribe' : door ? 'abernathy' : 'extra-student')?.actor;
  if (!elf || !listener) return;
  const hidden: THREE.Object3D[] = [];
  elf.actor.root.traverseVisible(o => { if (o.userData.gear) hidden.push(o); });
  if (elf.ring.visible) hidden.push(elf.ring);
  const foreground = door && cast.get('extra-lecturer')?.actor.root;
  if (foreground && foreground.visible) hidden.push(foreground);
  for (const o of hidden) o.visible = false;
  const here = listener.root.position;
  const restore = notes ? elf.actor.takeMark(here.x + 2.23, here.z - 1.37, 0.09, {})
    : door ? elf.actor.takeMark(here.x - 1.7, here.z + 1.69, 1.43, {})
    : alone ? undefined : elf.actor.takeMark(33, 24.6, 1.49, {});
  const turnBack = notes ? undefined : listener.takeMark(here.x, here.z, alone ? 0.35 : 0.09, {});
  if (!notes && !door) here.y = 0.75;
  const glance = turn(elf.actor, 'head', notes ? e(0.36, -0.61) : e(-0.06, 0.35),
    notes ? e(0.01, -0.36, -0.09) : e(door ? -0.09 : -0.15, 0.44, -0.06));
  const answer = turn(listener, 'head', e(0.06, -0.29), notes ? e(0.4, 0.07) : e(alone ? -0.08 : 0.02, -0.39, 0.04));
  if (alone) at.copy(here);
  else at.lerpVectors(elf.actor.root.position, here, 0.5);
  at.y = door ? 1.35 : notes ? 1.18 : alone ? 1.77 : 1.56;
  let t = 0;
  return {
    nameSide: 'above',
    framing: alone ? frame(4.4, 4.35) : notes ? frame(5.62, 4.59) : door ? frame(6.09, 4.29) : frame(6.84, 4.13),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const beat = THREE.MathUtils.smoothstep(t, 0.11, 0.92);
      if (!alone) glance(beat);
      answer(beat);
    },
    dispose() {
      restore?.(); turnBack?.();
      for (const o of hidden) o.visible = true;
    },
  };
}
