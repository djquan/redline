import * as THREE from 'three';
import type { Rig } from '../story/director';
import type { Actor } from './actor';
import { release } from './assets';
import { closeUp, e, frame, reachWith, type Performer } from './performance';
import { glow, sign } from './solids';
import { swatch } from './wardrobe';

const { smoothstep } = THREE.MathUtils;
const up = new THREE.Vector3(0, 1, 0);

function foundation(subject: THREE.Group) {
  const wood = swatch('foundation-beam');
  wood.panel('#845135', 5.5, 0.5, 0.57, -2.51, 0, 0);
  wood.panel('#eca968', 5.51, 0.11, 0.59, -2.5, 0.19, 0);
  for (const x of [-0.15, -1.64, -3.13, -4.62]) {
    wood.panel('#4a4543', 0.18, 0.54, 0.6, x, 0, 0);
    wood.round('#938d7c', 0.056, 0.056, 0.04, x, 0.284, 0);
  }
  const beam = wood.finish();
  beam.position.set(27.1, 0.32, 13.48);
  beam.rotation.y = -0.33;
  subject.add(beam);
  return beam;
}

function sling(subject: THREE.Group, truck: boolean) {
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1, 8),
    new THREE.MeshStandardMaterial({ color: truck ? '#f7b044' : '#ffdd85' }));
  const hook = new THREE.Vector3(28.61, 1.62, 11.65);
  const end = truck ? new THREE.Vector3(36, 1.1, 14) : new THREE.Vector3(23, 8.6, -4);
  const ray = end.clone().sub(hook);
  cable.scale.y = ray.length();
  cable.quaternion.setFromUnitVectors(up, ray.normalize());
  cable.position.copy(hook).lerp(end, 0.5);
  // Keep the hook in the frame even when the other end is several houses away.
  const eye = swatch('tow-cable');
  eye.round('#b74122', 0.22, 0.22, 0.22, 0, 0, 0).rotation.z = Math.PI / 2;
  const bolt = eye.finish();
  bolt.position.copy(hook);
  cable.name = 'tow-line';
  subject.add(bolt, cable);
}

function brace(subject: THREE.Group) {
  const post = swatch('plover-brace');
  for (const x of [-0.89, 0.89]) {
    post.panel('#b76732', 0.23, 2.05, 0.31, x, 1, 0.14);
    post.panel('#4c3b39', 0.38, 0.16, 0.46, x, 0, 0.14);
    post.panel('#4c3b39', 0.38, 0.16, 0.46, x, 1.92, 0.14);
  }
  post.panel('#ffb666', 2.56, 0.22, 0.42, 0, 2.1, 0.14);
  post.panel('#de903a', 2.49, 0.16, 0.18, 0, 0.97, 0.32, 0.67);
  const prop = post.finish();
  prop.position.set(25.19, 0.08, 12.16);
  prop.rotation.y = 0.29;
  subject.add(prop);
  return prop;
}

function warning(subject: THREE.Group, deed: boolean) {
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), glow('#ffb914', 2.4));
  bulb.name = 'rig-warning';
  bulb.position.set(27.2, 3.35, 10.26);
  subject.add(bulb);
  if (deed) {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.83), sign([
      { text: 'DEED', size: 118, color: '#493330' }, { text: '6 PLOVER', size: 84, color: '#493330' },
    ], 1.05, 0.83, '#fff4c9', ['#ab312c']));
    paper.position.set(28.08, 1.81, 12.13);
    paper.rotation.set(-0.67, 0.66, 0.22);
    subject.add(paper);
  }
  return bulb;
}

function hydrant(subject: THREE.Group, alba: Actor, joint: THREE.Vector3) {
  const pipe = swatch('hydrant-nozzle');
  pipe.round('#dda34e', 0.106, 0.154, 0.7, 0, 0, 0);
  for (const y of [-0.31, -0.23, 0.3]) pipe.round('#5c4334', 0.162, 0.162, 0.066, 0, y, 0);
  const tip = pipe.finish();
  const fabric = swatch('hose');
  fabric.cord('#aa3828', 0.119, [[26.76, 1, 14.08], [26.39, 0.48, 14.57], [25.46, 0.12, 15.27],
    [23.86, 0.12, 14.1], [20.76, 0.12, 13.39], [17.1, 0.1, 8.5], [13.22, 0.62, 5]]);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.065, 1, 9), glow('#8ee5fc', 1.4));
  water.name = 'wash-the-hinge';
  const spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), glow('#d6fbff', 1.6), 26);
  spray.frustumCulled = false;
  subject.add(tip, fabric.finish(), water, spray);
  const left = reachWith(alba, 'l', new THREE.Vector3(-1, -1, -0.3));
  const right = reachWith(alba, 'r', new THREE.Vector3(1, -1, 0.51));
  const ray = new THREE.Vector3(), point = new THREE.Vector3(), drop = new THREE.Object3D();
  return (t: number) => {
    const rush = smoothstep(t, 0.02, 0.33);
    const buck = Math.sin(rush * Math.PI);
    tip.position.set(26.86, 1 + 0.25 * buck, 13.82 + 0.05 * buck);
    ray.copy(joint).sub(tip.position);
    water.scale.y = ray.length() * rush;
    water.position.copy(tip.position).lerp(joint, rush / 2);
    tip.quaternion.setFromUnitVectors(up, ray.normalize());
    water.quaternion.copy(tip.quaternion);
    left(point.copy(tip.position).addScaledVector(ray, 0.14));
    right(point.copy(tip.position).addScaledVector(ray, -0.21));
    for (let i = 0; i < spray.count; i++) {
      const f = (i / spray.count + t * 1.64) % 1, a = i * 2.4;
      drop.position.copy(joint);
      drop.position.x += 0.99 * f * Math.cos(a);
      drop.position.z += f * (Math.sin(a) + 0.37);
      drop.position.y += 1.76 * f - 3.26 * f * f;
      drop.scale.setScalar((0.079 - 0.041 * f) * smoothstep(t, 0.29, 0.52));
      drop.updateMatrix();
      spray.setMatrixAt(i, drop.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  };
}

export function releaseJaw(beat: Rig, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const rig = cast.get('extra-jaw')?.actor, alba = cast.get('extra-alba')?.actor;
  if (!rig || !alba) return;
  const hinge = rig.root.getObjectByName('jaw-hinge')!;
  const wash = beat === 'wash-jaw', speaks = beat === 'blocked' || beat === 'clear';
  const stand = wash ? alba.takeMark(26.29, 14.15, 2.21, {})
    : speaks ? alba.takeMark(25.07, 12.86, 1.25, {
      'head.quaternion': e(-0.17, -0.19),
      'upperarml.quaternion': e(1.54, 0.11, -0.79),
    }) : undefined;
  const subject = new THREE.Group();
  set.add(subject);
  const beam = foundation(subject);
  const joint = new THREE.Vector3(28.76, 1.55, 11.75);
  const dirt = swatch('clay-plug');
  dirt.round('#913d24', 0.29, 0.39, 0.42, 0, 0.06, 0).rotation.z = 0.37;
  dirt.panel('#b5552f', 0.32, 0.23, 0.33, 0.12, 0.12, 0.1, 0.42);
  dirt.panel('#7d341d', 0.24, 0.34, 0.34, 0.16, -0.15, -0.04, -0.39);
  const clay = dirt.finish();
  subject.add(clay);
  const spray = wash && hydrant(subject, alba, joint);
  const post = beat === 'brace' && brace(subject);
  const light = (beat === 'break' || beat === 'key') && warning(subject, beat === 'key');
  if (beat === 'line' || beat === 'crane') sling(subject, beat === 'crane');
  at.set(27, 1.52, wash ? 12.21 : 11.3);
  let elapsed = 0;
  return closeUp(cast, stand ? [rig, alba] : [rig], {
    framing: frame(speaks || wash ? 7.26 : 6.22, wash ? 6.5 : 5.65), nameSide: 'above',
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      const clamped = beat === 'blocked' || beat === 'bite';
      const bite = beat === 'bite' ? 1 - smoothstep(elapsed, 0.04, 0.49) : 0;
      const lift = clamped ? 0 : beat === 'clear' ? 1 : smoothstep(elapsed, 0.46, 1.09);
      hinge.rotation.x = 0.11 - 1.18 * lift - 0.53 * bite;
      beam.position.y = 0.32 + 0.11 * Math.sin(bite * Math.PI) + 0.36 * Math.sin(lift * Math.PI);
      beam.position.x = 27.1 - 1.53 * lift;
      const fly = wash ? smoothstep(elapsed, 0.31, 0.88) : 0;
      clay.visible = clamped || (wash && fly < 1);
      clay.position.copy(joint);
      clay.position.x += 1.7 * fly;
      clay.position.y += 3.45 * fly - 5 * fly * fly;
      clay.scale.setScalar(1 - 0.61 * bite);
      if (spray) spray(elapsed);
      if (post) post.scale.y = 0.65 + 0.35 * smoothstep(elapsed, 0, 0.46);
      if (light) light.visible = lift > 0.2;
    },
    dispose() {
      hinge.rotation.x = 0;
      stand?.();
      subject.removeFromParent();
      release(subject);
    },
  });
}
