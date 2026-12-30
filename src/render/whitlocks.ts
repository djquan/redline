import * as THREE from 'three';
import { closeUp, e, frame, turn, type Performer, type Performance } from './performance';
import { mat } from './solids';

const { smoothstep } = THREE.MathUtils;
type Call = 'roof-call' | 'porter-call' | 'market-plug' | 'market-call' | 'market-father' | 'left-at-the-phone' | 'dial-home' | 'pick-up' | 'yes-love' | 'the-kitchen' | 'nine-seconds' | 'hang-up';

/** One flexible lead, including the loop of slack when the receiver is back on the hook. */
export class PhoneCord extends THREE.InstancedMesh {
  private readonly segment = new THREE.Object3D();
  private readonly end = new THREE.Vector3();
  private readonly prev = new THREE.Vector3();
  private readonly next = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();

  constructor(private readonly start = new THREE.Vector3(0.05, 1.24, 0.075), private readonly endY = -0.43) {
    super(new THREE.CylinderGeometry(0.023, 0.023, 1, 6), mat('#132035'), 18);
    this.name = 'phone-cord';
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.frustumCulled = false;
  }

  connect(receiver: THREE.Object3D) {
    const { segment, end, start, prev, next, dir } = this;
    end.set(0, this.endY, 0).applyQuaternion(receiver.quaternion).add(receiver.position);
    const slack = Math.max(0.22, 1.04 - 0.39 * start.distanceTo(end));
    prev.copy(start);
    for (let i = 0; i < this.count; i++) {
      const t = (i + 1) / this.count;
      next.lerpVectors(start, end, t);
      next.y -= 4 * t * (1 - t) * slack;
      dir.subVectors(next, prev);
      segment.position.lerpVectors(prev, next, 0.5);
      segment.scale.y = dir.length() + 0.01;
      segment.quaternion.setFromUnitVectors(segment.up, dir.normalize());
      segment.updateMatrix();
      this.setMatrixAt(i, segment.matrix);
      prev.copy(next);
    }
    this.instanceMatrix.needsUpdate = true;
  }
}

export function yardLine(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string, set: THREE.Object3D): Performance | undefined {
  const visitor = cast.get(hero)?.actor, hand = visitor?.grip('main');
  const phone = set.getObjectByName('yard-phone');
  const ear = phone?.getObjectByName('yard-receiver'), cord = phone?.getObjectByName('phone-cord');
  if (!phone || !ear || !(cord instanceof PhoneCord) || !visitor || !hand) return;
  const rest = ear.position.clone(), grip = new THREE.Vector3();
  const reset = visitor.takeMark(8.81, 6.86, 1.88, {
    'upperarmr.quaternion': e(1.96, 0, 0.72),
    'lowerarmr.quaternion': e(-0.82, 0, 0.42),
    'head.quaternion': e(-0.12, -0.21, -0.12),
    'lowerarml.quaternion': e(-0.3, 0, 0.53),
  });
  ear.rotation.set(0.38, 0, 0.4);
  at.set(9.04, 1.56, 6.02);
  return closeUp(cast, [visitor], {
    framing: frame(4.74, 4.17),
    tick() {
      ear.position.copy(phone.worldToLocal(hand.getWorldPosition(grip)));
      cord.connect(ear);
    },
    dispose() {
      ear.position.copy(rest);
      ear.rotation.set(0, 0, 0);
      cord.connect(ear);
      reset();
    },
  });
}

export function atPhone(shot: Call, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: string): Performance | undefined {
  const echo = shot === 'left-at-the-phone';
  const father = shot === 'market-father', privateCall = father || shot === 'porter-call';
  const market = shot === 'market-call' || shot === 'market-plug';
  const playerCall = market || shot === 'roof-call';
  const clerk = cast.get(playerCall ? hero : father ? 'extra-apples' : privateCall ? 'extra-em' : echo ? 'extra-reflection' : 'extra-arthur')?.actor;
  const em = market ? cast.get('extra-em')?.actor : undefined;
  const phone = set.getObjectByName('payphone');
  const receiver = phone?.getObjectByName('blue-receiver'), cord = phone?.getObjectByName('phone-cord');
  const watch = phone?.getObjectByName('whitlocks-minute');
  const hand = clerk?.grip('main');
  if (!clerk || !phone || !receiver || !(cord instanceof PhoneCord) || !hand || !watch) return;
  watch.visible = !echo && !playerCall && !privateCall;
  const home = receiver.position.clone(), rest = receiver.quaternion.clone();
  const booth = phone.getWorldPosition(new THREE.Vector3());
  const returnEm = em?.takeMark(booth.x - 2.63, booth.z + 1.26, 1.66, {
    'head.quaternion': e(-0.14, 0.32, -0.2),
  });
  const jack = shot === 'market-plug' ? set.getObjectByName('market-jack') : undefined;
  const lead = jack?.parent?.getObjectByName('jack-lead');
  function insert(distance: number) {
    if (!jack || !lead) return;
    jack.position.z = 0.31 + distance;
    lead.position.z = 0.62 + distance / 2;
    lead.scale.y = 0.04 + distance;
  }
  const reset = clerk.takeMark(booth.x - (privateCall ? 0 : 1.23), booth.z + (privateCall ? 2 : 0.8), privateCall ? 1.97 : 1.35, {
    'lowerarml.quaternion': e(-0.18, 0, 0.62),
  });
  const arm = turn(clerk, 'upperarmr', e(2.88, 0, 0.37), e(1.96, 0, 0.72));
  const elbow = turn(clerk, 'lowerarmr', e(-0.27, 0, -0.29), e(-0.82, 0, 0.42));
  const listen = turn(clerk, 'head', e(0.12, 0.28), e(-0.12, -0.21, -0.12));
  const grip = new THREE.Vector3();
  const held = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.64, 1.35, 0, 'YXZ'))
    .multiply(new THREE.Quaternion().setFromEuler(e(0, -Math.PI / 2)));
  let time = 0, second = false;
  at.copy(booth).add(new THREE.Vector3(echo ? -1.38 : -0.64, 1.42, 0.54));
  if (market) at.copy(booth).add(new THREE.Vector3(-1.16, 1.36, 0.77));
  if (privateCall) at.copy(booth).add(new THREE.Vector3(0, 1.54, 1.21));
  return closeUp(cast, em ? [clerk, em] : [clerk], {
    featured: phone, nameSide: 'above', framing: echo ? frame(5.68, 4.48) : market || privateCall ? frame(5.32, 4.61) : frame(4.36, 3.96),
    page(n) { second = n === 2; time = 0; },
    tick(dt, still) {
      time += dt;
      if (jack) insert(still ? 0 : 0.27 * (1 - smoothstep(time, 0, 0.33)));
      const replace = shot === 'hang-up' || (shot === 'dial-home' && second);
      const lift = replace ? (still ? 0 : 1 - smoothstep(time, 0, 0.52))
        : shot === 'market-plug' && !still ? smoothstep(time, 0.26, 0.78)
        : (shot === 'pick-up' || shot === 'roof-call' || echo) && !still ? smoothstep(time, 0.06, 0.55) : 1;
      const laugh = !still && (father || (shot === 'nine-seconds' && second)) ? Math.sin(time * 16) * Math.exp(-time) : 0;
      const nod = !still && shot === 'yes-love' ? Math.sin(Math.min(Math.PI, time * 4)) : 0;
      arm(lift); elbow(lift); listen(lift + laugh * 0.42 - nod * 0.71);
      phone.worldToLocal(hand.getWorldPosition(grip));
      receiver.position.lerpVectors(home, grip, lift);
      receiver.position.z += lift * (1 - lift);
      receiver.quaternion.slerpQuaternions(rest, held, lift);
      cord.connect(receiver);
    },
    dispose() {
      insert(0);
      returnEm?.();
      watch.visible = false;
      receiver.position.copy(home);
      receiver.quaternion.copy(rest);
      cord.connect(receiver);
      reset();
    },
  });
}
