import * as THREE from 'three';
import type { Degree } from '../rules/core';

export interface Lunge { stride: THREE.Vector3; hit: number; end: number }

/** The feet and the weapon use the same clock, even when the display skips the contact frame. */
export function stepInto(out: THREE.Vector3, { stride, hit, end }: Lunge, age: number) {
  const t = age < hit ? age / hit : (end - age) / (end - hit);
  const step = THREE.MathUtils.smoothstep(t, 0, 1);
  out.copy(stride).multiplyScalar(step);
  out.y = 0.085 * Math.sin(Math.PI * step);
  return out;
}

const contact = 16, last = 24;
const paths = new WeakMap<THREE.Object3D, Map<THREE.AnimationClip, THREE.Matrix4[]>>();

/** Read just the chain from hips to weapon. Sampling the clip instead of the last
 * few rendered frames preserves the curve of a fast cut on a slow phone. */
function strikePath(point: THREE.Object3D, body: THREE.Group, clip: THREE.AnimationClip, hit: number, end: number, interval = 0) {
  let known = paths.get(point);
  if (!known) { known = new Map(); paths.set(point, known); }
  const cached = known.get(clip);
  if (cached) return cached;
  const tracks = new Map(clip.tracks.map(t => [t.name, t]));
  // Horns and fists only need the contact frame. A blade traces the whole arc.
  const frames = Array.from({ length: interval ? last + 1 : 1 }, () => new THREE.Matrix4());
  const local = new THREE.Matrix4();
  for (let bone: THREE.Object3D | null = point; bone && bone !== body; bone = bone.parent) {
    const prefix = bone.name + '.';
    const sample = (channel: string) => tracks.get(prefix + channel)?.InterpolantFactoryMethodLinear();
    const position = sample('position'), rotation = sample('quaternion'), scale = sample('scale');
    const p = bone.position.clone(), q = bone.quaternion.clone(), s = bone.scale.clone();
    for (const [i, frame] of frames.entries()) {
      const at = (hit + (i - contact) * interval) * clip.duration / end;
      if (position) p.fromArray(position.evaluate(at));
      if (rotation) q.fromArray(rotation.evaluate(at));
      if (scale) s.fromArray(scale.evaluate(at));
      frame.premultiply(local.compose(p, q, s));
    }
  }
  known.set(clip, frames);
  return frames;
}

/** Align a natural weapon with the defender without drawing a blade trail.
 * A miss passes just outside the shoulder. The combat square never moves. */
export function driveInto(point: THREE.Object3D, body: THREE.Group, clip: THREE.AnimationClip, hit: number, toward: THREE.Vector3, miss: boolean,
  offset: readonly [number, number, number] = [0, 0, 0]): Lunge {
  const path = strikePath(point, body, clip, hit, clip.duration);
  const tip = new THREE.Vector3(...offset).applyMatrix4(path[0]!).multiply(body.scale);
  const angle = Math.atan2(toward.x, toward.z);
  const stride = new THREE.Vector3((miss ? -1.15 : 0) - tip.x, 0, toward.length() - tip.z - 0.29);
  stride.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
  return { stride, hit, end: clip.duration - 0.08 };
}

/** All hand weapons run up the slot's local Y, including scaled kit meshes. */
export function lengthInHand(hand: THREE.Object3D) {
  const weapon = hand.children.find(o => o.visible && o.userData.gear);
  if (!weapon) return 0;
  weapon.updateWorldMatrix(true, true);
  const inverse = hand.matrixWorld.clone().invert(), box = new THREE.Box3(), local = new THREE.Matrix4();
  let length = 0;
  weapon.traverseVisible(o => {
    if (!(o instanceof THREE.Mesh)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(local.multiplyMatrices(inverse, o.matrixWorld));
    length = Math.max(length, box.max.y);
  });
  return length;
}

export function weaponStroke(hand: THREE.Object3D, body: THREE.Group, clip: THREE.AnimationClip, origin: THREE.Vector3,
  lunge: Lunge, end: number, degree: Degree, blunt: boolean, far: boolean) {
  const length = lengthInHand(hand);
  if (!length) return;
  const thrust = clip.name === '1H_Melee_Attack_Stab', interval = thrust ? 0.01 : 0.006;
  const { hit, stride } = lunge, reach = stride.length(), angle = Math.atan2(stride.x, stride.z);
  const path = strikePath(hand, body, clip, hit, end, interval);
  const axis = new THREE.Vector3(0, 1, 0);
  const tip = new THREE.Vector3(0, length, 0).applyMatrix4(path[contact]!).multiply(body.scale);
  // Draw a spear back at close quarters. A short knife needs the opposite
  // adjustment. Leave the target ring, hit proxy and map position untouched.
  const side = THREE.MathUtils.clamp(-tip.x, -0.48, 0.48);
  const forward = THREE.MathUtils.clamp(reach - tip.z - (blunt ? 0.09 : 0.18), -0.92, far ? 1.85 : 1.49);
  stride.set(side, 0, forward).applyAxisAngle(axis, angle);

  const critical = degree === 3, miss = degree < 2;
  const tint = new THREE.Color(miss ? '#9ccad4' : critical ? '#ff8724' : blunt ? '#e6ad62' : thrust ? '#5addff' : '#ffdb85');
  const positions = [], colors = [], indices = [];
  const base = new THREE.Vector3(), span = new THREE.Vector3(), offset = new THREE.Vector3();
  for (const [i, frame] of path.entries()) {
    const age = hit + (i - contact) * interval;
    const t = i / last, weight = Math.sin(t * Math.PI) ** 0.65;
    stepInto(offset, lunge, age).add(origin);
    base.set(0, length, 0).applyMatrix4(frame).multiply(body.scale).applyAxisAngle(axis, angle).add(offset);
    if (thrust) span.copy(axis);
    else span.copy(axis).transformDirection(frame).applyAxisAngle(axis, angle);
    const w = (thrust ? 0.145 : blunt ? 0.38 : 0.31) * body.scale.x * weight * (critical ? 1.34 : 1);
    // A white leading edge and a hairline of light breaking away behind it.
    for (const k of [-1, -0.22, 0, 0.18, 0.32]) {
      const d = (thrust ? k + 0.58 : k) * w;
      positions.push(base.x + span.x * d, base.y + span.y * d, base.z + span.z * d);
    }
    colors.push(tint.r, tint.g, tint.b, 0, tint.r, tint.g, tint.b, 0.72 * weight, 1, 0.99, 0.93, weight,
      tint.r, tint.g, tint.b, 0, 1, 0.98, 0.83, 0.63 * weight);
    if (i) for (const v of [5 * i, 5 * i + 1, 5 * i + 3]) indices.push(v - 5, v - 4, v, v, v - 4, v + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  geometry.setDrawRange(0, 0);
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  material.forceSinglePass = true;
  const blade = new THREE.Mesh(geometry, material);
  blade.name = thrust ? 'thrust-trail' : blunt ? 'hammer-trail' : 'blade-trail';
  const life = hit + 0.17;
  let reached = false;
  const trace = (_: number, elapsed: number) => {
    const age = reached ? elapsed : Math.min(hit, elapsed);
    if (elapsed >= hit) reached = true;
    const head = THREE.MathUtils.clamp(Math.round(contact + (age - hit) / interval), 0, last);
    const tail = Math.round(last * THREE.MathUtils.smoothstep(age, hit, life));
    geometry.setDrawRange(18 * tail, 18 * (head - tail));
    material.opacity = (miss ? 0.55 : 1) * (1 - THREE.MathUtils.smoothstep(age, hit + 0.035, life));
  };
  return { blade, life, trace };
}
