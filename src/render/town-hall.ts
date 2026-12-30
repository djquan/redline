import * as THREE from 'three';
import { openBook } from './lecture';
import { closeUp, e, frame, turn, type Performance, type Performer } from './performance';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** Two fruit tables and a missing trestle at the Union Market hearing. */
export function townHall(hasKeys: boolean, connected: boolean) {
  const hall = new THREE.Group();
  hall.name = 'town-hall';
  hall.position.set(30, 0, 15);
  const oak = mat('#a85e39'), edge = mat('#633544'), iron = mat('#202637'), green = mat('#296866');
  const brass = mat('#f3b847'), paper = mat('#fff0d0'), phone = mat('#be322e'), blue = mat('#5dbbe7');
  const paint = [oak, edge, iron, green, brass, paper, phone, blue];
  const top = new THREE.Group();
  top.name = 'hearing-table';
  top.position.y = 1.34;
  hall.add(top);
  for (const x of [-1.93, 1.93]) {
    for (let i = -2; i <= 2; i++) box(top, 3.81, 0.13, 0.46, x, -0.13, i * 0.48, x > 0 ? oak : green);
    for (const side of [-1, 1]) {
      box(top, 3.83, 0.21, 0.09, x, -0.23, side * 1.17, edge);
      box(hall, 0.12, 1.21, 0.13, x - 0.72, 0, side * 0.82, iron).rotation.z = 0.29 * side;
    }
    box(hall, 0.24, 0.17, 2.13, x - 0.72, 1.04, 0, edge);
  }
  for (const [x, side] of [[-1, 1], [3, -1]] as const) {
    const seat = new THREE.Group();
    seat.position.set(x, 0, 2 * side);
    box(seat, 1.26, 0.17, 1.02, 0, 0.58, 0, oak);
    for (const s of [-1, 1]) {
      box(seat, 0.14, 1.52, 0.14, 0.48 * s, 0, side * 0.39, edge);
      box(seat, 0.14, 0.62, 0.14, 0.48 * s, 0, -side * 0.39, edge);
    }
    box(seat, 1.18, 0.37, 0.13, 0, 1.13, side * 0.38, green);
    hall.add(seat);
  }
  for (let i = 0; i < 4; i++) {
    const form = new THREE.Group();
    form.position.set(-1.02 + i * 0.35, i * 0.021, -0.46 + (i % 2) * 0.75);
    form.rotation.y = i * 0.37 - 0.78;
    box(form, 0.74, 0.017, 1.06, 0, 0, 0, paper);
    box(form, 0.49, 0.003, 0.1, 0, 0.018, -0.36, phone);
    for (let j = 0; j < 5; j++) box(form, 0.46, 0.003, 0.026, 0, 0.018, -0.19 + j * 0.109, iron);
    top.add(form);
  }
  const line = new THREE.Group();
  line.name = 'table-phone';
  line.position.set(0.94, 0, 0.63);
  box(line, 1.13, 0.05, 0.81, 0, 0, 0, iron);
  box(line, 1.11, 0.23, 0.79, 0, 0.05, 0, phone);
  cyl(line, 0.215, 0.24, 0.058, -0.14, 0.28, 0.12, iron);
  cyl(line, 0.11, 0.11, 0.059, -0.14, 0.28, 0.12, paper);
  for (let i = 0; i < 10; i++) {
    const a = 0.54 * i;
    cyl(line, 0.031, 0.031, 0.016, -0.14 + 0.17 * Math.cos(a), 0.338, 0.12 + 0.17 * Math.sin(a), brass, 7);
  }
  box(line, 1.24, 0.14, 0.21, 0, 0.53, -0.22, phone);
  for (const x of [-0.46, 0.46]) {
    cyl(line, 0.156, 0.205, 0.29, x, 0.34, -0.22, phone, 10);
    cyl(line, 0.207, 0.21, 0.054, x, 0.284, -0.22, edge, 10);
  }
  for (let i = 0; i < 5; i++) box(line, 0.19, 0.016, 0.027, 0.31, 0.28, 0.08 + i * 0.06, iron);
  const lead = new THREE.CatmullRomCurve3([
    [-0.61, 0.49, -0.22], [-0.76, 0.17, -0.12], [-0.64, 0.03, 0.37],
    [-0.53, 0.02, 0.47], [-0.49, 0.11, 0.31],
  ].map(p => new THREE.Vector3(...p)));
  line.add(new THREE.Mesh(new THREE.TubeGeometry(lead, 24, 0.028, 6), iron));
  if (connected) {
    const light = cyl(line, 0.06, 0.067, 0.043, 0.46, 0.28, 0.23, glow('#89ffaf', 0.78), 9);
    light.name = 'line-open';
  }
  top.add(batchSolids(line, paint));
  const lamp = glow('#ffcb76', 1.12);
  for (const x of [-2.08, 3.4]) {
    cyl(top, 0.18, 0.25, 0.11, x, 0, 0.7, iron);
    cyl(top, 0.19, 0.19, 0.52, x, 0.11, 0.7, lamp, 8);
    cyl(top, 0.09, 0.27, 0.19, x, 0.63, 0.7, iron);
  }
  const light = new THREE.PointLight('#ffdc9a', 3.2, 7, 1.65);
  light.position.set(0, 3.95, 0);
  hall.add(light);

  const orders = openBook('#982332', true);
  orders.name = 'guest-book';
  orders.position.set(-2.29, 0.017, -0.31);
  orders.rotation.y = -0.44;
  orders.scale.setScalar(1.28);
  orders.visible = false;
  top.add(orders);
  const bundle = new THREE.Group();
  bundle.name = hasKeys ? 'hearing-keys' : 'bus-tickets';
  if (hasKeys) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.049, 6, 24), brass);
    ring.rotation.x = 1.571;
    bundle.add(ring);
    for (let i = 0; i < 30; i++) {
      const key = new THREE.Group();
      key.rotation.y = i * Math.PI / 15;
      key.position.y = 0.039 * (i % 3);
      const metal = i % 2 ? paper : brass;
      box(key, 0.073, 0.043, 0.48, 0, 0, 0.62, metal);
      box(key, 0.15, 0.049, 0.13, 0.046, 0, 0.8, metal);
      cyl(key, 0.082, 0.082, 0.05, 0, 0, 0.42, i % 3 ? brass : blue, 6);
      bundle.add(key);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const slip = new THREE.Group();
      slip.rotation.y = i * 0.12 - 0.34;
      slip.position.y = 0.038 * i;
      box(slip, 1.13, 0.037, 0.54, 0, 0, 0, i % 2 ? paper : blue);
      box(slip, 0.23, 0.01, 0.49, 0.4, 0.037, 0, phone);
      bundle.add(slip);
    }
    for (let i = 0; i < 3; i++) box(bundle, 0.35, 0.012, 0.048, 0, 0.229, i * 0.112 - 0.106, iron);
    box(bundle, 0.17, 0.31, 0.63, -0.39, 0, 0, brass);
  }
  bundle.position.set(1.85, 0.087, -0.31);
  bundle.scale.setScalar(0.77);
  top.add(batchSolids(bundle, paint));
  batchSolids(top, paint);
  return batchSolids(hall, paint);
}

function onTable(top: THREE.Object3D) {
  return top.getObjectByName('hearing-keys') ?? top.getObjectByName('bus-tickets');
}

export function carryMotion(scene: THREE.Object3D) {
  const top = scene.getObjectByName('hearing-table'), bundle = top && onTable(top);
  if (top && bundle) return (t: number) => {
    const tip = Math.min(1, t * 2.8), slip = t * t;
    top.rotation.z = -0.075 * tip;
    top.rotation.x = 0.077 * tip;
    bundle.position.set(1.85 + 1.14 * slip, 0.087 - 0.19 * Math.max(0, (t - 0.87) / 0.13), -0.31 - 1.13 * slip);
    bundle.rotation.y = slip * (bundle.name === 'bus-tickets' ? 1.2 : -1.6);
    bundle.rotation.x = -Math.max(0, t - 0.79) * 1.75;
  };
}

export function atTheTable(shot: 'hearing-phone' | 'hearing-bell', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const phone = shot === 'hearing-phone';
  const prop = phone ? set.getObjectByName('table-phone') : onTable(set);
  if (!prop) return;
  prop.getWorldPosition(at);
  at.y += phone ? 0.28 : 0.41;
  const lamp = prop.getObjectByName('line-open');
  const light = lamp instanceof THREE.Mesh && lamp.material instanceof THREE.MeshStandardMaterial ? lamp.material : undefined;
  const base = prop.position.y;
  const alba = cast.get('extra-alba')?.actor;
  const look = !phone && alba ? turn(alba, 'head', e(0.19, 0.49), e(-0.5, -0.44, 0.18)) : undefined;
  let t = 0;
  return closeUp(cast, phone || !alba ? [] : [alba], {
    featured: prop, framing: phone ? frame(3.56, 2.65) : frame(4.71, 3.9),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      if (light) light.emissiveIntensity = still ? 1 : 0.8 + Math.abs(Math.sin(t * 13) * Math.cos(t * 3)) * 2;
      if (!phone) prop.position.y = base + (still ? 0 : Math.abs(Math.sin(t * 39)) * Math.exp(-t * 3) * 0.108);
      look?.(THREE.MathUtils.smoothstep(t, 0.14, 0.78));
    },
    dispose() {
      prop.position.y = base;
      if (light) light.emissiveIntensity = 0.78;
      look?.(0);
    },
  });
}

export function floorboards(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, price: boolean): Performance | undefined {
  const sylvie = cast.get('extra-sylvie')?.actor;
  if (!sylvie) return;
  const { x, z } = sylvie.root.position;
  const reset = sylvie.takeMark(x, z, 0.76, {});
  const head = turn(sylvie, 'head', e(0.24, -0.12), e(-0.4, price ? 0.8 : 0.21, 0.05));
  const arm = turn(sylvie, 'upperarmr', e(2.44, 0.04, 0.37), e(1.83, 0.22, 0.23));
  const elbow = turn(sylvie, 'lowerarmr', e(-0.43, 0, -0.39), e(0.23, 0, -0.34));
  at.set(x + 0.12, 1.7, z + 0.42);
  let t = 0;
  return {
    nameSide: 'above', framing: frame(4.93, 3.79),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const touch = THREE.MathUtils.smoothstep(t, 0, 0.57);
      arm(price ? 1 - touch : touch); elbow(price ? 1 - touch : touch);
      head(price ? 0.81 + 0.19 * touch : THREE.MathUtils.smoothstep(t, 0.6, 1.27));
    },
    dispose: reset,
  };
}

export function testimony(shot: 'twelve-lines' | 'read-back', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D): Performance | undefined {
  const joe = cast.get('extra-joe')?.actor, sylvie = cast.get('extra-sylvie')?.actor;
  const book = set.getObjectByName('guest-book');
  if (!joe || !sylvie || !book) return;
  const offer = shot === 'twelve-lines';
  const reset = joe.takeMark(26.96, 13.02, 0.62, {
    'upperarml.quaternion': e(1.7, 0, -0.36), 'lowerarml.quaternion': e(0.16, 0.08, 0.39),
  });
  const follow = turn(sylvie, 'head', e(0.33, 0, 0.04), e(-0.21, -0.67, 0.08));
  const glance = turn(joe, 'head', e(-0.02, 0.11), e(-0.54, -0.07, -0.085));
  const point = turn(joe, 'upperarmr', e(2.3, 0, 0.34), e(1.58, 0, 0.23));
  const hand = turn(joe, 'lowerarmr', e(0.08, 0.15, -0.57), e(-0.11, 0, -0.17));
  const target = book.position.clone();
  const slide = new THREE.Vector3(-0.42, 0.055, -0.25);
  let elapsed = 0, second = false;
  at.set(28.03, 1.45, 13.67);
  return {
    framing: frame(5.16, 3.86), nameSide: 'above',
    page(n) { second = n === 2; },
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      const lead = THREE.MathUtils.smoothstep(elapsed, 0.04, 0.65);
      const glanceUp = THREE.MathUtils.smoothstep(elapsed, 0.11, 0.63);
      if (offer) book.position.copy(target).addScaledVector(slide, 1 - lead);
      glance(second ? 1 : glanceUp * 0.82);
      follow(glanceUp);
      point(lead); hand(lead);
    },
    dispose() { book.position.copy(target); reset(); },
  };
}

/** Raise the hand on the open side of each face. The clerk keeps writing. */
export function showOfHands(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>): Performance {
  const votes = [
    ['extra-balance', 'l', 0.75, 0.72],
    ['extra-nurse', 'r', -0.24, 0.98],
    ['extra-mir', 'l', 0.8, 0.67],
  ] as const;
  const hands = votes.map(([id, side, pitch, angle]) => {
    const actor = cast.get(id)?.actor;
    if (!actor) return;
    const sign = side === 'r' ? 1 : -1;
    const lift = turn(actor, 'upperarm' + side, e(2.85, 0, 0.52 * sign), e(pitch, 0, angle * sign));
    const extend = turn(actor, 'lowerarm' + side, e(-0.25, 0, -0.57 * sign), e(0.1));
    return (t: number) => { lift(t); extend(t); };
  });
  at.set(29.44, 1.32, 14.26);
  let elapsed = 0;
  return {
    framing: frame(12.6, 7.1),
    tick(dt, still) {
      elapsed += dt;
      hands.forEach((raise, i) => raise?.(still ? 1 : THREE.MathUtils.smoothstep(elapsed - i * 0.19, 0, 0.42)));
    },
    dispose() { hands.forEach(raise => raise?.(0)); },
  };
}
