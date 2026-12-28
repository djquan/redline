import * as THREE from 'three';
import type { Signal } from '../rules/signals';
import { cellCenter } from './fx';
import { box, cyl, mat } from './solids';

const corner = -0.6;
export const signalCap = (at: Signal['at']) => cellCenter(at).add(new THREE.Vector3(corner, 1.8, corner));

/** A railway lantern sits on a corner so the square itself stays walkable. */
export function lantern({ at, lit }: Signal) {
  const group = new THREE.Group();
  group.name = lit ? 'signal-green' : 'signal-gold';
  group.position.copy(cellCenter(at));
  const iron = mat('#26313e'), trim = mat('#e6cca2');
  const light = new THREE.MeshBasicMaterial({ color: lit ? '#5affb4' : '#ffc342', toneMapped: false });
  const x = corner, z = corner;
  cyl(group, 0.18, 0.28, 0.2, x, 0, z, iron);
  cyl(group, 0.08, 0.1, 0.82, x, 0.15, z, trim);
  cyl(group, 0.31, 0.24, 0.18, x, 0.9, z, iron);
  cyl(group, 0.22, 0.22, 0.53, x, 1.08, z, light);
  cyl(group, 0.14, 0.34, 0.19, x, 1.61, z, iron);
  for (const side of [-1, 1]) {
    box(group, 0.10, 0.03, 1.8, 0.85 * side, 0.07, 0, light);
    box(group, 1.6, 0.03, 0.10, 0, 0.07, 0.85 * side, light);
  }
  // The floating diamond disappears once the lamp has been switched on.
  if (!lit) {
    const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), light);
    mark.scale.y = 1.65;
    mark.position.set(x, 2.54, z);
    group.add(mark);
  }
  return group;
}
