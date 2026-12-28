import * as THREE from 'three';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** The lamp state is also the state of the armour when a fight is restaged. */
export function shedPlates(root: THREE.Object3D, lit: number) {
  const loose: { plate: THREE.Object3D; side: number }[] = [];
  for (const side of [-1, 1]) {
    const number = side === -1 ? 1 : 2;
    const plate = root.getObjectByName('drum-plate-' + number);
    if (plate?.visible && number <= lit) loose.push({ plate, side });
  }
  return (t: number) => {
    for (const { plate, side } of loose) {
      plate.position.set(side * (0.6 + 5.2 * t), 1.5 + 1.5 * Math.sin(Math.PI * t) - 2.9 * t * t, 0.21 + 2 * t);
      plate.rotation.z = side * (-0.53 - t * 9);
      plate.visible = t < 1;
    }
  };
}

/** The same two flukes on the mooring iron and the little grapnel it casts.
 * The shaft points along local +Z. */
export function grapnel() {
  const hook = new THREE.Group(), iron = mat('#4a5966'), lip = mat('#fff1a8');
  box(hook, 0.16, 0.18, 0.88, 0, -0.09, -0.12, iron);
  box(hook, 0.56, 0.16, 0.12, 0, -0.08, -0.38, lip);
  for (const s of [-1, 1]) {
    box(hook, 0.5, 0.19, 0.15, 0.19 * s, -0.095, 0.21, iron).rotation.y = 0.51 * s;
    cyl(hook, 0.02, 0.16, 0.34, 0.39 * s, -0.17, -0.05, lip, 4).rotation.x = -Math.PI / 2;
  }
  return batchSolids(hook, [iron, lip]);
}

/** A steam capstan that can haul itself ashore. The drum pays out through
 * the mouth, between two articulated arms salvaged from a ship's anchor. */
export function mudhook(tint: string): Beast {
  const root = new THREE.Group(), cap = new THREE.Group(), drum = new THREE.Group();
  root.name = 'mudhook';
  cap.name = 'capstan';
  drum.name = 'winding-drum';
  const paint = mat(tint), copper = mat('#d98645'), iron = mat('#2c3440'), rust = mat('#8b4833');
  const cream = mat('#ffdc90'), dark = mat('#1c1b29'), lamp = glow('#ff962c', 1.44);
  const palette = [paint, copper, iron, rust, cream, dark];
  root.add(cap);
  cap.add(drum);
  cap.position.y = 0.52;
  cyl(cap, 0.78, 0.86, 0.31, 0, 0, 0, iron, 10);
  cyl(cap, 0.89, 0.91, 0.14, 0, 0.29, 0, copper, 10);
  cyl(cap, 0.85, 0.86, 0.86, 0, 0.43, 0, paint, 10);
  cyl(cap, 0.94, 0.95, 0.11, 0, 1.29, 0, copper, 10);
  cyl(cap, 0.58, 0.88, 0.31, 0, 1.4, 0, paint, 10);
  cyl(cap, 0.64, 0.64, 0.11, 0, 1.7, 0, iron, 10);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.091, 6, 14), copper);
  ring.position.y = 2.12;
  cap.add(ring);
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) * Math.PI / 5;
    cyl(cap, 0.06, 0.06, 0.23, 0.85 * Math.sin(a), 0.29, 0.85 * Math.cos(a), cream, 5);
  }
  box(cap, 1.13, 0.65, 0.52, 0, 0.18, 0.73, dark);
  drum.position.set(0, 0.49, 0.95);
  for (let i = -3; i <= 3; i++) {
    cyl(drum, 0.25, 0.25, 0.119, i * 0.134, -0.059, 0, i % 2 ? rust : copper, 10).rotation.z = Math.PI / 2;
  }
  box(drum, 0.88, 0.07, 0.09, 0, 0.16, 0.16, cream);
  batchSolids(drum, palette);
  const pincers: THREE.Group[] = [];
  const feet: { boot: THREE.Group; side: number; front: number }[] = [];
  for (const s of [-1, 1]) {
    const plate = new THREE.Group();
    plate.name = 'drum-plate-' + (s === -1 ? 1 : 2);
    plate.position.set(0.6 * s, 1.5, 0.21);
    plate.rotation.z = -0.53 * s;
    box(plate, 0.76, 0.21, 1.04, 0, -0.06, 0, copper);
    box(plate, 0.69, 0.18, 0.98, 0, 0.11, 0, cream);
    cyl(plate, 0.19, 0.21, 0.16, 0, 0.29, 0, iron, 6);
    cyl(plate, 0.1, 0.1, 0.08, 0, 0.45, 0, copper, 6);
    cap.add(batchSolids(plate, palette));
    for (const [r, z, m] of [[0.26, 0.75, copper], [0.2, 0.82, dark], [0.156, 0.87, lamp]] as const) {
      cyl(cap, r, r, 0.11, s * 0.36, 1.01, z, m, 10).rotation.x = Math.PI / 2;
    }
    const arm = new THREE.Group();
    arm.name = 'fluke';
    arm.position.set(s * 0.81, 0.78, 0);
    cap.add(arm);
    box(arm, 0.31, 0.96, 0.31, 0.18 * s, -0.84, 0.22, iron).rotation.x = -0.43;
    cyl(arm, 0.29, 0.29, 0.39, 0.11 * s, -0.21, 0, copper, 9).rotation.z = Math.PI / 2;
    box(arm, 0.32, 0.27, 0.81, s * 0.18, -0.72, 0.64, paint).rotation.x = -0.38;
    cyl(arm, 0.02, 0.3, 0.79, s * 0.18, -0.49, 1.1, cream, 4).rotation.x = 0.62;
    pincers.push(batchSolids(arm, palette));
    for (const front of [-1, 1]) {
      const boot = new THREE.Group();
      boot.name = 'mud-boot';
      box(boot, 0.48, 0.26, 0.78, 0, 0, 0, iron);
      box(boot, 0.51, 0.11, 0.52, 0, 0.24, 0.09, rust);
      cyl(boot, 0.16, 0.18, 0.46, 0, 0.28, 0, copper, 8);
      boot.position.x = s * 0.57;
      root.add(boot);
      feet.push({ boot: batchSolids(boot, palette), side: s, front });
    }
  }
  batchSolids(cap, palette);
  return { root, reach: 1.57, tick(time, mood, since) {
    const down = mood === 'prone' || mood === 'dead' ? 1 : 0;
    const strike = mood === 'attack' ? Math.sin(Math.min(1, since / 0.51) * Math.PI) : 0;
    const walk = mood === 'walk' ? time * 10 : 0;
    cap.rotation.x = down * -1.15 + strike * 0.25;
    cap.rotation.z = mood === 'hurt' ? Math.sin(22 * since) * 0.22 : 0.042 * Math.sin(walk);
    cap.position.y = 0.53 + 0.034 * Math.cos(2.1 * time) + 0.18 * down;
    drum.rotation.x = 8 * strike + time * 0.36 * (1 - down);
    lamp.emissiveIntensity = (1 - down) * (1.4 + 2 * strike);
    for (const arm of pincers) {
      arm.rotation.x = 0.21 * down - 0.55 * strike + 0.06 * Math.cos(time * 2);
      arm.rotation.y = Math.sign(arm.position.x) * (down * 0.57 - strike * 0.3);
      arm.position.z = 0.07 + 0.44 * strike;
    }
    for (const { boot, side, front } of feet) {
      boot.position.y = walk ? 0.19 * Math.max(0, Math.cos(walk) * side * front) : 0;
      boot.position.z = front * (0.51 + 0.27 * side * Math.sin(walk));
    }
  } };
}
