import * as THREE from 'three';
import type { Rng } from '../rules/core';
import { type Element, mote } from './spellfield';
import { CAMERA_OFFSET } from './projection';
import { swatch } from './wardrobe';
import { lengthInHand } from './melee';

/** One ribbon for both the hot core and soft edge of a stroke. The camera
 * is orthographic, so width can be measured in the screen plane once. */
function ribbons(tint: string) {
  const xyz: number[] = [], rgba: number[] = [], indices: number[] = [];
  const color = new THREE.Color(tint), across = new THREE.Vector3();
  const band = [-1, -0.36, -0.085, 0.085, 0.36, 1];
  const stroke = (path: THREE.Vector3[], width: number, power = 1, taper = false) => {
    for (const [i, point] of path.entries()) {
      const t = i / (path.length - 1);
      const size = width * (taper ? 1 - t * 0.9 : 0.58 + 0.42 * Math.sin(Math.PI * t));
      across.subVectors(path[i + 1] ?? point, path[i - 1] ?? point).cross(CAMERA_OFFSET).normalize();
      for (const [j, offset] of band.entries()) {
        const v = xyz.length / 3, w = size * offset;
        xyz.push(point.x + w * across.x, point.y + w * across.y, point.z + w * across.z);
        if (Math.abs(offset) < 0.1) rgba.push(1, 1, 1, power);
        else rgba.push(color.r, color.g, color.b, Math.abs(offset) === 1 ? 0 : power * 0.77);
        if (i && j) indices.push(v - 7, v - 6, v, v - 7, v, v - 1);
      }
    }
  };
  const finish = (name: string) => {
    const g = new THREE.BufferGeometry();
    g.setIndex(indices);
    g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(rgba, 4));
    const m = new THREE.MeshBasicMaterial({
      transparent: true, vertexColors: true, toneMapped: false,
      depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name;
    return mesh;
  };
  return { stroke, finish };
}

/** One discharge, with branches from the same path. No strobing, including
 * when the current passes through pooled water or several targets. */
export function discharge(points: THREE.Vector3[], color: string, rng: Rng, still: boolean) {
  const { stroke, finish } = ribbons(color);
  const jitter = () => (rng.next() - 0.5) * 0.65;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!, length = a.distanceTo(b);
    if (length < 0.01) continue;
    const n = Math.min(23, Math.ceil(length * 1.6));
    const path = [a];
    for (let j = 1; j < n; j++) {
      const point = a.clone().lerp(b, j / n);
      point.add(new THREE.Vector3(jitter(), jitter(), jitter()).multiplyScalar(still ? 0.44 : 1));
      path.push(point);
      if (!still && j % 4 === 2 && j < n - 2) {
        const bend = point.clone().lerp(b, 0.12).add(new THREE.Vector3(jitter(), 0.42, jitter()));
        const end = bend.clone().lerp(b, 0.15).add(new THREE.Vector3(jitter(), 0.18, jitter()));
        stroke([point, bend, end], 0.093, 0.85, true);
      }
    }
    path.push(b);
    stroke(path, 0.202);
  }
  return finish('electric-discharge');
}

/** The two coils wind in opposite directions, each on its own square. */
export function exchangeCoil(at: THREE.Vector3, side: number, color: string) {
  const { stroke, finish } = ribbons(color);
  const steps = 54;
  const line = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, angle = side * t * Math.PI * 5;
    return new THREE.Vector3(0.94 * Math.cos(angle), 2.75 * t, 0.94 * Math.sin(angle));
  });
  stroke(line, 0.17);
  const mesh = finish('exchange-coil');
  mesh.position.copy(at).setY(0.1);
  const tick = (t: number) => {
    const start = Math.floor(steps * Math.max(0, 2 * t - 1));
    const end = Math.floor(steps * Math.min(1, 2 * t));
    const stride = mesh.geometry.index!.count / steps;
    mesh.geometry.setDrawRange(start * stride, (end - start) * stride);
    mesh.material.opacity = Math.sin(Math.PI * t);
  };
  tick(0);
  return { mesh, tick };
}

export function ray(from: THREE.Vector3, to: THREE.Vector3, color: string, healing: boolean) {
  const { stroke, finish } = ribbons(color);
  const path = Array.from({ length: 28 }, (_, i) => from.clone().lerp(to, i / 27));
  if (healing) {
    const side = new THREE.Vector3().subVectors(to, from).cross(CAMERA_OFFSET).normalize();
    for (const d of [-1, 1]) {
      stroke(path.map((p, i) => {
        const t = i / 27;
        return p.clone().addScaledVector(side, 0.32 * Math.sin(t * Math.PI) * Math.sin(t * 12.56) * d);
      }), 0.094, 0.93);
    }
  } else stroke(path, 0.26);
  return finish(healing ? 'healing-thread' : 'ray');
}

/** Two broken bricks, a bent spike and a few chips caught in the same pull. */
function debris() {
  const { panel, round, finish } = swatch('rubble');
  panel('#b95333', 0.57, 0.29, 0.34, 0, 0, 0, 0.28);
  panel('#edd6ac', 0.51, 0.05, 0.33, -0.055, 0.16, 0, 0.28);
  panel('#964532', 0.33, 0.23, 0.31, -0.11, 0.31, 0, 0.21);
  round('#515573', 0.045, 0.018, 0.57, 0.18, 0.14, 0.09).rotation.z = -0.35;
  panel('#afb8ca', 0.17, 0.066, 0.14, 0.28, 0.42, 0.09, -0.57);
  panel('#b86746', 0.15, 0.16, 0.14, -0.42, -0.27, 0.22, 0.76);
  panel('#eedaba', 0.11, 0.09, 0.09, 0.17, -0.34, -0.22, 0.41);
  return finish();
}

/** The copy shares the original's geometry and materials. Only the pose is
 * borrowed. On the way back the grip will have moved with the recovery clip. */
export function returningWeapon(gear: THREE.Object3D, target: THREE.Vector3) {
  const weapon = gear.clone();
  weapon.name = 'returning-weapon';
  const length = gear.parent ? lengthInHand(gear.parent) * gear.parent.getWorldScale(new THREE.Vector3()).y : 0;
  gear.visible = false;
  const start = gear.getWorldPosition(new THREE.Vector3());
  const rotation = gear.getWorldQuaternion(new THREE.Quaternion());
  gear.getWorldScale(weapon.scale);
  const up = new THREE.Vector3(0, 1, 0), forward = target.clone().sub(start).normalize();
  const impact = target.clone().addScaledVector(forward, -length);
  const strike = new THREE.Quaternion().setFromUnitVectors(up, forward);
  const home = new THREE.Vector3(), grip = new THREE.Quaternion();
  const axis = CAMERA_OFFSET.clone().normalize();
  const tick = (t: number) => {
    const back = t > 0.5, progress = back ? 2 * (1 - t) : 2 * t;
    const hand = back ? gear.getWorldPosition(home) : start;
    weapon.position.lerpVectors(hand, impact, progress);
    weapon.position.y += (back ? 1.7 : 0.64) * 4 * progress * (1 - progress);
    weapon.quaternion.copy(back ? gear.getWorldQuaternion(grip) : rotation).slerp(strike, progress);
    weapon.rotateOnWorldAxis(axis, -4 * Math.PI * t);
  };
  tick(0);
  return { weapon, tick, restore: () => { gear.visible = true; } };
}

export function missile(from: THREE.Vector3, to: THREE.Vector3, color: string, kind: Element | 'debris', spread: number, still: boolean) {
  const { stroke, finish } = ribbons(color);
  const arc = new THREE.Vector3().subVectors(to, from).cross(CAMERA_OFFSET).normalize().multiplyScalar(spread);
  if (!still) arc.y += kind === 'debris' ? 1.02 : 0.41;
  const middle = from.clone().lerp(to, 0.5).addScaledVector(arc, 2);
  // Lift low arcs along the sight line so the floor can't hide a shard or flatten its projected path.
  if (middle.y < 0.25) middle.addScaledVector(CAMERA_OFFSET, (0.25 - middle.y) / CAMERA_OFFSET.y);
  const path = new THREE.QuadraticBezierCurve3(from, middle, to);
  stroke(path.getPoints(28), kind === 'fire' ? 0.21 : 0.12);
  const tail = finish('comet-tail'), head = kind === 'debris' ? debris() : mote(kind, color), group = new THREE.Group();
  group.name = kind + '-missile';
  group.add(tail, head);
  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  const tick = (k: number) => {
    const t = Math.min(1, k * 1.5);
    const end = still ? 1 : t, start = still ? 0 : Math.max(0, k * 1.5 - 0.5);
    const step = tail.geometry.index!.count / 28;
    tail.geometry.setDrawRange(Math.floor(start * 28) * step, (Math.floor(end * 28) - Math.floor(start * 28)) * step);
    tail.material.opacity = (still ? 0.65 : 1) * (1 - THREE.MathUtils.smoothstep(k, 0.56, 1));
    head.visible = !still && t < 1;
    if (!head.visible) return;
    path.getPoint(t, head.position);
    if (kind === 'debris') {
      head.rotation.set(t * 4, 0.51, -t * 6.28);
      return;
    }
    path.getTangent(t, direction);
    if (kind === 'fire') direction.negate();
    head.quaternion.setFromUnitVectors(up, direction);
    head.scale.setScalar(kind === 'acid' ? 0.89 : 1.06);
    head.position.addScaledVector(direction, -head.scale.y * 0.5);
  };
  tick(0);
  return { group, tick };
}
