import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import { MOORING, RETURN_LIGHTS } from '../world/ferry';
import { returnLamp } from './ferry';
import { mayBell } from './mementos';
import { batchSolids, box, cyl, mat, sign } from './solids';

function oval(g: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), m);
  o.castShadow = o.receiveShadow = true;
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  g.add(o);
  return o;
}

/** A terrapin with the old landing still lashed to her back. Only her neck and
 * flippers move, so even a moving ferry has a steady grid to fight on. */
function terrapin() {
  const shell = new THREE.Group(), neck = new THREE.Group(), eyes = new THREE.Group();
  neck.name = 'saucer-head';
  eyes.name = 'saucer-eyes';
  const skin = mat('#4aa790'), chin = mat('#ffda88'), stripe = mat('#fe9c43'), dark = mat('#173442');
  const horn = mat('#235655'), green = mat('#347872'), rim = mat('#82bd8b'), pupil = mat('#101522'), glint = mat('#fff8dd');
  const palette = [skin, chin, stripe, dark, horn, green, rim, pupil, glint];
  shell.position.set(17, -1.94, 10);
  oval(shell, dark, 0, -0.15, 0, 18.44, 1.65, 12.6);
  oval(shell, chin, -16.9, -0.32, 0, 4.93, 0.86, 1.1);
  oval(shell, skin, -17.15, 0.05, 0, 4.92, 0.69, 1.18);
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18, x = 18 * Math.cos(a), z = 12 * Math.sin(a);
    const plate = new THREE.Group();
    plate.position.set(x, 0.02, z);
    plate.rotation.y = Math.atan2(Math.cos(a) * 12, Math.sin(a) * 18);
    plate.rotation.x = 0.27;
    const half = 1.22 + 0.58 * Math.abs(Math.sin(a));
    oval(plate, chin, 0, 0, 0, half, 0.38, 1.25);
    oval(plate, horn, 0, 0.21, -0.24, half, 0.52, 1.36);
    oval(plate, i % 2 ? green : rim, 0, 0.42, -0.14, half * 0.72, 0.4, 0.87);
    shell.add(plate);
  }
  neck.position.set(16.2, 0.25, 0);
  shell.add(neck);
  oval(neck, skin, 2.7, 0.75, 0, 4.4, 1.62, 1.88).rotation.z = 0.26;
  oval(neck, chin, 6.3, 1.06, 0, 3.28, 1.8, 2.66);
  oval(neck, dark, 6.7, 1.67, 0, 3.04, 1.14, 2.57);
  oval(neck, skin, 6.18, 2.32, 0, 3.56, 2.14, 2.95);
  oval(neck, rim, 7.94, 2.24, 0, 1.93, 1, 2.18);
  neck.add(eyes);
  for (const s of [-1, 1]) {
    oval(neck, dark, 9.52, 2.73, s * 0.51, 0.15, 0.12, 0.16);
    oval(neck, stripe, 5.5, 2.53, s * 2.78, 1.19, 0.36, 0.17).rotation.z = 0.19;
    oval(neck, chin, 5.19, 1.89, s * 2.72, 1.27, 0.12, 0.15).rotation.z = 0.24;
    oval(neck, horn, 7.25, 3.08, s * 2.32, 0.96, 0.95, 0.73);
    oval(eyes, chin, 7.4, 0, s * 2.48, 0.8, 0.77, 0.68);
    oval(eyes, pupil, 7.61, 0.04, s * 2.64, 0.64, 0.68, 0.59);
    oval(eyes, glint, 7.97, 0.39, s * 3, 0.16, 0.16, 0.16);
    for (let i = 0; i < 4; i++) {
      oval(neck, green, 4.71 + i * 0.83, 4.18 - Math.abs(i - 2) * 0.09, s * (i % 2 ? 0.57 : 1.13), 0.36, 0.18, 0.33);
    }
  }
  eyes.position.y = 3.18;
  batchSolids(eyes, palette);
  batchSolids(neck, palette);
  const fins: { paddle: THREE.Group; side: number; front: number }[] = [];
  for (const side of [-1, 1]) for (const front of [-1, 1]) {
    const paddle = new THREE.Group();
    paddle.name = 'saucer-paddle';
    paddle.position.set(11 * front, -0.32, side * 8.1);
    shell.add(paddle);
    for (const [x, z, w, d] of [[0, 2.8, 2.1, 4], [0.43, 5.79, 2.4, 3.78], [-0.54, 8.2, 1.93, 2.45]] as const) {
      oval(paddle, chin, x, 0, z * side, w, 0.91, d);
      oval(paddle, skin, x, 0.32, z * side, w, 0.95, d);
    }
    for (let k = 0; k < 6; k++) {
      const p = k % 2, col = k >> 1;
      oval(paddle, p ? green : rim, p * 1.74 - 0.58 - col * 0.19, 1.09, side * (4.97 + 1.69 * col + 0.29 * p), 0.8, 0.29, 0.95);
    }
    for (const i of [-1, 0, 1]) {
      oval(paddle, chin, -0.68 + i * 0.92, 0.39, side * (10.1 - 0.38 * Math.abs(i)), 0.39, 0.27, 0.94);
    }
    if (front < 0) paddle.scale.setScalar(0.82);
    fins.push({ paddle: batchSolids(paddle, palette), side, front });
  }
  return {
    shell: batchSolids(shell, palette),
    swim(t: number) {
      neck.position.y = 0.25 + Math.sin(t * 1.4) * 0.24;
      neck.rotation.z = Math.sin(t * 1.4 - 0.42) * 0.046;
      neck.rotation.y = -0.21 + 0.067 * Math.sin(0.68 * t);
      eyes.scale.y = 1 - 0.98 * Math.max(0, 1 - Math.abs(t % 5 - 3.4) * 8);
      for (const { paddle, side, front } of fins) {
        const phase = t * 1.7 + Math.PI * (front * side < 0 ? 1 : 0);
        paddle.rotation.y = side * (front * 0.62 + 0.32 * Math.sin(phase));
        paddle.rotation.x = side * (0.025 + Math.cos(phase) * 0.087);
      }
    },
  };
}

function lifeRing(red: THREE.Material, cream: THREE.Material) {
  const ring = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * i / 8;
    box(ring, 0.32, 0.3, 0.32, 0.66 * Math.cos(a), 0.66 * Math.sin(a), 0, i % 4 < 3 ? red : cream).rotation.z = a;
  }
  return ring;
}

export function lifeline() {
  const ring = lifeRing(mat('#ea3324'), mat('#ffe5ad'));
  const bell = mayBell();
  bell.scale.setScalar(1.85);
  bell.position.set(0.49, 0.4, 0.24);
  ring.add(bell);
  ring.name = 'lock-buoy';
  ring.rotation.x = -0.44;
  ring.position.set(13.25, 0.77, 7.89);
  return ring;
}

/** One moving ribbon mesh for the hundred tails in the channel. */
export function followBell(stage: THREE.Group) {
  const group = new THREE.Group(), ring = lifeline();
  ring.name = 'drifting-ring';
  group.name = 'lock-floating';
  stage.add(group);
  const seed = new SeededRng(616), geometry = new THREE.BufferGeometry();
  const school = Array.from({ length: 100 }, () => ({
    phase: seed.next() * Math.PI * 2, offset: seed.next(), lane: seed.next() * 2 - 1,
    size: 0.4 + seed.next() * 0.85,
  }));
  const points = 7, indices = [], colors = [];
  const pos = new THREE.BufferAttribute(new Float32Array(school.length * points * 6), 3).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < school.length * points; i++) {
    const n = i * 2, u = (i % points) / (points - 1);
    if (u) indices.push(n - 2, n - 1, n, n, n - 1, n + 1);
    for (let side = 0; side < 2; side++) colors.push(1, 0.84 - 0.69 * u, 0.24 - 0.21 * u);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', pos);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.name = 'bright-tails';
  mesh.frustumCulled = false;
  group.add(ring, mesh);
  function swim(t: number) {
    if (!group.visible) return;
    ring.position.set(16.62 + 0.24 * Math.sin(t), 0.03 + 0.09 * Math.cos(2 * t), 9.36);
    ring.rotation.x = -1.35 + 0.09 * Math.sin(2 * t);
    let n = 0;
    for (const f of school) {
      const a = f.phase + t * 4, d = f.offset * 6.4 + 0.28 * Math.sin(a * 0.43);
      for (let j = 0; j < points; j++) {
        const u = j / (points - 1), v = d + u * f.size;
        const bend = f.lane * (0.56 + 0.25 * v) + 0.14 * Math.sin(a - 5 * u);
        const x = 17.48 + v * 0.82 + bend * 0.54, z = 8.98 - v * 0.65 + bend * 0.78;
        const w = 0.078 * f.size * (1 - u), y = -0.165 + 0.095 * Math.cos(a - u * 2);
        pos.setXYZ(n++, x - w, y, z - w);
        pos.setXYZ(n++, x + w, y, z + w);
      }
    }
    pos.needsUpdate = true;
  }
  swim(0);
  return swim;
}

function landing(rail: boolean) {
  const g = new THREE.Group();
  const boards = mat('#864a34'), iron = mat('#382935'), post = mat('#266b66'), trim = mat('#dfab64'), paper = mat('#f3da9a');
  box(g, 34.2, 0.74, 20.2, 17, -0.77, 10, boards);
  for (const z of [0, 20]) {
    box(g, 34.37, 0.13, 0.18, 17, -0.61, z, trim);
    box(g, 34.37, 0.16, 0.28, 17, -0.13, z, post);
  }
  for (const x of [0, 34]) {
    box(g, 0.23, 0.13, 20.3, x, -0.61, 10, trim);
    box(g, 0.32, 0.16, 20.3, x, -0.13, 10, post);
  }
  for (let i = 0; i <= 17; i++) {
    for (const x of [0.57, 33.43]) if (i < 10) box(g, 0.136, 0.024, 1.12, x, 0.005, 1 + i * 2, paper);
    if (i < 17) box(g, 1.17, 0.024, 0.136, 1 + i * 2, 0.005, 19.43, paper);
    if (i % 2 || i === 4 || i === 6) continue;
    for (const z of [0, 20]) {
      cyl(g, 0.2, 0.24, 1.66, i * 2, -0.89, z, post, 8);
      cyl(g, 0.27, 0.27, 0.17, i * 2, 0.77, z, trim, 8);
      for (let h = 0; h < 3; h++) cyl(g, 0.26, 0.25, 0.083, i * 2, 0.23 + 0.1 * h, z, paper, 8);
    }
  }
  const vermilion = mat('#e33924');
  for (const x of [4, 17, 30]) {
    const ring = lifeRing(vermilion, paper);
    ring.position.set(x, -0.08, 20.53);
    ring.rotation.x = -0.35;
    g.add(ring);
  }
  // The nameboard stands beyond the playable edge, opposite the gangplank.
  for (const x of [22.2, 29.8]) box(g, 0.27, 5.14, 0.27, x, -0.63, 0, post);
  box(g, 8.9, 2.64, 0.34, 26, 2.1, 0, trim);
  const plate = sign([{ text: 'LOW FELL', size: 89, weight: 800 }], 8.6, 2.39, '#154952', [], 0.21);
  box(g, 8.6, 2.39, 0.1, 26, 2.23, 0.18, plate);
  if (!rail) return batchSolids(g, [boards, iron, post, trim, paper, vermilion]);
  // The school train runs on piles along the river.
  box(g, 82, 0.84, 6, 17, -0.85, -5, iron);
  for (const z of [-7.8, -2.13]) {
    box(g, 82, 0.13, 0.17, 17, -0.18, z, trim);
    for (let i = -5; i < 15; i++) box(g, 0.58, 2.32, 0.59, 4 * i, -3, z, iron);
  }
  for (let i = -12; i < 30; i++) {
    box(g, 0.38, 0.13, 4.8, i * 2, -0.07, -5, boards);
    if (i % 3 === 2) {
      box(g, 0.39, 3.89, 0.39, i * 2, -1.01, -7.7, post);
      cyl(g, 0.31, 0.32, 0.28, i * 2, 2.79, -7.7, trim);
    }
  }
  for (const z of [-6.35, -3.65]) box(g, 82, 0.14, 0.14, 17, 0.04, z, paper);
  for (let i = 0; i < 8; i++) box(g, 3.78, 0.16, 0.32, 9, -0.12, -0.13 - i * 0.34, i % 2 ? boards : trim);
  return batchSolids(g, [boards, iron, post, trim, paper, vermilion]);
}

function mooringChain() {
  const { at, facing } = MOORING;
  const start = new THREE.Vector3((at.x + 1) * 2, 1.32, (at.y + 1) * 2);
  const out = new THREE.Vector3(facing.x - at.x - 0.5, 0, facing.y - at.y - 0.5).normalize();
  const edge = (20.35 - start.z) / out.z;
  const pitch = 0.385, count = Math.ceil((edge + 4) / pitch);
  const links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.166, 0.054, 5, 12), mat('#ffffff'), count);
  links.name = 'mooring-chain';
  links.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  links.castShadow = links.receiveShadow = true;
  const stamp = new THREE.Object3D(), along = new THREE.Vector3(1, 0, 0), tangent = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < count; i++) links.setColorAt(i, new THREE.Color(i % 6 === 0 ? '#d98339' : i % 2 ? '#686375' : '#302c37'));
  // Feed pairs of interlocking links into the drum. At the bell they pay out
  // over the edge instead, with the last few links hanging below the deck.
  function wind(shift: number) {
    for (let i = 0; i < count; i++) {
      const d = (i + 3) * pitch + shift;
      if (d < 0.86) { links.setMatrixAt(i, hidden); continue; }
      const span = Math.min(d, edge), drop = d - span, u = span / edge;
      stamp.position.copy(start).addScaledVector(out, span);
      stamp.position.y -= 0.93 * u + 0.37 * Math.sin(u * Math.PI) + drop;
      tangent.copy(out).lerp(down, Math.min(1, drop * 2));
      stamp.quaternion.setFromUnitVectors(along, tangent.normalize());
      stamp.rotateX((i % 2) * Math.PI / 2 + 0.24);
      stamp.scale.x = 1.66;
      stamp.updateMatrix();
      links.setMatrixAt(i, stamp.matrix);
    }
    links.instanceMatrix.needsUpdate = true;
  }
  wind(0);
  links.visible = false;
  return { links, wind, start, out, edge, repeat: 6 * pitch };
}

export function saucer(stage: THREE.Group) {
  const turtle = terrapin();
  const water = new THREE.Group(), foam = mat('#abe2cc'), glint = mat('#77c4ca');
  const rng = new SeededRng(149);
  for (let i = 0; i < 116; i++) {
    const x = -7 + 51 * rng.next(), z = 10 + (i % 2 ? -1 : 1) * (14.2 + 5.6 * rng.next());
    const rip = oval(water, i % 3 === 0 ? foam : glint, x, -2.12, z, 0.18 + rng.next() * 1.43, 0.047, 0.06 + rng.next() * 0.12);
    rip.castShadow = false;
  }
  for (const side of [-1, 1]) for (let i = 0; i < 44; i++) {
    const u = (i + rng.next()) / 44, a = 1.98 * u;
    const curl = oval(water, i % 4 === 3 ? glint : foam, 37.5 + (6.4 + rng.next()) * Math.cos(a), -2.12,
      10 + side * (5.2 * Math.sin(a) + 6.9 * u + rng.next() * 0.62), 0.09 + rng.next() * 0.56, 0.069, 0.11);
    curl.rotation.y = side * (1.48 - 1.04 * u);
    curl.castShadow = false;
  }
  const chain = mooringChain();
  stage.add(turtle.shell, landing(true), batchSolids(water, [foam, glint]), chain.links);
  turtle.swim(0);
  let lit = 0;
  return {
    swim(t: number) {
      turtle.swim(t);
      if (chain.links.visible && lit < 3) chain.wind(-((t * 0.38) % chain.repeat));
    },
    castOff(actor: THREE.Group, fraction: number) {
      const run = fraction * (0.52 + 0.48 * fraction);
      const leap = Math.max(0, (run - 0.78) / 0.22);
      chain.wind(fraction * (chain.edge + 4));
      actor.position.copy(chain.start).addScaledVector(chain.out, run * (chain.edge + 3.3));
      actor.position.y = 1.7 * Math.sin(leap * Math.PI) - 7 * leap ** 3;
      actor.visible = fraction < 1;
    },
    get lit() { return lit; },
    light(count: number) {
      lit = count;
      RETURN_LIGHTS.forEach(({ id }, i) => { stage.getObjectByName('lit-' + id)!.visible = i < count; });
    },
  };
}

/** Moor to the flooded edge of the green. Reuse the actual cargo from the hill. */
export function hillLanding(stage: THREE.Group) {
  const ferry = new THREE.Group(), turtle = terrapin();
  ferry.name = 'fell-landing';
  ferry.position.set(-34.7, 0, 17.5);
  ferry.add(landing(false), turtle.shell);
  const water = mat('#33788c'), wood = mat('#995e40'), sun = mat('#ac7451'), pine = mat('#ca9964');
  oval(ferry, water, 18.7, -2.62, 10, 31.3, 2.12, 17.5);
  const planks = new THREE.Group();
  for (let i = 0; i < 34; i++) for (let j = 0; j < 4; j++) {
    box(planks, 0.96, 0.29, 4.93, 0.5 + i, -0.14, 2.5 + j * 5, (i + j * 2) % 5 < 2 ? sun : wood);
  }
  for (let i = 0; i < 4; i++) box(planks, 10.2, 0.18, 0.62, 38.4, 0.13, 4 + i * 0.67, pine);
  for (let i = 0; i < 9; i++) box(planks, 0.21, 0.13, 2.75, 34 + i * 1.1, 0.27, 5, sun);
  ferry.add(batchSolids(planks, [wood, sun, pine]));
  for (const [i, x] of [32.9, 23, 11].entries()) {
    const lamp = returnLamp(i);
    lamp.position.set(x, 0, 1.3);
    lamp.getObjectByName('lit-' + RETURN_LIGHTS[i]!.id)!.visible = true;
    ferry.add(lamp);
  }
  for (const kind of ['flock', 'seed', 'plates']) {
    const load = stage.getObjectByName('fell-' + kind)?.clone();
    if (!load) continue;
    load.name = 'fell-aboard-' + kind;
    load.position.set(30.3, kind === 'seed' ? -0.95 : kind === 'flock' ? 0.29 : 0, 7.9);
    load.visible = false;
    ferry.add(load);
  }
  stage.add(ferry);
  turtle.swim(0);
  return { swim: turtle.swim };
}
