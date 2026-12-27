import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { thermos } from './mementos';
import { e, frame, turn, type Performance } from './performance';
import { steamRibbon } from './steam';
import { swatch } from './wardrobe';

export type Reunion = 'tea' | 'stitch' | 'glove' | 'family' | 'house' | 'window';

function scrubs() {
  const { round, panel, cord, oval, finish } = swatch('ward-six');
  round('#438b8c', 0.438, 0.47, 0.61, 0, -0.079, 0);
  for (const side of [-1, 1]) {
    panel('#b3ded1', 0.047, 0.31, 0.043, side * 0.092, 0.089, 0.438, -0.63 * side);
  }
  cord('#273c54', 0.032, [[-0.27, -0.22, 0.414], [-0.15, 0.24, 0.37], [0.24, 0.28, 0.38], [0.317, -0.125, 0.378]]);
  oval('#cad5cf', 0.076, 0.076, 0.039, -0.276, -0.262, 0.393);
  panel('#fff2cd', 0.195, 0.244, 0.045, 0.28, -0.208, 0.382, 0.12);
  panel('#245865', 0.201, 0.049, 0.048, 0.271, -0.106, 0.386, 0.12);
  oval('#af754a', 0.044, 0.052, 0.026, 0.28, -0.195, 0.408);
  panel('#417580', 0.132, 0.036, 0.036, 0.289, -0.279, 0.398, 0.12);
  return finish();
}

function sleeve() {
  const { round, panel, finish } = swatch('ward-stitch');
  round('#4d9594', 0.19, 0.18, 0.32, 0, 0, 0);
  panel('#fff6de', 0.27, 0.264, 0.058, 0, 0, 0.158);
  for (const angle of [0, Math.PI / 2]) panel('#bb1b37', 0.205, 0.068, 0.023, 0, 0, 0.196, angle);
  return finish();
}

function glove(drawn: boolean) {
  const { oval, panel, round, finish } = swatch(drawn ? 'thumbs-up' : 'work-glove');
  const tan = '#b26532', light = '#e9b562', ink = '#453341';
  round('#703d2e', 0.22, 0.2, 0.12, 0, -0.17, 0);
  oval(tan, 0.227, 0.226, 0.165, 0, 0, 0);
  for (let i = 0; i < 4; i++) oval(light, 0.061, 0.115, 0.114, i * 0.1 - 0.15, 0.148, 0.004);
  oval(tan, 0.085, 0.169, 0.116, 0.203, -0.005, 0).rotation.z = -0.49;
  if (drawn) {
    panel('#f5cd83', 0.321, 0.28, 0.042, 0, -0.011, 0.15);
    panel(ink, 0.039, 0.139, 0.018, -0.105, -0.043, 0.181);
    panel(ink, 0.051, 0.135, 0.016, -0.027, 0.044, 0.182, -0.42);
    for (let i = 0; i < 4; i++) panel(ink, 0.187 - 0.007 * i, 0.032, 0.023, 0.024, 0.014 - 0.036 * i, 0.18);
  }
  return finish();
}

/** A map made into a house, or the purple rubbing of the same window. */
function street(folded: boolean) {
  const { panel, round, oval, finish } = swatch(folded ? 'paper-house' : 'shut-window');
  const line = folded ? '#ba4551' : '#714487';
  panel('#fbe4ac', 0.84, 0.57, folded ? 0.53 : 0.045, 0, 0, folded ? -0.265 : -0.022);
  if (folded) {
    for (const x of [-0.29, 0.06, 0.19]) panel('#c8bc90', 0.014, 0.56, 0.008, x, 0, 0.003);
    for (const y of [-0.22, -0.15, 0.068, 0.174]) panel('#c8bc90', 0.84, 0.014, 0.008, 0, y, 0.003);
    panel('#689b9d', 0.83, 0.069, 0.014, 0, 0, 0.01, -0.4);
    panel('#3e4b66', 0.168, 0.273, 0.013, -0.197, -0.142, 0.023);
    panel('#efd198', 0.126, 0.326, 0.22, -0.197, 0.493, -0.22);
    panel('#773d37', 0.14, 0.036, 0.23, -0.197, 0.655, -0.22);
    panel('#e7b279', 0.442, 0.442, 0.492, 0, 0.249, -0.27, Math.PI / 4);
    for (const side of [-1, 1]) {
      panel(line, 0.57, 0.081, 0.677, side * 0.227, 0.374, -0.254, -0.66 * side);
      panel('#fff0cb', 0.57, 0.026, 0.013, side * 0.227, 0.374, 0.087, -0.66 * side);
    }
    round('#f7d368', 0.064, 0.064, 0.045, 0, 0.354, 0).rotation.x = Math.PI / 2;
  } else {
    for (let i = 0; i < 6; i++) panel('#b59dba', 0.66, 0.011, 0.009, 0, 0.22 - 0.084 * i, 0.005, i % 2 ? 0.02 : -0.007);
    panel(line, 0.182, 0.32, 0.012, -0.184, -0.091, 0.015, 0.021);
    panel('#f5dda4', 0.111, 0.309, 0.016, -0.18, -0.111, 0.025, 0.026);
  }
  oval('#9d593d', 0.068, 0.112, 0.05, -0.385, -0.102, 0.045).rotation.z = -0.45;
  panel(line, 0.275, 0.291, 0.031, 0.184, 0.024, 0.036);
  for (const x of [0.127, 0.24]) for (const y of [-0.032, 0.083]) {
    panel('#fff5cd', 0.083, 0.092, 0.025, x, y, 0.057);
  }
  return finish();
}

export function reunion(beat: Reunion, at: THREE.Vector3, gate: THREE.Vector3, actor: Actor, frank?: Actor): Performance {
  const child = beat === 'house';
  const badge = beat === 'stitch';
  const detail = beat === 'tea' ? thermos() : beat === 'stitch' ? sleeve() :
    beat === 'glove' || beat === 'family' ? glove(beat === 'glove') : street(child);
  actor.root.add(detail);
  const uniform = badge || beat === 'tea' ? scrubs() : undefined;
  if (uniform) actor.root.getObjectByName('chest')!.add(uniform);
  const point = beat === 'window' && turn(actor, 'upperarml', e(2.38, 0, -0.37), e(1.53, 0, 0.28));
  const heat = beat === 'tea' ? steamRibbon(detail, 'hot-tea', 0, 0.306, 0) : undefined;
  detail.getObjectByName('hot-tea')?.scale.setScalar(0.37);
  const reset = actor.takeMark(gate.x - 1.45, gate.z + 1.55, 0.55, {
    'lowerarmr.quaternion': e(0.15, 0, -0.23),
  });
  const father = frank?.takeMark(gate.x - 2.82, gate.z + 2.42, 1.34, {
    'upperarmr.quaternion': e(1.41, 0, 0.61),
    'lowerarmr.quaternion': e(-0.42, 0, -0.23),
  });
  const shrug = frank && turn(frank, 'head', e(-0.27, 0.05), e(0.05, 0.21, -0.13));
  const reach = frank ? e(2.21, 0, 0.41) : badge ? e(1.98, 0, 1.42)
    : beat === 'window' ? e(1.55, 0, 0.28) : e(1.26, 0, 0.48);
  const show = turn(actor, 'upperarmr', e(2.62, 0, 0.37), reach);
  const look = turn(actor, 'head', e(0.09, -0.25), e(-0.39, 0.19, child ? -0.16 : 0.03));
  const hand = badge ? actor.root.getObjectByName('lowerarmr')! : actor.grip('main')!;
  const scale = actor.look.scale;
  detail.scale.setScalar(beat === 'tea' ? 1.49 : badge ? 1.16 : child ? 0.78 : 1);
  at.copy(actor.root.position).add(frank ? new THREE.Vector3(-0.65, 1.42, 0.48) : new THREE.Vector3(-0.17, 1.36 * scale, 0.35));
  let t = 0;
  return {
    framing: frank ? frame(5.1, 4.15) : frame(3.85 * scale, 3.94 * scale),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      show(THREE.MathUtils.smoothstep(t, 0.02, 0.64));
      if (point) point(THREE.MathUtils.smoothstep(t, 0.4, 1.04));
      shrug?.(THREE.MathUtils.smoothstep(t, 0.28, 1.17));
      look(THREE.MathUtils.smoothstep(t, 0.53, 1.24));
      actor.root.worldToLocal(hand.getWorldPosition(detail.position));
      detail.rotation.set(-0.28, 0.84, 0.04);
      if (badge) {
        detail.rotation.set(-0.61, 0.71, 0.51);
        detail.position.z += 0.055;
      } else if (beat === 'tea') {
        detail.position.x -= 0.196;
        detail.position.z += 0.18;
        detail.rotation.x = 0;
        heat?.(t);
      } else if (beat === 'house' || beat === 'window') {
        detail.position.x += child ? 0.11 : 0.4;
        detail.position.z += child ? 0.365 : 0.123;
        detail.position.y += child ? 0.02 : 0.078;
      }
    },
    dispose() {
      if (uniform) { release(uniform); uniform.removeFromParent(); }
      release(detail);
      detail.removeFromParent();
      reset();
      father?.();
    },
  };
}
