import * as THREE from 'three';
import type { Rng } from '../rules/core';
import { type Element, mote } from './spellfield';
import { CAMERA_OFFSET } from './projection';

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

export function missile(from: THREE.Vector3, to: THREE.Vector3, color: string, kind: Element, spread: number, still: boolean) {
  const { stroke, finish } = ribbons(color);
  const arc = new THREE.Vector3().subVectors(to, from).cross(CAMERA_OFFSET).normalize().multiplyScalar(spread);
  if (!still) arc.y += 0.41;
  const middle = from.clone().lerp(to, 0.5).addScaledVector(arc, 2);
  const path = new THREE.QuadraticBezierCurve3(from, middle, to);
  stroke(path.getPoints(28), kind === 'fire' ? 0.21 : 0.12);
  const tail = finish('comet-tail'), head = mote(kind, color), group = new THREE.Group();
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
    path.getTangent(t, direction);
    if (kind === 'fire') direction.negate();
    head.quaternion.setFromUnitVectors(up, direction);
    head.scale.setScalar(kind === 'acid' ? 0.89 : 1.06);
    head.position.addScaledVector(direction, -head.scale.y * 0.5);
  };
  tick(0);
  return { group, tick };
}
