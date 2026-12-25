import * as THREE from 'three';
import type { Look } from '../rules/look';

export type Mood = 'idle' | 'walk' | 'attack' | 'hurt' | 'dead';
export interface Beast { root: THREE.Group; tick(time: number, mood: Mood, since: number): void }

const mat = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true, ...o });
const darker = (c: string, by: number) => `#${new THREE.Color(c).multiplyScalar(by).getHexString()}`;
function add(parent: THREE.Object3D, geometry: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(geometry, m);
  mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function redCollar() {
  const loop = new THREE.Group();
  add(loop, new THREE.TorusGeometry(0.35, 0.078, 6, 20), mat('#e02433'), 0, 0, 0);
  const tag = mat('#ffc85d', { metalness: 0.32, roughness: 0.45 });
  add(loop, new THREE.CylinderGeometry(0.125, 0.125, 0.05, 12), tag, 0, -0.45, 0.02, Math.PI / 2);
  add(loop, new THREE.BoxGeometry(0.18, 0.18, 0.16), tag, 0.29, 0.18, 0, 0, 0, 0.48);
  return loop;
}

function quadruped(tint: string, k: { len: number; high: number; tail: number; snout: number }, features: Look['features'] = []): Beast {
  const dog = features.includes('floppy-ears');
  const root = new THREE.Group(), body = new THREE.Group(), fur = mat(tint), dark = mat(darker(tint, 0.55)), eye = new THREE.MeshBasicMaterial({ color: dog ? '#27191a' : '#ffd76a' });
  root.add(body);
  add(body, new THREE.CapsuleGeometry(0.34, k.len, 4, 8), fur, 0, k.high, 0, Math.PI / 2);
  add(body, new THREE.SphereGeometry(0.42, 8, 6), fur, 0, k.high + 0.06, k.len * 0.45);
  const head = new THREE.Group(); head.position.set(0, k.high + 0.32, k.len * 0.75 + 0.22); body.add(head);
  add(head, new THREE.SphereGeometry(0.29, 8, 6), fur, 0, 0, 0); add(head, new THREE.ConeGeometry(0.15, k.snout, 6), dark, 0, -0.06, 0.2 + k.snout / 2, Math.PI / 2);
  for (const s of [-1, 1]) {
    if (dog) add(head, new THREE.CapsuleGeometry(0.105, 0.16, 3, 7), dark, s * 0.27, 0.02, 0.02, 0.22, 0, s * 0.27);
    else add(head, new THREE.ConeGeometry(0.1, 0.26, 4), dark, s * 0.17, 0.27, -0.05);
    add(head, new THREE.SphereGeometry(dog ? 0.055 : 0.035, 6, 4), eye, s * 0.13, 0.07, 0.24);
  }
  if (dog) add(head, new THREE.SphereGeometry(0.085, 8, 6), eye, 0, -0.04, k.snout + 0.16);
  if (features.includes('collar')) {
    const collar = redCollar();
    collar.name = 'biscuit-collar';
    collar.position.set(0, k.high + 0.13, k.len * 0.62);
    collar.rotation.x = -0.53;
    body.add(collar);
  }
  const tail = add(body, new THREE.CylinderGeometry(0.03, 0.1, k.tail, 5), dark, 0, k.high + 0.15, -k.len * 0.7 - k.tail * 0.3, -1.1);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const pivot = new THREE.Group(); pivot.position.set(x! * 0.24, k.high - 0.1, z! * k.len * 0.45); body.add(pivot); add(pivot, new THREE.CylinderGeometry(0.09, 0.06, k.high, 5), dark, 0, -k.high / 2 + 0.08, 0); return pivot; });
  return { root, tick(time, mood, since) {
    root.rotation.z = mood === 'dead' ? Math.min(1, since * 3) * 1.5 : 0;
    body.position.set(0, mood === 'walk' ? Math.abs(Math.sin(time * 11)) * 0.1 : 0, mood === 'attack' ? Math.sin(Math.min(1, since * 2.6) * Math.PI) * 0.9 : mood === 'hurt' ? -Math.sin(Math.min(1, since * 4) * Math.PI) * 0.25 : 0);
    legs.forEach((l, i) => { l.rotation.x = mood === 'walk' ? Math.sin(time * 11 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 : 0; });
    head.rotation.x = mood === 'attack' ? -0.4 : Math.sin(time * 1.7) * 0.08; tail.rotation.z = dog ? Math.sin(time * 10) * 0.68 : Math.sin(time * 3) * 0.25;
    if (dog) head.rotation.z = Math.max(0, Math.sin(time * 1.9)) * 0.3;
  } };
}

function ooze(tint: string): Beast {
  const root = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.15, transparent: true, opacity: 0.82, clearcoat: 1, emissive: tint, emissiveIntensity: 0.12 });
  const blob = add(root, new THREE.SphereGeometry(0.85, 20, 14), skin, 0, 0.5, 0);
  const bits = [[0.3, 0.5, 0.2], [-0.25, 0.35, -0.2], [0, 0.7, -0.3]].map(([x, y, z]) => add(root, new THREE.DodecahedronGeometry(0.12), mat('#d9d2bd'), x!, y!, z!));
  return { root, tick(time, mood, since) {
    const dead = mood === 'dead' ? Math.min(1, since * 2) : 0, lunge = mood === 'attack' ? Math.sin(Math.min(1, since * 2.4) * Math.PI) : 0;
    const w = 1 + Math.sin(time * 2.4) * 0.05 + (mood === 'walk' ? Math.sin(time * 9) * 0.12 : 0) + dead * 0.7;
    blob.scale.set(w - lunge * 0.2, Math.max(0.1, 0.72 / w + lunge * 0.4 - dead * 0.35), w + lunge * 0.5); blob.position.z = lunge * 0.5; blob.position.y = 0.5 - dead * 0.4;
    bits.forEach((b, i) => { b.rotation.y = time * 0.4 + i; b.position.y = 0.4 + Math.sin(time + i * 2) * 0.12 - dead * 0.35; });
  } };
}

function imp(tint: string): Beast {
  const root = new THREE.Group(), body = new THREE.Group(), skin = mat(tint), dark = mat(darker(tint, 0.45), { side: THREE.DoubleSide }), eye = new THREE.MeshBasicMaterial({ color: '#ffe08a' });
  root.add(body);
  add(body, new THREE.CapsuleGeometry(0.2, 0.32, 4, 8), skin, 0, 0, 0); const head = add(body, new THREE.SphereGeometry(0.25, 8, 6), skin, 0, 0.5, 0.05);
  for (const s of [-1, 1]) { add(head, new THREE.ConeGeometry(0.06, 0.32, 5), dark, s * 0.15, 0.27, 0, 0, 0, -s * 0.35); add(head, new THREE.SphereGeometry(0.04, 6, 4), eye, s * 0.1, 0.04, 0.22); add(body, new THREE.CylinderGeometry(0.05, 0.04, 0.45, 5), skin, s * 0.13, -0.5, 0, 0.3); add(body, new THREE.CylinderGeometry(0.045, 0.03, 0.5, 5), skin, s * 0.3, 0, 0.12, -0.8, 0, s * 0.4); }
  add(body, new THREE.CylinderGeometry(0.02, 0.05, 0.9, 5), dark, 0, -0.35, -0.42, 1); 
  const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(0.95, 0.55); shape.lineTo(0.8, 0.05); shape.lineTo(0.55, 0.05); shape.lineTo(0.45, -0.25); shape.lineTo(0.2, -0.1);
  const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.08, 0.15, -0.16); p.scale.x = s; add(p, new THREE.ShapeGeometry(shape), dark, 0, 0, 0); body.add(p); return p; });
  return { root, tick(time, mood, since) {
    const dead = mood === 'dead' ? Math.min(1, since * 2.2) : 0;
    body.position.set(0, (1.55 + Math.sin(time * 3) * 0.12) * (1 - dead) + 0.2 * dead, mood === 'attack' ? Math.sin(Math.min(1, since * 2.6) * Math.PI) * 0.9 : 0);
    body.rotation.x = mood === 'walk' ? 0.35 : dead * 1.5; wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (dead ? 1 : 0.2 + Math.sin(time * 16) * 0.6); });
  } };
}

export function buildBeast(look: Look): Beast {
  const tint = look.tint ?? '#777777';
  switch (look.body) {
    case 'wolf': return quadruped(tint, { len: 1.15, high: 0.85, tail: 0.8, snout: look.features.includes('floppy-ears') ? 0.22 : 0.38 }, look.features);
    case 'rat': return quadruped(tint, { len: 0.75, high: 0.42, tail: 1.2, snout: 0.34 });
    case 'ooze': return ooze(tint);
    default: return imp(tint);
  }
}
