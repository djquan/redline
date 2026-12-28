import * as THREE from 'three';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** The wings have two folds. The brass tow drum sits between them, running its line through the bill. */
export function redKite(tint: string): Beast {
  const root = new THREE.Group(), body = new THREE.Group();
  root.name = 'red-kite';
  body.name = 'tow-drum';
  root.add(body);
  const red = mat(tint), scarlet = mat('#ff7140'), coal = mat('#272231'), gold = mat('#ffad34');
  const cream = mat('#fff2c1'), slate = mat('#39415a'), lens = glow('#ffd632', 1.15);
  const papers = [red, scarlet, coal, gold, cream, slate];
  const wings: { s: number; arm: THREE.Group; tip: THREE.Group }[] = [];
  cyl(body, 0.4, 0.23, 0.91, 0, -0.4, 0, coal, 8).rotation.x = Math.PI / 2;
  cyl(body, 0.34, 0.34, 0.86, 0, -0.38, 0.08, gold, 10).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(), tip = new THREE.Group();
    arm.name = 'kite-fold-' + s;
    tip.name = 'kite-tip-' + s;
    arm.position.set(s * 0.39, 0.12, 0.01);
    tip.position.set(s * 0.61, 0, -0.04);
    body.add(arm); arm.add(tip);
    wings.push({ s, arm, tip });
    cyl(body, 0.24, 0.24, 0.16, s * 0.44, -0.03, 0.08, slate, 10).rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const x = s * (0.076 + 0.12 * i);
      box(arm, 0.165, 0.046, 0.98 - i * 0.08, x, i % 2 * 0.025, -0.08 + i * 0.032, i % 2 ? red : scarlet).rotation.z = s * (i % 2 ? -0.34 : 0.34);
      box(arm, 0.135, 0.046, 0.07, x, 0.047, -0.21 + i * 0.05, cream);
      box(tip, 0.15, 0.055, 0.8 - i * 0.08, x, 0, -0.02 - i * 0.02, i === 2 ? cream : i === 4 ? coal : red).rotation.y = s * 0.29;
    }
    box(arm, 0.76, 0.12, 0.16, s * 0.29, -0.04, 0.26, coal);
    box(tip, 0.69, 0.09, 0.12, s * 0.3, -0.03, 0.26, gold).rotation.y = s * 0.42;
    box(body, 0.21, 0.13, 0.81, s * 0.22, -0.05, -0.67, red).rotation.y = -s * 0.28;
    box(body, 0.08, 0.24, 0.08, s * 0.13, -0.36, 0.02, gold);
    box(body, 0.12, 0.07, 0.26, s * 0.14, -0.37, 0.12, coal);
    batchSolids(tip, papers);
    batchSolids(arm, papers);
  }
  const head = new THREE.Group();
  head.name = 'kite-head';
  head.position.set(0, 0.26, 0.39);
  body.add(head);
  cyl(head, 0.24, 0.33, 0.45, 0, -0.19, 0, red, 7);
  box(head, 0.63, 0.18, 0.35, 0, -0.03, 0.16, coal);
  for (const s of [-1, 1]) box(head, 0.14, 0.085, 0.09, s * 0.18, 0.024, 0.32, lens).rotation.z = s * 0.31;
  cyl(head, 0.025, 0.16, 0.46, 0, -0.3, 0.41, gold, 5).rotation.x = 1.86;
  box(head, 0.08, 0.16, 0.085, 0, -0.29, 0.59, coal).rotation.x = 0.25;
  batchSolids(head, papers);
  batchSolids(body, papers);
  return { root, reach: 1.35, tick(time, mood, since) {
    const down = mood === 'dead' || mood === 'prone' ? Math.min(1, since * 4.1) : 0;
    const fly = 1 - down, beat = time * (mood === 'walk' ? 10 : 4.8);
    const strike = mood === 'attack' ? Math.sin(Math.min(1, since / 0.49) * Math.PI) : 0;
    body.position.y = 0.33 + fly * (1.18 + 0.14 * Math.sin(beat - 1.4));
    body.rotation.x = (mood === 'walk' ? 0.32 : 0.08) + strike * 0.46 - down * 0.23;
    body.rotation.z = down * 1.15 + (mood === 'hurt' ? Math.max(0, 0.54 - since) * Math.sin(24 * since) : 0);
    head.rotation.y = fly * (1 - strike) * 0.19 * Math.sin(time * 1.17);
    head.position.z = 0.39 + 0.26 * strike;
    for (const { s, arm, tip } of wings) {
      arm.rotation.z = s * (fly * (0.28 + Math.sin(beat) * 0.49 + 0.65 * strike) + down * 1.49);
      tip.rotation.z = s * (fly * (-0.46 + Math.sin(beat - 1) * 0.47) - down * 2.92);
    }
    lens.emissiveIntensity = (1.15 + 0.9 * strike) * fly;
  } };
}
