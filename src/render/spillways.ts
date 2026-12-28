import * as THREE from 'three';
import { SPILLWAYS } from '../world/spillways';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** These are floor controls, flush with the marble so the party can walk across them. */
export function spillways() {
  const floor = new THREE.Group();
  floor.name = 'first-controls';
  floor.visible = false;
  const brass = mat('#f5b540'), iron = mat('#231f35');
  const colors = SPILLWAYS.map(s => mat(s.color));
  const hub = { x: 22, z: 12.5 };
  for (const [i, socket] of SPILLWAYS.entries()) {
    const x = socket.x * 2 + 1, z = socket.y * 2 + 1;
    const length = Math.hypot(x - hub.x, z - hub.z);
    const slot = new THREE.Group();
    slot.position.set(x, 0.03, z);
    slot.rotation.y = Math.atan2(hub.x - x, hub.z - z);
    floor.add(slot);
    box(slot, 0.39, 0.03, length, 0, 0, length / 2, iron);
    box(slot, 0.19, 0.03, length, 0, 0.01, length / 2, colors[i]!);
    cyl(slot, 1.03, 1.07, 0.12, 0, 0, 0, brass, 16);
    cyl(slot, 0.97, 0.97, 0.11, 0, 0.03, 0, iron, 16);
    cyl(slot, 0.79, 0.83, 0.08, 0, 0.09, 0, colors[i]!, 16);
    for (let n = 0; n <= i; n++) box(slot, 0.1, 0.03, 0.86, 0.28 * (n - i / 2), 0.17, 0, iron);
    const open = new THREE.Group(), light = glow(socket.color, 1.4);
    open.name = 'spillway-' + socket.id;
    open.visible = false;
    box(open, 0.24, 0.026, length, 0, 0.045, length / 2, light);
    cyl(open, 0.88, 0.88, 0.12, 0, 0.09, 0, light, 16);
    for (const side of [-1, 1]) box(open, 0.18, 0.06, 0.83, side * 0.255, 0.2, 0, iron).rotation.y = -side * 0.74;
    slot.add(open);
  }
  cyl(floor, 0.98, 1.12, 0.21, hub.x, 0.03, hub.z, brass, 20);
  cyl(floor, 0.83, 0.9, 0.14, hub.x, 0.21, hub.z, iron, 20);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    box(floor, 0.16, 0.1, 1.18, hub.x, 0.3, hub.z, brass).rotation.y = a / 2;
  }
  return batchSolids(floor, [iron, brass, ...colors]);
}
