import * as THREE from 'three';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** A lamprey with brass teeth. Its tail follows the bend in its neck, one joint at a time. */
export function wireEel(tint: string): Beast {
  const root = new THREE.Group(), head = new THREE.Group(), jaw = new THREE.Group();
  root.name = 'wire-eel';
  root.add(head);
  head.add(jaw);
  jaw.name = 'hook-teeth';
  jaw.position.set(0, -0.13, 0.13);
  const skin = mat(tint), ink = mat('#13243c'), belly = mat('#ffc96b'), copper = mat('#d37335');
  const bone = mat('#ffefc8'), hot = glow('#ff7542', 0.92), eye = glow('#ffdd5a', 1.05);
  const palette = [skin, ink, belly, copper, bone];
  const oval = (g: THREE.Group, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, length: number) => {
    const part = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), m);
    part.castShadow = part.receiveShadow = true;
    part.position.set(x, y, z);
    part.scale.set(w, h, length);
    g.add(part);
    return part;
  };
  oval(head, skin, 0, 0.06, 0.14, 0.46, 0.36, 0.55);
  oval(head, ink, 0, -0.07, 0.34, 0.42, 0.12, 0.38);
  oval(jaw, belly, 0, 0, 0.18, 0.39, 0.13, 0.39);
  for (const side of [-1, 1]) {
    oval(head, ink, side * 0.33, 0.13, 0.38, 0.16, 0.18, 0.17);
    oval(head, eye, side * 0.41, 0.15, 0.46, 0.075, 0.074, 0.08);
    box(head, 0.32, 0.084, 0.21, side * 0.31, 0.25, 0.39, copper).rotation.z = side * 0.47;
    for (let i = 0; i < 3; i++) {
      const x = side * (0.08 + 0.105 * i), z = 0.65 - 0.066 * i;
      cyl(head, 0.061, 0.011, 0.18, x, -0.211, z, bone, 5).rotation.x = -0.22;
      cyl(jaw, 0.012, 0.063, 0.14, x, 0.045, z - 0.18, copper, 5);
    }
    oval(head, copper, side * 0.4, -0.02, -0.24, 0.13, 0.27, 0.33).rotation.z = -side * 0.83;
  }
  batchSolids(jaw, palette);
  batchSolids(head, palette);

  const spine = Array.from({ length: 9 }, (_, i) => {
    const rib = new THREE.Group(), r = 0.32 - i * 0.028;
    rib.name = 'ring-' + i;
    oval(rib, skin, 0, 0, 0, r, r, 0.31);
    oval(rib, belly, 0, -0.42 * r, 0, r * 0.85, r * 0.67, 0.26);
    cyl(rib, r + 0.018, r + 0.018, 0.077, 0, -0.0385, 0, i % 3 ? copper : hot, 10).rotation.x = Math.PI / 2;
    oval(rib, copper, 0, r, -0.05, 0.048, 0.18, 0.11).rotation.x = -0.42;
    if (i === 8) for (const side of [-1, 1]) oval(rib, belly, 0.11 * side, 0, -0.14, 0.074, 0.062, 0.29).rotation.y = -0.47 * side;
    root.add(rib);
    return batchSolids(rib, palette);
  });
  return { root, reach: 1.2, tick(time, mood, since) {
    const beat = time * (mood === 'walk' ? 9.7 : 4.8);
    const snap = mood === 'attack' ? Math.sin(Math.min(1, since * 2.6) * Math.PI) : 0;
    const lift = mood === 'dead' || mood === 'prone' ? 0 : 1;
    const height = 0.36 + lift * (0.75 + Math.sin(beat) * 0.071);
    head.position.set(0.09 * Math.sin(beat), height - 0.17 * snap, 0.28 + snap * 0.52);
    head.rotation.set(0.08 + snap * 0.19, Math.sin(beat) * 0.16, mood === 'hurt' ? -0.5 * Math.max(0, 1 - since * 4) : (1 - lift) * 1.3);
    jaw.rotation.x = 0.22 + 0.13 * Math.cos(beat) + 0.57 * snap;
    hot.emissiveIntensity = lift * (0.68 + snap * 2 + 0.24 * Math.sin(beat));
    for (let i = 0; i < spine.length; i++) {
      const bone = spine[i]!, p = i / 8, a = beat - i * 0.65;
      const x = Math.sin(a) * (0.14 + p * 0.24) * lift;
      const y = 0.29 - p * 0.14 + (height - 0.29) * (1 - Math.sin(p * Math.PI / 2)) - 0.11 * snap * (1 - p);
      bone.position.set(x, y, -0.04 - 1.44 * p + snap * 0.51);
      bone.rotation.set(-0.76 * (1 - p) * lift, lift * 0.56 * Math.cos(a), (1 - lift) * 1.3);
    }
  } };
}
