import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** Fin hangs one green light for each animal she sees through the outer gate. */
export function pilotBoat() {
  const group = new THREE.Group();
  group.name = 'channel-boat';
  const oak = mat('#894632'), spruce = mat('#bc7650'), hull = mat('#176c7a'), trim = mat('#ffc252');
  const black = mat('#312745'), linen = mat('#fff0bf'), light = glow('#62ffd7', 1.9);
  const rails = [oak, spruce, hull, trim, black, linen];
  for (let i = -7; i <= 7; i++) {
    const w = 2.04 - Math.max(0, Math.abs(i) - 4) ** 2 * 0.137;
    const z = i * 0.35;
    box(group, w, 0.6, 0.36, 0, -0.74, z, hull);
    box(group, w - 0.08, 0.14, 0.335, 0, -0.14, z, i % 2 ? oak : spruce);
    for (const side of [-1, 1]) {
      box(group, 0.12, 0.33, 0.35, side * (w - 0.12) / 2, -0.02, z, hull);
      box(group, 0.16, 0.086, 0.35, side * (w - 0.12) / 2, 0.31, z, trim);
    }
  }
  for (const sign of [-1, 1]) {
    const z = 1.78 * sign;
    box(group, 1.42, 0.13, 0.44, 0, 0.31, z, spruce);
    cyl(group, 0.06, 0.085, 2.35, 0.67, 0.39, z, black);
    cyl(group, 0.118, 0.118, 0.16, 0.67, 2.75, z, trim, 8);
    box(group, 0.44, 0.18, 0.06, 0.4, 2.43, z, linen);
    box(group, 0.21, 0.18, 0.06, 0.08, 2.43, z, hull);
    for (const x of [-0.95, 0.95]) {
      const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.105, 6, 14), linen);
      buoy.rotation.y = Math.PI / 2; buoy.position.set(x, 0, sign * 1.19);
      group.add(buoy);
      for (const a of [-1, 1]) box(group, 0.24, 0.221, 0.2, x, -0.11, sign * 1.19 + a * 0.34, trim);
    }
  }
  for (const z of [-1.82, 1.82]) box(group, 0.084, 1.08, 0.09, 1.05, 0.25, z, black);
  box(group, 0.11, 0.083, 3.84, 1.05, 1.28, 0, trim);
  for (let i = 0; i < 4; i++) {
    const z = (1.5 - i) * 0.88;
    cyl(group, 0.02, 0.02, 0.16, 1.05, 1.12, z, black, 5);
    cyl(group, 0.085, 0.26, 0.14, 1.05, 0.98, z, trim, 8);
    cyl(group, 0.16, 0.16, 0.38, 1.05, 0.6, z, black, 8);
    cyl(group, 0.21, 0.21, 0.072, 1.05, 0.55, z, trim, 8);
  }
  batchSolids(group, rails);
  for (let i = 0; i < 4; i++) {
    const lamp = cyl(group, 0.185, 0.185, 0.375, 1.05, 0.61, (1.5 - i) * 0.88, light, 8);
    lamp.name = 'pilot-lamp';
    lamp.visible = false;
  }
  return group;
}

export function tallyLights(boat: THREE.Object3D, count: number) {
  boat.getObjectsByProperty('name', 'pilot-lamp').forEach((lamp, i) => { lamp.visible = i < count; });
}
