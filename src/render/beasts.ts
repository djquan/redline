import * as THREE from 'three';
import { batchSolids } from './solids';
import type { Look } from '../rules/look';

export type Mood = 'idle' | 'walk' | 'attack' | 'hurt' | 'dead';
export interface DogCue { kind: 'tag-jingle' | 'give-paw'; elapsed: number }
export interface Beast { root: THREE.Group; tick(time: number, mood: Mood, since: number, cue?: DogCue): void }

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

function quadruped(tint: string, features: Look['features'], rat = false): Beast {
  const dog = features.includes('floppy-ears');
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group();
  const fur = mat(tint), shadow = mat(darker(tint, 0.55)), nose = mat('#261d22');
  const bib = mat(dog ? '#ffe3ae' : rat ? '#c7a997' : '#c5c4bc'), pink = mat('#cb7878');
  const palette = [fur, shadow, nose, bib, pink];
  const eye = dog ? nose : new THREE.MeshBasicMaterial({ color: rat ? '#ff916a' : '#ffd76a' });
  const height = rat ? 0.38 : 0.83, half = rat ? 0.32 : 0.55;
  function oval(parent: THREE.Group, color: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    return add(parent, new THREE.SphereGeometry(1, 9, 6), color, x, y, z).scale.set(w, h, d);
  }
  root.add(body);
  head.name = 'animal-head';
  tail.name = 'animal-tail';
  body.add(head, tail);
  if (rat) {
    oval(body, fur, 0, height, -0.062, 0.325, 0.3, 0.57);
    oval(body, shadow, 0, height, -0.26, 0.351, 0.342, 0.408);
    oval(body, bib, 0, height - 0.098, 0.136, 0.29, 0.206, 0.381);
    head.position.set(0, height + 0.076, 0.395);
    oval(head, fur, 0, 0, 0, 0.26, 0.246, 0.31);
    add(head, new THREE.CylinderGeometry(0.057, 0.216, 0.337, 8), fur, 0, -0.055, 0.277, 1.74);
    oval(head, pink, 0, -0.095, 0.446, 0.061, 0.048, 0.055);
    for (const side of [-1, 1]) {
      oval(head, shadow, side * 0.195, 0.177, -0.078, 0.137, 0.142, 0.068);
      oval(head, pink, side * 0.201, 0.178, -0.033, 0.105, 0.11, 0.04);
      oval(head, eye, side * 0.165, 0.038, 0.207, 0.043, 0.046, 0.041);
      for (const angle of [-0.23, 0.23]) add(head, new THREE.BoxGeometry(0.31, 0.013, 0.014), bib, 0.197 * side, -0.071, 0.34, 0, side * angle);
    }
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(), new THREE.Vector3(0.07, -0.16, -0.25), new THREE.Vector3(-0.04, -0.157, -0.64),
      new THREE.Vector3(-0.34, -0.132, -0.94), new THREE.Vector3(-0.36, -0.057, -1.14),
    ]);
    tail.position.set(0, 0.208, -0.442);
    add(tail, new THREE.TubeGeometry(curve, 15, 0.038, 5), pink, 0, 0, 0);
  } else {
    oval(body, fur, 0, height, 0, 0.355, 0.382, 0.86);
    oval(body, fur, 0, height, -0.489, 0.358, 0.365, 0.414);
    oval(body, fur, 0, height + 0.057, 0.46, 0.421, 0.465, 0.435);
    oval(body, bib, 0, height - 0.07, 0.673, 0.296, 0.349, 0.247);
    oval(body, fur, 0, height + 0.215, 0.714, 0.343, 0.359, 0.342);
    head.position.set(0, height + 0.393, 0.996);
    oval(head, fur, 0, 0, 0, 0.36, 0.343, 0.35);
    const snout = dog ? 0.189 : 0.291;
    add(head, new THREE.CylinderGeometry(0.114, 0.186, snout, 8), bib, 0, -0.071, 0.244 + snout / 2, Math.PI / 2);
    oval(head, nose, 0, -0.027, 0.236 + snout, 0.089, 0.066, 0.06);
    for (const side of [-1, 1]) {
      if (dog) add(head, new THREE.CapsuleGeometry(0.12, 0.24, 3, 7), shadow, side * 0.32, -0.02, -0.015, 0.38, 0, side * 0.185);
      else {
        add(head, new THREE.ConeGeometry(0.153, 0.349, 5), shadow, side * 0.22, 0.32, -0.04, -0.146, 0, -side * 0.235);
        add(head, new THREE.ConeGeometry(0.087, 0.219, 5), bib, side * 0.22, 0.313, 0.039, -0.146, 0, -side * 0.235);
      }
      oval(head, eye, side * 0.169, 0.046, 0.296, 0.053, 0.061, 0.046);
      oval(head, dog ? bib : shadow, side * 0.187, 0.147, 0.243, 0.077, 0.035, 0.046);
    }
    if (dog) {
      add(head, new THREE.CapsuleGeometry(0.052, 0.097, 3, 6), pink, 0, -0.211, 0.389, -0.15);
      const tie = new THREE.Group();
      tie.name = 'lead-knot';
      tie.position.set(0, 1.373, 0.539);
      body.add(tie);
      const collar = features.includes('collar') ? redCollar() : new THREE.Group();
      if (features.includes('collar')) collar.name = 'biscuit-collar';
      else add(collar, new THREE.TorusGeometry(0.37, 0.032, 5, 16), bib, 0, 0, 0);
      collar.position.set(0, 1.1, 0.757);
      collar.rotation.x = -0.61;
      body.add(collar);
    }
    tail.position.set(0, height + 0.115, -0.715);
    add(tail, new THREE.CylinderGeometry(0.147, 0.092, 0.414, 7), fur, 0, 0, -0.203, -Math.PI / 2);
    add(tail, new THREE.CylinderGeometry(0.089, 0.147, 0.279, 7), fur, 0, 0.034, -0.543, -1.28);
    add(tail, new THREE.ConeGeometry(0.091, 0.198, 7), bib, 0, 0.118, -0.76, -1.09);
    batchSolids(tail, palette);
  }
  batchSolids(head, palette);
  const ink = features.includes('inked-paw') ? mat('#642887') : undefined;
  if (ink) palette.push(ink);
  const legs = ([[-1, 1], [1, 1], [-1, -1], [1, -1]] as const).map(([x, z]) => {
    const leg = new THREE.Group();
    leg.name = 'animal-leg';
    leg.position.set(x * (rat ? 0.185 : 0.229), height, z * half);
    body.add(leg);
    const rear = z < 0, r = rat ? 0.083 : 0.114;
    oval(leg, fur, 0, -height * 0.161, 0, r * 1.45, height * 0.345, r * (rear ? 1.84 : 1.33));
    const heel = rear ? -0.078 : 0;
    add(leg, new THREE.CylinderGeometry(r, r * 0.72, height * 0.58, 7), shadow, 0, -height * 0.584, heel, rear ? 0.18 : 0);
    oval(leg, rat ? pink : bib, 0, -height + r * 0.72, heel + 0.045, r, r * 0.74, r * 1.48);
    if (ink && x === -1 && !rear) {
      oval(leg, ink, 0, -height + 0.047, 0.05, 0.117, 0.063, 0.157);
      oval(leg, ink, -0.03, -height + 0.1, 0.14, 0.086, 0.057, 0.07);
    }
    return batchSolids(leg, palette);
  });
  batchSolids(body, palette);
  return { root, tick(time, mood, since, cue) {
    const down = mood === 'dead' ? Math.min(1, since * 3) : 0;
    root.rotation.z = down * 1.53;
    root.position.x = height * down;
    root.position.y = 0.34 * down;
    body.position.set(0, mood === 'walk' ? Math.abs(Math.sin(time * 11)) * 0.1 : 0, mood === 'attack' ? Math.sin(Math.min(1, since * 2.6) * Math.PI) * 0.9 : mood === 'hurt' ? -Math.sin(Math.min(1, since * 4) * Math.PI) * 0.25 : 0);
    legs.forEach((leg, i) => {
      const gait = mood === 'walk' ? Math.sin(time * 11 + (i === 0 || i === 3 ? 0 : Math.PI)) : 0;
      leg.rotation.x = gait * 0.72;
      leg.position.y = height + Math.max(0, gait) * 0.084;
    });
    head.rotation.x = mood === 'attack' ? -0.4 : Math.sin(time * 1.7) * 0.08;
    tail.rotation.y = Math.sin(time * (dog ? 6.5 : 3)) * (dog ? 0.68 : 0.24) * (1 - down);
    tail.rotation.x = rat ? 0 : dog ? 0.46 : -0.62;
    if (dog) head.rotation.z = Math.max(0, Math.sin(time * 1.9)) * 0.33;
    if (cue?.kind === 'tag-jingle') {
      // A questioning tilt, then one the other way when they try it again.
      const t = cue.elapsed;
      head.rotation.x = -0.28 * THREE.MathUtils.smoothstep(t, 0, 0.2);
      head.rotation.z = 0.56 * THREE.MathUtils.smoothstep(t, 0, 0.28) - 1.09 * THREE.MathUtils.smoothstep(t, 0.58, 0.96);
    } else if (cue?.kind === 'give-paw') {
      const lift = THREE.MathUtils.smoothstep(cue.elapsed, 0.14, 0.57);
      head.rotation.x = -0.34 * lift;
      head.rotation.z = 0.25 * lift;
      legs[0]!.rotation.x = -1.59 * lift;
    }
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
    case 'wolf': return quadruped(tint, look.features);
    case 'rat': return quadruped(tint, look.features, true);
    case 'ooze': return ooze(tint);
    default: return imp(tint);
  }
}

/** Biscuit turns to look at people. Keep the loose string pinned to the
 * animated wrist and the loop at her neck, even before she gets her collar. */
export function dogLead(boy: THREE.Object3D, dog: THREE.Object3D) {
  const hand = boy.getObjectByName('handslotr'), knot = dog.getObjectByName('lead-knot');
  if (!hand || !knot) return;
  const steps = 14;
  const geometry = new THREE.PlaneGeometry(1, 1, 1, steps);
  const cord = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#ffe2a2', side: THREE.DoubleSide }));
  cord.name = 'biscuit-lead';
  cord.frustumCulled = false;
  dog.add(cord);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3();
  const vertices = geometry.getAttribute('position');
  if (vertices instanceof THREE.BufferAttribute) vertices.setUsage(THREE.DynamicDrawUsage);
  const update = () => {
    dog.worldToLocal(hand.getWorldPosition(a));
    dog.worldToLocal(knot.getWorldPosition(b));
    const sag = Math.min(0.38, Math.min(a.y, b.y) * 0.82, 1.2 / Math.max(1, a.distanceTo(b)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      p.lerpVectors(a, b, t);
      p.y -= 4 * t * (1 - t) * sag;
      vertices.setXYZ(i * 2, p.x, p.y - 0.036, p.z);
      vertices.setXYZ(i * 2 + 1, p.x, p.y + 0.036, p.z);
    }
    vertices.needsUpdate = true;
  };
  update();
  return update;
}
