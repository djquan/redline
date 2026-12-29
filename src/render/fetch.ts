import * as THREE from 'three';
import type { FetchShot } from '../story/director';
import type { Actor } from './actor';
import { release } from './assets';
import { orb } from './ball-field';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { cyl, mat } from './solids';

const { smoothstep, lerp, clamp } = THREE.MathUtils;
const mark = (across: number, depth = 0, y = 0) =>
  new THREE.Vector3(9.4 + (across + depth) * Math.SQRT1_2, y, 11.36 + (depth - across) * Math.SQRT1_2);

function baseball() {
  const ball = new THREE.Group();
  ball.name = 'fetch-ball';
  orb(ball, 0, 0, 0, 0.19, mat('#fff3d7'));
  const thread = mat('#b22c26');
  for (const sign of [-1, 1]) {
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.013, 5, 20), thread);
    seam.position.x = sign * 0.091;
    seam.rotation.y = Math.PI / 2;
    ball.add(seam);
  }
  return ball;
}

function windfall() {
  const fruit = new THREE.Group(), skin = mat('#ffbd24');
  fruit.name = 'fetch-fruit';
  orb(fruit, 0, 0, 0, 0.238, skin);
  orb(fruit, 0, 0.153, 0, 0.158, skin).scale.y = 1.3;
  cyl(fruit, 0.023, 0.032, 0.19, 0, 0.31, 0, mat('#68391d'));
  const leaf = orb(fruit, 0.115, 0.431, 0, 0.092, mat('#69b529'));
  leaf.scale.set(1.85, 0.68, 1);
  leaf.rotation.z = 0.28;
  return fruit;
}

export function playFetch(shot: FetchShot, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, player: Actor, set: THREE.Object3D) {
  const boy = cast.get('extra-nico')?.actor, dog = cast.get('extra-shoe')?.actor;
  if (!boy || !dog) return;
  const mitt = shot === 'fetch-pear' && set.getObjectByName('mitt-ball');
  const ball = baseball(), fruit = mitt && windfall();
  const target = mitt ? mitt.getWorldPosition(new THREE.Vector3()) : mark(3.04, -0.15, 0.19);
  set.add(ball);
  if (mitt && fruit) { mitt.visible = false; fruit.visible = false; set.add(fruit); }
  const left = mark(-2.38), center = mark(-0.14, 0.54), right = mark(1.26, -0.36);
  const reset = player.takeMark(left.x, left.z, mitt ? 3.02 : 2.07, {});
  const sit = dog.takeMark(center.x, center.z, -0.93, {});
  let leave = boy.takeMark(right.x, right.z, -0.63, {});
  const arm = turn(player, 'upperarmr', e(-0.42, 0, 0.5), e(1.59, 0, 0.47));
  const hand = player.grip('main')!;
  let t = 0, stride = '', launched = false;
  const start = new THREE.Vector3();
  at.copy(mitt ? new THREE.Vector3(8.01, 1.83, 8.98) : mark(0, 0, 1.05));
  return closeUp(cast, [player, boy, dog], {
    framing: mitt ? frame(7.85, 8.1) : frame(7.8, 4.3),
    tick(dt, still) {
      t = still ? 5 : t + dt;
      const bluff = shot === 'fetch-bluff', roll = shot === 'fetch-roll';
      const swing = smoothstep(t, 0.12, 0.51);
      arm((roll ? 0.46 : 1) * swing - (roll ? 0.3 : bluff ? 0.4 : 0.8) * smoothstep(t, 0.55, 1.22));
      if (!launched || bluff) {
        hand.getWorldPosition(start);
        ball.position.copy(start);
        if (t < 0.38) return;
        launched = true;
      }
      const time = t - 0.38;
      if (mitt && fruit) {
        const flight = clamp(time / 0.84, 0, 1);
        ball.position.lerpVectors(start, target, flight);
        ball.position.y += 4.2 * flight * (1 - flight);
        ball.visible = flight < 1;
        mitt.visible = fruit.visible = !ball.visible;
        const drop = clamp((time - 0.84) / 1.24, 0, 1);
        fruit.position.lerpVectors(target, mark(0.98, 0.68), drop);
        fruit.position.y = 0.24 + Math.max(0, (target.y - 0.24) * (1 - 4 * drop * drop)) +
          Math.max(0, 7 * (drop - 0.5) * (1 - drop));
        fruit.rotation.z = -6 * drop;
        fruit.userData.resting = drop === 1;
        boy.face(fruit.position.x, fruit.position.z, still);
        dog.face(fruit.position.x, fruit.position.z, still);
        return;
      }
      // Nico goes on the throw, even on the fake. Only a slow roller gives him time to stop.
      const stop = roll ? 0.19 : 0.79;
      const step = time < stop ? 'out' : bluff || roll ? 'look' : time < 1.04 ? 'bend' : time < 1.8 ? 'back' : 'home';
      if (step !== stride) {
        stride = step;
        leave();
        const run = step === 'out' || step === 'back';
        leave = boy.takeMark(right.x, right.z, step === 'out' ? 2.36 : step === 'bend' ? 1.15 : step === 'home' ? 0.21 : -0.65,
          step === 'bend' ? { 'spine.quaternion': e(1.05) } : {}, run ? 'Running_A' : 'Idle');
      }
      const distance = 1.26 + 2.06 * (Math.min(stop, time) - (bluff || roll ? 0 : clamp(time - 1.04, 0, 0.76)));
      boy.root.position.copy(mark(distance, -0.36));
      if (bluff) {
        ball.userData.resting = t >= 1.22;
      } else if (roll) {
        const out = clamp(time / 0.61, 0, 1), back = smoothstep(time, 0.61, 1.62);
        ball.position.lerpVectors(start, mark(-0.98, 0.51, 0.19), out);
        ball.position.y = lerp(start.y, 0.19, Math.min(1, out * 3));
        ball.position.lerp(mark(-1.84, 0.86, 0.19), back);
        ball.rotation.z = -7 * out + 5 * back;
        dog.root.position.copy(center).lerp(mark(-0.34, 0.54), smoothstep(time, 0.47, 0.61) - smoothstep(time, 0.61, 0.85));
        ball.userData.resting = back === 1;
      } else if (time < 0.97) {
        const flight = clamp(time / 0.78, 0, 1);
        ball.position.lerpVectors(start, target, flight);
        ball.position.y += 6.5 * flight * (1 - flight) + Math.max(0, 21 * (time - 0.78) * (0.97 - time));
        dog.face(ball.position.x, ball.position.z);
      } else {
        if (ball.parent === set) {
          boy.root.getObjectByName('head')!.add(ball);
          ball.position.set(0, 0.115, 0.62);
          ball.scale.setScalar(1 / boy.look.scale);
        }
        ball.userData.resting = step === 'home';
        dog.face(boy.root.position.x, boy.root.position.z, still);
      }
    },
    dispose() {
      if (fruit) { fruit.removeFromParent(); release(fruit); }
      ball.removeFromParent(); release(ball);
      leave(); sit(); reset();
    },
  });
}
