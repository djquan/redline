import type { Counter } from '../story/night-counter';
import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** Three stalls are open. The others have folded their signs down to make beds. */
export function produce(variant: number) {
  const g = new THREE.Group();
  const stripe = mat(variant === 2 ? '#166856' : variant === 3 ? '#d98022' : '#ca3935');
  const white = mat('#fff0cc'), iron = mat('#393b41'), wood = mat('#924b2d'), pine = mat('#d4955b');
  const colors = [mat('#ce3827'), mat('#9abc45'), mat('#efb52b'), mat('#805889')];
  box(g, 5.66, 1.05, 1.62, 0, 0, 0, wood);
  box(g, 5.82, 0.14, 1.8, 0, 1.05, 0, pine);
  for (const x of [-2.76, 2.76]) {
    cyl(g, 0.075, 0.075, 3.66, x, 0, -0.72, iron);
    box(g, 0.085, 0.09, 2.22, x, 3.17, 0.17, iron).rotation.x = 0.28;
  }
  for (let i = 0; i < 10; i++) {
    const shade = i % 2 ? stripe : white, x = (i - 4.5) * 0.59;
    box(g, 0.591, 0.1, 2.5, x, 3.31, 0.18, shade).rotation.x = 0.28;
    box(g, 0.59, 0.33, 0.075, x, 2.67, 1.37, shade);
    cyl(g, 0.29, 0.29, 0.078, x, 2.64, 1.37, shade, 8).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.36, fruit = colors[(i + variant) % colors.length]!;
    box(g, 1.26, 0.24, 1.42, x, 1.19, 0, wood);
    box(g, 1.28, 0.11, 0.11, x, 1.38, 0.72, pine);
    for (let j = 0; j < 9; j++) {
      const apple = cyl(g, 0.15, 0.22, 0.22, x + (j % 3 - 1) * 0.38, 1.41, (Math.floor(j / 3) - 1) * 0.4, fruit, 7);
      apple.rotation.z = 0.26 * Math.sin(j * i);
    }
    box(g, 0.47, 0.24, 0.04, x + 0.24, 1.15, 0.81, white).rotation.z = 0.09 * (i - 2);
  }
  return batchSolids(g, [white, iron, wood, pine, stripe, ...colors]);
}

export function marketSign() {
  const g = new THREE.Group();
  const roof = mat('#284244'), brick = mat('#96503e'), trim = mat('#c49371'), glass = glow('#ffbd70', 0.65);
  box(g, 19.96, 5.02, 1.7, 0, 0, 0, brick);
  box(g, 20.2, 0.28, 2.04, 0, 5.02, 0, roof);
  for (let i = -4; i < 5; i++) {
    const x = i * 2.15;
    box(g, 1.79, 3.36, 0.11, x, 0.28, 0.88, roof);
    for (const u of [-0.39, 0.39]) for (const y of [1.6, 2.62]) box(g, 0.62, 0.83, 0.12, x + u, y, 0.95, glass);
    box(g, 1.88, 0.18, 0.23, x, 3.64, 0.94, trim);
  }
  for (const x of [-9, -3, 3, 9]) {
    box(g, 0.29, 2.66, 0.32, x, 5.15, -0.55, roof);
    box(g, 0.32, 2.65, 0.33, x, 5.16, -1.6, roof).rotation.x = 0.84;
  }
  box(g, 19.2, 2.93, 0.36, 0, 5.34, -0.38, roof);
  box(g, 18.98, 2.71, 0.2, 0, 5.45, -0.14,
    sign([{ text: 'U N I O N   M A R K E T', size: 49, color: '#fff1d1', weight: 900 }], 19, 2.71, '#aa2826'));
  return batchSolids(g, [roof, brick, trim]);
}

/** The same blue phone gains a privacy screen, a copying pen or a pair of horns. */
export function eveningService(name: string) {
  const g = new THREE.Group(), brass = mat('#cb8848'), pine = mat('#32464b'), blue = mat('#21788b');
  const red = mat('#a3263d'), folds = mat('#7b2540'), cream = mat('#ffe4ac'), light = glow('#ffbe56', 0.65);
  g.name = name;
  g.position.set(5, 0, 11);
  const radio = name === 'service-radio', post = name === 'service-post';
  const title = radio ? 'RADIO PLOVER' : post ? 'LETTER TRAIN' : 'NIGHT WINDOW';
  const forward = radio || post ? 0 : 0.88;
  box(g, 2.48, 0.64, 0.57, 0, 2.62, 0.09 + forward, brass);
  box(g, 2.36, 0.51, 0.11, 0, 2.68, 0.39 + forward, sign([{ text: title, size: 75 }], 2.36, 0.51, radio ? '#89213a' : '#12625d'));
  for (const x of [-1.06, 1.06]) cyl(g, 0.065, 0.065, 0.05, x, 2.885, 0.46 + forward, light).rotation.x = Math.PI / 2;
  if (radio) {
    for (const side of [-1, 1]) {
      const horn = new THREE.Group();
      horn.position.set(side * 0.22, 3.53, 0);
      horn.rotation.z = -side * 1.17;
      horn.rotation.y = -side * 0.54;
      cyl(horn, 0.16, 0.19, 0.47, 0, -0.3, 0, pine);
      cyl(horn, 0.53, 0.14, 0.67, 0, 0.17, 0, red);
      cyl(horn, 0.55, 0.55, 0.08, 0, 0.81, 0, brass);
      cyl(horn, 0.48, 0.48, 0.03, 0, 0.88, 0, pine);
      cyl(horn, 0.12, 0.14, 0.19, 0, 0.9, 0, cream);
      g.add(horn);
    }
    cyl(g, 0.06, 0.06, 1.76, 0, 3.13, 0, brass);
    cyl(g, 0.12, 0.11, 0.2, 0, 4.88, 0, light);
  } else if (post) {
    box(g, 2.35, 0.16, 1.26, 0, 1.05, 0.48, brass);
    box(g, 1.79, 0.39, 0.78, 0, 1.21, 0.48, blue);
    box(g, 1.24, 0.19, 0.03, 0, 1.34, 0.88, pine);
    for (let j = 0; j < 6; j++) {
      box(g, 1.11, 0.29, 0.02, 0, 1.14 - 0.225 * j, 1.07 + j * 0.11, cream).rotation.x = -0.45;
      if (j < 5) box(g, 0.42 + (j % 3) * 0.18, 0.04, 0.04, -0.08, 1.29 - 0.225 * j, 1.1 + j * 0.11, pine).rotation.x = -0.45;
    }
    cyl(g, 0.061, 0.05, 1.24, 0.19, 1.31, 1.07, brass).rotation.z = -0.5;
    box(g, 0.21, 0.54, 0.045, 0.54, 2.24, 1.07, red).rotation.z = -0.48;
  } else {
    box(g, 2.49, 0.13, 1.91, 0, 3.21, 0.22, blue);
    for (const side of [-1, 1]) {
      cyl(g, 0.048, 0.048, 3.21, side * 1.1, 0, 1.11, brass);
      for (let j = 0; j < 7; j++) {
        const x = side * (1.02 + 0.06 * (j % 2));
        cyl(g, 0.18, 0.21, 2.61, x, 0.45, j * 0.25 - 0.63, j % 2 ? red : folds, 6);
        cyl(g, 0.191, 0.19, 0.096, x, 0.58, j * 0.25 - 0.63, brass, 6);
      }
    }
  }
  return batchSolids(g, [pine, brass, red, cream, blue, folds]);
}

/** Two gardeners share the shelf over the mail sacks. A paper letter takes
 * the second tin's place when the party sends a seed to Barbara. */
export function porchlight(name: string) {
  const stand = new THREE.Group(), pots = new THREE.Group();
  stand.name = name;
  stand.position.set(24, 0, 11);
  pots.name = 'porchlight-pots';
  stand.add(pots);
  const single = name === 'porchlight-one' || name === 'porchlight-shoot';
  const grown = name === 'porchlight-shoot' || name === 'porchlight-pair';
  const pine = mat('#d78d48'), wood = mat('#713929'), tin = mat('#adc6c5'), paper = mat('#ffefce');
  const red = mat('#c23728'), leaf = mat('#64b939'), newLeaf = mat('#bade40'), blue = mat('#1c7590'), dirt = mat('#4f2f24');
  const ink = [pine, wood, tin, paper, red, leaf, newLeaf, blue, dirt];
  for (const x of [-1.44, 1.44]) {
    box(stand, 0.16, 1.25, 0.15, x, 1.02, 0.91, wood);
    box(stand, 0.14, 0.16, 1.58, x, 2.11, 0.22, wood);
  }
  box(stand, 3.31, 0.11, 1.36, 0, 2.23, 0.26, pine);
  for (let i = 0; i < (single ? 1 : 2); i++) {
    const pot = new THREE.Group();
    pot.position.set(i ? 0.68 : -0.68, 2.34, 0.25);
    pot.rotation.y = i ? 0.36 : 0.91;
    const color = i ? blue : red;
    cyl(pot, 0.49, 0.49, 0.79, 0, 0, 0, color);
    for (const y of [0, 0.78]) cyl(pot, 0.52, 0.52, 0.072, 0, y, 0, tin);
    cyl(pot, 0.44, 0.44, 0.029, 0, 0.84, 0, dirt);
    cyl(pot, 0.23, 0.23, 0.055, 0, 0.44, 0.49, paper, 10).rotation.x = 1.57;
    cyl(pot, 0.12, 0.12, 0.049, 0, 0.44, 0.52, color, 9).rotation.x = 1.57;
    const tag = new THREE.Group();
    tag.position.set(0.21, 0.81, -0.19);
    tag.rotation.z = -0.195;
    box(tag, 0.09, 0.72, 0.081, 0, 0, 0, pine);
    box(tag, 0.53, 0.43, 0.067, 0, 0.49, 0, paper);
    box(tag, 0.46, 0.36, 0.052, 0, 0.53, 0.041, sign([{ text: i ? 'B' : 'M', size: 329, color: '#562217' }], 0.46, 0.36, '#ffe6bc'));
    pot.add(tag);
    if (grown) {
      const hook = new THREE.Group();
      hook.name = 'porchlight-leaves';
      hook.position.set(-0.18, 0.86, 0.14);
      cyl(hook, 0.038, 0.069, 0.97, 0.05, 0, 0, leaf, 7).rotation.z = -0.11;
      for (const side of [-1, 1]) {
        const blade = cyl(hook, 0.037, 0.265, 0.7, 0.1 + 0.265 * side, 0.74, 0, side === -1 ? leaf : newLeaf, 6);
        blade.rotation.z = -side * 1.01;
        blade.scale.z = 0.42;
      }
      pot.add(batchSolids(hook, ink));
    }
    pots.add(batchSolids(pot, ink));
  }
  if (single) {
    const letter = new THREE.Group();
    box(letter, 1.02, 0.08, 0.73, 0, 0, 0, paper);
    box(letter, 0.21, 0.026, 0.23, 0.34, 0.08, -0.22, red);
    for (let i = 0; i < 3; i++) box(letter, 0.51 - 0.067 * i, 0.025, 0.036, 0, 0.087, i * 0.08, blue);
    letter.position.set(0.68, 2.35, 0.28);
    letter.rotation.y = 0.445;
    stand.add(letter);
  }
  return batchSolids(stand, ink);
}

/** Joe folds a shelf out from the green awning once the fruit sellers close. */
export function supperShelf(name: Counter) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(22.1, 0, 4.23);
  const oak = mat('#844627'), pine = mat('#e0a460'), enamel = mat('#fff1c4'), teal = mat('#19635a');
  const berry = mat('#bf3721'), blue = mat('#317aca'), green = mat('#8bb832'), gold = mat('#e89e2d');
  const tea = name === 'counter-tea', road = name === 'counter-road';
  box(g, 3.87, 0.14, 0.86, 0, 1.14, 0, pine);
  for (const x of [-1.68, 1.68]) box(g, 0.13, 1.06, 0.13, x, 0.22, -0.06, oak).rotation.x = 0.65;
  const text = tea ? 'HOT TEA' : road ? 'BREAKFAST' : 'HOT SOUP';
  const face = box(g, 3.36, 0.84, 0.1, 0, 0.32, 0.43,
    sign([{ text, size: 90, color: '#ffefbc', weight: 900 }], 3.36, 0.84, tea ? '#15416a' : road ? '#236649' : '#a8241e'));
  face.name = 'counter-sign';
  face.rotation.x = -0.25;
  if (road) {
    for (const x of [-1.5, -0.88, -0.26, 0.36]) {
      box(g, 0.55, 0.67, 0.48, x, 1.28, 0, pine);
      box(g, 0.57, 0.15, 0.28, x, 1.89, 0.05, oak).rotation.z = 0.08 * x;
      box(g, 0.28, 0.19, 0.02, x, 1.57, 0.25, enamel);
    }
    for (const x of [1, 1.48]) {
      cyl(g, 0.23, 0.17, 0.36, x, 1.28, 0, x === 1 ? green : berry, 9);
      cyl(g, 0.025, 0.03, 0.13, x, 1.62, 0, oak).rotation.z = -0.25;
    }
  } else {
    cyl(g, 0.41, 0.34, 0.67, -1.33, 1.28, 0, teal);
    cyl(g, 0.27, 0.44, 0.12, -1.33, 1.95, 0, gold);
    cyl(g, 0.095, 0.095, 0.1, -1.33, 2.07, 0, oak);
    if (tea) {
      for (const x of [-0.54, 0.12, 0.78, 1.44]) {
        const paint = x === 1.44 ? blue : enamel;
        box(g, 0.18, 0.2, 0.07, x + 0.24, 1.35, 0, paint);
        cyl(g, 0.23, 0.19, 0.35, x, 1.28, 0, paint);
        cyl(g, 0.2, 0.2, 0.01, x, 1.63, 0, oak);
      }
    } else {
      for (const x of [-0.38, 0.47, 1.32]) for (let i = 0; i < 4; i++) {
        cyl(g, 0.38, 0.21, 0.24, x, 1.28 + i * 0.13, 0, berry);
        cyl(g, 0.38, 0.38, 0.035, x, 1.51 + i * 0.13, 0, enamel);
      }
    }
  }
  return batchSolids(g, [oak, pine, enamel, teal, berry, blue, green, gold]);
}
