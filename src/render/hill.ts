import * as THREE from 'three';
import type { HillBeat } from '../story/director';
import { release } from './assets';
import { printedFace } from './closeup';
import { ewes } from './fell-green';
import { flagmanPrint } from './flagman';
import { closeUp, e, frame, reachWith, type Performer } from './performance';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;

/** The stool stayed put for Linn's ninth attempt. */
function ninthSitting() {
  return printedFace('crooked-portrait', new THREE.PlaneGeometry(1.35, 0.89), 576, 380, g => {
    g.fillStyle = '#ffedc6'; g.fillRect(0, 0, 576, 380);
    g.beginPath(); g.rect(14, 14, 548, 352); g.clip();
    g.fillStyle = '#ffdb99'; g.fillRect(0, 0, 576, 380);
    g.translate(284, 184); g.rotate(0.16);
    const fill = (color: string, path: string) => { g.fillStyle = color; g.fill(new Path2D(path)); };
    fill('#cc8d66', 'M-360 38L360 4V290H-360Z');
    fill('#813b38', 'M-360 -290H-124Q-227 -105 -207 179H-360Z');
    fill('#432535', 'M-206 115Q-102 90 -25 125L-38 143H-201Z M-181 12H-154L-167 128H-192Z M-75 9H-51L-35 126H-64Z');
    fill('#ab4540', 'M-207 -30Q-153 -66 -42 -37Q-16 -14 -39 11Q-106 46 -214 8Z');
    // One flying ear, a cream blaze, and a pair of muddy paws in mid-leap.
    g.translate(-15, 3); g.scale(0.82, 0.85);
    fill('#332331', 'M8 30Q-121 -13 -112 -134Q-72 -52 45 -41Q101 -70 182 -53L212 -106L176 -187L288 -139L395 -126V42L299 -15L222 29L326 83L304 111L159 53L77 50L-14 138L-91 133Q-92 100 -37 98Z');
    fill('#fff1d1', 'M162 -47L215 -98L276 -87L216 -43L212 35L173 44Z M-88 112L-52 106L-52 136H-92Z');
    fill('#ffedc6', 'M281 -114a9 9 0 1 0 18 0a9 9 0 1 0 -18 0');
    fill('#dc553b', 'M187 -92L216 -133L280 -56L252 -27Z');
  });
}

/** Linn tilts the glass to the sky. The camera owners can still make their own print. */
function negative() {
  const raw = flagmanPrint(false);
  return printedFace('last-train-glass', new THREE.PlaneGeometry(1.35, 0.89), 576, 380, g => {
    g.fillStyle = '#173247'; g.fillRect(0, 0, 576, 380);
    g.drawImage(raw, 25, 25, 910, 548, 12, 12, 552, 356);
    g.fillStyle = '#fff9dd33';
    g.fill(new Path2D('M3 240L200 3H236L3 290Z M410 377L572 185V311L513 377Z'));
  });
}

function photographer(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: 'weddings' | 'last-train' | 'sleeve') {
  const linn = cast.get('extra-linn')?.actor;
  if (!linn) return;
  const packing = beat === 'sleeve';
  const reset = linn.takeMark(24.17, 22.14, 1.02, { 'head.quaternion': e(packing ? 0.05 : -0.16, -0.16) });
  const glass = new THREE.Group();
  glass.name = 'linn-plate';
  const sleeve = swatch('black-sleeve');
  sleeve.panel('#1b1927', 1.49, 1, 0.091, 0, 0, 0);
  sleeve.panel('#533c46', 1.4, 0.049, 0.12, 0, 0.36, 0);
  sleeve.panel('#f2d69b', 0.61, 0.22, 0.05, -0.24, -0.16, 0.043);
  sleeve.panel('#4f3428', 0.42, 0.025, 0.06, -0.25, -0.17, 0.054);
  const slip = sleeve.finish();
  glass.scale.setScalar(0.89);
  slip.scale.copy(glass.scale);
  if (!packing) glass.add(beat === 'weddings' ? ninthSitting() : negative());
  if (packing) {
    const plate = swatch('glass-plate');
    plate.panel('#7098ac', 1.34, 0.89, 0.034, 0, 0, 0);
    plate.panel('#c4e6e6', 1.28, 0.02, 0.049, 0, 0.414, 0);
    plate.panel('#a7cede', 0.16, 0.79, 0.046, 0.22, 0, 0, -0.59);
    glass.add(plate.finish());
  }
  set.add(glass, slip);
  slip.visible = packing;
  const left = reachWith(linn, 'l', new THREE.Vector3(0.37, -0.48, -0.52));
  const right = reachWith(linn, 'r', new THREE.Vector3(-0.56, -0.71, 0.62));
  const target = new THREE.Vector3();
  at.set(24.5, 1.23, 22.42);
  let time = 0;
  return closeUp(cast, [linn], {
    framing: packing ? frame(4.21, 3.72) : frame(3.02, 3.01), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2 : Math.min(2, time + dt);
      const lift = THREE.MathUtils.smoothstep(time, 0.09, 0.92);
      slip.rotation.set(-0.43, 0.81, -0.06, 'YXZ');
      slip.position.set(24.65, 0.94, 22.6);
      if (!packing) {
        glass.position.set(24.61, 0.91 + 0.15 * lift, 22.61);
        glass.rotation.set(-0.49, 0.76, -0.12 + lift * 0.19, 'YXZ');
      } else {
        glass.quaternion.copy(slip.quaternion);
        glass.position.copy(slip.position);
        glass.translateZ(-0.058);
        glass.translateY(0.81 * (1 - lift));
      }
      const held = packing ? slip : glass;
      right(held.localToWorld(target.set(-0.62, 0.04, 0)));
      left(glass.localToWorld(target.set(0.59, packing ? 0.37 : 0.16, 0)));
    },
    dispose() { reset(); for (const piece of [glass, slip]) { piece.removeFromParent(); release(piece); } },
  });
}

/** Only the bellows turn on the tripod. Keep the real party together in the frame. */
function holdStill(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const linn = cast.get('extra-linn')?.actor, camera = set.getObjectByName('fell-bellows');
  if (!linn || !camera) return;
  // Position the same people together on a reload, regardless of when their models loaded.
  const company = [...cast.keys()].filter(id => !id.startsWith('extra-') && cast.get(id)!.actor.root.visible)
    .sort().map(id => cast.get(id)!.actor);
  const mark = linn.takeMark(26.33, 19.42, -0.55, { 'head.quaternion': e(-0.09, -0.17) });
  const oldAngle = camera.rotation.y;
  camera.rotation.y = -1.93;
  const reset = company.map((actor, i) => {
    const offset = i - (company.length - 1) / 2;
    const x = 19.75 + offset * 0.59, z = 18.77 - offset * 1.36;
    return actor.takeMark(x, z, Math.atan2(25.19 - x, 21 - z), { 'head.quaternion': e(-0.14, -0.14) });
  });
  at.set(22.79, 1.15, 18.99);
  return closeUp(cast, [...company, linn], {
    framing: frame(10.31, 7.72), nameSide: 'above', tick() {},
    dispose() { mark(); reset.forEach(fn => fn()); camera.rotation.y = oldAngle; },
  });
}

function sunday(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const trays = set.getObjectByName('fell-seed')!;
  const tag = printedFace('sunday-marker', new THREE.PlaneGeometry(1.7, 0.43), 512, 128, g => {
    g.fillStyle = '#f7d589'; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#91623b'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = '#30232d'; g.font = 'bold 61px Georgia, serif'; g.textAlign = 'center';
    g.fillText('EARLY SUNDAY', 256, 87, 454);
  });
  tag.position.set(-0.95, 1.31, 0.88);
  tag.rotation.x = -0.24;
  trays.add(tag);
  trays.localToWorld(at.set(-0.37, 1.36, 0.2));
  return closeUp(cast, [], {
    framing: frame(4.84, 3.58), tick() {},
    dispose() { tag.removeFromParent(); release(tag); },
  });
}

function byTheHurdles(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, hero: string, speaking: boolean) {
  const visitor = cast.get(speaking ? 'grukka' : hero)?.actor;
  const muzzle = set.getObjectByName('ewe-muzzle');
  if (!visitor || !muzzle) return;
  const target = muzzle.getWorldPosition(new THREE.Vector3());
  const reset = visitor.takeMark(target.x - 0.55 * visitor.look.scale, target.z + 0.37 * visitor.look.scale, 1.78, { 'head.quaternion': e(0.21, 0.28) });
  const offer = reachWith(visitor, 'l', new THREE.Vector3(-0.3, -0.5, -0.6));
  at.set(5.39, 0.99, 10.78);
  return closeUp(cast, [visitor], {
    framing: frame(6.81, 5.22), nameSide: 'above',
    tick() { offer(target); }, dispose: reset,
  });
}

export function onTheHill(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, hero: string, beat: HillBeat) {
  if (typeof beat === 'object') return lastLoad(at, cast, set, beat);
  if (beat === 'portrait') return holdStill(at, cast, set);
  if (beat === 'bins') return sunday(at, cast, set);
  if (beat === 'ewes' || beat === 'mind-cart') return byTheHurdles(at, cast, set, hero, beat === 'mind-cart');
  return photographer(at, cast, set, beat);
}

/** The sled and the departing load are seen after the cart has gone. The copy
 * shares the source mesh buffers. Leave the hidden original intact for replay. */
function lastLoad(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: Extract<HillBeat, object>) {
  const { freight, sledge } = beat;
  const wood = swatch('gate-sledge'), wide = freight !== 'plates';
  const half = wide ? 3.04 : 1.4;
  if (sledge) {
    for (const x of [-half, half]) {
      wood.panel('#5f3735', 0.21, 0.18, 3.87, x, 0.12, 0);
      wood.cord('#bd5435', 0.051, [[x, 0.24, 1.64], [x * 0.54, 0.26, 2.77], [0, 0.38, 4.02]]);
    }
    for (let i = 0; i < 7; i++) wood.panel(i % 2 ? '#b47e55' : '#8d533a', half * 2 + 0.19, 0.17, 0.39, 0, 0.24, (i - 3) * 0.46);
    wood.cord('#bd5435', 0.061, [[0, 0.38, 4.02], [0.05, 0.54, 4.86], [-0.6, 0.95, 7.61]]);
  }
  const gate = wood.finish();
  const running = !sledge && freight === 'flock' ? ewes(true) : undefined;
  const load = running?.flock ?? set.getObjectByName('fell-' + freight)!.clone();
  load.name = 'last-' + freight;
  load.visible = true;
  load.position.set(freight === 'plates' ? -1 : 0, (sledge ? 0.34 : 0) - (freight === 'seed' ? 1.05 : freight === 'plates' ? 0.73 : 0), 0);
  gate.add(load);
  set.add(gate);
  const packing = swatch('packing-straps');
  if (freight === 'plates') {
    packing.panel('#804635', 1.49, 0.55, 1.78, 0, 0.27, 0);
    for (const side of [-1, 1]) packing.panel('#d0a876', 1.48, 0.079, 0.09, 0, 0.53, side * 0.82);
  }
  if (freight !== 'flock') for (const side of [-1, 1]) {
    const x = side * (wide ? 0.96 : 0.43), h = wide ? 0.49 : 1.32;
    packing.panel('#ded3a5', 0.11, 0.063, 1.89, x, h, 0);
    for (const z of [-0.91, 0.91]) packing.panel('#c1a377', 0.109, h, 0.063, x, h / 2, z);
  }
  const straps = packing.finish();
  straps.position.y = sledge ? 0.34 : 0;
  gate.add(straps);
  at.set(15.1, 0.61, 21.58);
  let time = 0;
  return closeUp(cast, [], {
    framing: sledge ? frame(9.4, 7.21) : running ? frame(6.49, 5.81) : wide ? frame(5.61, 4.08) : frame(3.75, 3.61),
    tick(dt, still) {
      time = still ? 2 : Math.min(2, time + dt);
      const travel = THREE.MathUtils.smoothstep(time, 0, 2);
      gate.position.set(15.1, 0.03, 21.58 + (running || sledge ? 2.8 * (travel - 0.63) : 0));
      running?.trot(time, Math.sin(travel * Math.PI));
    },
    dispose() {
      if (!running) load.removeFromParent();
      gate.removeFromParent();
      release(gate);
    },
  });
}
