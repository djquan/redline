import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

const pennants = ['#d53d36', '#ffbd34', '#007e82', '#fff2c9', '#c24578'];

export function ballField(g: CanvasRenderingContext2D, px: number) {
  const r = new SeededRng(6842);
  g.save();
  g.scale(px, px);
  g.lineCap = 'round';
  const diamond = () => {
    g.beginPath();
    g.moveTo(10.5, 13.5);
    g.lineTo(16.5, 7.5);
    g.lineTo(10.5, 1.5);
    g.lineTo(4.5, 7.5);
    g.closePath();
  };
  diamond();
  g.lineJoin = 'round';
  g.lineWidth = 1.45; g.strokeStyle = '#bf7549d9'; g.stroke();
  g.lineWidth = 0.09; g.strokeStyle = '#ffebceee'; g.stroke();
  for (const [x, y] of [[10.5, 13.5], [16.5, 7.5], [10.5, 1.5], [4.5, 7.5], [10.5, 7.5]] as const) {
    g.save(); g.translate(x, y);
    g.fillStyle = '#ad603a'; g.beginPath(); g.arc(0, 0, 1.18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff1de'; g.rotate(Math.PI / 4);
    g.fillRect(-0.26, -0.26, 0.52, 0.52);
    g.restore();
  }
  for (let j = 0; j < 520; j++) {
    const x = 10 + r.next() * 17 - 8, y = 1.9 + r.next() * 10.45;
    g.save(); g.translate(x, y); g.rotate(r.next() * 6.28);
    g.globalAlpha = 0.5 + 0.44 * r.next();
    g.fillStyle = pennants[j % 5]!;
    g.fillRect(0, 0, 0.037 + r.next() * 0.05, 0.033 + r.next() * 0.087);
    g.restore();
  }
  g.restore();
}

function palette() {
  const blue = mat('#16797e'), butter = mat('#fff0c9'), berry = mat('#d13250'), chocolate = mat('#632d35');
  const orange = mat('#ffab2f'), mint = mat('#76ce9c'), wood = mat('#924436'), pink = mat('#ffa790');
  return { blue, butter, berry, chocolate, orange, mint, wood, pink, all: [blue, butter, berry, chocolate, orange, mint, wood, pink] };
}

export function orb(g: THREE.Group, x: number, y: number, z: number, r: number, m: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

/** The middle candle belongs to Birdie. The eight around it go out first. */
export function birthdayCake() {
  const g = new THREE.Group();
  const { blue, butter, berry, chocolate, orange, mint, wood, pink, all } = palette();
  for (const x of [-2.45, 2.45]) for (const z of [-0.61, 0.61]) box(g, 0.27, 1.03, 0.2, x, 0, z, wood);
  box(g, 5.82, 0.17, 1.8, 0, 1, 0, wood);
  box(g, 5.94, 0.07, 1.91, 0, 1.17, 0, butter);
  for (let i = 0; i < 20; i++) {
    const x = (i - 9.5) * 0.298;
    for (const side of [-1, 1]) {
      box(g, 0.301, 0.52, 0.055, x, 0.72, side * 0.95, i % 2 ? blue : mint);
      box(g, 0.301, 0.065, 0.07, x, 0.79, side * 0.95, butter);
    }
    if (i % 2) box(g, 0.297, 0.01, 1.9, x, 1.24, 0, mint);
  }
  cyl(g, 1.04, 0.89, 0.1, 0, 1.25, 0, blue, 24);
  cyl(g, 0.86, 0.86, 0.6, 0, 1.35, 0, pink, 24);
  for (const y of [1.39, 1.67]) cyl(g, 0.87, 0.87, 0.11, 0, y, 0, berry, 24);
  cyl(g, 0.89, 0.89, 0.13, 0, 1.89, 0, butter, 24);
  for (let n = 0; n < 20; n++) {
    const a = n * Math.PI / 10;
    orb(g, 0.84 * Math.cos(a), 1.87, 0.84 * Math.sin(a), 0.095, butter).scale.y = 1 + 0.64 * (n % 3);
    if (n % 2) orb(g, 0.744 * Math.cos(a), 2.04, 0.744 * Math.sin(a), 0.104, berry);
  }
  const fire = glow('#ffac32', 1.69), core = glow('#fff9db', 1.4);
  const eight = new THREE.Group(), one = new THREE.Group();
  eight.name = 'birthday-eight'; one.name = 'birthday-one';
  g.add(eight, one);
  for (let i = 0; i < 9; i++) {
    // Offset the ring from the camera diagonal so all nine wicks read separately.
    const angle = (i + 0.25) * Math.PI / 4;
    const r = i ? 0.54 : 0, x = r * Math.cos(angle), z = r * Math.sin(angle);
    const height = i ? 0.42 : 0.61;
    cyl(g, 0.047, 0.047, height, x, 2, z, i ? i % 2 ? blue : berry : orange, 8);
    cyl(g, 0.018, 0.018, 0.09, x, 2 + height, z, chocolate, 5);
    const flame = new THREE.Group();
    flame.name = 'cake-flame-' + i;
    flame.position.set(x, 2.07 + height, z);
    orb(flame, 0, 0.085, 0, 0.081, core).scale.y = 1.26;
    cyl(flame, 0.002, 0.078, 0.215, 0, 0.098, 0, fire, 7);
    (i ? eight : one).add(flame);
  }
  for (const x of [-2.26, 2.26]) {
    for (let i = 0; i < 4; i++) cyl(g, 0.43, 0.38, 0.068, x, 1.25 + i * 0.079, 0.28, i % 2 ? butter : berry);
    for (let i = 0; i < 3; i++) {
      const xx = x * 0.89 + (i - 1) * 0.49;
      cyl(g, 0.199, 0.146, 0.42, xx, 1.25, -0.53, i % 2 ? orange : blue);
      cyl(g, 0.16, 0.16, 0.012, xx, 1.67, -0.53, pink);
      cyl(g, 0.02, 0.02, 0.29, xx, 1.67, -0.53, butter, 6).rotation.z = x * 0.1;
    }
    for (let i = 0; i < 4; i++) box(g, 0.06, 0.036, 0.56, x * 0.64 + (i - 1.5) * 0.089, 1.256, 0.37, orange);
  }
  return batchSolids(g, all);
}

export function partyPost(variant: number) {
  const g = new THREE.Group();
  const { blue, butter, berry, orange, mint, wood, all } = palette();
  const color = [berry, blue, orange, mint];
  cyl(g, 0.32, 0.47, 0.52, 0, 0, 0, blue, 8);
  cyl(g, 0.09, 0.1, 3.34, 0, 0.51, 0, wood);
  for (let j = 0; j < 3; j++) {
    const balloon = new THREE.Group();
    balloon.name = 'birthday-balloon-' + variant + '-' + j;
    balloon.position.y = 2.24;
    const h = j === 1 ? 2.71 : 1.98;
    cyl(balloon, 0.014, 0.014, h, 0, 0, 0, butter, 5);
    const tint = color[(j + variant) % color.length]!;
    cyl(balloon, 0.03, 0.11, 0.15, 0, h - 0.04, 0, tint, 6);
    orb(balloon, 0, h + 0.63, 0, 0.55, tint).scale.y = 1.18;
    orb(balloon, 0.13, h + 0.99, 0.405, 0.074, butter).scale.y = 1.39;
    balloon.rotation.z = 0.49 * (j - 1);
    balloon.rotation.x = 0.17 * (j % 2 ? -1 : 1);
    g.add(batchSolids(balloon, all));
  }
  return batchSolids(g, all);
}

export function pennantRail() {
  const g = new THREE.Group(), cord = mat('#683934'), colors = pennants.map(c => mat(c));
  const yAt = (x: number) => 4.54 + 1.48 * (x / 7.86) ** 2;
  for (const side of [-1, 1]) {
    cyl(g, 0.1, 0.125, 6.31, side * 7.87, 0, 0, cord, 8);
    cyl(g, 0.2, 0.2, 0.36, side * 7.87, 5.84, 0, colors[1]!, 8);
  }
  for (let j = 0; j < 16; j++) {
    const x = j - 7.5, a = Math.atan(yAt(x + 0.5) - yAt(x - 0.5));
    box(g, 1.11, 0.05, 0.05, x, yAt(x), 0, cord).rotation.z = a;
    const flap = cyl(g, 0.5, 0.016, 1.04, x, yAt(x) - 1.06, 0, colors[j % 5]!, 4);
    flap.rotation.z = a;
    flap.scale.z = 0.11;
  }
  return batchSolids(g, [cord, ...colors]);
}

/** The sycamore was planted on second base. Another tree can arrive on foot. */
export function outfielder(kind: 'sycamore' | 'pear' | 'walking' = 'sycamore') {
  const pear = kind !== 'sycamore';
  const g = new THREE.Group(), bark = mat('#895239'), trunk = mat('#583229'), fruit = mat('#fcd25c');
  const leaves = (pear ? ['#0c654c', '#69ae44', '#3d934b', '#b2cf66'] : ['#b04c29', '#ed8c2e', '#d7562c', '#ffbd45']).map(c => mat(c));
  cyl(g, 0.29, 0.63, 4.68, 0, 0, 0, bark, 8);
  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = 1.0472 * i;
    const h = 3.91 + (i % 3) * 0.48;
    if (kind !== 'walking') cyl(arm, 0.109, 0.43, 1.35, 0.65, -0.141, 0, trunk, 6).rotation.z = -1.89;
    cyl(arm, 0.13, 0.25, 2.52, 0.76, h - 1.83, 0, bark, 7).rotation.z = -0.82;
    for (let n = 0; n < 3; n++) {
      const x = 1.61 + n * 0.47, y = h + Math.sin(n * 2.2) * 0.52;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.43), leaves[(i * 3 + n) % 4]!);
      crown.position.set(x, y + 0.61, n * 0.52 - 0.8);
      crown.scale.y = 0.86;
      crown.castShadow = crown.receiveShadow = true;
      arm.add(crown);
      if (pear) {
        const px = n === 2 ? x + 1.3 : x + 0.19, pz = n ? n * 0.78 - 0.39 : -1.91;
        const py = n === 2 ? y + 0.38 : y - 0.81;
        orb(arm, px, py, pz, 0.23, fruit).scale.y = 1.11;
        orb(arm, px, py + 0.21, pz, 0.151, fruit).scale.y = 1.22;
        const branch = new THREE.Vector3(x - px, y + 0.31 - py, n * 0.52 - 0.8 - pz);
        const stem = cyl(arm, 0.069, 0.042, branch.length(), px, 0, pz, bark, 5);
        stem.position.set(px, py + 0.29, pz).addScaledVector(branch, 0.5);
        stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), branch.normalize());
      }
    }
    g.add(arm);
  }
  orb(g, 0, 6.18, 0, 1.98, leaves[1]!);
  if (pear) {
    const height = kind === 'walking' ? 0.82 : 1.08;
    box(g, 2.22, 1.08, 0.07, 0, height - 0.06, 0.65, fruit);
    box(g, 2.11, 0.96, 0.08, 0, height, 0.72, sign([{ text: '6:15', size: 182 }], 2.11, 0.96, '#15583e'));
  }
  if (kind === 'pear') {
    g.name = 'birthday-pear';
    const mitt = new THREE.Group(), hide = mat('#cc6528'), ball = mat('#fff1de');
    const branch = new THREE.Vector3(2.7, 0.39, 1.43);
    const arm = cyl(g, 0.11, 0.18, branch.length(), 0, 0, 0, bark, 7);
    arm.position.copy(branch).multiplyScalar(0.5).y += 1.86;
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), branch.normalize());
    orb(mitt, 0, 0, 0, 0.45, hide).scale.z = 0.51;
    for (let i = -2; i < 3; i++) {
      const finger = orb(mitt, i * 0.228, 0.32 - 0.04 * i * i, 0.1, 0.141, hide);
      finger.rotation.z = -i * 0.22; finger.scale.y = 2.1;
    }
    orb(mitt, 0.05, 0.17, 0.32, 0.212, ball).name = 'mitt-ball';
    mitt.position.set(2.7, 2.25, 1.43);
    mitt.rotation.y = 0.69;
    mitt.rotation.z = -0.47;
    g.add(batchSolids(mitt, [hide, ball]));
  }
  return batchSolids(g, [trunk, bark, fruit, ...leaves]);
}

const levels = [1.16, 1.52, 1.86];
export function ringToss() {
  const g = new THREE.Group(), { berry, blue, orange, butter, chocolate, wood, all } = palette();
  g.name = 'ring-toss';
  box(g, 5.96, 0.54, 1.81, 0, 0, 0, wood);
  box(g, 5.99, 0.11, 1.86, 0, 0.54, 0, butter);
  for (let i = 0; i < 3; i++) {
    const x = 2 * (i - 1), paint = [blue, berry, orange][i]!, h = levels[i]!;
    cyl(g, 0.45, 0.71, 0.2, x, 0.65, 0, paint, 8);
    cyl(g, 0.094, 0.144, h - 0.84, x, 0.84, 0, butter, 10);
    orb(g, x, h, 0, 0.15, paint);
    box(g, 0.74, 0.71, 0.12, x, 0.05, 0.94, sign([{ text: '  ' + (i + 1), size: 393 }], 0.74, 0.71, '#273145', [], 0.17));
    for (const u of [-0.68, 0.68]) cyl(g, 0.14, 0.14, 0.082, x + u, 0.28, 0.92, chocolate, 7).rotation.x = Math.PI / 2;
  }
  for (const [name, color] of [['ada', butter], ['first', blue], ['last', berry]] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.078, 6, 23), color);
    ring.castShadow = true;
    ring.name = 'quoit-' + name;
    ring.visible = false;
    g.add(ring);
  }
  return batchSolids(g, all);
}

/** Finish on the same peg after a reload, even if motion was switched off. */
export function toss(world: THREE.Group, name: string) {
  const [, turn, value] = name.split('-');
  const ring = world.getObjectByName('quoit-' + turn);
  if (!ring) return;
  const n = Number(value), miss = n === 0;
  const x = miss ? turn === 'first' ? 2.69 : 1.73 : (n - 2) * 2;
  const z = miss ? 1.51 : 0;
  const y = miss ? 0.108 : n === 3 && turn !== 'ada' ? 1.13 : 0.948;
  ring.visible = true;
  return (t: number) => {
    const u = Math.min(1, t / 0.83);
    const bounce = u < 1 ? 0 : Math.sin((t - 0.83) * Math.PI / 0.17);
    ring.position.set(x * u + (turn === 'ada' ? -1.74 : 0.8) * (1 - u),
      1.64 * (1 - u) + y * u + 10.6 * u * (1 - u) + 0.14 * bounce, 6 * (1 - u) + z * u);
    ring.rotation.x = Math.PI / 2 + 0.42 * Math.sin(u * 2 * Math.PI) + 0.17 * bounce;
    ring.rotation.y = 0.33 * Math.sin(u * Math.PI);
  };
}

export function partyBreeze(world: THREE.Group) {
  const balloons: THREE.Object3D[] = [], flames: THREE.Object3D[] = [];
  world.traverse(o => {
    if (o.name.startsWith('birthday-balloon-')) balloons.push(o);
    if (o.name.startsWith('cake-flame-')) flames.push(o);
  });
  const rest = balloons.map(b => b.rotation.z);
  return (t: number) => {
    balloons.forEach((o, i) => { o.rotation.z = rest[i]! + 0.082 * Math.sin(1.9 * t + i * 0.5); });
    flames.forEach((o, i) => {
      o.rotation.z = 0.16 + 0.17 * Math.sin(5.7 * t + 2 * i);
      o.scale.y = 0.94 + 0.14 * Math.sin(10.1 * t + i);
    });
  };
}
