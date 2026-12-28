import * as THREE from 'three';
import { arm, stance } from './arms';
import { closeUp, e, frame, turn, type Performer } from './performance';

/** The handle ratchets through a short arc. Compute the reach at key
 * positions once and let the hand and ratchet share the same clock. */
export function fareGate(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, open: boolean) {
  const denise = [...cast.values()].find(p => p.actor.root.getObjectByName('station-radio'))?.actor;
  const crank = set.getObjectByName('fare-crank'), pin = crank?.getObjectByName('crank-pin');
  if (!denise || !crank || !pin) return;
  const gate = crank.parent!, origin = gate.getWorldPosition(new THREE.Vector3());
  at.copy(origin).add(new THREE.Vector3(0.12, 1.06, 0.84));
  if (open) {
    const restore = denise.takeMark(origin.x - 0.14, origin.z + 1.83, 1.09, {});
    const point = turn(denise, 'upperarml', e(2.66, 0, -0.34), e(1.32, 0, -0.62));
    const nod = turn(denise, 'head', e(-0.2, -0.32), e(0.01, -0.17));
    let t = 0;
    return closeUp(cast, [denise], {
      featured: gate, nameSide: 'above', framing: frame(4.42, 3.25),
      tick(dt, still) {
        t = still ? 1 : t + dt;
        point(THREE.MathUtils.smoothstep(t, 0.08, 0.58));
        nod(Math.sin(THREE.MathUtils.smoothstep(t, 0.13, 0.74) * Math.PI));
      },
      dispose: restore,
    });
  }

  const heading = 2.08, n = 8, start = 1.24, sweep = 1.04;
  const reset = denise.takeMark(origin.x - 0.48, origin.z + 1.58, heading, {});
  const inverse = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -heading);
  const local = (p: THREE.Vector3) => p.sub(denise.root.position).applyQuaternion(inverse).toArray();
  const brace = local(gate.localToWorld(new THREE.Vector3(-0.31, 1.26, 0.91)));
  const mount = new THREE.Quaternion();
  const poses = Array.from({ length: n + 1 }, (_, i) => {
    crank.rotation.z = start + sweep * i / n;
    const pose = stance(0);
    arm(pose, 'l', 0, brace, [1, -1, 0], mount);
    arm(pose, 'r', 0, local(pin.getWorldPosition(new THREE.Vector3())), [-1, -1, 0], mount);
    return pose;
  });
  const bones = Object.keys(poses[0]!).map(name => ({ name, bone: denise.root.getObjectByName(name) }));
  const glance = turn(denise, 'head', e(0.05, -0.33), e(0.19, -0.39));
  let t = 0;
  return closeUp(cast, [denise], {
    featured: gate, nameSide: 'above', framing: frame(4.12, 3.25),
    tick(dt, still) {
      t = still ? 0.48 : (t + dt) % 1.44;
      const pull = THREE.MathUtils.smoothstep(t, 0.1, 0.86) - THREE.MathUtils.smoothstep(t, 1.04, 1.41);
      crank.rotation.z = start + sweep * pull;
      const step = pull * n, i = Math.min(Math.floor(step), n - 1);
      for (const { name, bone } of bones) bone?.quaternion.slerpQuaternions(poses[i]![name]!, poses[i + 1]![name]!, step - i);
      glance(pull);
    },
    dispose() { crank.rotation.z = 0; reset(); },
  });
}
