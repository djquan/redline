import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** The pot, coals and cooking stones sit at the foot of the cousins' existing post. */
export function cookFire() {
  const g = new THREE.Group();
  g.name = 'cousins-fire';
  const iron = mat('#352d38'), lip = mat('#8c7562'), stone = mat('#837260'), ash = mat('#3d302b');
  const broth = mat('#cd6f2e'), squash = mat('#ffd872'), onion = mat('#7ead4c'), ladle = mat('#b78349');
  const heat = glow('#fa5314', 1.3), gold = glow('#ffb43c', 2);
  g.position.set(0.45, 0, 0.52);
  cyl(g, 0.91, 0.95, 0.035, 0, 0, 0, ash, 12);
  for (let i = 0; i < 11; i++) {
    const angle = 2 * Math.PI * i / 11;
    const rock = cyl(g, 0.14, 0.24, 0.18 + (i % 3) * 0.04, 0.77 * Math.cos(angle), 0.02, 0.77 * Math.sin(angle), i % 3 ? stone : lip, 5);
    rock.rotation.y = angle;
  }
  cyl(g, 0.59, 0.53, 0.1, 0, 0.04, 0, heat, 10);
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3;
    box(g, 1.32, 0.14, 0.16, 0, 0.1 + i * 0.035, 0, ash).rotation.y = angle;
    cyl(g, 0.048, 0.066, 0.55, 0.39 * Math.sin(angle), 0.05, 0.39 * Math.cos(angle), iron, 5);
    const fire = cyl(g, 0, 0.19, 0.48, 0.42 * Math.cos(angle), 0.12, 0.42 * Math.sin(angle), gold, 5);
    fire.castShadow = false;
    fire.name = 'flame';
  }
  cyl(g, 0.55, 0.31, 0.28, 0, 0.43, 0, iron, 9);
  cyl(g, 0.48, 0.55, 0.28, 0, 0.71, 0, iron, 9);
  cyl(g, 0.53, 0.51, 0.08, 0, 0.97, 0, lip, 9);
  cyl(g, 0.43, 0.42, 0.024, 0, 1.04, 0, broth, 10);
  for (const side of [-1, 1]) {
    box(g, 0.27, 0.1, 0.18, 0.55 * side, 0.81, 0, iron);
    box(g, 0.13, 0.09, 0.17, 0.2 * side, 1.04, 0.1, squash).rotation.y = side * 0.5;
    box(g, 0.16, 0.05, 0.08, 0, 1.055, 0.21 * side, onion).rotation.y = side * 0.75;
  }
  cyl(g, 0.053, 0.04, 0.92, 0.42, 0.98, -0.14, ladle, 7).rotation.z = -0.62;
  return batchSolids(g, [iron, lip, stone, ash, broth, squash, onion, ladle]);
}

/** A bedroll with a sewn patch and a mess tin. The crate beneath it stays recognizable. */
export function bedroll() {
  const g = new THREE.Group();
  g.position.set(0, 1.52, -0.22);
  g.rotation.y = -0.18;
  const wool = mat('#366965'), hem = mat('#86afa1'), hide = mat('#532d24'), tin = mat('#aba59b');
  cyl(g, 0.3, 0.3, 1.54, 0, -0.47, 0, wool, 10).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    cyl(g, 0.314, 0.314, 0.112, side * 0.49, 0.244, 0, hide, 10).rotation.z = Math.PI / 2;
    cyl(g, 0.21, 0.21, 0.024, side * 0.77, 0.288, 0, hem, 10).rotation.z = Math.PI / 2;
    cyl(g, 0.116, 0.116, 0.03, side * 0.788, 0.285, 0, wool, 8).rotation.z = Math.PI / 2;
  }
  box(g, 0.32, 0.025, 0.23, 0, 0.59, 0, hem).rotation.y = -0.16;
  cyl(g, 0.24, 0.19, 0.15, 0.32, 0, 0.65, tin, 10);
  cyl(g, 0.19, 0.19, 0.015, 0.32, 0.15, 0.65, hide, 10);
  return batchSolids(g, [wool, hem, hide, tin]);
}

/** Short sprays over the capstones, with longer runners down the face of the rubble. */
export function ivy(window: boolean) {
  const g = new THREE.Group();
  const deep = mat('#275049'), sage = mat('#658345'), tips = mat('#a9ad50'), stem = mat('#453d2b');
  const start = window ? 1.43 : -1.39;
  for (let i = -1; i <= 1; i++) {
    const x = start + i * 0.32;
    const count = i ? 5 : 10;
    const z = window ? -0.53 : 0.63;
    box(g, 0.058, 0.25 * count, 0.09, x, 4.04 - 0.25 * count, z, stem);
    for (let j = 0; j < count; j++) {
      const side = (i + j) % 2 ? 1 : -1;
      const radius = 0.24 - j * 0.01;
      const leaf = box(g, radius * 1.3, radius * 1.3, 0.09, x + side * 0.1, 3.86 - 0.25 * j, z * (1.06 + i * 0.05), j === 0 ? tips : (i + j) % 3 ? sage : deep);
      leaf.rotation.set(-0.24, side * 0.28, 0.74 + side * 0.19);
    }
    for (const side of [-1, 1]) box(g, 0.43, 0.11, 0.45, x, 4.01 + 0.03 * i, 0.28 * side, side === i ? tips : sage).rotation.y = x;
  }
  return batchSolids(g, [deep, sage, tips, stem]);
}
