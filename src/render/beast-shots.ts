import * as THREE from 'three';
import type { Look } from '../rules/look';
import { grapnel } from './mudhook';
import { glow, mat } from './solids';

const Y = new THREE.Vector3(0, 1, 0);
const throws = {
  mudhook: 'anchor', receiver: 'hook', 'red-kite': 'towline', 'night-shift': 'coal', 'bell-ray': 'spark',
} as const;

function castLine(g: THREE.Group, kind: 'anchor' | 'hook' | 'towline', span: number) {
  const heavy = kind === 'anchor';
  const tip = grapnel();
  if (!heavy) tip.scale.setScalar(0.71);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(heavy ? 0.061 : 0.042, 0.042, 1, 5), mat(kind === 'towline' ? '#f9b874' : '#434050'));
  g.add(tip, rope);
  const count = Math.ceil(span / 0.51);
  const links = heavy ? new THREE.InstancedMesh(new THREE.TorusGeometry(0.136, 0.055, 4, 7), mat('#e9a764'), count) : undefined;
  if (links) {
    links.frustumCulled = false;
    g.add(links);
  }
  const join = new THREE.Object3D(), facing = new THREE.Vector3(), ahead = new THREE.Vector3();
  return (from: THREE.Vector3, point: THREE.Vector3) => {
    facing.subVectors(point, from);
    const length = facing.length();
    rope.visible = length > 0.03;
    rope.position.lerpVectors(from, point, 0.5);
    rope.scale.y = length;
    rope.quaternion.setFromUnitVectors(Y, facing.normalize());
    tip.position.copy(point);
    if (length > 0.03) tip.lookAt(ahead.copy(point).add(facing));
    if (!links) return;
    links.count = Math.min(count, Math.floor(length / 0.51));
    for (let i = 0; i < links.count; i++) {
      join.position.copy(from).addScaledVector(facing, 0.51 * (i + 0.5));
      join.quaternion.copy(rope.quaternion);
      join.rotateY((i % 2) * Math.PI / 2);
      join.scale.y = 1.82;
      join.updateMatrix();
      links.setMatrixAt(i, join.matrix);
    }
    links.instanceMatrix.needsUpdate = true;
  };
}

function scatter(g: THREE.Group, kind: 'spark' | 'coal') {
  const ember = kind === 'coal';
  const light = glow(ember ? '#ff681d' : '#64f8fa', 2.32), core = glow(ember ? '#af280e' : '#d5faff', 1.07);
  const tail = Array.from({ length: 8 }, (_, i) => {
    const part = new THREE.Mesh(new THREE.IcosahedronGeometry(0.236 - i * 0.022, 0), i === 0 ? core : light);
    g.add(part);
    return part;
  });
  return (from: THREE.Vector3, point: THREE.Vector3, t: number, reduced: boolean) => {
    for (const [i, part] of tail.entries()) {
      part.position.lerpVectors(point, from, i * 0.051);
      part.position.y += reduced ? 0 : (ember ? Math.sin(18 * t - i) * i * 0.038 : (i % 2 ? 1 : -1) * Math.min(i, 2) * 0.13);
    }
  };
}

/** These actors carry no hand weapons. Their shots start at the body and the
 * machine stays put as it pays out the line. */
export function beastShot(body: Look['body'], distance: number) {
  if (!(body in throws)) return;
  const kind = throws[body as keyof typeof throws];
  const life = THREE.MathUtils.clamp(distance / 46, 0.24, 0.44);
  return { life, draw: undefined, restore() {}, launch(from: THREE.Vector3, to: THREE.Vector3, miss: boolean, reduced: boolean) {
    const flight = new THREE.Group();
    flight.name = 'flying-' + kind;
    const end = to.clone(), point = new THREE.Vector3();
    if (miss) {
      const aside = new THREE.Vector3().subVectors(to, from).cross(Y).normalize();
      end.addScaledVector(aside, 1.41);
    }
    const draw = kind === 'coal' || kind === 'spark' ? scatter(flight, kind) : castLine(flight, kind, distance);
    const move = (t: number) => {
      point.lerpVectors(from, end, t);
      if (!reduced && kind === 'coal') point.y += 6 * t * (1 - t);
      draw(from, point, t, reduced);
    };
    move(0);
    return { flight, move };
  } };
}
