import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { marks } from './height-marks';
import { closeUp, e, frame, reachWith, type Performer } from './performance';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** The loop below the P is how May recognizes her mother's handwriting. */
export function porchlightPacket() {
  const paper = new THREE.Group();
  const note = printedFace('april-flowers', new THREE.PlaneGeometry(2.53, 3.12), 650, 800, g => {
    const oval = (x: number, y: number, w: number, h: number, fill: string, tilt = 0) => {
      g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, w, h, tilt, 0, Math.PI * 2); g.fill();
    };
    g.fillStyle = '#ffe5ae'; g.fillRect(0, 0, 650, 800);
    g.fillStyle = '#ffb527'; g.fillRect(0, 0, 650, 66);
    g.fillStyle = '#af6c30'; g.fillRect(0, 64, 650, 5);
    g.strokeStyle = '#c68449'; g.lineWidth = 4; g.strokeRect(16, 17, 618, 765);
    g.fillStyle = g.strokeStyle = '#174d44';
    g.lineWidth = 10; g.lineCap = 'round';
    g.stroke(new Path2D('M142 115 C127 194 98 285 62 277 C19 267 66 207 141 241 Q196 258 223 235 M85 161 C104 82 249 80 201 156 Q180 189 127 180'));
    g.font = 'italic bold 100px Alegreya, Georgia, serif';
    g.fillText('orchlight', 184, 216, 398);
    // Two tomatoes and the salt shaker on the brick steps.
    g.fillStyle = '#c47148'; g.fillRect(52, 487, 544, 50);
    g.fillStyle = '#f89951'; g.fillRect(52, 481, 544, 12);
    for (const x of [172, 371, 533]) { g.fillStyle = '#ffe5ae'; g.fillRect(x, 493, 7, 44); }
    g.fillStyle = '#7eacb4'; g.fillRect(276, 358, 95, 127);
    g.fillStyle = '#fffbe2'; g.fillRect(286, 389, 75, 85);
    g.fillStyle = '#3b4b59'; g.fillRect(270, 327, 107, 40);
    for (const x of [294, 323, 352]) oval(x, 345, 6, 6, '#ffe5ae');
    for (const [x, y] of [[168, 406], [474, 407]] as const) {
      oval(x, y, 97, 84, '#9f361f');
      oval(x, y - 8, 96, 74, '#da4727');
      oval(x - 41, y - 29, 26, 14, '#ff9e58', -0.56);
      for (const s of [-1, 1]) oval(x + s * 25, y - 79, 40, 13, '#296346', s * 0.37);
    }
    g.font = 'italic 81px Alegreya, Georgia, serif'; g.fillStyle = '#473033';
    g.fillText('April Flowers', 80, 632, 490);
    g.fillStyle = '#efc381'; g.fillRect(18, 668, 614, 111);
    g.fillStyle = '#c68e53'; g.fillRect(18, 666, 614, 5);
  });
  paper.add(note);
  const seed = printedFace('tomato-seed', new THREE.PlaneGeometry(0.28, 0.31), 84, 93, g => {
    g.beginPath(); g.moveTo(37, 6); g.bezierCurveTo(55, 2, 110, 75, 46, 86);
    g.bezierCurveTo(-10, 91, 6, 31, 37, 6);
    g.fillStyle = '#fff1ac'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#904d28'; g.stroke();
    g.strokeStyle = '#d89044'; g.beginPath(); g.arc(41, 54, 15, -1, 2.6); g.stroke();
  });
  seed.material.alphaTest = 0.5;
  const twin = seed.clone();
  seed.position.set(-0.29, -1.25, 0.02); seed.rotation.z = 0.51;
  twin.position.set(0.21, -1.28, 0.02); twin.rotation.z = -1.27;
  paper.add(seed, twin);
  return closeup(paper, true, (_, lift) => {
    paper.rotation.set(0.35 * (1 - lift), 0, -0.055);
    paper.position.y = -0.49 * (1 - lift);
  });
}

export function showBoard(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const leon = cast.get('extra-leon')?.actor;
  if (!leon) return;
  const strip = marks('orchard-strip');
  strip.rotation.y = Math.PI / 4;
  strip.position.set(23.1, 0, 8.25);
  strip.scale.y = 0.58;
  set.add(strip);
  const restore = leon.takeMark(22.4, 8.78, 1.24, { 'head.quaternion': e(-0.12, 0.51) });
  const hand = reachWith(leon, 'l', new THREE.Vector3(-1, -1, -1));
  const point = new THREE.Vector3();
  at.set(22.92, 1.25, 8.41);
  let t = 0;
  return closeUp(cast, [leon], {
    nameSide: 'above', framing: frame(3.69, 3.58),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const line = THREE.MathUtils.smoothstep(t, 0.26, 1.13);
      hand(strip.localToWorld(point.set(-0.26, 1.46 + 1.37 * line, 0.14)));
    },
    dispose() { restore(); strip.removeFromParent(); release(strip); },
  });
}

export function readPeaches(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, you: Actor, set: THREE.Object3D) {
  const dog = cast.get('foe-0')?.actor, friend = cast.get('foe-1')?.actor;
  const head = dog?.root.getObjectByName('animal-head'), original = set.getObjectByName('april-packet');
  if (!dog || !friend || !head || !original) return;
  const short = Math.max(0, 1 - you.look.scale);
  const sit = dog.takeMark(24.87 - 0.47 * short, 6.86 + 1.17 * short, -0.64, {});
  const listen = friend.takeMark(26.94, 7.66, -1.08, {});
  const x = 23.45 + 0.67 * (1 - you.look.scale);
  const read = you.takeMark(x, 8.66, 1.31, {
    'head.quaternion': e(0.12, 0.83), 'spine.quaternion': e(0.2, 0.29),
  });
  // Borrow the print and geometry from the drawer. The library owns both.
  const packet = original.clone();
  packet.name = 'porchlight-in-hand';
  packet.visible = true;
  packet.scale.setScalar(0.68);
  set.add(packet);
  const hold = reachWith(you, 'r', new THREE.Vector3(1, -1, 1));
  const pat = reachWith(you, 'l', new THREE.Vector3(-1, -1, -1));
  const point = new THREE.Vector3();
  let nudge = false, t = 0;
  at.set(24.82, 1.1, 7.67);
  return closeUp(cast, [you, dog, friend], {
    framing: frame(6.4, 4.51),
    page(line) { nudge = line > 1; t = 0; },
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const lift = nudge ? THREE.MathUtils.smoothstep(t, 0, 0.42) : 0;
      head.rotation.x += lift * (0.68 + short * 1.34);
      hold(point.set(x + 0.65, 0.72 * you.look.scale, 9.02));
      you.grip('main')!.getWorldPosition(packet.position);
      packet.rotation.set(-0.22, 0.76 - lift * 0.5, -0.17);
      head.localToWorld(point.set(0, -0.027, 0.53));
      point.y -= 0.93 * (1 - lift);
      pat(point);
    },
    dispose() { packet.removeFromParent(); read(); sit(); listen(); },
  });
}

/** The traveling branch is a shop with a glasshouse on top. The building
 * and its borrowed green planks have separate origins at street level. */
export function seedLibrary() {
  const root = new THREE.Group(), shop = new THREE.Group(), shoes = new THREE.Group();
  shop.name = 'seed-library';
  shoes.name = 'plover-boards';
  const cream = mat('#ffe3af'), copper = mat('#a7462b'), green = mat('#0f5848'), shadow = mat('#232b39');
  const wood = mat('#6c392c'), planks = mat('#e49b50'), ink = mat('#216568'), trim = mat('#358572');
  const glass = mat('#78a5a3', { roughness: 0.28 }), gold = mat('#ffb526'), rose = mat('#dc3c69');
  const sun = glow('#ffc971', 0.88), lime = mat('#a8c54c'), sage = mat('#5f9d48'), ivy = mat('#276b39');
  const paint = [cream, copper, green, shadow, wood, planks, ink, trim, gold, rose, lime, sage, ivy];
  shop.position.y = 1.73;
  root.add(shop, shoes);
  box(shop, 7.41, 4.49, 5.07, 0, 0, 0, green);
  box(shop, 7.74, 0.29, 5.42, 0, 0, 0, wood);
  box(shop, 7.61, 0.11, 5.27, 0, 0.37, 0, planks);
  // A row of seed drawers faces the pavement. The old brass handles double as steps.
  for (const x of [-2.28, 2.28]) {
    box(shop, 2.28, 2.17, 0.17, x, 1.12, 2.57, sun);
    for (let col = -1; col < 2; col++) {
      const dx = x + col * 0.75;
      const drawer = new THREE.Group();
      shop.add(drawer);
      box(drawer, 0.71, 0.51, 0.38, dx, 0.58, 2.64, planks);
      box(drawer, 0.37, 0.16, 0.055, dx, 0.85, 2.86, cream);
      box(drawer, 0.17, 0.087, 0.15, dx, 0.68, 2.92, wood);
      if (x > 0 && col === 1) {
        drawer.name = 'seed-drawer';
        box(drawer, 0.68, 0.13, 1.25, dx, 0.61, 1.91, wood);
        for (const side of [-1, 1]) box(drawer, 0.094, 0.37, 1.25, dx + side * 0.29, 0.63, 1.91, planks);
        for (let i = 0; i < 4; i++) box(drawer, 0.5, 0.54, 0.093, dx, 0.74, 1.47 + i * 0.17, i % 2 ? lime : cream).rotation.z = i % 2 ? 0.12 : -0.12;
        const packet = new THREE.Group();
        packet.name = 'april-packet';
        packet.position.set(dx, 0.84, 2.29);
        packet.rotation.z = -0.19;
        box(packet, 0.66, 1.01, 0.086, 0, 0, 0, cream);
        box(packet, 0.67, 0.15, 0.11, 0, 0.9, 0, gold);
        cyl(packet, 0.232, 0.228, 0.076, 0, 0.53, 0.065, copper, 10).rotation.x = 1.57;
        box(packet, 0.22, 0.098, 0.08, 0, 0.674, 0.077, ivy).rotation.z = 0.28;
        drawer.add(batchSolids(packet, paint));
        batchSolids(drawer, paint);
      }
      box(shop, 0.062, 2.27, 0.15, dx - 0.372, 1.1, 2.67, trim);
    }
    for (const y of [1.11, 2.57, 3.24]) box(shop, 2.43, 0.092, 0.19, x, y, 2.65, cream);
  }
  for (const x of [-3.61, -1.06, 1.06, 3.61]) {
    box(shop, 0.19, 3.58, 0.19, x, 0.45, 2.65, trim);
    box(shop, 0.24, 0.16, 0.24, x, 3.27, 2.65, planks);
  }
  box(shop, 1.76, 3.18, 0.24, 0, 0.26, 2.59, cream);
  box(shop, 1.54, 3, 0.2, 0, 0.27, 2.67, trim);
  box(shop, 1.16, 1.26, 0.1, 0, 1.64, 2.76, sun);
  for (const x of [-0.37, 0.37]) box(shop, 0.57, 0.88, 0.1, x, 0.47, 2.75, green);
  cyl(shop, 0.13, 0.13, 0.23, -0.52, 1.28, 2.88, gold, 9).rotation.x = 1.57;
  for (let i = -5; i <= 5; i++) {
    const cloth = i % 2 ? cream : copper;
    box(shop, 0.675, 0.14, 1.17, i * 0.67, 3.32, 3.04, cloth).rotation.x = 0.36;
    box(shop, 0.675, 0.24, 0.07, i * 0.67, 2.99, 3.59, cloth);
  }
  box(shop, 7.9, 0.28, 5.59, 0, 4.4, 0, copper);
  box(shop, 7.84, 0.088, 5.61, 0, 4.52, 0, gold);
  box(shop, 5.45, 1.12, 0.16, 0, 3.78, 2.81, planks);
  box(shop, 5.28, 0.98, 0.18, 0, 3.85, 2.84, sign([{ text: 'SEED LIBRARY', size: 65 }], 5.28, 0.98, '#0a493c'));
  // A pitched roof with paired bays. One pane is propped open.
  for (const s of [-1, 1]) {
    box(shop, 7.26, 1.32, 0.09, 0, 4.72, 2.24 * s, glass);
    for (let i = -3; i <= 3; i++) {
      const open = i === -1 && s === 1;
      const x = 1.04 * i;
      box(shop, 1, 0.069, 2.63, x, open ? 7.34 : 6.64, s * 1.128, open ? ink : glass).rotation.x = open ? -0.18 : 0.54 * s;
    }
    for (let i = -3.5; i <= 3.5; i++) {
      const x = 1.04 * i;
      box(shop, 0.072, 1.38, 0.14, x, 4.69, s * 2.25, cream);
      box(shop, 0.072, 0.11, 2.74, x, 6.67, s * 1.128, cream).rotation.x = 0.54 * s;
    }
    box(shop, 7.57, 0.112, 0.19, 0, 5.96, s * 2.27, cream);
    box(shop, 0.14, 1.33, 4.55, s * 3.61, 4.68, 0, glass);
    for (let i = -5; i <= 5; i++) box(shop, 0.11, 1.34 - 0.226 * Math.abs(i), 0.42, s * 3.61, 6, i * 0.4, glass);
    for (const z of [-1.55, 0, 1.55]) {
      box(shop, 0.14, 2.5, 1.28, s * 3.71, 1, z, trim);
      box(shop, 0.15, 1.99, 0.98, s * 3.74, 1.28, z, sun);
      box(shop, 0.14, 0.095, 1.2, s * 3.8, 2.54, z, green);
      box(shop, 0.23, 0.23, 1.4, s * 3.79, 1.13, z, wood);
    }
  }
  box(shop, 7.56, 0.15, 0.18, 0, 7.34, 0, planks);
  box(shop, 0.46, 3.14, 0.46, -2.37, 5.1, -1.06, copper);
  box(shop, 0.67, 0.21, 0.67, -2.37, 8.12, -1.06, shadow);
  const leaf = (x: number, y: number, z: number, n: number) => {
    const bud = cyl(shop, 0.084, 0.196, 0.45, x, y, z, [lime, sage, ivy][n % 3]!, 5);
    bud.rotation.z = Math.sin(2.28 * n) * 1.09;
    bud.rotation.x = Math.cos(n) * 0.49;
  };
  for (let i = 0; i < 13; i++) {
    const x = i * 0.52 - 3.14, y = 4.93 + 0.26 * Math.cos(i * 2.4);
    cyl(shop, 0.197, 0.119, 0.34, x, 4.68, 2.5, copper, 7);
    for (let j = 0; j < 3; j++) leaf(x + 0.08 * (j - 1), y + j * 0.04, 2.58, i * 3 + j);
    if (i % 2) cyl(shop, 0.14, 0.13, 0.14, x, y + 0.35, 2.72, i % 3 ? rose : gold, 6).rotation.x = 1.32;
  }
  for (let i = 0; i < 18; i++) leaf(3.84 + 0.19 * Math.sin(i), 4.36 - i * 0.22, 2.21 + 0.28 * Math.sin(i * 0.85), i);
  for (const x of [-3.12, 3.12]) for (const z of [-1.77, 1.77]) {
    const limb = new THREE.Group();
    limb.position.set(x, 0, z);
    limb.rotation.y = x > 0 ? 0.63 : -0.67;
    cyl(limb, 0.33, 0.22, 1.49, 0, 0.44, 0, wood, 6).rotation.x = x > 0 ? 0.39 : -0.39;
    box(limb, 0.8, 0.45, 0.96, 0, 0.205, x > 0 ? -0.24 : 0.22, ink);
    for (let i = -1; i <= 1; i++) {
      box(limb, 0.31, 0.22, 1.72, i * 0.33, 0, 0.26, i ? trim : ink);
      cyl(limb, 0.055, 0.055, 0.039, i * 0.33, 0.22, 0.94, gold, 6);
    }
    shoes.add(limb);
  }
  const line = new THREE.Group();
  line.name = 'home-parade';
  line.visible = false;
  for (let i = 0; i < 12; i++) {
    const plank = new THREE.Group();
    box(plank, 0.37, 0.15, 1.24, 0, 0.21, 0, i % 2 ? trim : ink);
    for (const s of [-1, 1]) {
      box(plank, 0.07, 0.23, 0.097, 0, 0, 0.43 * s, wood);
      cyl(plank, 0.061, 0.061, 0.039, 0, 0.36, 0.43 * s, gold, 6);
    }
    line.add(batchSolids(plank, paint));
  }
  root.add(line);
  batchSolids(shop, paint);
  batchSolids(shoes, paint);
  return root;
}
