import * as THREE from 'three';
import { closeUp, e, frame, turn, type Performer, type Performance } from './performance';
import { mat } from './solids';

const { smoothstep } = THREE.MathUtils;
type Call = 'dial-home' | 'pick-up' | 'yes-love' | 'the-kitchen' | 'nine-seconds' | 'hang-up';

/** One flexible lead, including the loop of slack when the receiver is back on the hook. */
export class PhoneCord extends THREE.InstancedMesh {
  private readonly segment = new THREE.Object3D();
  private readonly end = new THREE.Vector3();
  private readonly start = new THREE.Vector3(0.05, 1.24, 0.075);
  private readonly prev = new THREE.Vector3();
  private readonly next = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();

  constructor() {
    super(new THREE.CylinderGeometry(0.023, 0.023, 1, 6), mat('#132035'), 18);
    this.name = 'phone-cord';
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.frustumCulled = false;
  }

  connect(receiver: THREE.Object3D) {
    const { segment, end, start, prev, next, dir } = this;
    end.set(0, -0.43, 0).applyQuaternion(receiver.quaternion).add(receiver.position);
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

export function whitlocks(shot: Call, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D): Performance | undefined {
  const clerk = cast.get('extra-arthur')?.actor;
  const phone = set.getObjectByName('payphone');
  const receiver = phone?.getObjectByName('blue-receiver'), cord = phone?.getObjectByName('phone-cord');
  const watch = phone?.getObjectByName('whitlocks-minute');
  const hand = clerk?.grip('main');
  if (!clerk || !phone || !receiver || !(cord instanceof PhoneCord) || !hand || !watch) return;
  watch.visible = true;
  const home = receiver.position.clone(), rest = receiver.quaternion.clone();
  const reset = clerk.takeMark(phone.position.x - 1.23, phone.position.z + 0.8, 1.35, {
    'lowerarml.quaternion': e(-0.18, 0, 0.62),
  });
  const arm = turn(clerk, 'upperarmr', e(2.88, 0, 0.37), e(1.96, 0, 0.72));
  const elbow = turn(clerk, 'lowerarmr', e(-0.27, 0, -0.29), e(-0.82, 0, 0.42));
  const listen = turn(clerk, 'head', e(0.12, 0.28), e(-0.12, -0.21, -0.12));
  const grip = new THREE.Vector3();
  const held = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.64, 1.35, 0, 'YXZ'))
    .multiply(new THREE.Quaternion().setFromEuler(e(0, -Math.PI / 2)));
  let time = 0, second = false;
  at.copy(phone.position).add(new THREE.Vector3(-0.64, 1.42, 0.54));
  return closeUp(cast, [clerk], {
    featured: phone, nameSide: 'above', framing: frame(4.36, 3.96),
    page(n) { second = n === 2; time = 0; },
    tick(dt, still) {
      time += dt;
      const replace = shot === 'hang-up' || (shot === 'dial-home' && second);
      const lift = replace ? (still ? 0 : 1 - smoothstep(time, 0, 0.52))
        : shot === 'pick-up' && !still ? smoothstep(time, 0.06, 0.55) : 1;
      const laugh = !still && shot === 'nine-seconds' && second ? Math.sin(time * 16) * Math.exp(-time) : 0;
      const nod = !still && shot === 'yes-love' ? Math.sin(Math.min(Math.PI, time * 4)) : 0;
      arm(lift); elbow(lift); listen(lift + laugh * 0.42 - nod * 0.71);
      phone.worldToLocal(hand.getWorldPosition(grip));
      receiver.position.lerpVectors(home, grip, lift);
      receiver.position.z += lift * (1 - lift);
      receiver.quaternion.slerpQuaternions(rest, held, lift);
      cord.connect(receiver);
    },
    dispose() {
      watch.visible = false;
      receiver.position.copy(home);
      receiver.quaternion.copy(rest);
      cord.connect(receiver);
      reset();
    },
  });
}
