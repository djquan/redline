import * as THREE from 'three';
import type { SudsMove } from '../story/director';
import type { Placed } from '../world/props';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { release } from './assets';
import { streetLift } from './eighth';
import { snailPin } from './masterworks';
import { washer, washerBanks } from './laundry';
import { box, mat, sign } from './solids';
import { swatch } from './wardrobe';

const ink = '#193042', brass = '#e5a33e', gold = '#ffce43', red = '#df272b', china = '#ffffdc', mint = '#88d6c9';
type Pattern = 'dots' | 'stripes' | 'heel' | 'blue';

function sock(pattern: Pattern) {
  const { panel, oval, finish } = swatch('sock-' + pattern);
  const wool = pattern === 'blue' ? '#3174c2' : red;
  panel(wool, 0.43, 0.84, 0.2, -0.1, 0.57, 0);
  oval(wool, 0.41, 0.2, 0.12, 0.07, 0.18, 0);
  panel(pattern === 'blue' ? china : '#b81635', 0.47, 0.12, 0.23, -0.1, 0.96, 0);
  if (pattern === 'heel') oval(ink, 0.17, 0.17, 0.13, -0.19, 0.19, 0);
  if (pattern === 'stripes') for (const h of [0.66, 0.835]) panel(gold, 0.443, 0.087, 0.212, -0.1, h, 0);
  if (pattern === 'dots') for (const [i, x] of [-0.19, -0.018, -0.19, -0.018, -0.19, 0.14, 0.27].entries()) {
    oval(china, 0.066, 0.066, 0.03, x, i < 5 ? 0.80 - i * 0.133 : (i === 5 ? 0.25 : 0.16), 0.11);
  }
  return finish();
}

function quarter() {
  const { round, oval, finish } = swatch('sock-quarter');
  for (const [radius, depth, color] of [[0.92, 0.113, '#96876b'], [0.85, 0.135, '#fff2b5'], [0.81, 0.14, '#c1ab8b']] as const) {
    round(color, radius, radius, depth, 0, 0, 0).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 19; i++) {
    const a = i * Math.PI * 2 / 19;
    oval('#ffeaaa', 0.035, 0.035, 0.035, Math.cos(a) * 0.739, Math.sin(a) * 0.739, 0.077);
  }
  const g = finish(), imprint = sock('stripes');
  imprint.position.set(-0.04, -0.54, 0.102);
  g.add(imprint);
  g.position.set(20.77, 4, 5.12);
  g.rotation.set(-0.52, Math.PI / 4, 0, 'YXZ');
  return g;
}

/** The lint trap is only lifted into view while the party investigates. */
function filter() {
  const { panel, round, cord, finish } = swatch('suds-filter');
  cord('#d97842', 0.16, [[-1.1, 0.19, -0.1], [-1.75, 0.19, -0.1], [-2.12, 0.19, 0.3], [-2.22, 0.19, 0.96], [-2.37, -0.4, 1.23]]);
  for (const x of [-1.63, -1.25, 1.25]) round(brass, 0.23, 0.23, 0.12, x, 0.19, -0.1).rotation.z = Math.PI / 2;
  panel(ink, 2.53, 0.32, 1.39, 0, 0.19, 0);
  panel(mint, 2.64, 0.18, 1.53, 0, 0.37, 0);
  for (let i = -8; i <= 8; i++) panel('#2b595a', 0.073, 0.06, 1.32, i * 0.146, 0.463, 0);
  const g = finish(), samples = (['dots', 'stripes', 'heel'] as const).map((pattern, i) => {
    const s = sock(pattern);
    s.position.set((i - 1) * 0.86, 0.579, 0.5);
    s.rotation.set(-1.4, 0, (i - 1) * -0.15);
    g.add(s);
    return s;
  });
  g.position.set(23, 0, 21);
  g.rotation.y = Math.PI / 4;
  return { g, match: samples[1]! };
}

function laundryWall(night: boolean) {
  const { panel, round, cord, finish } = swatch('suds-wall');
  const jade = '#296668', teak = '#8b552e';
  panel(jade, 39.99, 3.12, 0.26, 20, 1.55, -0.2);
  panel(jade, 39.99, 0.7, 0.26, 20, 5.87, -0.2);
  for (let i = 0; i < 10; i++) {
    const x = 2 + 4 * i;
    panel(mint, 3.87, 2.8, 0.12, x, 1.5, -0.01);
    for (const dx of [-1.88, 1.88]) panel(ink, 0.25, 2.62, 0.1, x + dx, 4.35, -0.03);
    if (!night || i >= 4) panel(night ? '#234569' : '#83c9e1', 3.5, 2.41, 0.11, x, 4.35, 0.04);
    if (!night || i >= 4) panel(ink, 0.12, 2.36, 0.18, x, 4.35, 0.098);
    panel(ink, 3.56, 0.1, 0.18, x, night && i < 4 ? 5.24 : 4.86, 0.1);
    for (const y of [2.94, 5.76]) panel(china, 3.89, 0.11, 0.53, x, y, 0.09);
  }
  panel(ink, 40.1, 0.21, 0.68, 20, 6.21, -0.1);
  round(brass, 0.095, 0.095, 39.87, 20, 2.6, 0.22).rotation.z = Math.PI / 2;
  for (const x of night ? [19, 27] : [5, 19, 27]) {
    cord(ink, 0.028, [[x - 4, 5.71, 0.5], [x, 4.93, 0.65], [x + 4, 5.71, 0.5]]);
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 1.4, y = 4.93 + i * i * 0.098;
      const color = [mint, '#f09468', '#fff0ae', '#6da4e4', '#ffe5ee'][i + 2]!;
      panel(color, 1.08, 1.55, 0.11, u, y - 0.72, 0.6);
      for (const dx of [-0.32, 0.32]) panel(teak, 0.089, 0.3, 0.15, u + dx, y, 0.66, i * 0.13);
      for (const dy of [1.24, 1.36]) panel(china, 1.08, 0.061, 0.12, u, y - dy, 0.62);
    }
  }
  const g = finish();
  const board = sign([{ text: 'PLEASE REMOVE', size: 54 }, { text: 'ALL LOOSE CHANGE', size: 52 }], 7.13, 2.41, '#a42d2d');
  box(g, 7.39, 2.65, 0.22, 24, 3.04, 0.86, mat(china));
  box(g, 7.13, 2.41, 0.08, 24, 3.16, 1.01, board);
  return g;
}

function folded(name: string, clothes: string[]) {
  const { panel, finish } = swatch(name);
  clothes.forEach((color, i) => {
    const y = i * 0.2 + 0.115, x = Math.sin(i * 1.61) * 0.063;
    panel(color, 1.24, 0.2, 0.92, x, y, 0);
    panel(china, 0.07, 0.204, 0.924, x + 0.42, y, 0);
    panel(ink, 1.13, 0.028, 0.1, x - 0.01, y, 0.42);
  });
  return finish();
}

function keys() {
  const { panel, oval, cord, finish } = swatch('washer-keys');
  for (const side of [-1, 1]) {
    panel('#28567f', 0.42, 0.21, 0.88, 0.095 + side * 0.22, 0.71, 0);
    panel('#729aca', 0.42, 0.047, 0.12, 0.095 + side * 0.22, 0.804, 0.31);
  }
  panel('#203d59', 0.9, 0.208, 0.2, 0.09, 0.751, -0.34);
  panel('#bc7732', 0.24, 0.078, 0.17, 0.09, 0.893, -0.34);
  cord(brass, 0.046, Array.from({ length: 22 }, (_, i) => {
    const a = i * Math.PI * 2 / 21;
    return [0.23 * Math.sin(a) - 0.3, 0.92, 0.24 * Math.cos(a)];
  }));
  for (let i = 0; i < 30; i++) {
    const a = 0.47 + i * 0.178, x = Math.cos(a), z = Math.sin(a), y = 0.91 + (i % 5) * 0.017;
    const color = i % 3 ? gold : brass;
    oval(color, 0.071, 0.055, 0.075, x * 0.24 - 0.3, y, z * 0.24);
    panel(color, 0.053, 0.048, 0.26, x * 0.407 - 0.3, y, z * 0.407).rotation.y = Math.PI / 2 - a;
    panel(color, 0.105, 0.053, 0.076, x * 0.506 - 0.3, y, z * 0.506).rotation.y = Math.PI / 2 - a;
  }
  const g = finish();
  const blue = sock('blue');
  blue.visible = false;
  blue.name = 'blue-sock';
  blue.scale.set(0.94, 1.34, 0.78);
  blue.rotation.set(-Math.PI / 2, 0, 1.28);
  blue.position.set(0.89, 1.055, 0.34);
  g.add(blue, folded('warm-towels', [mint, '#ee9d6e', china]));
  g.position.set(26.2, 1, 9);
  g.rotation.y = 0.46;
  g.scale.set(1.26, 1, 1.23);
  return g;
}

function runawayDoor() {
  const { root, drum } = washer('#cf493a');
  root.name = 'big-red';
  root.position.set(27, 0, 15);
  root.rotation.y = Math.PI / 4;
  root.scale.setScalar(1.14);
  const { panel, finish } = swatch('work-trousers');
  for (const x of [-0.084, 0.084]) {
    panel('#3769aa', 0.134, 0.416, 0.06, x + 0.082, 0.079, 0.145, 0.06);
    panel(mint, 0.139, 0.067, 0.063, x + 0.096, -0.14, 0.15, 0.06);
  }
  panel(ink, 0.32, 0.13, 0.068, 0.064, 0.29, 0.145);
  panel(gold, 0.09, 0.07, 0.071, 0.05, 0.295, 0.156);
  drum.add(finish());
  const door = new THREE.Group(), lone = sock('stripes');
  door.position.set(-0.55, 0.88, 1.05);
  lone.scale.setScalar(0.51);
  lone.position.set(0.39, -0.24, 0.11);
  lone.rotation.z = 0.28;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.527, 0.07, 5, 22), mat('#ebf4d6'));
  rim.position.x = 0.55;
  door.add(rim, lone);
  root.add(door);
  const pair = new THREE.Group(), a = sock('stripes'), b = sock('stripes');
  pair.name = 'found-socks';
  pair.add(a, b);
  pair.position.set(0, 2.036, 0.43);
  a.position.x = -0.42; b.position.x = 0.42;
  a.scale.x = -1;
  root.add(pair);
  return { root, drum, door, lone, pair, a, b };
}

function returned(name: string, enamel: string) {
  const { panel, cord, finish } = swatch(name);
  const orange = '#f68826';
  cord(orange, 0.052, [[0.09, 0.44, 0.28], [0.69, 0.15, 0.87], [1.27, 0.103, 0.58], [0.94, 0.093, 0.24],
    [0.67, 0.092, 0.39], [0.95, 0.21, 0.79], [1.36, 0.14, 0.62], [1.45, 0.35, -0.78], [1.36, 2.26, -0.81]]);
  panel(ink, 0.34, 0.45, 0.14, 1.36, 2.26, -0.86);
  panel(china, 0.25, 0.29, 0.24, 1.36, 2.26, -0.75);
  const g = finish(), clean = washer(enamel);
  g.position.set(29.59, 0, 1);
  clean.root.rotation.y = 0.22;
  g.add(clean.root);
  return g;
}

function littleReward() {
  const g = new THREE.Group(), pin = snailPin(), ticket = new THREE.Group();
  g.name = 'snail-reward';
  g.position.set(23, 0.75, 21.1);
  g.rotation.y = Math.PI / 4;
  pin.scale.setScalar(3.3);
  pin.position.set(0.94, 0.53, 0);
  pin.rotation.x = -0.38;
  const lettering = sign([{ text: 'REWARD', size: 110, color: '#76341d' }], 2, 0.63, '#ffeeb3');
  lettering.emissiveIntensity = 0.22;
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.052, 6, 14), mat(brass));
  wheel.position.set(0.94, 0.085, 0);
  box(ticket, 2, 0.63, 0.025, -1, -0.315, 0, lettering);
  ticket.position.set(0.387, 0.24, 0);
  ticket.rotation.x = -1.05;
  g.add(ticket, pin, wheel);
  return { g, ticket, pin };
}

export function suds(set: THREE.Group, night: boolean, machines: readonly Placed[]) {
  const arrival = night && streetLift(set);
  const spin = washerBanks(set, machines);
  const prize = littleReward(), big = runawayDoor(), coin = quarter(), trap = filter(), ring = keys();
  const paid = returned('red-return', '#cf493a'), white = returned('white-return', '#e0e7d3');
  set.add(prize.g, laundryWall(night), big.root, coin, trap.g, ring, paid, white);
  for (const item of [prize.g, big.root, big.pair, coin, trap.g, ring, paid, white]) item.visible = false;
  for (const [i, [x, z]] of ([[9.3, 9], [10.9, 9], [14.5, 19], [16, 19]] as const).entries()) {
    const stack = folded('sorting-table', i % 2 ? [china, '#e3973c', mint] : [mint, '#386fa1', china, red]);
    stack.position.set(x, 1, z);
    stack.rotation.y = Math.sin(x) * 0.12;
    set.add(stack);
  }
  if (night) {
    const small = sock('dots');
    small.position.set(0.01, 0, 0.18);
    small.scale.setScalar(0.41);
    box(small, 0.34, 0.48, 0.06, 0.35, 0.38, 0.16, mat('#fffbcb'));
    big.pair.add(small);
    big.pair.rotation.y = 0.66;
    big.pair.position.z = 0.19;
    paid.add(big.pair);
  }
  let quiet = false;
  return {
    move(cue: SudsMove, t: number) {
      switch (cue) {
        case 'eighth-train':
          if (arrival) arrival(t);
          break;
        case 'snail-reward':
          prize.g.visible = true;
          prize.g.position.x = 23 - (1 - t) * 0.79;
          prize.g.position.z = 21.1 + (1 - t) * 0.79;
          prize.pin.rotation.z = Math.sin(t * 4 * Math.PI) * 0.11;
          prize.ticket.scale.x = Math.max(0.008, t);
          break;
        case 'washer-quiet':
          quiet = true;
          big.door.rotation.y = -t * 1.88;
          big.drum.visible = t < 0.48;
          break;
        case 'found-socks': {
          big.lone.visible = trap.match.visible = false;
          big.pair.visible = true;
          big.a.position.y = Math.sin(t * Math.PI) * 0.29;
          big.a.rotation.z = -Math.max(0, t - 0.4) * 0.52;
          big.b.rotation.z = t * 0.23;
          break;
        }
        case 'sock-quarter':
          coin.visible = true;
          coin.rotation.y = Math.PI / 4 - Math.PI * 2 * (1 - t);
          coin.scale.setScalar(0.13 + t * 0.87);
          break;
      }
    },
    tick(time: number, instant: boolean) {
      const t = quiet || instant ? 0 : time;
      if (big.root.visible) {
        big.root.rotation.z = Math.sin(t * 15) * 0.039;
        big.root.position.y = Math.abs(big.root.rotation.z);
        big.drum.rotation.z = -t * 2.61;
      }
      spin(t);
    },
  };
}

/** Stay on the actual rotating load and the prize emerging from the filter. */
export function atWasher(shot: 'trouser-pocket' | 'sock-in-glass' | 'snail-ticket', at: THREE.Vector3,
  cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  if (shot === 'snail-ticket') {
    at.set(23, 1.11, 21.1);
    return closeUp(cast, [], { framing: frame(4.3, 2.6), tick() {}, dispose() {} });
  }
  const red = set.getObjectByName('big-red'), alba = cast.get('extra-alba')?.actor;
  if (!red || !alba) return;
  if (shot === 'sock-in-glass') {
    at.set(27.59, 1.14, 15.59);
    return closeUp(cast, [], { featured: red, framing: frame(3.81, 3.91), tick() {}, dispose() {} });
  }
  const reset = alba.takeMark(26.05, 16.84, 1.21, {});
  const point = reachWith(alba, 'l', new THREE.Vector3(-0.4, -1, 1));
  const target = new THREE.Vector3();
  const look = turn(alba, 'head', e(-0.08, 0.67), e(-0.58, -0.37, 0.07));
  at.set(26.62, 1.24, 16.18);
  let t = 0;
  return closeUp(cast, [alba], {
    featured: red, nameSide: 'above', framing: frame(5.21, 4.37),
    tick(dt, still) {
      t = still ? 1 : t + dt;
      const reach = THREE.MathUtils.smoothstep(t, 0.18, 0.68);
      point(target.set(26.21 + reach * 0.73, 0.78 + reach * 0.4, 16.53));
      look(THREE.MathUtils.smoothstep(t, 0.54, 1.06));
    },
    dispose() { reset(); },
  });
}

/** A second look at the main after the street has moved upstairs. */
export function clinicTap(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, diver: boolean) {
  const worker = cast.get(diver ? 'extra-diver' : 'extra-alba')?.actor;
  if (!worker) return;
  const { round, panel, cord, finish } = swatch('clinic-tap');
  cord('#bb5f34', 0.098, [[0, -0.08, 0], [0, 1.2, 0], [0.08, 1.64, 0], [0.74, 1.64, 0], [0.87, 1.43, 0]]);
  for (const h of [0.14, 1.17, 1.32]) round(brass, 0.161, 0.161, 0.082, 0, h, 0);
  round(brass, 0.124, 0.131, 0.136, 0.87, 1.46, 0);
  round(brass, 0.067, 0.067, 0.24, 0.33, 1.79, 0);
  panel(red, 0.58, 0.094, 0.115, 0.33, 1.92, 0);
  round(mint, 0.462, 0.357, 0.63, 0.87, 0.32, 0);
  round(ink, 0.494, 0.494, 0.065, 0.87, 0.641, 0);
  round('#489fae', 0.431, 0.431, 0.01, 0.87, 0.678, 0);
  for (const w of [0.096, 0.32]) panel(china, w, 0.416 - w, 0.052, 0.87, 0.375, 0.409);
  const tap = finish();
  const water = swatch('clinic-water');
  water.round('#67ddeb', 0.053, 0.078, 0.74, 0, -0.37, 0);
  water.round(china, 0.012, 0.016, 0.68, 0.025, -0.393, 0.055);
  const flow = water.finish();
  flow.position.set(0.87, 1.4, 0);
  const disk = swatch('brass-button');
  disk.round(brass, 0.129, 0.129, 0.052, 0, 0, 0);
  disk.round(gold, 0.108, 0.108, 0.007, 0, 0.028, 0);
  for (const x of [-0.042, 0.042]) disk.round(ink, 0.021, 0.021, 0.009, x, 0.032, 0);
  const button = disk.finish();
  tap.add(flow, button);
  tap.position.set(20.43, 0, 21);
  set.add(tap);
  const reset = worker.takeMark(19.55, 21.32, 1.38, {});
  const knock = reachWith(worker, 'r', new THREE.Vector3(-0.6, -1, 0.7));
  const look = turn(worker, 'head', e(-0.35, 0.1), e(-0.61, 0.32));
  const point = new THREE.Vector3();
  at.set(20.43, 1.18, 21.13);
  let time = 0;
  return closeUp(cast, [worker], {
    featured: tap, framing: frame(5.24, 4.54),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const pull = diver ? Math.abs(Math.cos(Math.PI * Math.min(2, time * 3))) : THREE.MathUtils.smoothstep(time, 0.06, 0.6);
      knock(point.set(20.37 - pull * (diver ? 0.31 : 0.07), 1.31 - pull * 0.15, 21.13 + pull * 0.19));
      const fall = THREE.MathUtils.clamp((time - 0.62) / 0.55, 0, 1);
      look(fall);
      button.visible = fall > 0;
      button.position.set(0.87 - 0.43 * fall, 1.39 - 1.35 * fall * fall, 0.84 * fall);
      button.rotation.x = Math.PI * 2 * fall;
      flow.scale.y = Math.max(0.001, THREE.MathUtils.smoothstep(time, 0.8, 1.14));
    },
    dispose() { reset(); tap.removeFromParent(); release(tap); },
  });
}
