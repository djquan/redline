import * as THREE from 'three';
import { outfielder } from './ball-field';
import { batchSolids, box, cyl, mat, sign } from './solids';
import type { GreenMove } from '../story/director';

const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export function walkingPear() {
  const root = new THREE.Group(), tree = new THREE.Group(), top = outfielder('walking');
  root.add(tree);
  tree.name = 'six-fifteen';
  top.name = 'straight-trunk';
  tree.add(top);
  const bark = mat('#79422e'), boot = mat('#5e342c'), cap = mat('#b36b32'), leaf = mat('#599641');
  const paints = [boot, bark, cap, leaf];
  for (const [i, [x, z]] of corners.entries()) {
    const pad = new THREE.Group();
    pad.name = 'tap-' + i;
    tree.add(pad);
    pad.rotation.y = Math.atan2(x, z);
    for (let n = -1; n <= 1; n++) {
      const toe = new THREE.Group();
      toe.rotation.y = n * 0.47;
      cyl(toe, 0.047, 0.155, n ? 0.63 : 0.84, 0, -0.2, n ? 0.32 : 0.38, boot, 6).rotation.x = 1.68;
      pad.add(toe);
    }
    box(pad, 0.24, 0.14, 0.46, 0.18, 0.27, 0.11, leaf).rotation.x = -0.61;
    cyl(pad, 0.22, 0.27, 0.36, 0, 0.057, 0, bark, 7);
    cyl(pad, 0.26, 0.27, 0.08, 0, 0.195, 0, cap, 7);
    batchSolids(pad, paints);
    cyl(tree, 0.22, 0.37, 1, 0, 0, 0, bark, 7).name = 'bough-' + i;
    cyl(tree, 0.21, 0.23, 1, 0, 0, 0, boot, 7).name = 'shin-' + i;
  }
  stepTree(tree, 'pear-arrives')(1);
  return root;
}

function stepTree(tree: THREE.Object3D, route: GreenMove) {
  const trunk = tree.getObjectByName('straight-trunk')!;
  const limbs = corners.map(([x, z], index) => ({
    pad: tree.getObjectByName('tap-' + index)!, upper: tree.getObjectByName('bough-' + index)!,
    lower: tree.getObjectByName('shin-' + index)!, x, z,
  }));
  const knee = new THREE.Vector3(), hip = new THREE.Vector3(), foot = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), delta = new THREE.Vector3(), planted = new THREE.Vector3();
  function span(part: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
    delta.subVectors(to, from);
    part.position.lerpVectors(from, to, 0.5);
    part.scale.y = delta.length() + 0.17;
    part.quaternion.setFromUnitVectors(up, delta.normalize());
  }
  const arriving = route === 'pear-arrives', drain = route === 'pear-dives';
  const strides = arriving ? 7 : 10;
  const path = (p: THREE.Vector3, t: number) => {
    if (drain) return p.set(0, -10 * t * t, 0);
    if (arriving) return p.set((1 - t) * 6.7, 0, (1 - t) * (5.9 + Math.sin(t * Math.PI) * 1.66));
    if (route === 'pear-turns') return p.set(t * 3, 0, -t * 13);
    return p.set(t * 13, 0, t * 6.97);
  };
  return (fraction: number) => {
    const t = fraction * strides, pulse = drain ? 0 : Math.sin(Math.PI * t);
    tree.visible = arriving || fraction < 1;
    path(tree.position, fraction);
    trunk.rotation.z = pulse * 0.048;
    trunk.rotation.y = 0.58 + pulse * 0.087;
    trunk.position.y = 1.04 + pulse * pulse * 0.17;
    for (const { x, z, pad, upper, lower } of limbs) {
      // Diagonally opposite feet take a step together. Between lifts, subtract
      // the trunk's travel so a planted root stays pinned to the road.
      const offset = x * z > 0 ? 0 : 1;
      const beat = Math.floor((t - offset) / 2) * 2 + offset;
      const phase = Math.min(1, t - beat);
      const u = THREE.MathUtils.smoothstep(phase, 0, 1);
      const a = Math.max(0, beat - 0.5), b = Math.min(strides, beat + 1.5);
      const step = (a + (b - a) * u) / strides;
      path(planted, drain ? fraction : step).sub(tree.position);
      const lift = Math.sin(phase * Math.PI);
      pad.position.set(x * 0.96, lift * 0.57, z * 0.89).add(planted);
      hip.set(0, trunk.position.y + 0.1, 0);
      foot.copy(pad.position).y += 0.26;
      knee.lerpVectors(hip, foot, 0.61);
      knee.x += x * 0.37;
      knee.z += z * 0.37;
      knee.y += 0.56 + lift * 0.27;
      span(upper, hip, knee); span(lower, knee, foot);
    }
  };
}

export function greenMove(set: THREE.Object3D, route: GreenMove) {
  const covers = set.getObjectByName('pear-drains')?.children;
  if (route === 'drawer-out' || route === 'drawer-in') {
    const drawer = set.getObjectByName('seed-drawer');
    if (drawer) return (t: number) => {
      drawer.position.z = route === 'drawer-out' ? 1.17 * t + Math.sin(t * Math.PI) * 0.54 : 1.17 * (1 - t);
    };
  } else if (route === 'pear-sips') {
    const root = set.getObjectByName('drinking-root'), bag = set.getObjectByName('lunch-sack');
    if (root && bag && covers) return (t: number) => {
      root.visible = true;
      root.scale.setScalar(THREE.MathUtils.smoothstep(t, 0, 0.61));
      const float = THREE.MathUtils.smoothstep(t, 0.4, 1);
      bag.visible = float > 0;
      bag.position.y = 0.23 + Math.sin(float * Math.PI) * 1.38;
      bag.rotation.z = (float - 1) * 1.6;
      bag.scale.setScalar(float);
      covers[4]!.rotation.z = Math.sin(float * Math.PI) * 0.92;
    };
  } else if (route === 'pear-dives' && covers) {
    const tree = set.getObjectByName('six-fifteen');
    if (tree) {
      const dive = stepTree(tree, route);
      return (t: number) => {
        dive(Math.min(1, t / 0.56));
        covers.forEach((lid, i) => {
          const jump = Math.sin(Math.PI * THREE.MathUtils.smoothstep(t, 0.22 + i * 0.12, 0.52 + i * 0.12));
          lid.position.y = jump * 1.78;
          lid.rotation.z = (i % 2 ? 0.52 : -0.52) * jump;
        });
      };
    }
  } else if (route === 'floor-home') {
    const shop = set.getObjectByName('seed-library'), feet = set.getObjectByName('plover-boards');
    const parade = set.getObjectByName('home-parade');
    if (shop && feet && parade) return (t: number) => {
      const sit = THREE.MathUtils.smoothstep(t, 0.03, 0.73);
      feet.scale.y = 1 - sit;
      feet.visible = sit < 1;
      shop.position.y = 1.73 * (1 - sit);
      shop.rotation.z = Math.sin(sit * Math.PI * 2) * 0.031;
      parade.visible = t > 0;
      for (const [i, plank] of parade.children.entries()) {
        const step = Math.max(0, t * 12 - i);
        plank.visible = step > 0;
        const bob = Math.sin(step * 1.39);
        plank.position.set(2.48 + step * 0.73, 0.19 * bob * bob, 3.29 + 0.12 * step + 0.25 * Math.sin(step * 0.66));
        plank.rotation.set(bob * 0.27, -0.26 * Math.cos(step * 0.66), 0.1 * bob);
      }
    };
  } else {
    const tree = set.getObjectByName('six-fifteen');
    if (tree) return stepTree(tree, route);
  }
}

/** The sign stays when the stop lends the library a bench. */
export function greenStop(young = false) {
  const stop = new THREE.Group(), bench = new THREE.Group(), buds = new THREE.Group();
  bench.name = 'green-bench';
  buds.name = 'bench-sprouts';
  buds.visible = false;
  stop.add(bench, buds);
  const iron = mat('#1c3143'), pine = mat('#0a653d'), board = mat('#c68145'), brass = mat('#ffc122');
  const paper = mat('#f8e6c1'), leaf = mat('#b5d63c'), shade = mat('#3b9835');
  const paints = [iron, pine, board, brass, paper, leaf, shade];
  for (const x of [-0.74, 0.74]) {
    box(bench, 0.147, 1.55, 0.13, x, 0, -0.31, iron);
    box(bench, 0.147, 0.56, 0.13, x, 0, 0.33, iron);
    box(bench, 0.14, 0.12, 0.96, x, 0.48, 0, pine);
  }
  for (let i = 0; i < 3; i++) {
    box(bench, 2.08, 0.14, 0.25, 0, 0.61, 0.27 * (i - 1), board);
    box(bench, 2.08, 0.18, 0.13, 0, 0.98 + i * 0.23, -0.22, board);
    for (const x of [-0.74, 0.74]) box(bench, 0.097, 0.096, 0.06, x, 1.02 + i * 0.23, -0.14, brass);
  }
  for (let i = 0; i < 10; i++) {
    const x = Math.cos(i * 2.36) * 0.86;
    const bud = cyl(buds, 0.023, 0.156, 0.45, x, 1.54, -0.24 + Math.cos(i) * 0.089, i % 3 ? shade : leaf, 5);
    bud.rotation.z = Math.sin(i * 2.1) * 1.06;
  }
  if (young) {
    buds.visible = true;
    batchSolids(bench, paints);
    batchSolids(buds, paints);
    return stop;
  }
  const post = new THREE.Group();
  post.position.set(1.33, 0, -0.37);
  post.rotation.z = -0.117;
  post.rotation.y = 0.53;
  cyl(post, 0.067, 0.083, 3.78, 0, 0, 0, iron, 8);
  cyl(post, 0.12, 0.12, 0.16, 0, 3.77, 0, brass, 8);
  box(post, 1.36, 1.72, 0.14, 0, 1.99, 0.082, pine);
  box(post, 1.2, 0.68, 0.03, 0, 2.94, 0.17, sign([{ text: '6:15', size: 205 }], 1.2, 0.68, '#115636'));
  const list = box(post, 1.03, 0.86, 0.04, 0, 2.02, 0.165, paper);
  list.rotation.z = -0.13;
  for (let n = 0; n < 4; n++) {
    cyl(post, 0.06, 0.06, 0.023, -0.3, 2.16 + n * 0.172, 0.2, n % 2 ? pine : brass, 8).rotation.x = 1.57;
    box(post, 0.41, 0.039, 0.02, 0.084, 2.19 + n * 0.172, 0.2, iron);
  }
  stop.add(post);
  batchSolids(buds, paints);
  batchSolids(bench, paints);
  return batchSolids(stop, paints);
}

/** The curb drain by the hydrant is the last in a run of five lids. */
export function stormDrains() {
  const street = new THREE.Group(), covers = new THREE.Group(), root = new THREE.Group(), bag = new THREE.Group();
  street.name = 'bike-path';
  covers.name = 'pear-drains';
  root.name = 'drinking-root';
  bag.name = 'lunch-sack';
  bag.visible = root.visible = false;
  street.add(covers, root, bag);
  const tar = mat('#302b32'), iron = mat('#59565c'), brass = mat('#c49951'), rim = mat('#a09b95');
  const bark = mat('#85432c'), leaf = mat('#98cc35'), paper = mat('#e3a055'), fold = mat('#975331');
  const stream = mat('#81e4ed', { roughness: 0.23 });
  const paints = [tar, iron, brass, rim, bark, leaf, paper, fold, stream];
  for (let i = 0; i < 5; i++) {
    const x = 31.47 - 1.08 * i, z = 4.3 + 1.71 * i;
    cyl(street, 0.86, 0.88, 0.064, x, 0, z, tar, 18);
    const lid = new THREE.Group();
    lid.position.set(x, 0, z);
    cyl(lid, 0.74, 0.78, 0.097, 0, 0.066, 0, rim, 18);
    cyl(lid, 0.67, 0.67, 0.027, 0, 0.16, 0, iron, 18);
    for (let j = -2; j <= 2; j++) box(lid, 0.12, 0.033, 1.08 - j * j * 0.091, j * 0.218, 0.18, 0, tar);
    for (const side of [-1, 1]) cyl(lid, 0.069, 0.067, 0.031, side * 0.69, 0.16, 0, brass, 8);
    covers.add(batchSolids(lid, paints));
  }
  root.position.set(25, 0, 11);
  const sip = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.12, 0, -0.53), new THREE.Vector3(1.94, 0.57, -0.26),
    new THREE.Vector3(1.36, 0.31, 0.28), new THREE.Vector3(1.12, 0.52, 0.51),
    new THREE.Vector3(1, 0.77, 0.5),
  ]);
  const tendril = new THREE.Mesh(new THREE.TubeGeometry(sip, 14, 0.171, 7), bark);
  tendril.castShadow = true;
  root.add(tendril);
  cyl(root, 0.24, 0.17, 0.15, 1, 0.73, 0.5, leaf, 8);
  cyl(root, 0.073, 0.111, 0.95, 0.65, 0.63, 0.33, stream, 7).rotation.z = 1.12;
  for (let i = 0; i < 6; i++) {
    cyl(root, 0.018, 0.162, 0.74, 1.98 + Math.cos(i) * 0.24, 0.5, -0.31 + Math.sin(i) * 0.14, leaf, 5).rotation.z = i - 2.5;
    cyl(root, 0.027, 0.067, 0.14, 1.04 + Math.cos(i) * 0.39, 0.79 + 0.14 * Math.cos(i * 2), 0.5 + Math.sin(i) * 0.31, stream, 6);
  }
  bag.position.set(27.45, 0.21, 11.11);
  box(bag, 0.72, 0.81, 0.44, 0, 0, 0, paper);
  box(bag, 0.75, 0.16, 0.49, 0, 0.71, 0, fold).rotation.z = -0.09;
  cyl(bag, 0.147, 0.147, 0.04, 0, 0.41, 0.23, leaf, 8).rotation.x = 1.57;
  batchSolids(bag, paints);
  batchSolids(root, paints);
  return batchSolids(street, paints);
}
