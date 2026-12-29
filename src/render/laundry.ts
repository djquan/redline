import * as THREE from 'three';
import type { Placed } from '../world/props';
import type { Beast } from './beasts';
import { UNIT } from './ground';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** The washer on the floor is built from the same parts as the one that got away. */
export function washer(enamel = '#ccd9cb') {
  const root = new THREE.Group(), drum = new THREE.Group();
  const shell = mat(enamel), ink = mat('#212f41'), chrome = mat('#bcc3c9'), iris = mat('#1d4756');
  const red = mat('#ee6349'), white = mat('#ffffea'), sock = mat('#ffb437');
  box(root, 1.74, 1.91, 1.48, 0, 0.14, 0, shell);
  box(root, 1.77, 0.11, 1.55, 0, 1.98, 0, white);
  box(root, 1.58, 0.33, 0.07, 0, 1.57, 0.74, ink);
  box(root, 0.64, 0.21, 0.07, -0.41, 1.63, 0.8, chrome);
  box(root, 0.28, 0.08, 0.04, -0.41, 1.74, 0.85, ink);
  for (const [i, x] of [0.16, 0.45, 0.64].entries()) {
    const r = i === 0 ? 0.13 : 0.057;
    cyl(root, r, r, 0.11, x, 1.68, 0.82, [white, red, sock][i]!, 10).rotation.x = Math.PI / 2;
  }
  for (const [i, r] of [0.665, 0.582, 0.51].entries()) {
    cyl(root, r, r, 0.12, 0, 0.82, 0.76 + i * 0.055, [ink, chrome, iris][i]!, 18).rotation.x = Math.PI / 2;
  }
  drum.name = 'washer-drum';
  drum.position.set(0, 0.88, 0.95);
  root.add(drum);
  for (let i = 0; i < 7; i++) {
    const a = (i + 0.5) * 2 * Math.PI / 7;
    box(drum, 0.24, 0.11, 0.036, Math.sin(a) * 0.38, Math.cos(a) * 0.38 - 0.055, 0, i === 4 ? sock : white).rotation.z = -a;
  }
  box(drum, 0.18, 0.43, 0.05, -0.06, -0.24, 0.02, red).rotation.z = -0.42;
  box(drum, 0.21, 0.16, 0.05, 0.07, 0.036, 0.025, red);
  for (const x of [-0.64, 0.64]) for (const z of [-0.54, 0.54]) cyl(root, 0.11, 0.14, 0.17, x, 0, z, ink, 8);
  const palette = [shell, ink, chrome, iris, white, red, sock];
  batchSolids(drum, palette);
  batchSolids(root, palette);
  return { root, drum };
}

/** Fixed machines share one housing and one moving drum. Keep nearby
 * machines together so a close shot can still cull the other walls. */
export function washerBanks(set: THREE.Group, cells: readonly Placed[]) {
  const { root, drum } = washer();
  const body = root.children.find(o => o instanceof THREE.Mesh)!;
  const rotor = drum.children.find(o => o instanceof THREE.Mesh)!;
  const rows = new Map<string, number[]>();
  const positions = cells.map(({ x, y, turn }, i) => {
    const key = Math.floor(x / 8) + ',' + Math.floor(y / 8);
    const row = rows.get(key) ?? [];
    row.push(i);
    rows.set(key, row);
    return new THREE.Matrix4().makeRotationY(-(turn ?? 0) * Math.PI / 2).setPosition((x + 0.5) * UNIT, 0, (y + 0.5) * UNIT);
  });
  const banks = Array.from(rows.values(), indices => {
    const shells = new THREE.InstancedMesh(body.geometry, body.material, indices.length);
    const drums = new THREE.InstancedMesh(rotor.geometry, rotor.material, indices.length);
    shells.name = 'washer-bank';
    drums.name = 'spinning-drums';
    for (const mesh of [shells, drums]) mesh.castShadow = mesh.receiveShadow = true;
    drums.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    indices.forEach((i, slot) => shells.setMatrixAt(slot, positions[i]!));
    set.add(shells, drums);
    return { drums, indices };
  });
  const matrix = new THREE.Matrix4();
  let previous: number | undefined;
  function spin(time: number) {
    if (time === previous) return;
    previous = time;
    for (const { drums, indices } of banks) {
      for (let slot = 0; slot < indices.length; slot++) {
        const i = indices[slot]!;
        matrix.makeRotationZ(-time * (0.68 + (i % 5) * 0.27) - i * 1.15);
        matrix.setPosition(drum.position).premultiply(positions[i]!);
        drums.setMatrixAt(slot, matrix);
      }
      drums.instanceMatrix.needsUpdate = true;
    }
  }
  spin(0);
  return spin;
}

export function runaway(enamel: string): Beast {
  const { root, drum } = washer(enamel);
  root.name = 'runaway';
  const lamp = glow('#ff502c', 1.4);
  for (const x of [-0.52, -0.31]) box(root, 0.095, 0.12, 0.06, x, 1.68, 0.89, lamp);
  return { root, reach: 1.01, tick(time, mood, since) {
    const down = mood === 'dead' || mood === 'prone';
    const slam = mood === 'attack' ? Math.sin(Math.min(1, since / 0.48) * Math.PI) : 0;
    const jog = mood === 'walk' ? Math.sin(time * 14) : 0;
    const tilt = down ? Math.min(1, since * 3.2) : 0;
    root.rotation.x = slam * 0.54 - tilt * Math.PI / 2;
    root.rotation.z = jog * 0.18 + (mood === 'hurt' ? Math.sin(since * 23) * Math.max(0, 0.27 - since) : 0);
    root.position.y = 0.76 * Math.sin(tilt * Math.PI / 2) + Math.abs(jog) * 0.18 + slam * 0.51;
    root.position.z = slam * 0.34 + tilt * 0.88;
    drum.rotation.z = down ? 0 : -time * 2.5 - (mood === 'attack' ? Math.min(1, since / 0.48) * 2 * Math.PI : 0);
    lamp.emissiveIntensity = down ? 0 : 1.2 + 0.5 * Math.sin(time * 5);
  } };
}

export function soapBox() {
  const g = new THREE.Group(), blue = mat('#42a8b6'), white = mat('#f9e6b2');
  box(g, 2.73, 3.86, 1.6, 0, 0, 0, blue);
  box(g, 2.45, 2.06, 0.12, 0, 1.52, 0.8, sign([{ text: 'SOAP', size: 152 }, { text: '   25¢', size: 119 }], 2.45, 2.06, '#c73d2b'));
  box(g, 2.39, 0.65, 0.18, 0, 0.48, 0.8, white);
  box(g, 1.77, 0.37, 0.14, 0, 0.55, 0.87, mat('#24343e'));
  return g;
}
