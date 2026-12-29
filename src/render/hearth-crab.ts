import * as THREE from 'three';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** Low Fell's hermit crabs outgrow chimney pots and move up to whole roofs. */
export function hearthCrab(tint: string): Beast {
  const root = new THREE.Group(), body = new THREE.Group(), roof = new THREE.Group();
  root.name = 'hearth-crab';
  body.name = 'crab-body';
  roof.name = 'borrowed-roof';
  root.add(body);
  body.add(roof);
  const red = mat(tint), coral = mat('#ff8551'), dark = mat('#582434'), eye = mat('#1c1924'), ivory = mat('#fedbb7');
  const timber = mat('#573126'), slate = mat('#394554'), ridge = mat('#596379'), mud = mat('#b9aa86'), glass = glow('#ffd377', 0.8);
  const shell = [red, coral, dark, eye, ivory];
  cyl(body, 0.74, 0.55, 0.5, 0, 0.39, 0, dark, 8);
  cyl(body, 0.69, 0.85, 0.39, 0, 0.68, 0, red, 9);
  for (let i = 0; i < 4; i++) box(body, 0.83 - i * 0.11, 0.073, 0.11, 0, 0.71 - i * 0.073, 0.69 - i * 0.046, ivory);
  for (const side of [-1, 1]) {
    const x = side * 0.42;
    cyl(body, 0.072, 0.1, 0.45, x, 0.76, 0.71, dark, 7).rotation.z = -side * 0.18;
    cyl(body, 0.145, 0.12, 0.2, x + side * 0.04, 1.13, 0.74, ivory, 8);
    box(body, 0.104, 0.14, 0.13, x + side * 0.04, 1.18, 0.829, eye);
  }
  box(roof, 1.36, 0.7, 1.26, 0, 0.9, -0.24, mud);
  box(roof, 1.58, 0.16, 1.48, 0, 0.92, -0.24, timber);
  for (const side of [-1, 1]) {
    box(roof, 0.1, 0.62, 1.36, side * 0.58, 1.01, -0.24, timber);
    box(roof, 0.31, 0.29, 0.08, side * 0.29, 1.17, 0.401, glass);
    box(roof, 0.046, 0.33, 0.1, side * 0.29, 1.16, 0.413, timber);
    for (let i = 0; i < 4; i++) {
      box(roof, 1.77, 0.11, 0.33, 0, 2.02 - 0.145 * i, -0.24 + side * (0.105 + i * 0.23), i % 2 ? slate : ridge).rotation.x = 0.59 * side;
    }
  }
  box(roof, 0.28, 0.72, 0.25, 0.49, 1.61, -0.6, timber);
  box(roof, 0.34, 0.12, 0.34, 0.49, 2.3, -0.6, mud);
  batchSolids(roof, [timber, slate, ridge, mud]);
  const legs: { leg: THREE.Group; phase: number }[] = [];
  const claws: { arm: THREE.Group; thumb: THREE.Group; side: number }[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const leg = new THREE.Group();
      leg.name = 'leg-' + side + '-' + i;
      leg.position.set(side * 0.48, 0.58, 0.25 - i * 0.35);
      leg.rotation.y = side * (i - 0.5) * 0.47;
      body.add(leg);
      box(leg, 0.63, 0.13, 0.14, 0.28 * side, 0.018, 0, red).rotation.z = 0.27 * side;
      box(leg, 0.15, 0.64, 0.14, 0.66 * side, -0.46, 0, coral).rotation.z = side * 0.37;
      cyl(leg, 0.084, 0.023, 0.19, 0.79 * side, -0.58, 0, dark, 6);
      batchSolids(leg, shell);
      legs.push({ leg, phase: i * Math.PI + (side < 0 ? Math.PI : 0) });
    }
    const arm = new THREE.Group(), thumb = new THREE.Group();
    arm.name = 'chela-' + side;
    thumb.name = 'pincer';
    body.add(arm); arm.add(thumb);
    arm.position.set(side * 0.73, 0.57, 0.49);
    arm.scale.setScalar(side < 0 ? 1.05 : 0.83);
    box(arm, 0.18, 0.25, 0.49, side * 0.08, -0.03, 0.11, dark);
    box(arm, 0.44, 0.42, 0.51, side * 0.09, 0, 0.42, red).rotation.x = -0.18;
    box(arm, 0.29, 0.17, 0.48, side * 0.09, 0.04, 0.78, coral).rotation.x = -0.19;
    thumb.position.set(side * 0.09, 0.33, 0.5);
    box(thumb, 0.27, 0.14, 0.52, 0, 0.01, 0.22, coral).rotation.x = 0.17;
    box(thumb, 0.16, 0.13, 0.13, 0, -0.11, 0.44, ivory);
    batchSolids(arm, shell);
    claws.push({ arm, thumb, side });
  }
  batchSolids(body, shell);
  return { root, reach: 1.68, tick(time, mood, since) {
    const slump = mood === 'prone' || mood === 'dead' ? Math.min(1, since * 4) : 0;
    const walk = mood === 'walk' ? time * 14 : 0;
    const strike = mood === 'attack' ? Math.sin(Math.min(1, since / 0.48) * Math.PI) : 0;
    const breathe = (1 - slump) * Math.sin(time * 2.6);
    body.position.y = 0.028 * breathe + Math.abs(Math.sin(walk)) * 0.07 - slump * 0.34;
    body.rotation.x = -strike * 0.15;
    roof.rotation.z = 0.071 + Math.sin(walk) * 0.057 + slump * 0.56 + (mood === 'hurt' ? Math.sin(21 * since) * Math.max(0, 0.34 - since) : 0);
    for (const { leg, phase } of legs) {
      leg.rotation.x = walk ? Math.sin(walk + phase) * 0.53 : 0;
      leg.position.y = 0.58 + (walk ? Math.max(0, Math.cos(walk + phase)) * 0.17 : 0);
    }
    for (const { arm, thumb, side } of claws) {
      arm.rotation.y = side * (0.04 * breathe - 0.27 + 0.64 * strike);
      arm.position.z = 0.49 + strike * 0.47;
      arm.rotation.x = -0.18 + slump * 0.64 + strike * 0.33;
      thumb.rotation.x = -0.32 + strike * 0.56 + 0.11 * breathe;
    }
    glass.emissiveIntensity = 0.79 * (1 - slump);
  } };
}
