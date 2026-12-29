import * as THREE from 'three';
import type { RoofMove } from '../story/director';
import { bandstand } from './masterworks';
import { greenStop } from './six-fifteen';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

function tube(root: THREE.Group, points: number[][], r: number, paint: THREE.Material) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const strand = new THREE.Mesh(new THREE.TubeGeometry(path, 24, r, 6), paint);
  strand.castShadow = true;
  root.add(strand);
}

export function beanPatch() {
  const g = new THREE.Group();
  const pot = mat('#b5492b'), rim = mat('#ec8850'), soil = mat('#472718'), oak = mat('#7f4625');
  const leaf = mat('#81b638'), shade = mat('#298449'), gold = mat('#f9be30'), iron = mat('#23283b'), cable = mat('#c0c9d5');
  const paints = [pot, rim, soil, oak, leaf, shade, gold, iron, cable];
  const sprout = greenStop(true);
  sprout.position.set(-1.06, 0, -0.15);
  sprout.scale.setScalar(0.88);
  sprout.name = 'roof-bench';
  sprout.visible = false;
  g.add(sprout);
  cyl(g, 0.72, 0.49, 0.89, 0.88, 0, 0, pot, 9);
  cyl(g, 0.79, 0.79, 0.21, 0.88, 0.78, 0, rim, 9);
  cyl(g, 0.7, 0.7, 0.04, 0.88, 0.97, 0, soil, 9);
  for (const x of [0.29, 1.48]) cyl(g, 0.044, 0.061, 2.3, x, 0.94, -0.08, oak, 6);
  box(g, 1.94, 0.088, 0.11, 1.07, 3, -0.08, oak);
  tube(g, [[-1.78, 1.68, -0.41], [0.27, 2.73, -0.04], [1.56, 2.79, 0.03], [2.19, 2.41, -0.18]], 0.025, cable);
  for (const x of [0.29, 1.48]) {
    const loops = Array.from({ length: 22 }, (_, i) => [x + Math.sin(i * 0.78) * 0.153, 1 + i * 0.103, Math.cos(i * 0.78) * 0.135 - 0.08]);
    tube(g, loops, 0.031, shade);
    for (let i = 0; i < 7; i++) {
      const side = i % 2 ? -1 : 1;
      const blade = cyl(g, 0.02, 0.17, 0.5, x + side * 0.19, 0.95 + i * 0.32, -0.04, i % 3 ? leaf : shade, 6);
      blade.rotation.z = -side * 1.12;
      blade.rotation.x = Math.cos(i);
      if (i % 3 === 2) cyl(g, 0.12, 0.045, 0.18, x - 0.1, 1.19 + i * 0.32, 0.16, rim, 5);
    }
  }
  const join = new THREE.Group();
  join.name = 'roof-mended';
  join.visible = false;
  g.add(join);
  for (let i = 0; i < 7; i++) {
    const x = 0.6 + i * 0.087;
    cyl(join, 0.105, 0.105, 0.081, x, 2.78, 0, i === 3 ? iron : gold, 9).rotation.z = Math.PI / 2;
  }
  const bean = new THREE.Group();
  bean.name = 'roof-bean';
  bean.position.set(0.68, 2.88, 0.3);
  g.add(bean);
  tube(bean, [[0, 0, 0], [-0.136, -0.36, 0], [0.047, -0.86, 0], [-0.06, -1.25, 0], [0.12, -1.78, 0]], 0.124, leaf);
  for (let i = 0; i < 4; i++) cyl(bean, 0.106, 0.095, 0.16, i % 2 ? 0 : -0.115, -0.51 - i * 0.33, 0.067, leaf, 7);
  bean.rotation.z = 0.48;
  const bell = new THREE.Group();
  bell.name = 'lunch-bell';
  bell.position.set(2, 3.04, 0);
  g.add(bell);
  cyl(bell, 0.055, 0.06, 0.32, 0, -0.32, 0, iron);
  cyl(bell, 0.185, 0.29, 0.33, 0, -0.61, 0, gold);
  cyl(bell, 0.33, 0.33, 0.076, 0, -0.66, 0, rim);
  cyl(bell, 0.096, 0.096, 0.15, 0, -0.75, 0, iron);
  for (const prop of [bell, bean, join]) batchSolids(prop, paints);
  return batchSolids(g, paints);
}

/** The cook and his stove are two stories down, under the front edge of the walkway. */
function kitchen() {
  const shop = new THREE.Group();
  shop.name = 'alley-kitchen';
  shop.position.set(21, -7.6, 25);
  const iron = mat('#25273a'), plum = mat('#663345'), bread = mat('#f2ce8f'), mint = mat('#248d82'), steel = mat('#8896a8');
  const timber = mat('#894126'), red = mat('#d9402c'), leaf = mat('#82bd42'), gold = mat('#e5913e'), hot = glow('#ff8c36', 0.93);
  const paints = [iron, plum, bread, mint, steel, timber, red, leaf, gold];
  box(shop, 12, 0.51, 11, 1, -0.51, -0.63, iron);
  for (let i = 0; i < 12; i++) box(shop, 0.96, 0.09, 10.8, i - 4.5, -0.089, -0.68, i % 2 ? timber : plum);
  for (const x of [-3.05, 3.25]) cyl(shop, 0.087, 0.11, 4.31, x, 0, -1.27, mint);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.57, cloth = i % 2 ? bread : red;
    box(shop, 0.573, 0.12, 2.9, x, 4.23, -2.34, cloth).rotation.x = 0.19;
    cyl(shop, 0.29, 0.29, 0.1, x, 3.9, -0.91, cloth, 9).rotation.x = 1.57;
  }
  box(shop, 4.2, 0.87, 0.1, 0, 0.12, 2.23, sign([{ text: 'DAYAL  &  SON', size: 54 }], 4.2, 0.87, '#155d55'));
  for (const x of [-2.61, 2.61]) {
    cyl(shop, 0.034, 0.035, 0.64, x, 3.47, -0.89, iron);
    cyl(shop, 0.26, 0.27, 0.55, x, 3.07, -0.89, hot, 7);
    for (const y of [3, 3.62]) cyl(shop, 0.22, 0.22, 0.07, x, y, -0.89, gold, 7);
  }
  box(shop, 6.3, 1.04, 1.21, 0, 0, 1.51, mint);
  for (let i = 0; i < 15; i++) box(shop, 0.38, 0.79, 0.14, (i - 7) * 0.41, 0.14, 2.11, i % 2 ? mint : timber);
  box(shop, 6.54, 0.16, 1.65, 0, 1.04, 1.56, bread);
  for (const x of [-2.49, -1.33, 2.43]) {
    cyl(shop, 0.55, 0.38, 0.31, x, 1.21, 1.5, iron, 10);
    for (let i = 0; i < 9; i++) {
      const r = 0.14 * Math.sqrt(i);
      cyl(shop, 0.092, 0.143, 0.19, x + r * Math.cos(i * 2.4), 1.53 - r * 0.4, 1.5 + r * Math.sin(i * 2.4), x < -2 ? red : x < 0 ? leaf : gold, 6);
    }
  }
  cyl(shop, 0.73, 0.74, 0.16, 0.56, 1.2, 1.53, iron, 12);
  cyl(shop, 0.59, 0.49, 0.15, 0.56, 1.36, 1.53, hot, 12);
  const pan = new THREE.Group();
  pan.name = 'onion-pan';
  pan.position.set(0.56, 1.52, 1.53);
  shop.add(pan);
  cyl(pan, 0.94, 0.69, 0.29, 0, 0, 0, iron, 16);
  cyl(pan, 0.95, 0.95, 0.051, 0, 0.27, 0, steel, 16);
  cyl(pan, 0.87, 0.87, 0.052, 0, 0.28, 0, iron, 16);
  box(pan, 0.17, 0.14, 1.03, -0.14, 0.14, -1.21, timber).rotation.y = 0.17;
  const onions = new THREE.InstancedMesh(new THREE.TorusGeometry(0.147, 0.046, 5, 12), mat('#ffffff'), 10);
  const pink = new THREE.Color('#ea9caf');
  for (let i = 0; i < onions.count; i++) onions.setColorAt(i, i % 2 ? bread.color : pink);
  // Include the highest toss even when the first frame catches them lying flat.
  onions.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 1.5);
  pan.add(onions);
  const light = new THREE.PointLight('#ffb860', 4.6, 6.2);
  light.position.set(0.4, 3.07, 1.74);
  shop.add(light);
  batchSolids(pan, paints);
  batchSolids(shop, paints);
  return { shop, pan, onions };
}

function lunchBasket() {
  const basket = new THREE.Group();
  basket.name = 'lunch-basket';
  const basketry = mat('#be6b27'), rim = mat('#733624'), paper = mat('#f4dfb0'), stripe = mat('#e6452b'), tin = mat('#1c7061');
  const coin = mat('#bccee0'), bread = mat('#eaa853');
  cyl(basket, 1.01, 0.76, 0.72, 0, 0, 0, basketry, 10);
  for (let i = 0; i < 4; i++) cyl(basket, 0.825 + 0.07 * i, 0.82 + 0.07 * i, 0.05, 0, 0.11 + i * 0.19, 0, rim, 10);
  for (let i = 0; i < 6; i++) {
    const x = 0.25 * i - 0.62;
    box(basket, 0.252, 0.067, 1.36, x, 0.71, 0, i % 2 ? paper : stripe);
    if (i && i < 5) box(basket, 0.25, 0.071, 0.63, x, 0.51, 0.88, i % 2 ? paper : stripe).rotation.x = 0.74;
  }
  for (let i = 0; i < 4; i++) cyl(basket, 0.54, 0.54, 0.087, -0.44 + i % 2 * 0.04, 0.785 + i * 0.1, 0.09, i % 2 ? paper : bread, 11);
  cyl(basket, 0.51, 0.51, 0.41, 0.46, 0.81, -0.09, tin, 11);
  cyl(basket, 0.56, 0.56, 0.09, 0.46, 1.21, -0.09, coin, 11);
  const drummer = bandstand();
  drummer.name = 'basket-bandstand';
  drummer.position.set(0.46, 1.75, -0.09);
  drummer.rotation.y = 0.62;
  drummer.scale.setScalar(2.48);
  const change = new THREE.Group();
  change.name = 'basket-change';
  for (let i = 0; i < 16; i++) cyl(change, 0.151, 0.151, 0.053, 0.29 + Math.floor(i / 8) * 0.32, 1.3 + i % 8 * 0.055, 0, coin, 9);
  basket.add(change, drummer);
  for (const s of [-1, 1]) tube(basket, [[s * 0.83, 0.6, -0.48], [s * 0.84, 1.57, -0.66], [0, 2.75, -0.67]], 0.034, paper);
  batchSolids(change, [coin]);
  batchSolids(basket, [basketry, rim, paper, stripe, tin, coin, bread]);
  basket.visible = false;
  return { basket, drummer, change };
}

function plankWalk() {
  const g = new THREE.Group();
  g.name = 'plank-walk';
  g.visible = false;
  const timber = mat('#d89a5f'), steel = mat('#2c394b'), rope = mat('#f4ca64'), red = mat('#dd4534');
  for (const z of [24.36, 25.49]) {
    box(g, 13.28, 0.34, 0.19, 22, -0.38, z, steel);
    for (let i = 0; i < 3; i++) box(g, 4.31, 0.18, 0.51, 17.67 + i * 4.33, -0.05, z === 24.36 ? 24.7 : 25.29, timber);
  }
  for (const x of [15.59, 19.91, 24.24, 28.57]) {
    cyl(g, 0.061, 0.074, 1.42, x, 0, 24.36, red, 6);
    cyl(g, 0.087, 0.097, 0.17, x, 1.25, 24.36, rope);
    box(g, 0.18, 0.05, 1.45, x, 0.12, 24.96, steel);
  }
  for (const x of [15.59, 19.91, 24.24]) {
    tube(g, [[x, 1.31, 24.36], [x + 2.16, 1.09, 24.36], [x + 4.33, 1.31, 24.36]], 0.034, rope);
  }
  return batchSolids(g, [timber, steel, rope, red]);
}

export function lunchLine(set: THREE.Group) {
  const { shop, pan, onions } = kitchen();
  const { basket, drummer, change } = lunchBasket();
  const rope = mat('#e8bd66'), iron = mat('#222336');
  const arm = new THREE.Group();
  cyl(arm, 0.1, 0.14, 4.6, 15.74, 0, 22.22, iron, 7);
  box(arm, 2.03, 0.21, 0.21, 16.6, 4.4, 22.22, iron);
  cyl(arm, 0.25, 0.25, 0.17, 17.42, 4.33, 22.25, rope, 9).rotation.x = Math.PI / 2;
  batchSolids(arm, [iron, rope]);
  const cord = cyl(arm, 0.034, 0.034, 1, 17.42, 0, 22.19, rope, 5);
  set.add(shop, arm, basket, plankWalk());
  const bell = set.getObjectByName('lunch-bell')!, bean = set.getObjectByName('roof-bean')!, mend = set.getObjectByName('roof-mended')!;
  const ballast = set.getObjectByName('extra-ballast')!;
  function haul(t: number) {
    const y = t * 8.58 - 7.34;
    basket.position.set(17.42, y, 22.86);
    basket.rotation.z = Math.sin(t * Math.PI * 4) * 0.083;
    cord.scale.y = 4.38 - (y + 2.7);
    cord.position.y = 4.38 - cord.scale.y / 2;
    drummer.rotation.y = 0.62 + (t - 1) * Math.PI * 2;
  }
  haul(0);
  const ring = new THREE.Matrix4();
  let resting = false;
  return {
    move(cue: RoofMove, t: number) {
      if (cue === 'roof-bandstand' || cue === 'roof-change') {
        basket.visible = true;
        drummer.visible = cue === 'roof-bandstand';
        change.visible = !drummer.visible;
        haul(t);
      } else if (cue === 'roof-mended') {
        bean.rotation.z = 0.48 * (1 - t) * Math.cos(t * 7.9);
        mend.visible = t > 0.33;
      } else if (cue === 'roof-half') {
        ballast.position.y = Math.sin(t * Math.PI) * 1.2;
        ballast.position.z = t * 2.14;
        ballast.visible = t < 1;
      } else if (cue === 'roof-hot' || cue === 'roof-mild') bell.rotation.z = Math.sin(t * Math.PI * (cue === 'roof-hot' ? 6 : 2)) * 0.89;
    },
    tick(time: number, atWork: boolean) {
      if (!pan.visible || (!atWork && resting)) return;
      resting = !atWork;
      const phase = atWork ? (time * 0.54) % 1 : 0;
      const lift = Math.max(0, Math.min(1, phase * 3 - 0.47));
      pan.rotation.x = 0.36 * Math.sin(lift * Math.PI * 2);
      pan.position.y = 1.52 + Math.sin(lift * Math.PI) * 0.32;
      for (let i = 0; i < onions.count; i++) {
        const t = Math.max(0, Math.min(1, phase * 2.08 - 0.55 - i * 0.024));
        const h = 4 * t * (1 - t), r = Math.sqrt(i) * 0.197;
        ring.makeRotationX(1.49 + Math.PI * 2 * t);
        ring.setPosition(r * Math.cos(i * 2.4), 0.39 + (i % 3) * 0.06 + h * (0.75 + i * 0.1), r * Math.sin(i * 2.4));
        onions.setMatrixAt(i, ring);
      }
      onions.instanceMatrix.needsUpdate = true;
    },
  };
}
