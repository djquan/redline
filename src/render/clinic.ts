import * as THREE from 'three';
import type { CaseShot } from '../story/director';
import { closeup } from './closeup';
import { houseCat } from './plover';
import { batchSolids, box, mat } from './solids';
import { swatch } from './wardrobe';
import { welcomeDrawing } from './welcome';
import { suitcase } from './window';

function bottles() {
  const { round, panel, finish } = swatch('clinic-bottles');
  for (const side of [-1, 1]) {
    const x = side * 0.19, glass = side > 0 ? '#27bfaa' : '#da722d';
    round(glass, 0.174, 0.174, 0.47, x, 0.255, 0);
    round(glass, 0.08, 0.174, 0.09, x, 0.533, 0);
    round('#ffdf9b', 0.095, 0.087, 0.12, x, 0.635, 0);
    round('#fff8d9', 0.18, 0.18, 0.23, x, 0.28, 0);
    panel('#174670', 0.18, 0.045, 0.024, x, 0.28, 0.18);
  }
  return finish();
}

function chalkPaw() {
  const { oval, panel, finish } = swatch('chalk-paw');
  oval('#4f4357', 0.135, 0.32, 0.13, 0, 0.19, 0);
  panel('#fffbc6', 0.74, 0.093, 0.093, 0.06, -0.03, 0.08, 0.25);
  for (const x of [-0.09, 0, 0.09]) oval('#fff0d9', 0.058, 0.105, 0.075, x, x * 0.25, 0.14);
  return finish();
}

function parade() {
  const line = new THREE.Group();
  line.name = 'market-parade';
  const foot = swatch('roots');
  foot.cord('#92ac37', 0.058, [[0, 0.22, 0], [-0.03, -0.14, 0], [0.11, -0.36, 0], [0.31, -0.34, 0]]);
  foot.oval('#b4db40', 0.19, 0.083, 0.081, 0.2, -0.3, 0).rotation.z = 0.33;
  const root = foot.finish();
  const styles = [0, 1, 2].map(i => {
    const g = suitcase(i), green = mat('#8ac541');
    for (const x of [-1, 1]) box(g, 0.32, 0.14, 0.18, x * 0.12, 1.75, 0.13, green).rotation.z = x * 0.43;
    const colors = g.children.flatMap(part => part instanceof THREE.Mesh ? [part.material] : []);
    return batchSolids(g, colors);
  });
  const ranks = Array.from({ length: 16 }, (_, i) => {
    const bag = styles[i % 3]!.clone(), row = Math.floor(i / 4), col = i % 4;
    const feet = [-1, 1].map(side => {
      const leg = root.clone();
      leg.position.set(side * 0.38, 0, 0);
      bag.add(leg);
      return leg;
    });
    bag.scale.setScalar(0.24 + 0.008 * i);
    bag.rotation.y = 0.48;
    bag.position.set((col - 1.5) * 0.9 + (row % 2 ? 0.15 : -0.15), 0, row * 0.5);
    const y = 0.68 - row * 0.7 + 0.13 * col;
    line.add(bag);
    return { bag, feet, y };
  });
  let time = 0;
  return closeup(line, true, (_, lift, dt, still) => {
    if (!still) time += dt;
    line.position.y = (lift - 1) * 0.8;
    ranks.forEach(({ bag, feet, y }, i) => {
      const step = time * 8 - i * 0.74;
      bag.rotation.z = Math.cos(step) * 0.12;
      bag.position.y = y + Math.abs(Math.sin(step)) * 0.065;
      feet.forEach((leg, j) => { leg.rotation.z = (j ? 1 : -1) * Math.sin(step) * 0.65; });
    });
  });
}

function orangeCat() {
  const cat = houseCat('tonic', '#df7529'), stripe = mat('#95391c'), pupil = mat('#291f37');
  for (const side of [-1, 1]) {
    box(cat, 0.034, 0.074, 0.016, 0.135 * side, 0.786, 0.37, pupil);
    for (const y of [0.64, 0.72]) box(cat, 0.094, 0.042, 0.02, 0.25 * side, y, 0.35, stripe).rotation.z = side * 0.38;
  }
  for (const dx of [-1, 0, 1]) box(cat, 0.044, 0.11, 0.02, dx * 0.07, dx ? 0.923 : 0.898, 0.35, stripe);
  return batchSolids(cat);
}

function missingBoot() {
  const { panel, round, oval, finish } = swatch('lost-boot');
  const brown = '#984330', trim = '#602831';
  panel('#291f37', 2.56, 0.148, 1.07, 0, -0.99, 0);
  oval(brown, 1.13, 0.4, 0.565, -0.35, -0.667, 0);
  round(brown, 0.757, 0.705, 1.61, 0.59, -0.114, 0);
  round(trim, 0.78, 0.78, 0.23, 0.59, 0.59, 0);
  round('#281827', 0.69, 0.69, 0.023, 0.59, 0.707, 0);
  for (const y of [-0.29, -0.04, 0.21]) {
    panel(trim, 1.1, 0.134, 0.2, 0.36, y, 0.636);
    panel('#fdc150', 0.246, 0.19, 0.06, 0.64, y, 0.76);
    panel(trim, 0.147, 0.089, 0.046, 0.64, y, 0.793);
  }
  const boot = finish(), cat = orangeCat(), g = new THREE.Group();
  g.add(boot);
  boot.add(cat);
  cat.scale.setScalar(1.23);
  boot.rotation.set(0.21, -0.15, 0);
  return closeup(g, true, (seconds, lift) => {
    boot.position.x = (1 - lift) * 1.8;
    cat.position.set(0.55, -0.69 + Math.min(1, Math.max(0, seconds - 0.3) * 3.4) * 0.72, -0.05);
    cat.rotation.z = -0.18 * lift;
  });
}

export function clinicCases(shot: CaseShot) {
  const { luggage } = shot;
  if (luggage === 'boot') return missingBoot();
  if (luggage === 'march') return parade();
  const g = new THREE.Group();
  if (luggage === 'sign') {
    const { symbol } = shot;
    const bag = suitcase(0);
    const chalk = box(bag, 1.02, 1.02, 0.04, 0, 0.34, 0.5, welcomeDrawing(symbol));
    chalk.name = 'clinic-' + symbol;
    chalk.rotation.z = -0.08;
    bag.scale.setScalar(1.43);
    bag.position.y = -1.5;
    g.add(bag);
    return closeup(g, true, (_, lift) => {
      g.position.x = (lift - 1) * 1.4;
      g.rotation.set(0.18, 0.49 - 0.36 * lift, -0.08);
    });
  }
  const hum = suitcase(2, 'humming-case'), glass = suitcase(0, 'glass-case'), scratch = suitcase(1, 'scratching-case');
  const tonic = orangeCat(), paw = chalkPaw(), vials = bottles();
  const sorting = luggage === 'sort';
  tonic.scale.setScalar(1.15);
  tonic.position.set(-0.05, 0, 0.21);
  box(hum, 1.08, 0.96, 0.24, 0, 0.22, 0.59, mat('#b98243'));
  box(hum, 1.09, 0.052, 0.25, 0, 1.15, 0.59, mat('#402733'));
  paw.position.set(0, 1.37, 0.59);
  vials.position.set(-0.1, 1.07, 0.32);
  hum.add(tonic);
  glass.add(vials);
  scratch.add(paw);
  const detail = luggage === 'paw' ? scratch : hum;
  if (sorting) {
    hum.position.x = -1.46;
    scratch.position.x = 1.46;
    g.add(hum, glass, scratch);
    g.scale.setScalar(0.9);
  } else {
    g.add(detail);
    g.scale.setScalar(1.32);
  }
  let time = 0;
  return closeup(g, !sorting, (_, lift, dt, still) => {
    if (!still) time += dt;
    g.position.y = (sorting ? -1 : -1.48) - (1 - lift) * 0.48;
    g.rotation.x = 0.135;
    hum.rotation.y = 0.18;
    scratch.rotation.y = -0.18;
    tonic.position.y = 0.2 + (sorting ? 0.22 : 0.79 * lift) + 0.035 * Math.sin(time * 5);
    tonic.rotation.z = 0.11 * Math.sin(time * 3) + 0.09;
    paw.rotation.z = -0.33 + 0.43 * Math.sin(time * 4);
    vials.rotation.z = 0.13 * Math.sin(time * 8);
  });
}
