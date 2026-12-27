import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { captainShield } from './partings';
import { e, frame, turn, type Performance, type Performer } from './performance';
import { swatch } from './wardrobe';

function mallet() {
  const { round, panel, finish } = swatch('repair-hammer');
  round('#b06a3f', 0.043, 0.055, 0.81, 0.246, 0, 0).rotation.z = Math.PI / 2;
  for (const x of [-0.13, 0.13, 0.45]) round('#f2b75a', 0.06, 0.06, 0.034, x, 0, 0).rotation.z = Math.PI / 2;
  panel('#596172', 0.2, 0.33, 0.18, 0.57, 0, 0);
  for (const y of [-0.175, 0.175]) round('#d3d7df', 0.128, 0.128, 0.074, 0.57, y, 0);
  return finish();
}

function block() {
  const { round, panel, finish } = swatch('chopping-block');
  round('#6c3626', 0.47, 0.53, 0.48, 0, 0.24, 0);
  round('#b47240', 0.434, 0.45, 0.026, 0, 0.48, 0);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6;
    panel(i % 2 ? '#4e2a27' : '#8a4930', 0.18, 0.44, 0.068, 0.49 * Math.sin(a), 0.22, 0.49 * Math.cos(a)).rotation.y = a;
  }
  return finish();
}

/** The dent in the shield at the Kettle survives both nights. */
export function shieldWork(shot: 'mending' | 'hammer-stops' | 'face-down', at: THREE.Vector3,
  maren: Actor, player: Performer, set: THREE.Object3D): Performance {
  const second = shot === 'face-down', stopped = shot === 'hammer-stops';
  const props = new THREE.Group(), shield = captainShield(second);
  shield.name = 'maren-shield';
  shield.position.set(7.85, second ? 0.296 : 0.72, 10.08);
  if (!second) shield.rotation.set(-1.34, 0.05, 2.16, 'YXZ');
  props.add(shield);
  const light = new THREE.PointLight('#ffb966', 5.7, 6, 1.7);
  light.position.set(8.2, 2.26, 11.32);
  props.add(light);
  set.add(props);
  const ring = player.ring.visible;
  player.ring.visible = false;
  const listen = player.actor.takeMark(9.18, 8.77, -1.17, {});
  const work = maren.takeMark(6.87, 9.53, 1.09, second ? {} : {
    'upperarml.quaternion': e(2.29, 0.05, -0.84),
    'lowerarml.quaternion': e(0.14, -0.15, 0.74),
  });
  const glance = turn(maren, 'head', e(0.23, -0.21), e(-0.13, 0.58, -0.07));
  const watch = turn(player.actor, 'head', e(0.31, -0.43), e(-0.07, -0.1));
  const shoulder = turn(maren, 'upperarmr', e(1.72, 0, 1.36), e(1.04, 0, 1.38));
  const elbow = turn(maren, 'lowerarmr', e(0.1, 0, -0.32), e(0.1, 0, -0.34));
  const hand = maren.root.getObjectByName('handr')!;
  const hammer = !second ? mallet() : undefined;
  if (hammer) {
    hand.add(hammer);
    const stump = block();
    stump.position.set(7.85, 0, 10.08);
    props.add(stump);
  }
  at.set(7.99, 0.98, 9.63);
  const swing = new THREE.Quaternion(), angle = new THREE.Euler(0, 0.445, 0, 'YXZ');
  const { smoothstep } = THREE.MathUtils;
  let t = 0;
  return {
    nameSide: 'left',
    framing: frame(4.88, second ? 3.92 : 3.51),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const glanceUp = stopped || second ? smoothstep(t, 0.19, 1.06) : 0.12;
      glance(glanceUp);
      watch(glanceUp);
      if (!hammer) return;
      const beat = t % 1.74;
      const lift = stopped ? 0 : still ? 0.36 : smoothstep(beat, 0.16, 0.88) - smoothstep(beat, 0.91, 1.16);
      shoulder(lift);
      elbow(lift);
      angle.z = 0.005 + lift * 0.37;
      hand.getWorldQuaternion(hammer.quaternion).invert().multiply(swing.setFromEuler(angle));
    },
    dispose() {
      if (hammer) { hammer.removeFromParent(); release(hammer); }
      props.removeFromParent();
      release(props);
      player.ring.visible = ring;
      work(); listen();
    },
  };
}
