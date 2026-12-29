import * as THREE from 'three';
import { release } from './assets';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { box, mat } from './solids';
import { PhoneCord } from './whitlocks';

const { smoothstep } = THREE.MathUtils;

function shears() {
  const scissors = new THREE.Group();
  scissors.name = 'line-shears';
  const blades = [-1, 1].map(s => {
    const arm = new THREE.Group();
    arm.position.y = 0.36;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.044, 6, 18), mat('#fa9b49'));
    handle.position.y = -0.46;
    handle.scale.y = 1.28;
    arm.add(handle);
    box(arm, 0.076, 0.32, 0.063, 0, -0.287, 0, mat('#894025'));
    const steel = new THREE.Mesh(new THREE.ConeGeometry(0.114, 0.86, 4), mat(s < 0 ? '#ccddff' : '#9dafcb'));
    steel.position.set(0, 0.39, s * 0.028);
    steel.scale.z = 0.35;
    arm.add(steel);
    scissors.add(arm);
    return arm;
  });
  const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mat('#ffc15b'));
  rivet.position.y = 0.36;
  scissors.add(rivet);
  scissors.rotation.set(0, 0.785, -1.41, 'YXZ');
  return { scissors, blades };
}

/** Both calls use the real handset. The second receiver comes up from under Em's counter. */
export function connectCall(shot: 'call-platform' | 'call-twins' | 'cut-ready', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string, set: THREE.Object3D) {
  const twins = shot === 'call-twins', cut = shot === 'cut-ready';
  const line = shot === 'call-platform' ? 'platform' : 'message';
  const phone = set.getObjectByName(line + '-phone');
  const receiver = phone?.getObjectByName(line + '-handset'), cord = phone?.getObjectByName('phone-cord');
  const you = cast.get(hero)?.actor, hand = you?.grip('main');
  if (!phone || !receiver || !(cord instanceof PhoneCord) || !you || !hand) return;
  const x = phone.position.x;
  const reset = you.takeMark(twins ? 21.34 : x - 1.36, twins ? 9.91 : 9.81, twins ? 1.72 : 1.32, {});
  const grip = new THREE.Vector3();
  if (cut) {
    const { scissors, blades } = shears();
    set.add(scissors);
    const show = reachWith(you, 'r', new THREE.Vector3(0.25, -1, 1));
    const scale = you.look.scale;
    at.set(x - 0.61, 1.58, 9.56);
    let t = 0;
    return closeUp(cast, [you], {
      framing: frame(4.53, 3.86), featured: phone,
      tick(dt, still) {
        t = still ? 1 : t + dt;
        const raise = smoothstep(t, 0, 0.46);
        show(grip.set(x - 1.36 + (0.08 + 0.27 * raise) * scale, (0.69 + 0.24 * raise) * scale, 9.81 + 0.49 * scale));
        hand.getWorldPosition(scissors.position);
        const gap = 0.29 + (still ? 0 : 0.05 * Math.sin(41 * t));
        blades[0]!.rotation.z = gap;
        blades[1]!.rotation.z = -gap;
      },
      dispose() { scissors.removeFromParent(); release(scissors); reset(); },
    });
  }

  const em = twins ? cast.get('extra-em')?.actor : undefined;
  const mirror = em?.takeMark(22.61, 8.05, -0.19, {});
  const other = em?.grip('off');
  const rest = receiver.position.clone();
  const held = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.64, twins ? 1.72 : 1.32, 0, 'YXZ'))
    .multiply(new THREE.Quaternion().setFromEuler(e(0, -Math.PI / 2)));
  const answer = turn(you, 'upperarmr', e(2.88, 0, 0.37), e(1.96, 0, 0.72));
  const bend = turn(you, 'lowerarmr', e(-0.27, 0, -0.29), e(-0.82, 0, 0.42));
  const tilt = turn(you, 'head', e(0.12, 0.28), e(-0.12, -0.21, -0.12));
  // The two jacks in the sill keep the leads below the callers’ faces.
  const near = em ? new PhoneCord(new THREE.Vector3(20.42 - x, 0.47, 0.64)) : cord;
  cord.visible = !em;
  if (em) phone.add(near);
  const exchange = new THREE.Group();
  const twin = em ? receiver.clone() : undefined;
  const lead = em ? new PhoneCord(new THREE.Vector3(22.72, 0.42, 8.68)) : undefined;
  if (twin && lead) {
    twin.name = 'twin-handset';
    twin.rotation.set(-0.64, -0.19, 0, 'YXZ');
    twin.rotateY(Math.PI / 2);
    exchange.add(twin, lead);
    set.add(exchange);
  }
  const lift = em && turn(em, 'upperarml', e(2.88, 0, -0.37), e(1.96, 0, -0.72));
  const elbow = em && turn(em, 'lowerarml', e(-0.27, 0, 0.29), e(-0.82, 0, -0.42));
  const listen = em && turn(em, 'head', e(0.12, -0.28), e(-0.12, 0.21, 0.12));
  if (twins) at.set(22, 1.34, 9);
  else at.set(x - 0.68, 1.57, 9.49);
  let t = 0;
  return closeUp(cast, em ? [you, em] : [you], {
    framing: twins ? frame(5.39, 3.91) : frame(4.53, 3.86), featured: phone,
    tick(dt, still) {
      t = still ? 1 : t + dt;
      const up = smoothstep(t, 0, 0.54), follow = smoothstep(t, 0.18, 0.72);
      answer(up); bend(up); tilt(up);
      phone.worldToLocal(hand.getWorldPosition(grip));
      receiver.position.lerpVectors(rest, grip, twins ? 1 : up);
      receiver.quaternion.identity().slerp(held, up);
      near.connect(receiver);
      if (twin && lead && other && lift && elbow && listen) {
        lift(follow); elbow(follow); listen(follow);
        other.getWorldPosition(twin.position);
        lead.connect(twin);
      }
    },
    dispose() {
      reset(); mirror?.();
      receiver.position.copy(rest);
      receiver.quaternion.identity();
      cord.connect(receiver);
      cord.visible = true;
      if (near !== cord) { near.removeFromParent(); release(near); }
      exchange.removeFromParent();
      // The clone shares its geometry and materials with the handset in the booth.
      if (lead) release(lead);
    },
  });
}
