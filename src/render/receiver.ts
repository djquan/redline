import * as THREE from 'three';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** A wind-up telephone. Two tape spools turn in opposite directions above a
 * bakelite case. The listening horns fold in when the mechanism runs down. */
export function receiver(tint: string): Beast {
  const root = new THREE.Group(), motor = new THREE.Group(), neck = new THREE.Group(), head = new THREE.Group(), jaw = new THREE.Group();
  root.name = 'receiver';
  motor.name = 'tape-deck';
  head.name = 'listening-head';
  neck.name = 'flex';
  jaw.name = 'lower-jaw';
  root.add(motor);
  motor.add(neck, head);
  head.add(jaw);
  jaw.position.set(0, -0.15, 0.22);
  const enamel = mat(tint), ink = mat('#171831'), black = mat('#0b0b19'), brass = mat('#e49949');
  const bone = mat('#ffdd99'), brown = mat('#744131'), jade = mat('#386878'), cream = mat('#fff2d5');
  const led = glow('#ff5b36', 0.74), eye = glow('#ffdf69', 1.41);
  const palette = [enamel, ink, black, brass, bone, brown, jade, cream];
  const oval = (group: THREE.Group, color: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 9), color);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const wheel = (group: THREE.Group, x: number, y: number, z: number, r: number, depth: number, m: THREE.Material) => {
    const part = cyl(group, r, r, depth, x, y - depth / 2, z, m, 24);
    part.rotation.x = Math.PI / 2;
    return part;
  };

  oval(motor, ink, 0, 0.01, -0.17, 1.04, 0.66, 1.12);
  box(motor, 1.92, 0.25, 1.86, 0, -0.39, -0.16, brass);
  box(motor, 1.91, 0.34, 1.83, 0, -0.12, -0.16, enamel);
  for (let i = -4; i <= 4; i++) box(motor, 0.071, 0.16, 0.086, i * 0.165, -0.026, 0.76, i % 2 ? bone : led);
  const spools: THREE.Group[] = [], ears: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const reel = new THREE.Group();
    reel.name = 'take-up-' + s;
    motor.add(reel);
    reel.position.set(0.68 * s, 1.12, -0.65);
    wheel(reel, 0, 0, 0, 0.76, 0.44, black);
    for (const z of [-0.25, 0.25]) {
      wheel(reel, 0, 0, z, 0.82, 0.095, brass);
      wheel(reel, 0, 0, 1.26 * z, 0.74, 0.063, bone);
      for (let k = 0; k < 6; k++) {
        const angle = Math.PI * k / 3;
        wheel(reel, Math.cos(angle) * 0.47, Math.sin(angle) * 0.47, z * 1.36, 0.163, 0.053, black);
      }
      wheel(reel, 0, 0, 1.4 * z, 0.21, 0.15, ink);
      wheel(reel, 0, 0, 1.75 * z, 0.12, 0.08, led);
    }
    box(motor, 0.26, 1.06, 0.42, s * 0.63, 0.06, -0.73, brown);
    spools.push(batchSolids(reel, palette));

    const horn = new THREE.Group();
    horn.name = 'horn-' + s;
    head.add(horn);
    horn.position.set(0.52 * s, 0.11, -0.15);
    cyl(horn, 0.18, 0.15, 0.5, 0, 0, 0, ink);
    cyl(horn, 0.41, 0.17, 0.39, 0, 0.43, 0, brass);
    cyl(horn, 0.43, 0.44, 0.12, 0, 0.8, 0, bone);
    cyl(horn, 0.35, 0.35, 0.04, 0, 0.91, 0, black);
    cyl(horn, 0.14, 0.18, 0.085, 0, 0.93, 0, led);
    ears.push(batchSolids(horn, palette));
  }
  oval(head, enamel, 0, 0.09, -0.03, 0.73, 0.57, 0.64);
  oval(head, black, 0, -0.05, 0.45, 0.59, 0.23, 0.58);
  oval(jaw, brass, 0, -0.14, 0.21, 0.59, 0.16, 0.58);
  oval(jaw, ink, 0, -0.04, 0.21, 0.54, 0.09, 0.52);
  for (const s of [-1, 1]) {
    wheel(head, s * 0.32, 0.24, 0.5, 0.294, 0.18, brass);
    wheel(head, s * 0.32, 0.24, 0.61, 0.242, 0.095, black);
    wheel(head, s * 0.32, 0.24, 0.67, 0.151, 0.06, eye);
    box(head, 0.069, 0.21, 0.078, s * 0.32, 0.136, 0.674, ink);
    box(head, 0.61, 0.117, 0.28, s * 0.35, 0.41, 0.61, enamel).rotation.z = s * 0.31;
    for (let i = 0; i < 3; i++) {
      const x = s * (0.09 + 0.158 * i), z = 0.946 - i * 0.088;
      cyl(head, 0.085, 0.015, 0.248, x, -0.319, z, cream, 6);
      cyl(jaw, 0.016, 0.085, 0.189, x, -0.086, z - 0.22, bone, 6);
    }
  }
  const sleeves: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) {
    const link = new THREE.Group();
    link.name = 'flex-' + i;
    cyl(link, 0.38, 0.4, 0.33, 0, -0.16, 0, i % 2 ? ink : jade, 10);
    cyl(link, 0.423, 0.42, 0.073, 0, 0.04, 0, i === 2 || i === 5 ? led : brass, 10);
    neck.add(link);
    sleeves.push(link);
  }
  const legs: THREE.Group[] = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const leg = new THREE.Group();
    root.add(leg);
    leg.name = 'jack-' + x + '-' + z;
    oval(leg, enamel, 0, -0.16, 0, 0.31, 0.39, 0.29);
    cyl(leg, 0.15, 0.16, 0.57, x * 0.11, -0.78, z * 0.1, brass);
    cyl(leg, 0.25, 0.31, 0.21, x * 0.11, -0.86, z * 0.1, ink);
    for (const toe of [-1, 1]) box(leg, 0.15, 0.13, 0.41, x * 0.11 + toe * 0.13, -0.86, 0.21 + z * 0.1, bone);
    legs.push(batchSolids(leg, palette));
  }
  batchSolids(jaw, palette);
  batchSolids(head, palette);
  batchSolids(motor, palette);
  let recording = false, wide = false;
  return {
    root, reach: 1.88,
    wind(active, cross) { recording = active; wide = cross; },
    tick(t, mood, since) {
      const flat = mood === 'dead' || mood === 'prone', moving = mood === 'walk';
      const sting = mood === 'hurt' ? Math.max(0, 1 - since * 3.2) : 0;
      const snap = mood === 'attack' ? Math.sin(Math.min(1, since / 0.48) * Math.PI) : 0;
      const step = moving ? t * 9.7 : 0;
      motor.position.y = flat ? 0.42 : 0.91 + Math.sin(t * 3) * 0.052 + Math.abs(Math.cos(step)) * 0.046;
      motor.rotation.x = flat ? -0.99 : sting * -0.16;
      motor.rotation.z = flat ? 0.31 : moving ? 0.087 * Math.cos(step) : 0.029 * Math.sin(3.1 * t);
      for (const [i, leg] of legs.entries()) {
        const s = i < 2 ? -1 : 1, z = i % 2 ? 1 : -1;
        const swing = moving ? Math.sin(step) * s * z : 0;
        leg.position.set(s * (flat ? 1.13 : 0.89), flat ? 0.45 : 0.86 + Math.max(0, swing) * 0.34, z * 0.64 - 0.14 + (moving ? Math.cos(step) * s * z * 0.36 : 0));
        leg.rotation.z = flat ? s * 1.28 : s * 0.12;
      }
      for (const [i, spool] of spools.entries()) {
        const s = i ? 1 : -1;
        spool.rotation.z = flat ? 0 : s * t * (recording ? wide ? 4.5 : 2.62 : 0.38);
        ears[i]!.rotation.z = s * (flat ? -1.81 : -1.2 + snap * 0.7 + Math.sin(t * 3 + i) * 0.06);
        ears[i]!.rotation.x = 0.38 + 0.39 * snap;
      }
      led.emissiveIntensity = flat ? 0.06 : recording ? 1.86 + 0.36 * Math.cos(5 * t) : 0.36;
      eye.emissiveIntensity = flat ? 0.04 : 1.41 + snap;
      const turn = 0.11 * Math.sin(t * 2.42);
      head.position.set(turn, flat ? 0.27 : 1.28 + Math.sin(t * 3.12) * 0.1 - 0.62 * snap, 0.69 + 0.94 * snap - 0.2 * sting);
      head.rotation.set(0.05 + sting * -0.28 + snap * 0.22, turn * 1.55, sting * 0.29);
      jaw.rotation.x = 0.14 + (flat ? 0 : Math.sin(t * 3.1) * 0.072 + 0.69 * snap);
      for (const [i, sleeve] of sleeves.entries()) {
        const f = i / sleeves.length;
        sleeve.position.set(turn * f, head.position.y * f, -0.11 + f * f * head.position.z);
        sleeve.rotation.x = Math.atan2(2 * f * head.position.z, head.position.y);
      }
    },
  };
}
