import * as THREE from 'three';
import type { YardShot } from '../story/director';
import type { Actor } from './actor';
import { release } from './assets';
import { inkAndShoe } from './chalk-railway';
import { earpiece } from './mementos';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

const { smoothstep, lerp } = THREE.MathUtils;

/** Move the shoes off Mila's feet until she needs both hands for the test. */
function carryShoes(mila: Actor) {
  const restore = ['l', 'r'].map(side => {
    const foot = mila.root.getObjectByName('foot' + side)!;
    const shoe = foot.getObjectByName('red-sneaker')!;
    const rotation = shoe.quaternion.clone();
    mila.root.getObjectByName('hand' + side)!.add(shoe);
    shoe.position.set(-0.08, 0.27, 0.1);
    shoe.rotation.set(0.73, -0.28, 1.3);
    return () => {
      foot.add(shoe);
      shoe.position.set(0, 0, 0);
      shoe.quaternion.copy(rotation);
    };
  });
  return () => { for (const undo of restore) undo(); };
}

function handset() {
  const phone = swatch('practice-wire');
  const black = '#302034';
  phone.cord(black, 0.055, [[-0.1, 0.28, 0], [0.05, 0.16, 0], [0.02, -0.12, 0], [-0.13, -0.21, 0]]);
  for (const y of [0.28, -0.21]) {
    phone.oval(black, 0.129, 0.108, 0.105, -0.11, y, 0);
    phone.oval('#d4974c', 0.079, 0.069, 0.03, -0.11, y, 0.09);
  }
  phone.cord('#e3ab37', 0.022, [[-0.12, -0.25, 0], [-0.11, -0.46, 0.03], [0.15, -0.77, -0.04], [0.12, -1.6, 0]]);
  return phone.finish();
}

function fastMirror(mila: Actor) {
  const glass = swatch('practice-mirror');
  glass.panel('#532c2a', 0.68, 0.68, 0.081, 0, 0.32, 0);
  glass.panel('#f6bf6a', 0.63, 0.63, 0.05, 0, 0.32, 0.048);
  glass.panel('#87ceef', 0.57, 0.57, 0.03, 0, 0.32, 0.081);
  glass.oval(mila.look.cloth, 0.14, 0.116, 0.03, 0, 0.16, 0.11);
  glass.oval(mila.look.skin, 0.12, 0.12, 0.04, 0, 0.341, 0.11);
  glass.oval(mila.look.hair, 0.128, 0.066, 0.045, 0, 0.434, 0.12);
  for (const side of [-1, 1]) glass.oval('#211b2a', 0.013, 0.021, 0.014, side * 0.047, 0.33, 0.15);
  glass.oval(mila.look.skin, 0.045, 0.067, 0.048, 0.192, 0.33, 0.12);
  glass.panel('#fffad8', 0.028, 0.197, 0.02, -0.18, 0.42, 0.114, -0.43);
  return glass.finish();
}

function redCord() {
  const cord = swatch('practice-rope');
  cord.cord('#ed2632', 0.041, [[-1.42, -0.92, 0], [-1, -0.11, 0], [-0.72, 0, 0], [0, -0.021, 0],
    [0.72, 0, 0], [1, -0.11, 0], [1.3, -1.14, 0]]);
  for (const x of [-0.3, 0.3]) cord.round('#ffc14a', 0.058, 0.058, 0.09, x, -0.014, 0).rotation.z = Math.PI / 2;
  return cord.finish();
}

export function lastDriver(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: string, shot: YardShot['yard']) {
  const mila = cast.get('extra-mila')?.actor;
  const id = shot === 'arrive' ? 'extra-flowers' : shot === 'nico' ? 'extra-nico' : shot === 'pip' ? 'pip'
    : shot === 'birdie' || shot === 'track' ? 'extra-driver' : hero;
  const other = cast.get(id)?.actor;
  if (!mila || !other) return;
  const shoes = shot === 'arrive' || shot === 'birdie' || shot === 'track' || shot === 'nico' || shot === 'ask' ? carryShoes(mila) : undefined;
  const clean = shot === 'nico' ? inkAndShoe(other) : undefined;
  const x = 27.21, z = 7.89, tall = other.look.scale > 0.83;
  const stand = () => mila.takeMark(x - 0.72, z + 0.72, 1.44, {
    'head.quaternion': e(tall ? -0.5 : -0.31, 0.06),
  });
  let running = shot === 'arrive';
  let left = running ? mila.takeMark(x - 4.13, z + 0.72, 1.57, {}, 'Running_A') : stand();
  const right = other.takeMark(x + 0.72, z - 0.72, 0.03, { 'head.quaternion': e(tall ? 0.05 : -0.24, -0.32) });
  const glance = turn(mila, 'head', e(-0.31, 0.06), e(-0.12, 1.59));
  const signal = shot === 'rope' ? redCord() : shot === 'wire' ? handset() : shot === 'mirror' ? fastMirror(mila) : undefined;
  if (signal) set.add(signal);
  const ear = shot === 'wire' && !other.root.getObjectByName('worn-earpiece') ? earpiece() : undefined;
  if (ear) {
    other.root.getObjectByName('head')!.add(ear);
    ear.position.set(0.535, 0.328, 0.064);
    ear.rotation.y = -0.203;
  }
  const free = reachWith(mila, 'l', new THREE.Vector3(0, -1, -1));
  const give = reachWith(mila, 'r', new THREE.Vector3(0, -1, 1));
  const answer = reachWith(other, 'r', new THREE.Vector3(1, -1, 0));
  const target = new THREE.Vector3();
  at.set(x, tall ? 1.21 : 0.95, z);
  let t = 0;
  return closeUp(cast, [mila, other], {
    nameSide: 'above', framing: frame(tall ? 5.1 : 4.42, tall ? 4.44 : 3.62),
    tick(dt, still) {
      t = still ? 2 : Math.min(2, t + dt);
      if (running) {
        if (t < 0.79) mila.root.position.x = lerp(x - 4.13, x - 0.72, t / 0.79);
        else { left(); left = stand(); running = false; }
      }
      const up = smoothstep(t, 0.06, 0.63);
      if (shot === 'track') glance(up);
      if (shoes && !running) {
        give(target.set(x - 0.42, 0.52, z + 1.08));
        free(target.set(x - 0.43, 0.59, z + 0.33));
      }
      if (shot === 'hand') {
        free(target.set(x - 0.32, 0.74 + 0.53 * smoothstep(t, 0.4, 0.9), z + 0.16));
        answer(target.set(x - 0.12, other.look.scale * (1.11 + 0.59 * up), z - 0.19));
      }
      if (!signal) return;
      if (shot === 'rope') {
        const tug = 0.13 * (smoothstep(t, 0, 0.34) - 2 * smoothstep(t, 0.36, 0.76) + smoothstep(t, 0.81, 1.16));
        signal.rotation.y = Math.PI / 4;
        signal.position.set(x + 0.27 - tug, 0.84, z + 0.27 + tug);
        give(signal.localToWorld(target.set(-0.81, 0, 0)));
        answer(signal.localToWorld(target.set(0.66, 0, 0)));
      } else if (shot === 'wire') {
        signal.rotation.y = 0.85;
        give(target.set(x - 0.3, 0.72 + 0.26 * up, z + 0.77));
        mila.grip('main')!.getWorldPosition(signal.position);
        const tap = smoothstep(t, 0.51, 0.69) - smoothstep(t, 0.7, 0.95);
        free(target.set(x - 0.26, 0.66 + 0.13 * tap, z + 0.47 + 0.24 * tap));
      } else {
        signal.rotation.y = 1.65 - 1.07 * up;
        free(target.set(x - 0.24, 0.61, z + 0.38));
        mila.grip('off')!.getWorldPosition(signal.position);
      }
    },
    dispose() {
      shoes?.(); clean?.(); left(); right();
      for (const prop of [signal, ear]) if (prop) { prop.removeFromParent(); release(prop); }
    },
  });
}

/** Hold on the silent front car while the lightest thing on the platform moves. */
export function waitForBells(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const paper = swatch('windblown-cup');
  paper.round('#fff3d5', 0.24, 0.161, 0.51, 0, 0, 0);
  paper.round('#cc263d', 0.213, 0.194, 0.12, 0, 0.01, 0);
  paper.round('#fff8dc', 0.257, 0.257, 0.042, 0, 0.25, 0);
  paper.round('#926c55', 0.216, 0.216, 0.012, 0, 0.271, 0);
  const cup = paper.finish();
  set.add(cup);
  at.set(39.42, 0.94, 5.22);
  let time = 0;
  return closeUp(cast, [], {
    framing: frame(7.03, 5.88),
    tick(dt, still) {
      time = still ? 2 : Math.min(2, time + dt);
      const tip = smoothstep(time, 0.23, 0.65), roll = smoothstep(time, 0.48, 1.94);
      cup.rotation.set(0, -0.12 + 0.6 * roll, -tip * 1.39);
      cup.rotateY(-roll * 11.4);
      cup.position.set(39.93 + tip * 0.26 + roll * 0.26, 0.26 + 0.08 * Math.sin(tip * Math.PI), 6.39 - roll * 2.73);
    },
    dispose() { cup.removeFromParent(); release(cup); },
  });
}
