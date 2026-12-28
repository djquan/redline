import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import type { Look } from '../rules/look';
import type { StreetShot } from '../story/director';
import { DOT } from '../story/dot';
import { Actor } from './actor';
import { release } from './assets';
import { yellowStar } from './fox-drawer';
import { batchSolids, box, cyl, glow, mat } from './solids';
import type { Insets } from './stage';
import { crayons } from './wardrobe';

function canvasMap(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  paint(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** The bell tower and the city are now on the same side of the doors. */
function skyline() {
  const g = new THREE.Group(), rng = new SeededRng(41847);
  const roofs = [mat('#1f2646'), mat('#563c54'), mat('#2f364f')], line = mat('#192341');
  const windows = new THREE.MeshBasicMaterial({ color: '#ffd39e', toneMapped: false });
  const stone = mat('#764c53');
  for (let i = -11; i <= 11; i++) {
    const x = i * 2.53, z = -17 - rng.next() * 3, h = 4.2 + rng.next() * 3.2;
    box(g, 2.55, h, 2, x, -2, z, roofs[Math.abs(i) % 3]!);
    box(g, 2.65, 0.12, 2.12, x, h - 2, z, line);
    if (i % 2) box(g, 0.43, 0.87, 0.57, x + 0.51, h - 2, z, line);
    for (let k = 0; k < 4; k++) {
      const wx = x + (k - 1.5) * 0.561;
      for (let j = 0; j < 3; j++) if (rng.next() < 0.48) box(g, 0.228, 0.34, 0.041, wx, h - 2.78 - j * 0.83, z + 1, windows);
    }
  }
  const tower = new THREE.Group();
  tower.position.set(-3.85, 0, -12);
  g.add(tower);
  box(tower, 1.88, 6.43, 1.92, 0, 0, 0, stone);
  for (const y of [4.4, 6.36, 7.85]) box(tower, 2.12, 0.18, 2.13, 0, y, 0, line);
  box(tower, 1.78, 1.5, 1.8, 0, 6.46, 0, windows);
  for (const x of [-0.84, -0.29, 0.29, 0.84]) box(tower, 0.28, 1.6, 2, x, 6.39, 0, stone);
  cyl(tower, 0.025, 1.7, 2.95, 0, 7.99, 0, line, 4).rotation.y = Math.PI / 4;
  cyl(tower, 0.05, 0.045, 1, 0, 10.41, 0, line, 6);
  cyl(tower, 0.69, 0.69, 0.1, 0, 5.39, 0.99, line, 16).rotation.x = Math.PI / 2;
  cyl(tower, 0.57, 0.57, 0.12, 0, 5.38, 1.029, windows, 16).rotation.x = Math.PI / 2;
  for (const [a, len] of [[4.92, 0.47], [4.6, 0.3]] as const) {
    box(tower, 0.073, len, 0.05, Math.sin(a) * len / 2, 5.44 + (Math.cos(a) - 1) * len / 2, 1.11, line).rotation.z = -a;
  }
  return batchSolids(g, [...roofs, line, stone]);
}

function glowMap() {
  return canvasMap(128, 128, g => {
    const halo = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    halo.addColorStop(0, '#ffff'); halo.addColorStop(0.2, '#fff8'); halo.addColorStop(1, '#fff0');
    g.fillStyle = halo; g.fillRect(0, 0, 128, 128);
  });
}

function paving(soft: THREE.Texture) {
  const g = new THREE.Group(), rng = new SeededRng(903);
  const slate = ['#4b526a', '#50546c', '#474a62', '#555572'].map(c => mat(c, { roughness: 0.32 }));
  const bronze = mat('#955d33'), iron = mat('#242132'), gold = mat('#d09554'), wall = mat('#584c5c');
  const lamp = glow('#ffc063', 2.4);
  box(g, 58, 0.22, 23, 0, -0.27, 8, iron);
  for (let i = -6; i <= 6; i++) for (let j = -1; j < 5; j++) {
    box(g, 2.14, 0.08, 1.335, i * 2.16 + (j % 2) * 0.67, -0.08, (j + 0.5) * 1.35, slate[Math.floor(4 * rng.next())]!);
  }
  // A granite flight, pale leading edges, and the two parallel rails.
  for (let i = 0; i < 7; i++) {
    const z = -1.35 - (i + 0.5) * 0.84;
    box(g, 28, 0.314, 0.85, 0, 0.31 * i, z, slate[i % 3]!);
    box(g, 15.6, 0.047, 0.068, 0, 0.308 * i + 0.253, z + 0.41, gold);
  }
  box(g, 32, 1, 7, 0, 1.17, -10.72, wall);
  for (const d of [-1, 1]) {
    const x = d * 3.49;
    for (let j = 0; j < 4; j++) {
      cyl(g, 0.064, 0.074, 1.14, x, j * 0.62, -1.14 - j * 1.68, iron, 8);
      cyl(g, 0.105, 0.105, 0.09, x, j * 0.62 + 0.953, -1.14 - j * 1.68, gold, 8);
    }
    box(g, 0.15, 0.149, 6.16, x, 2.03, -3.75, bronze).rotation.x = 0.353;
    box(g, 1.06, 2.27, 8.5, d * 5.19, 0, -4.15, wall);
    box(g, 1.24, 0.16, 8.6, d * 5.19, 2.27, -4.15, slate[2]!);
    box(g, 1.18, 0.28, 8.65, d * 5.19, 0, -4.15, iron);
    box(g, 1.18, 0.07, 8.65, d * 5.19, 2.12, -4.15, bronze);
    box(g, 0.72, 1.21, 0.14, d * 5.19, 0.6, 0.11, iron);
    box(g, 0.59, 1.1, 0.15, d * 5.19, 0.655, 0.12, bronze);
    box(g, 0.54, 1.04, 0.15, d * 5.19, 0.685, 0.13, iron);
    for (const k of [-1, 0, 1]) {
      box(g, 0.058, 0.51, 0.039, d * 5.19 + k * 0.133, 0.952, 0.21, gold).rotation.z = k * -0.32;
    }
    for (const [lx, lz, base] of [[3.76, 0.32, 0], [5.19, -5.86, 2.43], [9.3, -6.32, 2.17]] as const) {
      cyl(g, 0.207, 0.28, 0.68, d * lx, base, lz, iron, 8);
      cyl(g, 0.064, 0.108, 2.84, d * lx, base + 0.52, lz, iron, 8);
      cyl(g, 0.34, 0.15, 0.24, d * lx, base + 3.25, lz, bronze, 8);
      cyl(g, 0.301, 0.223, 0.68, d * lx, base + 3.47, lz, lamp, 6);
      cyl(g, 0.074, 0.432, 0.32, d * lx, base + 4.15, lz, iron, 6);
      cyl(g, 0.063, 0.08, 0.172, d * lx, base + 4.44, lz, gold, 6);
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3;
        box(g, 0.048, 0.703, 0.044, d * lx + Math.sin(a) * 0.283, base + 3.456, lz + Math.cos(a) * 0.283, iron);
      }
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffa44a', blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.setScalar(2.82);
      halo.position.set(d * lx, base + 3.84, lz + 0.33);
      g.add(halo);
    }
  }
  return batchSolids(g, [bronze, iron, gold, wall]);
}

/** One plane of broken, elongated highlights on the wet flagstones. */
function reflections() {
  const texture = canvasMap(1024, 512, ink => {
    const rng = new SeededRng(714);
    for (const x of [262, 762, 510]) {
      for (let j = 0; j < 305; j++) {
        const y = 40 + rng.next() * 443;
        const dx = (rng.next() - 0.5) * (25 + y * 0.31);
        ink.fillStyle = x === 510 ? '#bbd8ff' : '#ffb86f';
        ink.globalAlpha = rng.next() * (1 - Math.abs(dx) / 130) * (x === 510 ? 0.48 : 0.89);
        ink.fillRect(x + dx - 7, y, 2 + rng.next() * 27, 0.38 + rng.next() * 1.64);
      }
    }
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 7.85), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.009, 2.63);
  return pool;
}

function shower() {
  const group = new THREE.Group(), rng = new SeededRng(847);
  group.name = 'station-rain';
  const drops = Array.from({ length: 480 }, () => ({
    x: rng.next() * 20 - 10, z: rng.next() * 10 - 7, phase: rng.next(), speed: 0.8 + rng.next() * 0.27, length: 0.14 + rng.next() * 0.25,
  }));
  const lines = new THREE.BufferGeometry();
  const points = new THREE.BufferAttribute(new Float32Array(drops.length * 6), 3).setUsage(THREE.DynamicDrawUsage);
  lines.setAttribute('position', points);
  const rain = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: '#c9ddff', opacity: 0.44, transparent: true, depthWrite: false }));
  rain.frustumCulled = false;
  group.add(rain);
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.88, 1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    color: '#b1d8ff', transparent: true, depthWrite: false, opacity: 0.31,
  }), 46);
  rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rings.frustumCulled = false;
  group.add(rings);
  const matrix = new THREE.Matrix4();
  function tick(time: number) {
    let i = 0;
    for (const d of drops) {
      const age = (d.phase + d.speed * time) % 1;
      const y = 9 - 9 * age, x = d.x - age * 0.91;
      points.setXYZ(i++, x, y, d.z);
      points.setXYZ(i++, x + d.length * 0.1, y + d.length, d.z);
    }
    points.needsUpdate = true;
    for (let j = 0; j < rings.count; j++) {
      const d = drops[j]!, age = (time * 1.33 + d.phase) % 1;
      const scale = 0.235 * age;
      matrix.makeScale(scale, 1, scale).setPosition(d.x * 0.52, 0.018, (d.z + 7) * 0.57 - 1.27);
      rings.setMatrixAt(j, matrix);
    }
    rings.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return { group, tick };
}

/** Backlit passengers behind the glass. The hands on the near pane stay sharp
 * while the crowd two rows behind them falls off into the light. */
function pane(seed: number) {
  const map = canvasMap(640, 416, g => {
    const rng = new SeededRng(seed);
    const light = g.createLinearGradient(0, 0, 0, 416);
    light.addColorStop(0, '#f9e5ab'); light.addColorStop(0.53, '#eeab74'); light.addColorStop(1, '#6c4750');
    g.fillStyle = light; g.fillRect(0, 0, 640, 416);
    for (const row of [0, 1]) {
      g.fillStyle = row ? '#4a3646' : '#ab695c';
      for (let x = row * 55; x < 704; x += 156) {
        const y = 135 + row * 49 + rng.next() * 120;
        g.beginPath(); g.ellipse(x, y, 65, 73, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(x, y + 162, 96, 103, 0, 0, Math.PI * 2); g.fill();
      }
    }
    g.strokeStyle = g.fillStyle = '#241f34';
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(93 + 154 * i, 102 + 100 * rng.next());
      g.scale(i % 2 ? -1 : 1, 1); g.rotate(-0.38 + 0.57 * rng.next());
      const size = 0.73 + rng.next() * 0.49;
      g.scale(size, size);
      g.beginPath(); g.ellipse(0, 0, 33, 41, 0, 0, 2 * Math.PI); g.fill();
      g.lineWidth = 14;
      for (const [x, y, a, b] of [[-24,-14,-38,-54],[-9,-21,-13,-72],[6,-22,9,-79],[22,-16,32,-64],[21,11,53,-13]] as const) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke();
      }
      g.lineWidth = 42;
      g.beginPath(); g.moveTo(-3, 24); g.lineTo(-68, 244); g.stroke();
      g.restore();
    }
    g.fillStyle = '#ffefc417';
    for (const x of [75, 114, 445]) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 25, 0); g.lineTo(x - 102, 416); g.lineTo(x - 127, 416); g.fill();
    }
    g.fillStyle = '#d6f2ff66';
    for (let j = 0; j < 170; j++) {
      const x = rng.next() * 640, y = rng.next() * 416;
      g.fillRect(x, y, 2, 1 + rng.next() ** 5 * 27);
    }
  });
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

function passingCar() {
  const car = new THREE.Group();
  const steel = mat('#817b80'), dark = mat('#1f192a'), red = mat('#982237'), edge = mat('#e7ad71');
  box(car, 34, 4.8, 3, -13.6, 0.08, 0, steel);
  for (const y of [0.07, 4.58]) box(car, 34.16, 0.32, 3.1, -13.6, y, 0, dark);
  box(car, 34.04, 0.62, 3.05, -13.6, 0.7, 0, red);
  for (const y of [0.66, 1.31, 4.28, 4.42]) box(car, 34.06, 0.047, 3.09, -13.6, y, 0, edge);
  const panes = [pane(903), pane(71), pane(481)];
  for (let j = 0; j < 9; j++) {
    const x = 0.73 - 3.58 * j;
    box(car, 3.32, 2.43, 0.15, x, 1.62, 1.5, dark);
    box(car, 3.08, 2.13, 0.06, x, 1.77, 1.57, panes[j % 3]!);
    box(car, 3.45, 0.056, 0.23, x, 1.56, 1.52, edge);
  }
  const lamp = new THREE.MeshBasicMaterial({ color: '#ff3620', toneMapped: false });
  // Gangway, rubber bellows and the two narrow panes in the rear door.
  box(car, 0.19, 3.99, 2.06, 3.48, 0.51, 0, dark);
  for (const d of [-1, 1]) {
    box(car, 0.18, 3.82, 0.91, 3.56, 0.56, 0.486 * d, steel);
    box(car, 0.19, 1.8, 0.61, 3.6, 2.24, 0.486 * d, dark);
    box(car, 0.2, 1.68, 0.5, 3.63, 2.3, 0.486 * d, panes[0]!);
    box(car, 0.21, 0.22, 0.18, 3.63, 1.92, 0.17 * d, edge);
    box(car, 0.18, 3.82, 0.096, 3.57, 0.56, 1.12 * d, edge);
  }
  for (const y of [1.85, 3.52]) {
    cyl(car, 0.25, 0.25, 0.12, 2.91, y, 1.52, dark).rotation.x = Math.PI / 2;
    cyl(car, 0.18, 0.18, 0.13, 2.91, y, 1.56, lamp).rotation.x = Math.PI / 2;
  }
  return batchSolids(car, [steel, dark, red, edge]);
}

function commuter(body: Look['body'], skin: string, hair: string, cloth: string, scale: number, ...features: Look['features']): Look {
  return { body, skin, hair, cloth, accent: '#e5b573', scale, headgear: false, cape: false, features };
}

/** This set only lives for the pages between the doors opening and the
 * epilogue. No collision squares, new map or changes to the party's poses. */
export async function stationSteps(lead: Look, atDoor: THREE.Group | undefined, onDispose: () => void) {
  const cast: [look: Look, x: number, y: number, z: number, faceX: number][] = [
    [DOT.look, 0, 0, 0.81, -1.3],
    [commuter('Knight', '#643524', '#201b24', '#406e79', 1.05, 'station-coat'), -1.78, 0, -0.38, 2],
    [commuter('Mage', '#f3b17b', '#8b4936', '#6f4365', 0.91, 'glasses', 'red-scarf'), 1.83, 0, -0.23, -3.8],
    [commuter('Barbarian', '#e7c292', '#cdc5b4', '#305482', 0.9, 'beard'), 1.86, 1.55, -5.13, 5],
    [commuter('Rogue', '#bf784d', '#553325', '#9a382f', 1.05, 'satchel'), -2.17, 1.55, -5.13, -6],
    [commuter('Mage', '#9f643f', '#261924', '#336c67', 0.92, 'cap'), 0.42, 0.62, -2.61, 2.1],
    [lead, 0, 0, 0.65, -1.5],
  ];
  const actors = await Promise.all(cast.map(([look]) => Actor.create(look)));
  const scene = new THREE.Scene(), city = skyline(), soft = glowMap(), ground = paving(soft), rain = shower(), car = passingCar();
  const platform = new THREE.Group();
  // A second set of wet prints heads back up the steps after the crowd leaves.
  const prints = new THREE.Group(), damp = mat('#373850', { roughness: 0.29 });
  for (let i = 0; i < 7; i++) for (const d of [-1, 1]) {
    const x = d * (1.76 - i * 0.13) + (i % 2 ? 0.18 : -0.18);
    const z = -1.77 - i * 0.84;
    cyl(prints, 0.14, 0.14, 0.006, x, 0.31 * (i + 1) + 0.008, z - 0.08, damp, 8).scale.z = 1.39;
    box(prints, 0.197, 0.006, 0.134, x, 0.31 * (i + 1) + 0.008, z + 0.184, damp);
  }
  scene.add(batchSolids(prints));
  const rail = mat('#34283e');
  box(platform, 78, 2, 5, 0, -2, 0, rail);
  box(platform, 78, 0.196, 5.1, 0, -0.32, 0, mat('#956966'));
  scene.add(platform);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.08, 420);
  const fog = scene.fog = new THREE.Fog('#625679', 10, 39);
  scene.background = fog.color;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(650, 66), new THREE.MeshBasicMaterial({
    map: canvasMap(4, 512, g => {
      const tint = g.createLinearGradient(0, 80, 0, 276);
      tint.addColorStop(0, '#3d5691'); tint.addColorStop(0.62, '#ffb5b5'); tint.addColorStop(0.84, '#ffe4ac'); tint.addColorStop(1, '#ae6477');
      g.fillStyle = tint; g.fillRect(0, 0, 4, 512);
    }), toneMapped: false, fog: false,
  }));
  sky.position.set(0, 0, -25);
  const fill = new THREE.HemisphereLight('#b9d8ff', '#ad7689', 1.9);
  const key = new THREE.DirectionalLight('#ffe5b8', 2.3);
  key.position.set(-6, 7, 3);
  scene.add(city, ground, sky, rain.group, car, fill, key, reflections());
  for (const x of [-3.76, 3.76]) {
    const lamp = new THREE.PointLight('#ff9e4f', 26, 8);
    lamp.position.set(x, 3.46, 0.73);
    scene.add(lamp);
  }
  const shadow = new THREE.MeshBasicMaterial({ color: '#130e20', transparent: true, opacity: 1, depthWrite: false, map: soft });
  const plane = new THREE.PlaneGeometry(2.55, 1.31).rotateX(-Math.PI / 2);
  const hero = actors.at(-1)!, child = actors[0]!;
  actors.forEach((actor, index) => {
    const [, x, y, z, turn] = cast[index]!;
    actor.root.position.set(x, y + 0.006, z);
    actor.face(turn, z + 4, true);
    if (index === 0) actor.root.getObjectByName('chest')?.add(crayons());
    if (actor === hero) actor.gesture('pulse');
    else actor.feelRain(Math.sin(index * 4.81) * 0.61);
    actor.tick(index * 0.34, true);
    const shade = new THREE.Mesh(plane, shadow);
    shade.position.y = 0.008;
    actor.root.add(shade);
    scene.add(actor.root);
  });
  const landing = child.root.position.clone();
  let star: ReturnType<typeof yellowStar> | undefined;
  const wrist = child.root.getObjectByName('handl')!;
  const above = new THREE.Vector3(0.11, child.height + 0.92, 0.09);
  function signal(rise: number) {
    if (!star?.visible) return;
    child.root.worldToLocal(wrist.getWorldPosition(star.position));
    star.position.lerp(above, rise);
    star.scale.setScalar(1 + 1.92 * rise);
    star.rotation.set(-0.54, Math.PI / 4, 0.48 - 0.65 * rise, 'YXZ');
  }
  const focus = new THREE.Vector3();
  let time = 0, shot: StreetShot | null = null, disposed = false;
  return {
    get shot() { return shot; },
    show(next: StreetShot | null) {
      if (disposed) return;
      shot = next;
      time = 0;
      const dawn = shot === 'clearing' || shot === 'pulse';
      for (const actor of actors) actor.root.visible = actor === hero ? dawn : shot === 'first-rain';
      if (shot === 'star-glove' && !star) {
        star = yellowStar();
        child.root.add(star);
      }
      if (star) star.visible = shot === 'star-glove';
      if ((shot === 'glove' || shot === 'star-glove') && atDoor) {
        atDoor.add(child.root);
        child.root.visible = true;
        child.root.position.set(0.86, 0.013, -0.44);
        child.face(0, -0.76, true);
        child.gesture('reach');
        child.tick(0, true);
      } else if (child.root.parent !== scene) {
        scene.add(child.root);
        child.root.position.copy(landing);
        child.face(cast[0]![4], landing.z + 4, true);
        child.feelRain();
        child.tick(0, true);
      }
      rain.group.visible = !dawn;
      car.visible = shot === 'last-car';
      ground.visible = !car.visible;
      platform.visible = car.visible;
      prints.visible = dawn;
      fog.color.set(dawn ? '#ffc7a9' : '#625679');
      sky.material.color.set(dawn ? '#ffffff' : '#687fd3');
      fill.color.set(dawn ? '#ffdadd' : '#98b5f4');
      key.position.set(-6, 7, dawn ? -4 : 3);
    },
    draw(renderer: THREE.WebGLRenderer, w: number, h: number, i: Insets, dt: number, still: boolean) {
      if (!shot || disposed || !w || !h) return false;
      if (shot === 'glove' || shot === 'star-glove') {
        if (!still) { child.tick(dt); time += dt; }
        signal(still ? 1 : THREE.MathUtils.smoothstep(time, 0.15, 0.93));
        return false;
      }
      if (!still) time += dt;
      const progress = still ? 1 : 1 - Math.exp(-time * 0.62);
      const pulse = shot === 'pulse';
      if (car.visible) {
        car.position.x = 1.6 - 3.36 * progress;
        camera.position.set(3.95, 2.22, 8.66);
        focus.set(0, 2.57, 1.6);
      } else if (pulse) {
        camera.position.set(-1.95, 1.9, 4.6 - 0.29 * progress);
        focus.set(0, hero.height * 0.56, 0.65);
      } else {
        camera.position.set(1.08 - progress * 0.54, 2.78, 9.63 - progress * 0.51);
        focus.set(0, 1.84, 0);
      }
      const width = pulse ? hero.height * 1.33 : car.visible ? 5.7 : 8.4;
      const height = pulse ? hero.height * 1.16 : car.visible ? 3.91 : 5.38;
      const unit = Math.max(1, Math.min((w - i.left - i.right) / width, (h - i.top - i.bottom) / height));
      camera.fov = 2 * Math.atan(h / (2 * unit * camera.position.distanceTo(focus))) * 180 / Math.PI;
      camera.setViewOffset(w, h, (i.right - i.left) / 2, (i.bottom - i.top) / 2, w, h);
      camera.lookAt(focus);
      if (!still) {
        if (rain.group.visible) rain.tick(time);
        for (const actor of actors) if (actor.root.visible) actor.tick(dt);
      }
      renderer.render(scene, camera);
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const actor of actors) actor.dispose();
      release(scene);
      onDispose();
    },
  };
}
