import * as THREE from 'three';
import type { BirthdayBeat } from '../story/director';
import { release } from './assets';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;
const { smoothstep } = THREE.MathUtils;

function atTheField(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: BirthdayBeat) {
  const bird = cast.get('extra-bird')?.actor, ada = cast.get('extra-ada')?.actor;
  if (!bird || !ada) return;
  const game = beat === 'rings', hat = beat === 'cap';
  const anchor = set.getObjectByName(game ? 'quoit-ada' : 'birthday-one');
  if (!anchor?.parent) return;
  anchor.parent.getWorldPosition(at);
  const x = at.x + (game ? -1.68 : 1.14), z = at.z + (game ? 5.43 : 2.6);
  const a = ada.takeMark(x - 0.63, z + 0.63, 1.51, { 'head.quaternion': e(-0.17, 0.13) });
  const b = bird.takeMark(x + 0.63, z - 0.63, 0.05, { 'head.quaternion': e(-0.12, -0.17) });
  const hand = reachWith(bird, 'r', new THREE.Vector3(-1, -0.2, 0.44));
  const spot = new THREE.Vector3();
  at.set(x, 0.96, z);
  let t = 0;
  return closeUp(cast, [ada, bird], {
    framing: frame(4.23, 3.26), nameSide: 'above',
    tick(dt, still) {
      if (!hat) return;
      t = still ? 0.76 : t + dt;
      const lift = smoothstep(t, 0.1, 0.64) - smoothstep(t, 1.04, 1.75);
      hand(spot.set(x + 0.27, 0.68 + lift * 0.84, z - 0.46 + lift * 0.25));
    },
    dispose() { a(); b(); },
  });
}

/** The moving ring and the three numbered pegs must fit in the same shot. */
function onTheBoard(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, flight: boolean) {
  const board = set.getObjectByName('quoit-ada')?.parent;
  if (!board) return;
  board.getWorldPosition(at);
  at.x += flight ? -0.1 : 0.48;
  at.z += flight ? 1.79 : 0.59;
  at.y += flight ? 1.63 : 1.07;
  return closeUp(cast, [], {
    framing: flight ? frame(9.84, 6.7) : frame(6.77, 5.08), featured: board,
    tick() {}, dispose() {},
  });
}

function cake(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: BirthdayBeat) {
  const ada = cast.get('extra-ada')?.actor, bird = cast.get('extra-bird')?.actor;
  const center = set.getObjectByName('birthday-one');
  if (!center || !bird || !ada) return;
  center.getWorldPosition(at);
  const { x, z } = at;
  const first = beat === 'eight', last = beat === 'one';
  const boxes = swatch('cake-steps');
  const marks = [ada, bird].map((child, index) => {
    const side = index ? 1 : -1;
    const xx = x + side * 0.53, zz = z - side * 1.54;
    const reset = child.takeMark(xx, zz, index ? -0.04 : 1.94, { 'head.quaternion': e(-0.19, 0.08) });
    child.root.position.y = 1.11;
    boxes.panel('#986043', 1.29, 1.06, 1.06, xx, 0.53, zz);
    for (const y of [0.14, 0.55, 0.96]) boxes.panel('#d59259', 1.34, 0.32, 1.09, xx, y, zz);
    for (const s of [-1, 1]) boxes.panel('#693d30', 0.11, 1.06, 1.11, xx + 0.52 * s, 0.53, zz);
    return reset;
  });
  const steps = boxes.finish();
  set.add(steps);
  const lean = turn(first ? ada : bird, 'spine', e(0), e(0.37));
  const curls = swatch('candle-smoke');
  if (first || last) for (let i = first ? 1 : 0; i <= (first ? 8 : 0); i++) {
    const wick = set.getObjectByName('cake-flame-' + i);
    if (!wick) continue;
    const p = wick.getWorldPosition(new THREE.Vector3());
    curls.cord('#fffaf1', 0.019, [[p.x, p.y, p.z], [p.x - 0.05, p.y + 0.12, p.z],
      [p.x + 0.01, p.y + 0.3, p.z], [p.x - 0.11, p.y + 0.41 + 0.08 * Math.cos(i), p.z]]);
  }
  const smoke = curls.finish();
  const threads = new Set<THREE.Material>();
  if (first || last) {
    smoke.traverse(part => {
      if (part instanceof THREE.Mesh && part.material instanceof THREE.Material) {
        part.castShadow = false;
        part.renderOrder = 4;
        part.material.transparent = true;
        part.material.depthWrite = false;
        threads.add(part.material);
      }
    });
    set.add(smoke);
  }
  at.y = 1.97;
  let t = 0;
  return closeUp(cast, [ada, bird], {
    framing: frame(5.57, 4.38), featured: center.parent!, nameSide: 'above',
    tick(dt, still) {
      if (!first && !last) return;
      t = still ? 0.39 : Math.min(2, t + dt);
      lean(1 - smoothstep(t, 0.25, 0.99));
      smoke.position.set(-t * 0.18, t * 0.27, 0);
      smoke.visible = t < 1.45;
      for (const thread of threads) thread.opacity = 0.84 * (1 - smoothstep(t, 0.52, 1.45));
    },
    dispose() {
      marks.forEach(reset => reset());
      for (const prop of [steps, smoke]) { prop.removeFromParent(); release(prop); }
    },
  });
}

export function nineToday(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: BirthdayBeat) {
  if (beat === 'flight' || beat === 'score') return onTheBoard(at, cast, set, beat === 'flight');
  if (beat === 'cake' || beat === 'one' || beat === 'eight') return cake(at, cast, set, beat);
  return atTheField(at, cast, set, beat);
}
