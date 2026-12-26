import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import type { TimeOfDay } from '../world/scenes';
import { batchSolids, box, cyl, mat } from './solids';
import { tollBell } from './tollgate';

/** A distant painted drop. It stays in the world as the camera pans across the pool. */
function skyline(time: TimeOfDay, direction: THREE.Vector3, background: string) {
  const image = document.createElement('canvas');
  image.width = 2048; image.height = 768;
  const g = image.getContext('2d')!, rng = new SeededRng(847);
  const dusk = time === 'dusk', day = time === 'day';
  const sky = g.createLinearGradient(0, 0, 0, image.height);
  sky.addColorStop(0, background);
  sky.addColorStop(0.26, dusk ? '#595174' : day ? '#88b3d3' : '#141833');
  sky.addColorStop(0.43, dusk ? '#ca7479' : day ? '#aacee1' : '#283658');
  sky.addColorStop(0.56, dusk ? '#ffbc78' : day ? '#ffeac8' : '#755067');
  sky.addColorStop(0.75, background);
  g.fillStyle = sky; g.fillRect(0, 0, image.width, image.height);
  if (dusk) {
    const sun = g.createRadialGradient(966, 380, 11, 966, 380, 177);
    sun.addColorStop(0, '#ffe29a'); sun.addColorStop(0.2, '#ffad6988'); sun.addColorStop(1, '#ffb26c00');
    g.fillStyle = sun; g.fillRect(755, 220, 380, 370);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(966, 380, 14, 0, 7); g.fill();
  }
  if (!day) for (let i = 0; i < 175; i++) {
    g.fillStyle = '#fff6de90'; g.fillRect(2048 * rng.next(), 326 * rng.next(), 1.6, 1.6);
  }
  for (let i = 0; i < 56; i++) {
    const x = rng.next() * image.width, y = 230 + rng.next() * 184, width = 32 + rng.next() * 130;
    g.fillStyle = dusk ? '#ffc89e38' : day ? '#ffffff55' : '#a4badd10';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + width * 0.48, y - 7 * rng.next());
    g.lineTo(x + width, y + 1); g.lineTo(x + width * 0.49, y + 3); g.fill();
  }
  for (let layer = 0; layer < 3; layer++) {
    const wall = (day ? ['#a9b4b3', '#819598', '#537074'] : dusk ? ['#ad6e71', '#745569', '#473e55'] : ['#38334e', '#262840', '#141a2a'])[layer]!;
    for (let x = 0; x < image.width;) {
      const w = 13 + Math.floor(rng.next() * 42), y = 436 + layer * 24 - Math.floor(rng.next() * 36);
      g.fillStyle = wall; g.fillRect(x, y, w, 160);
      if (rng.next() > 0.4) g.fillRect(x + 4, y - 6, w * 0.45, 6);
      if (rng.next() > 0.87) g.fillRect(x + w / 2, y - 18, 2, 18);
      if (!day && layer > 0) {
        g.fillStyle = layer > 1 ? '#f9c68f' : '#efac88a8';
        for (let col = x + 4; col < x + w - 3; col += 6) for (let row = y + 6; row < y + 40; row += 7) {
          if (rng.next() < 0.31) g.fillRect(col, row, 3, 2);
        }
      }
      x += w - 1;
    }
  }
  // A line of trees hides the lower floors without a sharp ledge under the board.
  for (let x = 0; x < image.width; x += 7) {
    g.fillStyle = day ? '#435f5f' : dusk ? '#332c43' : '#0e1423';
    g.beginPath(); g.arc(x, 506 + 11 * rng.next(), 9 + 14 * rng.next(), 0, 7); g.fill();
  }
  const feather = g.createLinearGradient(0, 485, 0, 565);
  feather.addColorStop(0, background + '00'); feather.addColorStop(1, background);
  g.fillStyle = feather; g.fillRect(0, 485, image.width, 283);
  g.globalCompositeOperation = 'destination-in';
  const sides = g.createLinearGradient(0, 0, image.width, 0);
  sides.addColorStop(0, '#0000'); sides.addColorStop(0.22, '#000'); sides.addColorStop(0.78, '#000'); sides.addColorStop(1, '#0000');
  g.fillStyle = sides; g.fillRect(0, 0, image.width, image.height);
  const map = new THREE.CanvasTexture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(160, 60), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  plane.name = 'mall-skyline';
  plane.renderOrder = -10;
  plane.lookAt(direction);
  plane.translateX(11); plane.translateY(8); plane.translateZ(-56);
  return plane;
}

/** A shaft of two shades of marble, observation windows and a metal cap.
 * Only the shaft is mirrored, below the level of the reflecting pool. */
export function monument() {
  const stone = mat('#d9d1c2'), pale = mat('#ece5d7'), rim = mat('#c4b9aa'), cap = mat('#ecbe72');
  const iron = mat('#373543'), granite = mat('#8a8283'), g = new THREE.Group();
  const shaft = new THREE.Group();
  const course = (low: number, high: number, r0: number, r1: number, color: THREE.Material) => {
    cyl(shaft, r1, r0, high - low, 0, low, 0, color, 4).rotation.y = Math.PI / 4;
  };
  course(0.32, 8.4, 2.21, 1.94, stone);
  course(8.4, 24.3, 1.94, 1.4, pale);
  course(24.3, 25.93, 1.405, 1.35, stone);
  course(25.93, 26, 1.38, 1.38, rim);
  course(26, 27.88, 1.35, 0.14, pale);
  course(27.88, 28.15, 0.14, 0.005, cap);
  batchSolids(shaft, [stone, pale, rim, cap]);
  const mirror = shaft.clone();
  mirror.scale.y = -1; mirror.position.y = -0.44;
  mirror.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
  g.add(shaft, mirror);
  const tip = new THREE.Object3D();
  tip.name = 'monument-tip'; tip.position.y = 28.15; g.add(tip);
  box(g, 4.2, 0.18, 4.2, 0, 0, 0, granite);
  box(g, 3.82, 0.21, 3.82, 0, 0.18, 0, stone);
  box(g, 3.38, 0.24, 3.38, 0, 0.39, 0, rim);
  box(g, 1.02, 1.89, 0.16, 0, 0.39, 1.54, rim);
  box(g, 0.74, 1.62, 0.1, 0, 0.39, 1.64, iron);
  for (let i = 0; i < 4; i++) {
    const side = new THREE.Group();
    side.rotation.y = i * Math.PI / 2; g.add(side);
    for (const x of [-0.43, 0.43]) {
      box(side, 0.37, 0.56, 0.1, x, 24.74, 0.96, rim);
      box(side, 0.245, 0.39, 0.11, x, 24.8, 0.99, iron);
    }
  }
  return batchSolids(g, [stone, pale, rim, cap, granite, iron]);
}

/** A ring of small striped flags. All the cloth shares a single geometry and breeze. */
function flags() {
  const poles = new THREE.Group(), post = mat('#d4d2c8'), foot = mat('#918982');
  const points: number[] = [], colors: number[] = [], indices: number[] = [];
  const red = new THREE.Color('#b02c40'), ivory = new THREE.Color('#f2e4ce'), blue = new THREE.Color('#24375c');
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const x = Math.cos(angle) * 3.62, z = Math.sin(angle) * 3.62;
    cyl(poles, 0.05, 0.05, 3.04, x, 0, z, post, 6);
    cyl(poles, 0.16, 0.2, 0.22, x, 0, z, foot, 6);
    for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
      const n = points.length / 3, c = row < 3 && col < 2 ? blue : row % 2 ? ivory : red;
      for (const [cx, cy] of [[col, row], [col + 1, row], [col + 1, row + 1], [col, row + 1]] as const) {
        points.push(x + cx * 0.23, 2.97 - cy * 0.132, z);
        colors.push(c.r, c.g, c.b);
      }
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  }
  const geometry = new THREE.BufferGeometry(), position = new THREE.Float32BufferAttribute(points, 3);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const cloth = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true }));
  cloth.name = 'mall-flags';
  batchSolids(poles, [post, foot]); poles.add(cloth);
  poles.position.set(19, 0, 3);
  function wave(t: number) {
    // The five stripes share the same folds. Calculate each fold once per flag.
    for (let flag = 0; flag < position.count; flag += 100) {
      const z = points[flag * 3 + 2]!;
      let left = z;
      for (let column = 1; column <= 5; column++) {
        const right = z + column * (0.034 * Math.sin(t + z + column * 0.95) - 0.05);
        for (let i = flag + (column - 1) * 4; i < flag + 100; i += 20) {
          position.setZ(i, left); position.setZ(i + 1, right);
          position.setZ(i + 2, right); position.setZ(i + 3, left);
        }
        left = right;
      }
    }
    position.needsUpdate = true;
  }
  wave(0);
  return { poles, wave };
}

/** The same stamped bell as Thornwood, suspended in a single arch with no pull. */
export function ghostTower() {
  const tower = new THREE.Group(), stone = new THREE.Group();
  tower.name = 'ghost-tower';
  tower.add(stone);
  stone.rotation.y = Math.PI / 4;
  const base = mat('#6b639a'), edge = mat('#a7a4e3'), slate = mat('#3a315e');
  box(stone, 4.88, 7.5, 2, 0, 1.4, 1.42, base);
  for (const side of [-1, 1]) {
    box(stone, 0.58, 8.25, 0.5, side * 2.28, 0.65, 2.37, edge);
    box(stone, 0.79, 3.94, 1.48, side * 2.04, 9.44, 1.44, base);
    for (const y of [9.48, 13.15]) box(stone, 1.05, 0.36, 1.7, side * 2.04, y, 1.44, edge);
    box(stone, 0.49, 1.88, 0.18, side * 0.8, 5.63, 2.45, slate);
  }
  for (const y of [8.68, 15.56]) {
    box(stone, 5.66, 0.35, 2.1, 0, y, 1.46, slate);
    box(stone, 5.82, 0.24, 2.4, 0, y + 0.35, 1.46, edge);
  }
  box(stone, 5.17, 0.32, 1.98, 0, 9.16, 1.44, base);
  for (let i = 0; i < 5; i++) {
    box(stone, 0.29, 0.37, 0.26, i - 2, 8.27, 2.48, edge);
    box(stone, 0.82, 0.24, 0.2, i % 2 ? -1.52 : 1.52, 2.2 + i * 1.11, 2.39, edge);
  }
  const arch = new THREE.Shape();
  arch.moveTo(-2.44, 0); arch.lineTo(-1.645, 0);
  arch.absarc(0, 0, 1.645, Math.PI, 0, true);
  arch.lineTo(2.44, 0); arch.lineTo(2.44, 2.08); arch.lineTo(-2.44, 2.08); arch.closePath();
  const span = new THREE.Mesh(new THREE.ExtrudeGeometry(arch, { depth: 1.42, bevelEnabled: false, curveSegments: 10 }), base);
  span.position.set(0, 13.48, 0.75); stone.add(span);
  const archTrim = new THREE.Mesh(new THREE.RingGeometry(1.62, 2.03, 20, 1, 0, Math.PI), edge);
  archTrim.position.set(0, 13.48, 2.21); stone.add(archTrim);
  const roof = cyl(stone, 0.05, 4.23, 3.25, 0, 16.13, 1.44, slate, 4);
  roof.geometry.rotateY(Math.PI / 4).scale(1, 1, 0.46);
  cyl(stone, 0.07, 0.3, 1.1, 0, 19.12, 1.44, edge, 6);
  batchSolids(stone);
  stone.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    part.castShadow = part.receiveShadow = false;
    const m = part.material as THREE.MeshStandardMaterial;
    m.transparent = true; m.opacity = m === edge ? 0.65 : 0.47;
    m.emissive.copy(m.color); m.emissiveIntensity = 0.65;
    m.depthWrite = false;
  });
  // A few pieces of masonry are still finding their places under the bell.
  const dust = new THREE.Group();
  dust.name = 'floating';
  const shard = mat('#b8bafb');
  const rng = new SeededRng(96);
  for (let i = 0; i < 18; i++) {
    const d = 0.08 + rng.next() * 0.23;
    const speck = box(dust, d, d, d, (rng.next() - 0.5) * 6, rng.next() * 2.65, (rng.next() - 0.5) * 2, shard);
    speck.rotation.set(rng.next(), rng.next(), rng.next());
    speck.castShadow = speck.receiveShadow = false;
  }
  batchSolids(dust); dust.position.z = 1.48;
  shard.transparent = true; shard.opacity = 0.56; shard.depthWrite = false;
  stone.add(dust);
  const bell = tollBell();
  bell.position.set(0, 14.85, 1.56);
  bell.scale.setScalar(1.67);
  bell.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    part.castShadow = false;
    const m = part.material as THREE.MeshStandardMaterial;
    m.emissive.copy(m.color); m.emissiveIntensity = 0.49;
  });
  stone.add(bell);
  return tower;
}

export function memorial() {
  const g = new THREE.Group(), cream = mat('#e4ddcd'), steps = mat('#b8ad98'), umber = mat('#69606c');
  for (let i = 0; i < 6; i++) box(g, 26 - i * 0.67, 0.33, 14 - i * 0.46, 0, i * 0.33, 0, steps);
  box(g, 21, 6.4, 7.4, 0, 1.98, -0.5, steps);
  for (let i = 0; i < 9; i++) {
    const x = -10 + i * 2.5;
    cyl(g, 0.53, 0.67, 6.4, x, 1.98, 4.65, cream, 12);
    for (const y of [1.98, 7.97]) box(g, 1.51, 0.41, 1.5, x, y, 4.65, cream);
  }
  for (const x of [-5, 0, 5]) box(g, 3.3, 4.37, 0.34, x, 1.98, 3.13, umber);
  box(g, 23.5, 1.4, 12, 0, 8.38, 0, cream);
  box(g, 24, 0.37, 12.5, 0, 9.68, 0, steps);
  box(g, 20, 1.11, 9, 0, 10.05, 0, cream);
  return batchSolids(g, [cream, steps, umber]);
}

/** Through the gap, the rails converge on the same orange light as the train. */
function beyondDoor() {
  const canvas = document.createElement('canvas');
  canvas.width = 176; canvas.height = 320;
  const g = canvas.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#3d2851'); sky.addColorStop(0.33, '#fb9658');
  sky.addColorStop(0.57, '#fff9b9'); sky.addColorStop(1, '#69384a');
  g.fillStyle = sky; g.fillRect(0, 0, 176, 320);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const r = 69 * Math.pow(0.67, i), x = 88 + r * side;
      g.fillStyle = '#532c43a0'; g.fillRect(x, 182 - 1.78 * r, r * 0.11, r * 2.45);
      g.fillRect(x - r * 0.2, 182 - 1.55 * r, r * 0.54, r * 0.08);
      g.fillStyle = '#fff3ac'; g.fillRect(x - r * 0.12, 182 - 1.47 * r, r * 0.25, r * 0.08);
    }
    g.beginPath(); g.moveTo(88, 183); g.lineTo(88 + 62 * side, 320); g.lineTo(88 + 75 * side, 320);
    g.fillStyle = '#47243f'; g.fill();
  }
  for (let i = 0; i < 10; i++) {
    const y = 125 * Math.pow(0.73, i);
    g.fillRect(88 - y * 0.7, 186 + y, 1.4 * y, y * 0.06);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

/** The front door on the water's edge is a story effect, never a movement obstacle. */
function tollDoor(halo: THREE.Texture) {
  const frame = new THREE.Group(), leaf = new THREE.Group();
  frame.name = 'toll-door'; frame.visible = false;
  frame.position.set(19.9, -0.2, 15.82); frame.rotation.y = Math.PI / 4;
  const wood = mat('#452338'), panel = mat('#713844'), brass = mat('#e5aa52'), black = mat('#231a33');
  const shine = beyondDoor();
  for (const side of [-1, 1]) {
    box(frame, 0.21, 3.84, 0.38, 1.18 * side, 0, 0, wood);
    box(frame, 0.06, 3.84, 0.03, 1.18 * side, 0, 0.203, brass);
    box(frame, 0.33, 0.44, 0.48, 1.18 * side, 0, 0, black);
    box(frame, 0.32, 0.17, 0.48, 1.18 * side, 3.43, 0, brass);
  }
  box(frame, 2.9, 0.28, 0.52, 0, 3.8, 0, wood);
  box(frame, 2.85, 0.06, 0.53, 0, 4.08, 0, brass);
  box(frame, 2.66, 0.13, 0.66, 0, 0.02, 0, black);
  box(frame, 2.16, 3.64, 0.07, 0, 0.15, -0.09, shine);
  const bloom = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, opacity: 0.38, depthWrite: false, map: halo, color: '#ffb45e', blending: THREE.AdditiveBlending }));
  bloom.scale.set(5.6, 7, 1); bloom.position.set(0, 2.04, 0.11); frame.add(bloom);
  leaf.position.set(-1.055, 0.15, 0.19);
  leaf.name = 'toll-door-leaf';
  box(leaf, 2.1, 3.59, 0.14, 1.05, 0, 0, wood);
  for (const side of [-1, 1]) for (const x of [0.55, 1.55]) for (const y of [0.29, 1.99]) {
    box(leaf, 0.76, 1.3, 0.04, x, y, side * 0.08, panel);
    box(leaf, 0.61, 1.13, 0.04, x, y + 0.08, side * 0.1, wood);
  }
  box(leaf, 0.14, 0.39, 0.05, 1.87, 1.54, 0.1, brass);
  cyl(leaf, 0.12, 0.12, 0.2, 1.88, 1.65, 0.24, brass, 10).rotation.x = Math.PI / 2;
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(4, 5), new THREE.MeshBasicMaterial({
    map: halo, color: '#ff9b44', transparent: true, opacity: 0.56, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.217, 1.3);
  spill.renderOrder = 1; frame.add(spill);
  const palette = [wood, panel, brass, black];
  frame.add(batchSolids(leaf, palette));
  batchSolids(frame, palette);
  return {
    frame,
    open(amount: number) {
      frame.visible = amount > 0;
      leaf.rotation.y = -2.52 * amount;
      bloom.material.opacity = 0.38 * amount;
      spill.material.opacity = 0.56 * amount;
    },
  };
}

/** Stray glints across the real reflected shaft. Moving only the UVs keeps the
 * water inexpensive and leaves the ferry's scripted wake easy to pick out. */
function ripples() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 128;
  const g = canvas.getContext('2d')!, rng = new SeededRng(131);
  for (let i = 0; i < 248; i++) {
    const x = rng.next() * 1024, y = rng.next() * 128;
    g.fillStyle = i % 3 ? '#dcd2ff61' : '#ffe0a4ad';
    g.beginPath(); g.ellipse(x, y, 1 + rng.next() * 11, 0.5 + rng.next() * 0.8, -0.72, 0, 7); g.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(74, 5.95), new THREE.MeshBasicMaterial({ transparent: true, map, depthWrite: false, opacity: 0.65 }));
  pool.name = 'mall-ripples';
  pool.rotation.x = -Math.PI / 2; pool.position.set(26, -0.206, 13);
  pool.renderOrder = -1;
  return pool;
}

export function nationalMall(time: TimeOfDay, direction: THREE.Vector3, sky: string, halo: THREE.Texture) {
  const group = new THREE.Group(), banners = flags(), door = tollDoor(halo), pool = ripples();
  group.add(skyline(time, direction, sky), banners.poles, door.frame, pool);
  return {
    group, door,
    tick(t: number, reduced: boolean) {
      if (!reduced) {
        banners.wave(t * 2);
        pool.material.map!.offset.x = (t * 0.003) % 1;
      }
    },
  };
}
