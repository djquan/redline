import * as THREE from 'three';
import { release } from './assets';
import { steamRibbon } from './steam';
import { e, frame, turn, type Performance, type Performer } from './performance';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** On the two sideboards sit the ledger and the hot dish. Each dining
 * table has two covers facing each other on opposite corners. */
export function dinner(table: THREE.Group, service: number, tablePaints: readonly THREE.MeshStandardMaterial[]) {
  const white = mat('#fff6da'), gold = mat('#ebac48'), silver = mat('#c5e2ee'), dark = mat('#392c46');
  const wine = mat('#5e1335'), crust = mat('#a65327'), green = mat('#649562'), butter = mat('#ffd955');
  const flesh = mat('#ffcf7b');
  const paints = [white, gold, silver, dark, wine, crust, green, butter, flesh];
  const top = new THREE.Group();
  top.position.y = 1.21;
  table.add(top);
  function potato(name: string, x: number, z: number) {
    const meal = new THREE.Group();
    meal.name = name;
    meal.position.set(x, 0, z);
    meal.visible = false;
    top.add(meal);
    for (const side of [-1, 1]) {
      cyl(meal, 0.21, 0.16, 0.19, side * 0.14, 0.12, 0, crust, 7);
      cyl(meal, 0.17, 0.21, 0.08, side * 0.14, 0.31, 0, flesh, 7);
    }
    box(meal, 0.18, 0.075, 0.19, 0, 0.39, 0, butter).rotation.y = 0.3;
    batchSolids(meal, paints);
  }
  function plates(z: number) {
    for (let i = 0; i < 5; i++) {
      cyl(top, 0.52, 0.36, 0.12, 0, i * 0.115, z, white);
      cyl(top, 0.51, 0.51, 0.025, 0, i * 0.115 + 0.10, z, gold);
    }
  }
  if (service === 1) {
    plates(-1.13);
    const book = new THREE.Group();
    book.name = 'club-orders';
    book.position.z = 0.62;
    top.add(book);
    box(book, 1.53, 0.1, 1.78, 0, 0, 0, dark);
    for (const s of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(s * 0.35, 0.14, 0);
      leaf.rotation.z = s * 0.11;
      box(leaf, 0.68, 0.14, 1.61, 0, 0, 0, white);
      for (let i = 0; i < 7; i++) {
        box(leaf, i === 6 ? 0.26 : 0.46, 0.01, 0.045, 0, 0.14, -0.56 + 0.18 * i, i ? dark : wine);
      }
      book.add(leaf);
    }
    box(book, 0.09, 0.04, 1.9, -0.03, 0.26, 0.18, wine);
    batchSolids(book, paints);
  } else if (service === 2) {
    plates(-1.18);
    const lid = new THREE.Group();
    lid.name = 'last-plate';
    lid.position.z = 0.63;
    top.add(lid);
    cyl(top, 0.88, 0.76, 0.11, 0, 0, 0.63, gold);
    cyl(top, 0.66, 0.6, 0.025, 0, 0.11, 0.63, white);
    potato('club-potato', 0, 0.63);
    cyl(lid, 0.71, 0.79, 0.33, 0, 0.14, 0, silver);
    cyl(lid, 0.38, 0.71, 0.32, 0, 0.47, 0, silver);
    cyl(lid, 0.14, 0.38, 0.09, 0, 0.79, 0, white);
    cyl(lid, 0.12, 0.11, 0.13, 0, 0.88, 0, gold);
    cyl(lid, 0.19, 0.19, 0.1, 0, 1.01, 0, gold, 8);
    batchSolids(lid, paints);
  } else {
    cyl(top, 0.18, 0.29, 0.12, 0, 0, 0, gold);
    cyl(top, 0.09, 0.1, 0.77, 0, 0.12, 0, white);
    cyl(top, 0.006, 0.1, 0.24, 0, 0.89, 0, glow('#ffb42a', 1.6), 5);
    for (const s of [-1, 1]) {
      const x = 0.32 * s, z = 0.99 * s;
      cyl(top, 0.47, 0.37, 0.065, x, 0, z, gold);
      cyl(top, 0.425, 0.40, 0.054, x, 0.065, z, white);
      box(top, 0.63, 0.033, 0.065, x, 0, z + 0.57 * s, silver);
      box(top, 0.22, 0.035, 0.13, x - 0.22 * s, 0, z + 0.57 * s, silver);
      cyl(top, 0.16, 0.09, 0.37, -x, 0, z + s * 0.35, gold, 8);
      cyl(top, 0.13, 0.14, 0.016, -x, 0.37, z + s * 0.35, wine, 8);
      if (service === 4 && s === -1) {
        const napkin = box(top, 0.62, 0.12, 0.4, x, 0.12, z, white);
        napkin.name = 'joe-place';
        potato('joe-supper', x, z);
      } else {
        cyl(top, 0.18, 0.23, 0.19, x, 0.12, z, crust, 7);
        cyl(top, 0.08, 0.11, 0.09, x + 0.13, 0.12, z + 0.19, green, 6);
      }
    }
  }
  return batchSolids(table, [...tablePaints, ...paints]);
}

/** Joe has spent a century leaning over other people's suppers. */
export function firstBite(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D): Performance | undefined {
  const joe = cast.get('extra-joe')?.actor;
  const spud = set.getObjectByName('joe-supper');
  if (!joe || !spud?.visible) return;
  const steam = new THREE.Group();
  spud.add(steam);
  const curl = steamRibbon(steam, 'hot-potato', 0, 0, 0);
  steam.scale.setScalar(0.45);
  steam.position.y = 0.42;
  spud.getWorldPosition(at);
  at.lerp(joe.root.position, 0.59);
  at.y = 1.64;
  const look = turn(joe, 'head', e(0.19, -0.05, 0.08), e(-0.44, 0.5, -0.08));
  const arms = [-1, 1].map(sign => {
    const side = sign < 0 ? 'l' : 'r';
    return [
      turn(joe, 'upperarm' + side, e(2.4, 0, 0.42 * sign), e(1.73, 0, 0.27 * sign)),
      turn(joe, 'lowerarm' + side, e(-0.32, 0, -0.6 * sign), e(-0.24, 0, -0.18 * sign)),
    ] as const;
  });
  let elapsed = 0;
  return {
    framing: frame(4.29, 3.64), nameSide: 'above',
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      if (!still) curl(elapsed);
      look(THREE.MathUtils.smoothstep(elapsed, 0.47, 1.18));
      arms.forEach(([upper, lower], i) => {
        const touch = THREE.MathUtils.smoothstep(elapsed, 0.04 + i * 0.112, 0.61 + i * 0.112);
        upper(touch); lower(touch);
      });
    },
    dispose() { steam.removeFromParent(); release(steam); },
  };
}
