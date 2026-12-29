import * as THREE from 'three';
import type { MillYard } from '../story/director';
import { hearthCrab } from './hearth-crab';
import { release } from './assets';
import { closeUp, e, frame, reachWith, type Performer } from './performance';
import { capstan, winchFloor } from './signals';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;

/** Four pairs of feet, with the same coral pincers and stalk eyes as the Washhouse. */
function hatchling(thimble: boolean) {
  const shell = swatch(thimble ? 'silver-thimble' : 'clay-chimney');
  const brick = '#bb5332', clay = '#ed9754', black = '#261c2c', red = '#c53620', coral = '#ff8151';
  shell.oval(red, 0.32, 0.2, 0.335, 0, 0.32, 0);
  if (thimble) {
    shell.round('#cee5ee', 0.25, 0.36, 0.51, 0, 0.7, -0.06);
    shell.round('#f3be51', 0.39, 0.39, 0.09, 0, 0.48, -0.06);
    shell.round('#f1fcff', 0.245, 0.265, 0.061, 0, 0.958, -0.06);
    for (let i = 0; i < 12; i++) for (const y of [0.64, 0.78, 0.9]) {
      const a = i * Math.PI / 6 + y * 2, r = 0.437 - y * 0.19;
      shell.oval('#637494', 0.036, 0.036, 0.036, Math.sin(a) * r, y, Math.cos(a) * r - 0.06, 6);
    }
  } else {
    shell.round(brick, 0.26, 0.345, 0.66, 0, 0.775, -0.07);
    for (const y of [0.53, 1.08]) shell.round(clay, 0.37, 0.37, 0.115, 0, y, -0.07);
    shell.round(black, 0.25, 0.25, 0.04, 0, 1.132, -0.07);
  }
  for (const side of [-1, 1]) {
    const x = 0.166 * side;
    shell.panel(red, 0.06, 0.26, 0.07, x, 0.47, 0.298);
    shell.oval('#fff0cc', 0.084, 0.09, 0.079, x, 0.61, 0.32);
    shell.oval(black, 0.067, 0.081, 0.061, x, 0.62, 0.362);
    shell.oval('#fffde5', 0.022, 0.021, 0.017, x + 0.017, 0.66, 0.414, 6);
    shell.oval(coral, 0.124, 0.102, 0.18, 0.286 * side, 0.343, 0.34);
    shell.panel(red, 0.083, 0.08, 0.18, 0.27 * side, 0.43, 0.388, 0.41 * side);
  }
  const root = shell.finish();
  const feet = [-1, 1].map(d => {
    const foot = swatch('quick-feet');
    for (const side of [-1, 1]) for (const i of [0, 1]) {
      const z = (i - 0.5) * 0.33 + d * side * 0.077;
      foot.panel(coral, 0.29, 0.064, 0.058, side * 0.31, 0.284, z, side * 0.22);
      foot.panel(red, 0.063, 0.33, 0.06, side * 0.49, 0.16, z, side * 0.31);
    }
    const pair = foot.finish();
    root.add(pair);
    return pair;
  });
  return { root, scuttle(step: number) {
    root.rotation.z = 0.059 * step;
    feet[0]!.position.set(0.082 * step, Math.max(0, 0.099 * step), 0);
    feet[1]!.position.set(-0.082 * step, Math.max(0, -0.099 * step), 0);
  } };
}

/** The same family leads the last load through the shallows below the common. */
export function guideAcross(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, thimble: boolean) {
  const child = thimble ? hatchling(true) : undefined;
  const adult = thimble ? undefined : hearthCrab('#b03b26');
  const guide = child?.root ?? adult!.root;
  guide.scale.setScalar(thimble ? 0.6 : 1.33);
  guide.rotation.y = thimble ? 0.93 : 0.45;
  const trail = swatch('crab-trail');
  for (let i = 0; i < 6; i++) {
    const x = (i - 2) * 0.57;
    trail.oval(i % 2 ? '#847171' : '#6e6470', 0.36, 0.12, 0.31, x, -0.045, -0.53 * x, 7);
    trail.oval('#badcda', 0.23, 0.029, 0.048, x + 0.17, 0.021, 0.25 - 0.53 * x, 7);
  }
  const stones = trail.finish();
  set.add(guide, stones);
  stones.position.set(4.6, 0, 24.53);
  at.set(4.75, thimble ? 0.36 : 1.47, 24.4);
  let t = 0;
  return closeUp(cast, [], {
    framing: thimble ? frame(3.63, 2.66) : frame(6.8, 5.42),
    tick(dt, still) {
      t = still ? 2 : Math.min(2, t + dt);
      const step = Math.min(1, t / 1.77);
      const x = thimble ? 0.04 + 1.39 * (0.5 - step) : 2.15 * (step - 0.69);
      guide.position.set(4.6 + x, thimble ? 0.07 : -0.29 * (1 - step), 24.53 - 0.53 * x);
      child?.scuttle(step < 1 ? Math.sin(t * 28) : 0);
      adult?.tick(t, step < 1 ? 'walk' : 'idle', t);
    },
    dispose() {
      for (const part of [guide, stones]) { part.removeFromParent(); release(part); }
    },
  });
}

function inTheYard(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, shot: 'pot' | 'mother' | 'nest') {
  const pot = shot === 'pot', nest = shot === 'nest';
  const mother = !pot ? cast.get('foe-0')?.actor : undefined;
  const roof = mother?.root.getObjectByName('borrowed-roof');
  const reset = mother?.takeMark(28, 12, 0.37, {});
  const young = pot ? [hatchling(false)] : nest ? [hatchling(false), hatchling(false), hatchling(true)] : [];
  for (const [i, baby] of young.entries()) {
    set.add(baby.root);
    baby.root.rotation.y = pot ? 0.86 : 1.03;
    baby.root.scale.setScalar(pot ? 1 : i === 2 ? 0.6 : 0.72);
  }
  if (pot) at.set(7.32, 0.51, 7.55);
  else at.set(nest ? 27.42 : 28, 1.54, nest ? 12.48 : 12);
  const perch = new THREE.Vector3();
  let t = 0;
  return closeUp(cast, mother ? [mother] : [], {
    framing: pot ? frame(4.55, 3.4) : nest ? frame(7.4, 6.3) : frame(5.94, 5.15),
    tick(dt, still) {
      t = still ? 4 : Math.min(4, t + dt);
      if (mother && !nest) {
        const step = Math.max(0, 1 - t / 0.84);
        mother.root.position.set(28 + 1.42 * step * step, Math.sin(25 * t) * step * 0.11, 12 - 0.56 * step * step);
      }
      for (const [i, baby] of young.entries()) {
        const walk = Math.min(1, Math.max(0, (t - 0.39 * i) / (pot ? 0.79 : 1.39)));
        const climb = !nest ? 0 : Math.min(1, Math.max(0, (t - 1.39 - i * 0.39) / 1.03));
        baby.scuttle((walk > 0 && walk < 1 || climb > 0 && climb < 1) ? Math.sin(t * 29 + i) : 0);
        if (pot) {
          baby.root.position.set(6.36 + 1.1 * walk, 0.017, 7.86 - 0.35 * walk);
        } else if (roof) {
          // Follow the rocking roof all the way to the chimney rim.
          perch.set(i === 2 ? 0.49 : -0.59 + 0.66 * i, i === 2 ? 2.42 : 2.13, i === 2 ? -0.6 : -0.21);
          roof.localToWorld(perch);
          baby.root.position.set(24.34 + 1.88 * walk, 0.018, 14.63 - 1.73 * walk + 0.35 * i).lerp(perch, climb);
          baby.root.position.y += 0.69 * Math.sin(Math.PI * climb);
        }
      }
    },
    dispose() {
      reset?.();
      for (const baby of young) { baby.root.removeFromParent(); release(baby.root); }
    },
  });
}

function atTheWinch(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const pella = cast.get('extra-pella')?.actor;
  if (!pella) return;
  const drum = new THREE.Group();
  drum.add(capstan({ x: 10, y: 6 }, 0));
  for (const x of [10, 11]) for (const y of [6, 7]) drum.add(winchFloor({ x, y }, 0));
  set.add(drum);
  const reset = pella.takeMark(19.61, 13.37, 1.24, { 'head.quaternion': e(-0.15, -0.17) });
  const point = reachWith(pella, 'l', new THREE.Vector3(0.37, -1, -0.54));
  const plate = new THREE.Vector3(20.68, 0.69, 13.31);
  at.set(21.7, 0.67, 13.72);
  return closeUp(cast, [pella], {
    framing: frame(7.42, 5.25), nameSide: 'above', tick() { point(plate); },
    dispose() { reset(); drum.removeFromParent(); release(drum); },
  });
}

function mindTheGap(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const grukka = cast.get('grukka')?.actor;
  if (!grukka) return;
  const reset = grukka.takeMark(6.18, 8.16, 1.35, { 'head.quaternion': e(0.19, -0.12) });
  const baby = hatchling(false);
  set.add(baby.root);
  baby.root.position.set(7.59, 0.017, 7.63);
  baby.root.rotation.y = 0.43;
  at.set(6.86, 0.73, 7.97);
  return closeUp(cast, [grukka], {
    framing: frame(4.52, 3.96), nameSide: 'above', tick() {},
    dispose() { reset(); baby.root.removeFromParent(); release(baby.root); },
  });
}

function throughTheGate(at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const birch = swatch('flood-birch');
  const bark = '#f2d8b1';
  birch.round(bark, 0.049, 0.16, 3.24, -0.21, 0.16, 0).rotation.z = -Math.PI / 2;
  for (const x of [-1.59, -1.17, -0.91, -0.32, 0.28]) {
    birch.panel('#533732', 0.067, 0.09, 0.16, x, 0.23, 0.036, x * 0.19);
  }
  for (const d of [-1, 1]) {
    birch.cord('#593d39', 0.062, [[-1.52, 0.17, 0], [-1.78, 0.28, 0.21 * d], [-1.96, 0.52, 0.24 * d]]);
    for (let i = 0; i < 3; i++) {
      const x = 0.16 + i * 0.43, z = (0.59 - i * 0.13) * d;
      birch.cord(bark, 0.042, [[x - 0.58, 0.14, 0], [x, 0.31, z * 0.65], [x + 0.54, 0.25, z]]);
      birch.oval(i % 2 ? '#7d983e' : '#cfac4b', 0.42, 0.17, 0.235, x + 0.42, 0.29, z, 7);
    }
    for (let i = 0; i < 7; i++) birch.oval('#a4dae4', 0.34, 0.054, 0.085, -1.77 + i * 0.57, 0.06, d * (0.29 + 0.045 * i), 6);
  }
  const tree = birch.finish();
  set.add(tree);
  at.set(21.38, 2.13, 7.83);
  let t = 0;
  return closeUp(cast, [], {
    framing: frame(11.7, 9.84),
    tick(dt, still) {
      t = still ? 1 : Math.min(1, t + dt / 1.8);
      tree.position.set(19.32 + 0.69 * t, 0.027, 6.92 + 3.04 * t);
      tree.rotation.y = 0.15 - t * 0.47;
      tree.rotation.z = Math.sin(t * 11) * 0.041;
    },
    dispose() { tree.removeFromParent(); release(tree); },
  });
}

export function millYard(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, shot: MillYard) {
  if (shot === 'gap') return mindTheGap(at, cast, set);
  if (shot === 'wash') return throughTheGate(at, cast, set);
  if (shot === 'winch') return atTheWinch(at, cast, set);
  if (shot !== 'hook' && shot !== 'rope') return inTheYard(at, cast, set, shot);
  const mill = set.getObjectByName('low-fell-mill')!, wheel = mill.getObjectByName('mill-wheel')!;
  mill.localToWorld(at.set(-0.17, 2.32, 4.22));
  const rope = shot === 'rope' ? swatch('kavi-hitch') : undefined;
  // Stop at the instant the pin takes up the slack. The wheel restarts with the gate.
  if (rope) {
    for (const offset of [0, 0.11]) {
      rope.cord('#bd4931', 0.059, [
        [-0.9 + offset, 2.27, 4.07], [-0.9 + offset, 2.05, 4.15], [-0.75 + offset, 2.24, 4.36],
        [0.03, 2.64 + offset, 4.43], [0.16, 2.83, 4.42], [0.04, 2.98, 4.41],
        [-0.22, 2.87, 4.41], [-0.84 + offset, 2.29, 4.07],
      ]);
    }
  }
  const loop = rope?.finish();
  if (loop) mill.add(loop);
  return closeUp(cast, [], {
    framing: frame(5.46, 4.73), featured: mill,
    tick() { if (loop) wheel.rotation.z = -0.11; },
    dispose() { if (loop) { loop.removeFromParent(); release(loop); } },
  });
}
