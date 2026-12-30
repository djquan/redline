import * as THREE from 'three';
import type { SaltBeat } from '../story/director';
import type { Actor } from './actor';
import { stopOrder, trackClearer } from './stop-order';
import { swatch } from './wardrobe';
import { release } from './assets';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';

type Cast = ReadonlyMap<string, Performer>;

/** The two empty fingers are folded across the palm, as in Linn’s photograph. */
function signal(salt: Actor, set: THREE.Object3D) {
  const { oval, round, finish } = swatch('salts-glove');
  const blue = '#233557', crease = '#516a88';
  oval(blue, 0.207, 0.236, 0.177, 0, 0.042, 0);
  round(crease, 0.183, 0.16, 0.083, 0, -0.104, 0);
  oval(blue, 0.051, 0.168, 0.062, -0.105, 0.321, 0).rotation.z = 0.15;
  oval(blue, 0.054, 0.19, 0.068, 0.034, 0.34, 0).rotation.z = -0.06;
  oval(blue, 0.072, 0.155, 0.084, -0.203, 0.131, 0.045).rotation.z = 0.65;
  for (const y of [0.093, 0.16]) oval(crease, 0.089, 0.031, 0.033, 0.098, y, 0.132).rotation.z = -0.26;
  const mitten = finish();
  set.add(mitten);
  const palm = salt.grip('main')!;
  const reach = reachWith(salt, 'r', new THREE.Vector3(-0.9, -0.54, 0.85));
  const target = new THREE.Vector3();
  return {
    pose(drop: number) {
      const { x, z } = salt.root.position;
      reach(target.set(x - 1.28 + drop * 0.63, 2.17 - 1.54 * drop, z + 1.03 - drop * 0.77));
      palm.getWorldPosition(mitten.position);
      mitten.rotation.set(-0.39, 0.92, 0.12 + drop * 2.91, 'YXZ');
    },
    flatten(width: number) {
      mitten.visible = width > 0.1;
      mitten.scale.set(width, 1, width);
    },
    dispose() { mitten.removeFromParent(); release(mitten); },
  };
}

function headlamps(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, near: boolean) {
  const salt = cast.get('extra-salt')?.actor;
  if (!salt) return;
  const restore = salt.takeMark(15.39, 2.42, -0.08, { 'head.quaternion': e(-0.15, -0.55) });
  const glove = signal(salt, set);
  const beams = new THREE.Group();
  beams.name = 'zero-headlights';
  const light = new THREE.MeshBasicMaterial({ color: '#ffe498', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.066 });
  for (const z of [0.68, 3.32]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.43, 0.21, 6.16, 24, 1, true), light);
    shaft.position.set(16.67, 1.22, z);
    shaft.rotation.z = -1.71;
    beams.add(shaft);
  }
  set.add(beams);
  at.set(near ? 15.19 : 14.77, 1.39, 2.59);
  // Car Thirty stays in view across the gap on a wide display.
  const lookout = cast.get('extra-mila')?.actor;
  return closeUp(cast, lookout ? [salt, lookout] : [salt], {
    framing: near ? frame(3.76, 3.75) : frame(6.66, 5.48), nameSide: 'above',
    tick() { glove.pose(0); },
    dispose() { restore(); glove.dispose(); beams.removeFromParent(); release(beams); },
  });
}

export function atZero(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, beat: SaltBeat) {
  if (beat === 'kite' || beat === 'hook') return trackClearer(at, cast, set, beat === 'kite');
  if (beat === 'order' || beat === 'decoy') return stopOrder(at, cast, set, beat === 'decoy');
  if (beat === 'salute') {
    const mila = cast.get('extra-mila')?.actor;
    if (!mila) return;
    const { x, y, z } = mila.root.position;
    const back = mila.takeMark(x, z, 0.54, { 'head.quaternion': e(-0.2) });
    mila.root.position.y = y;
    const touch = reachWith(mila, 'r', new THREE.Vector3(-1, -0.14, 0.5));
    const brow = new THREE.Vector3(x - 0.18, y + 1.24, z + 0.43);
    at.set(x, y + 0.85, z);
    return closeUp(cast, [mila], {
      framing: frame(4.62, 3.48), tick() { touch(brow); }, dispose: back,
    });
  }
  if (beat === 'stop' || beat === 'recognition') return headlamps(at, cast, set, beat === 'recognition');
  const salt = cast.get('extra-salt')?.actor, mila = cast.get('extra-mila')?.actor;
  if (!salt || !mila) return;
  const boots = beat === 'boots', paper = beat === 'edge';
  const witness = beat === 'listen' ? cast.get('brannoch')?.actor
    : beat === 'witness' || beat === 'regret' ? cast.get('extra-driver')?.actor : undefined;
  const c = witness?.takeMark(13.95, 4.92, 1.59, { 'head.quaternion': e(-0.07, 0.21) });
  const a = salt.takeMark(16.59, 2.69, 0.03, { 'head.quaternion': beat === 'listen' ? e(0.21, -0.81) : e(0.22, -0.24) });
  const b = mila.takeMark(16.51, 5.24, 2.52, { 'head.quaternion': e(-0.28, -0.28) });
  const glove = signal(salt, set);
  const gaze = boots && turn(mila, 'head', e(-0.32, -0.24), e(0.41, -0.26));
  const lean = boots && turn(mila, 'spine', e(0), e(0.72));
  const legs = boots && ['r', 'l'].map(side => ({
    hip: turn(salt, 'upperleg' + side, e(3.09), e(1.79)),
    knee: turn(salt, 'lowerleg' + side, e(0.09), e(0.86)),
  }));
  const edge = paper && new THREE.Mesh(new THREE.BoxGeometry(0.036, 2.52, 0.04), new THREE.MeshBasicMaterial({ color: '#6dd3ff' }));
  const shape = salt.root.scale.clone(), visible = salt.root.visible;
  if (edge) {
    edge.name = 'salt-carbon';
    edge.position.copy(salt.root.position).setY(1.26);
    set.add(edge);
  }
  const { smoothstep } = THREE.MathUtils;
  at.set(witness ? 15.73 : 16.41, 1.2, 3.94);
  let t = 0;
  return closeUp(cast, witness ? [witness, salt, mila] : [salt, mila], {
    framing: witness ? frame(6.22, 4.78) : frame(4.84, 4.55), nameSide: 'above',
    tick(dt, still) {
      t = still ? 1.21 : Math.min(3, t + dt);
      const drop = beat === 'lower' ? smoothstep(t, 0.21, 1.1) : Number(beat === 'regret' || beat === 'listen');
      glove.pose(drop);
      if (legs && gaze && lean) {
        const bend = smoothstep(t, 0, 0.66);
        gaze(bend); lean(bend);
        legs.forEach(({ hip, knee }, i) => {
          const u = t - i * 0.94;
          const lift = smoothstep(u, 0, 0.39) * (i ? 1 : 1 - smoothstep(u, 0.62, 0.93));
          hip(lift); knee(lift);
        });
      }
      if (edge) {
        const side = smoothstep(t, 0.09, 0.82);
        salt.face(16.59 - side, 3.69, true);
        const width = 1 - 0.99 * smoothstep(side, 0.24, 1);
        salt.root.scale.set(shape.x * width, shape.y, shape.z * width);
        edge.visible = width <= 0.1;
        salt.root.visible = !edge.visible;
        glove.flatten(width);
      }
    },
    dispose() {
      salt.root.scale.copy(shape); salt.root.visible = visible;
      a(); b(); c?.(); glove.dispose();
      if (edge) { edge.removeFromParent(); release(edge); }
    },
  });
}
