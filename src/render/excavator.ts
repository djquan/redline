import * as THREE from 'three';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** Plover Street's foundation puller. The shovel rides on two swinging arms. */
export function excavator(tint: string): Beast {
  const root = new THREE.Group(), cab = new THREE.Group(), boom = new THREE.Group();
  root.name = 'iron-jaw';
  cab.name = 'jaw-cab';
  boom.name = 'jaw-hinge';
  root.add(cab);
  cab.add(boom);
  const enamel = mat(tint), iron = mat('#292a35'), steel = mat('#77828c'), glass = mat('#235061');
  const tooth = mat('#e6d9b7'), red = mat('#ce4934'), headlight = glow('#ffcc6a', 1.3), wire = glow('#5ae7fa');
  const palette = [enamel, iron, steel, glass, tooth, red];
  box(root, 1.68, 0.54, 1.73, 0, 0.16, -0.27, iron);
  for (const side of [-1, 1]) {
    const x = side * 0.94;
    box(root, 0.52, 0.64, 1.96, x, 0.03, -0.25, iron);
    for (let k = 0; k < 8; k++) box(root, 0.55, 0.064, 0.16, x, 0.63, -1.11 + k * 0.246, steel);
    for (const z of [-0.89, -0.25, 0.39]) {
      cyl(root, 0.285, 0.285, 0.13, side * 1.19, 0.28, z, steel, 10).rotation.z = Math.PI / 2;
      cyl(root, 0.142, 0.142, 0.08, side * 1.26, 0.305, z, iron, 6).rotation.z = Math.PI / 2;
    }
  }
  box(cab, 1.87, 0.62, 1.73, 0, 0.68, -0.28, enamel);
  box(cab, 1.91, 0.1, 1.77, 0, 0.77, -0.28, red);
  box(cab, 1.49, 0.76, 1.05, 0, 1.3, -0.46, glass);
  for (const x of [-0.73, 0.73]) for (const z of [-0.96, 0.05]) box(cab, 0.1, 0.79, 0.1, x, 1.3, z, iron);
  box(cab, 0.085, 0.79, 0.11, 0, 1.3, 0.05, steel);
  box(cab, 1.77, 0.14, 1.34, 0, 2.04, -0.45, enamel);
  cyl(cab, 0.12, 0.16, 0.19, 0, 2.18, -0.55, red, 8);
  for (let i = -2; i <= 2; i++) box(cab, 0.094, 0.28, 0.072, i * 0.13, 0.94, 0.59, iron);
  boom.position.set(0, 1.08, 0.15);
  const live = new THREE.Group(), clips = new THREE.Group();
  live.name = 'live-terminals';
  clips.name = 'burnt-clips';
  clips.visible = false;
  boom.add(live, clips);
  for (const side of [-1, 1]) {
    box(cab, 0.33, 0.14, 0.08, side * 0.56, 1.09, 0.6, headlight).rotation.z = 0.19 * side;
    box(boom, 0.18, 0.21, 1.2, side * 1.016, -0.36, 0.45, enamel).rotation.x = 0.46;
    cyl(boom, 0.23, 0.23, 0.21, side * 1.06, -0.105, 0, iron, 10).rotation.z = Math.PI / 2;
    cyl(live, 0.103, 0.103, 0.08, side * 1.174, -0.04, 0, wire, 6).rotation.z = Math.PI / 2;
    const clamp = new THREE.Group();
    clamp.position.set(side * 1.21, 0, 0);
    clamp.rotation.x = -0.45;
    for (const prong of [-1, 1]) {
      box(clamp, 0.11, 0.23, 0.06, 0, -0.12, prong * 0.07, steel);
      box(clamp, 0.12, 0.33, 0.09, 0, 0.07, prong * 0.06, side < 0 ? red : iron).rotation.x = prong * 0.19;
    }
    clips.add(clamp);
    box(boom, 0.116, 0.57, 0.36, side * 1.02, -0.76, 1.05, steel);
  }
  box(boom, 2.1, 0.56, 0.15, 0, -0.75, 0.92, iron).rotation.x = -0.23;
  box(boom, 2.18, 0.13, 0.47, 0, -0.8, 1.11, steel);
  for (let i = -3; i <= 3; i++) {
    box(boom, 0.14, 0.22, 0.055, 0.266 * i, -0.52, 1.009, enamel).rotation.z = 0.48;
    box(boom, 0.2, 0.12, 0.31, 0.312 * i, -0.8, 1.39, tooth).rotation.x = -0.29;
  }
  for (const part of [clips, boom, cab, root]) batchSolids(part, palette);
  return { root, reach: 1.72, tick(time, mood, since) {
    const down = mood === 'dead' || mood === 'prone';
    const flop = down ? Math.min(1, since * 3.6) : 0;
    const scoop = mood === 'attack' ? Math.sin(Math.min(1, since / 0.48) * Math.PI) : 0;
    cab.rotation.x = flop * 0.25 - scoop * 0.13;
    cab.rotation.z = mood === 'hurt' ? Math.sin(since * 21) * Math.max(0, 0.34 - since) : 0;
    cab.position.y = mood === 'walk' ? Math.abs(Math.sin(time * 13)) * 0.066 : -flop * 0.24;
    boom.rotation.x = -0.61 * scoop + (mood === 'idle' ? Math.sin(time * 2) * 0.065 : 0);
    headlight.emissiveIntensity = down ? 0 : 1.3 + scoop;
    wire.emissiveIntensity = down ? 0 : 1.1 + Math.sin(time * 11) * 0.64;
  } };
}
