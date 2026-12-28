import * as THREE from 'three';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** Bell rays skim the surface with a wave running out to the edge of each fin.
 * The small silver bells mark animals that used to pull the divers' lines. */
export function bellRay(tint: string): Beast {
  const root = new THREE.Group(), back = new THREE.Group(), tail = new THREE.Group();
  root.name = 'bell-ray';
  root.add(back);
  back.name = 'mantle';
  tail.name = 'barb';
  back.add(tail);
  tail.position.z = -0.43;
  const blue = mat(tint), deep = mat('#293064'), pearl = mat('#bcf3da'), lemon = mat('#ffb93c'), silver = mat('#cad5ed');
  const charge = glow('#66ffee', 0.85), black = mat('#191736');
  const colors = [deep, blue, pearl, lemon, silver, black];
  function oval(group: THREE.Group, width: number, height: number, length: number, x: number, y: number, z: number, m: THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), m);
    mesh.scale.set(width, height, length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  oval(back, 0.63, 0.28, 0.75, 0, 0, 0.03, blue);
  oval(back, 0.52, 0.21, 0.64, 0, -0.1, 0.14, pearl);
  oval(back, 0.09, 0.21, 0.31, 0, 0.22, -0.21, deep).rotation.x = 0.43;
  oval(back, 0.42, 0.05, 0.1, 0, -0.09, 0.71, black);
  cyl(tail, 0.045, 0.14, 1.12, 0, -0.57, -0.47, deep, 8).rotation.x = -Math.PI / 2;
  cyl(tail, 0.015, 0.092, 0.37, 0, -0.18, -1.12, charge, 5).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 3; i++) box(tail, 0.16, 0.083, 0.07, 0, 0.016, -0.61 - i * 0.13, lemon);
  batchSolids(tail, colors);
  const wings: { side: number; elbow: THREE.Group; tip: THREE.Group }[] = [];
  for (const side of [-1, 1]) {
    oval(back, 0.21, 0.16, 0.25, side * 0.34, 0.11, 0.45, deep);
    oval(back, 0.11, 0.091, 0.082, side * 0.37, 0.17, 0.63, charge);
    oval(back, 0.041, 0.073, 0.029, side * 0.37, 0.18, 0.707, black);
    oval(back, 0.11, 0.095, 0.29, side * 0.46, -0.018, 0.65, blue).rotation.y = side * 0.33;
    const elbow = new THREE.Group(), tip = new THREE.Group();
    elbow.name = 'fin-' + side; tip.name = 'tip-' + side;
    elbow.position.set(side * 0.33, 0, 0.03);
    tip.position.set(side * 0.54, 0, -0.1);
    elbow.add(tip); back.add(elbow);
    for (let i = 0; i < 8; i++) {
      const group = i < 4 ? elbow : tip, x = side * (0.06 + (i % 4) * 0.135);
      const z = -i * 0.055 + (i < 4 ? 0 : 0.1), size = 0.56 - i * i * 0.008;
      oval(group, 0.152, 0.118 - 0.009 * i, size, x, 0, z, i % 3 ? blue : deep);
      oval(group, 0.105, 0.065, 0.095, x, 0.031, z + size - 0.056, i % 3 ? pearl : lemon);
      if (i === 2 || i === 5) oval(group, 0.082, 0.052, 0.098, x, 0.089, z, charge);
    }
    batchSolids(tip, colors);
    batchSolids(elbow, colors);
    wings.push({ side, elbow, tip });
  }
  cyl(back, 0.081, 0.2, 0.24, 0, -0.48, 0.49, silver, 10);
  oval(back, 0.064, 0.08, 0.064, 0, -0.5, 0.49, lemon);
  batchSolids(back, colors);
  return { root, reach: 1.16, tick(time, mood, since) {
    const down = mood === 'dead' || mood === 'prone' ? Math.min(1, since * 3.6) : 0;
    const pulse = mood === 'attack' ? Math.sin(Math.min(1, since / 0.48) * Math.PI) : 0;
    const beat = time * (mood === 'walk' ? 7.8 : 3.4);
    const lift = 1 - down;
    charge.emissiveIntensity = lift * (0.8 + 4 * pulse + 0.2 * Math.sin(beat));
    back.position.y = 0.27 + lift * (0.64 + 0.11 * Math.cos(beat) + 0.09 * pulse);
    back.position.z = pulse * 0.36;
    back.rotation.x = 0.08 * Math.sin(beat) * lift - pulse * 0.15;
    back.rotation.z = mood === 'hurt' ? -0.4 * Math.max(0, 1 - since * 4) : 0;
    tail.rotation.y = lift * 0.29 * Math.sin(beat - 0.61);
    tail.rotation.x = 0.17 * lift + 0.69 * pulse;
    for (const { side, elbow, tip } of wings) {
      elbow.rotation.z = side * lift * (0.45 * Math.sin(beat) + pulse * 0.55);
      tip.rotation.z = side * lift * (0.55 * Math.sin(beat - 1.1) + pulse * 0.27);
    }
  } };
}
