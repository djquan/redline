import * as THREE from 'three';
import { mudhook } from './mudhook';
import { receiver } from './receiver';
import { wireEel } from './wire-eel';
import { nightShift } from './night-shift';
import { grandfather } from './grandfather';
import { bellRay } from './bell-ray';
import { redKite } from './red-kite';
import { hearthCrab } from './hearth-crab';
import { excavator } from './excavator';
import { punchDog } from './depot';
import { runaway } from './laundry';
import { batchSolids } from './solids';
import type { Look } from '../rules/look';

export type Mood = 'idle' | 'walk' | 'attack' | 'hurt' | 'prone' | 'dead';
export interface DogCue { kind: 'tag-jingle' | 'give-paw' | 'story-time'; elapsed: number }
export interface Beast { root: THREE.Group; reach: number; wind?(active: boolean, wide: boolean): void; tick(time: number, mood: Mood, since: number, cue?: DogCue): void }

// The lunge follows the same clock as the jaws, stinger and pseudopod.
export const POUNCE = { hit: 0.24, end: 0.51 };
const ease = THREE.MathUtils.smoothstep;
const snap = (time: number) => ease(time, 0.045, POUNCE.hit) * (1 - ease(time, POUNCE.hit, POUNCE.end));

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
    } else if (features.includes('collar')) {
      const collar = new THREE.Group(), brass = mat('#ffbd36', { emissive: '#7f4505', metalness: 0.13 });
      collar.name = 'brass-collar';
      add(collar, new THREE.TorusGeometry(0.395, 0.106, 7, 18), brass, 0, 0, 0);
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * i / 3;
        add(collar, new THREE.SphereGeometry(0.067, 7, 4), nose, Math.sin(a) * 0.49, Math.cos(a) * 0.49, 0);
      }
      add(collar, new THREE.BoxGeometry(0.24, 0.24, 0.09), brass, 0, -0.53, 0.04, 0, 0, 0.78);
      collar.position.set(0, 1.1, 0.711);
      collar.rotation.x = -0.61;
      body.add(batchSolids(collar, [nose]));
    }
    tail.position.set(0, height + 0.115, -0.715);
    add(tail, new THREE.CylinderGeometry(0.147, 0.092, 0.414, 7), fur, 0, 0, -0.203, -Math.PI / 2);
    add(tail, new THREE.CylinderGeometry(0.089, 0.147, 0.279, 7), fur, 0, 0.034, -0.543, -1.28);
    add(tail, new THREE.ConeGeometry(0.091, 0.198, 7), bib, 0, 0.118, -0.76, -1.09);
    batchSolids(tail, palette);
  }
  const jaw = new THREE.Group();
  if (!dog) {
    const ivory = mat('#fff1bb');
    palette.push(ivory);
    jaw.name = 'animal-jaw';
    jaw.position.set(0, rat ? -0.148 : -0.193, rat ? 0.212 : 0.226);
    head.add(jaw);
    const length = rat ? 0.2 : 0.29;
    oval(jaw, bib, 0, -0.017, length / 2, rat ? 0.072 : 0.112, 0.054, length * 0.54);
    oval(jaw, pink, 0, 0.019, length / 2, rat ? 0.065 : 0.101, 0.042, length * 0.51);
    for (const side of [-1, 1]) {
      add(jaw, new THREE.ConeGeometry(0.024, 0.085, 5), ivory, side * (rat ? 0.049 : 0.078), 0.049, length * 0.72);
      const tooth = rat ? new THREE.BoxGeometry(0.039, 0.09, 0.047) : new THREE.ConeGeometry(0.037, 0.141, 6);
      const fang = add(head, tooth, ivory, side * (rat ? 0.024 : 0.088), rat ? -0.167 : -0.189, rat ? 0.401 : 0.447, Math.PI);
      if (side === 1) fang.name = 'strike-point';
    }
    batchSolids(jaw, palette);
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
  return { root, reach: rat ? 0.8 : 1.46, tick(time, mood, since, cue) {
    const down = mood === 'dead' ? ease(since, 0.025, 0.38) : 0;
    const low = mood === 'prone' ? 1 : 0, bite = mood === 'attack' ? snap(since) : 0;
    const crouch = mood === 'attack' ? Math.sin(Math.PI * Math.min(1, since / 0.142)) : 0;
    const hurt = mood === 'hurt' ? Math.sin(Math.min(1, since * 4) * Math.PI) : 0;
    root.rotation.z = down * Math.PI / 2;
    root.position.x = height * down;
    root.position.y = (rat ? 0.34 : 0.398) * down;
    const lower = (rat ? 0.09 : 0.39) * low + height * 0.15 * crouch;
    const hop = mood === 'walk' ? Math.abs(Math.sin(time * 11)) * 0.1 : bite * (rat ? 0.36 : 0.146);
    const sit = cue?.kind === 'story-time' ? ease(cue.elapsed, 0.04, 0.61) : 0;
    // Rotate about the shoulder line. Bring the rear paws forward while
    // keeping the forelegs upright and the front paws on their original marks.
    const tilt = -0.425 * sit;
    body.rotation.x = tilt;
    body.position.set(0, hop - lower + height * (1 - Math.cos(tilt)) + half * Math.sin(tilt),
      -0.22 * hurt + half * (1 - Math.cos(tilt)) - height * Math.sin(tilt));
    legs.forEach((leg, i) => {
      const gait = mood === 'walk' ? Math.sin(time * 11 + (i === 0 || i === 3 ? 0 : Math.PI)) : 0;
      const bend = i < 2 ? -1 : 1;
      leg.rotation.x = gait * 0.72 + bend * (bite * (i % 2 ? 0.73 : 1.06) + 0.69 * crouch + 1.21 * low + 0.48 * down);
      leg.rotation.x += i < 2 ? -tilt : -0.79 * sit;
      leg.position.y = height + Math.max(0, gait) * 0.084;
    });
    head.rotation.x = Math.sin(time * 1.7) * 0.08 * (1 - down) * (1 - bite) - 0.37 * crouch - 0.22 * bite + 0.23 * down;
    head.rotation.z = dog ? Math.max(0, Math.sin(time * 1.9)) * 0.33 * (1 - down) : 0.28 * hurt;
    jaw.rotation.x = mood === 'attack' ? 0.94 * ease(since, 0.035, 0.16) * (1 - ease(since, 0.18, 0.267)) : 0;
    if (!dog) eye.visible = down < 0.52;
    tail.rotation.y = Math.sin(time * (dog ? 6.5 : 3)) * (dog ? 0.68 : 0.24) * (1 - down);
    tail.rotation.x = (rat ? 0 : dog ? 0.46 : -0.62) + 0.47 * (crouch + bite + low);
    if (sit) {
      head.rotation.x -= tilt * 0.54;
      head.rotation.z = sit * Math.sin(1.75 * time + (features.includes('collar') ? 1 : 3)) * 0.36;
      tail.rotation.y = Math.sin(time * 6.8) * 0.55;
      tail.rotation.x = 0.08;
    } else if (cue?.kind === 'tag-jingle') {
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
  blob.name = 'ooze-body';
  const bone = mat('#efe6c8');
  const bits = [[0.3, 0.5, 0.2], [-0.25, 0.35, -0.2], [0, 0.7, -0.3]].map(([x, y, z]) => add(root, new THREE.DodecahedronGeometry(0.12), bone, x!, y!, z!));
  // A curling wave rises from the back. Debris suspended in the crest
  // travels up and over with it, then sinks back into the puddle.
  const pod = new THREE.Group();
  pod.position.set(0, 0.39, -0.17);
  root.add(pod);
  const arc = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.68, 0.32),
    new THREE.Vector3(-0.12, 1.01, 0.96), new THREE.Vector3(0, 0.9, 1.53), new THREE.Vector3(0, 0.6, 1.84),
  ]);
  const wave = new THREE.TubeGeometry(arc, 14, 0.42, 9);
  const vertices = wave.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    const t = Math.floor(i / 10) / 14;
    vertices.setX(i, vertices.getX(i) * (1.37 - 0.68 * t));
  }
  wave.computeVertexNormals();
  add(pod, wave, skin, 0, 0, 0);
  add(pod, new THREE.SphereGeometry(0.415, 12, 8), skin, 0, 0.6, 1.84).name = 'strike-point';
  add(pod, new THREE.SphereGeometry(0.118, 7, 5), skin, -0.37, 1.47, 1.38);
  add(pod, new THREE.SphereGeometry(0.074, 7, 5), skin, 0.35, 1.31, 1.64);
  add(pod, new THREE.DodecahedronGeometry(0.123), bone, -0.05, 0.83, 1.88);
  return { root, reach: 2.04, tick(time, mood, since) {
    const dead = mood === 'dead' ? ease(since, 0, 0.47) : 0;
    const flat = mood === 'prone' ? 0.55 : dead;
    const lunge = mood === 'attack' ? snap(since) : 0;
    const recoil = mood === 'hurt' ? Math.sin(Math.PI * Math.min(1, since * 3.8)) : 0;
    const w = 1 + Math.sin(time * 2.4) * 0.05 * (1 - dead) + (mood === 'walk' ? Math.sin(time * 9) * 0.12 : 0) + flat * 0.52 + 0.22 * recoil;
    blob.scale.set(w - lunge * 0.18, Math.max(0.106, 0.72 / w + lunge * 0.18 - flat * 0.37), w - lunge * 0.135);
    blob.position.y = blob.scale.y * 0.67;
    pod.visible = lunge > 0.04;
    pod.scale.set(0.45 + 0.55 * lunge, lunge, lunge);
    pod.rotation.x = -0.42 * (1 - lunge);
    bits.forEach((b, i) => {
      b.rotation.y = 0.67 * Math.sin(time * 0.7 + i) * (1 - dead) + i;
      b.position.y = 0.4 + Math.sin(time + i * 2) * 0.12 * (1 - flat) - flat * 0.3;
    });
  } };
}

function imp(tint: string): Beast {
  const root = new THREE.Group(), body = new THREE.Group(), skin = mat(tint), dark = mat(darker(tint, 0.39));
  const eye = new THREE.MeshBasicMaterial({ color: '#ffe08a' }), ivory = mat('#f0c985');
  const membrane = mat(darker(tint, 0.6), { side: THREE.DoubleSide });
  body.name = 'imp-body';
  root.add(body);
  add(body, new THREE.CapsuleGeometry(0.2, 0.32, 4, 8), skin, 0, 0, 0);
  add(body, new THREE.SphereGeometry(0.286, 10, 7), skin, 0, 0.5, 0.05);
  for (const s of [-1, 1]) {
    add(body, new THREE.ConeGeometry(0.073, 0.32, 5), dark, s * 0.157, 0.753, 0, 0, 0, -s * 0.365);
    add(body, new THREE.ConeGeometry(0.09, 0.275, 5), skin, s * 0.278, 0.53, 0.028, -0.23, 0, -s * 1.14);
    add(body, new THREE.SphereGeometry(0.055, 6, 4), eye, s * 0.108, 0.533, 0.303);
    add(body, new THREE.BoxGeometry(0.158, 0.037, 0.084), dark, s * 0.115, 0.595, 0.282, 0, 0, s * 0.4);
    add(body, new THREE.ConeGeometry(0.033, 0.108, 5), ivory, s * 0.078, 0.349, 0.263, Math.PI);
    add(body, new THREE.CylinderGeometry(0.072, 0.043, 0.397, 5), skin, s * 0.13, -0.423, -0.092, 0.45);
    add(body, new THREE.ConeGeometry(0.081, 0.21, 5), dark, s * 0.13, -0.61, -0.122, 1.94);
    add(body, new THREE.CylinderGeometry(0.057, 0.04, 0.454, 5), skin, s * 0.257, 0.02, 0.118, -0.8, 0, s * 0.48);
    add(body, new THREE.SphereGeometry(0.075, 7, 5), dark, s * 0.361, -0.101, 0.258);
  }
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(0.51, 0.5); shape.lineTo(1.12, 0.62);
  shape.quadraticCurveTo(0.83, 0.28, 0.935, 0.016);
  shape.quadraticCurveTo(0.625, 0.116, 0.545, -0.27);
  shape.quadraticCurveTo(0.276, -0.14, 0.15, -0.421);
  const wings = [-1, 1].map(s => {
    const wing = new THREE.Group();
    wing.name = 'imp-wing';
    wing.position.set(s * 0.132, 0.132, -0.106);
    wing.scale.x = s;
    body.add(wing);
    add(wing, new THREE.ShapeGeometry(shape, 5), membrane, 0, 0, 0);
    for (const [x, y] of [[0, 0], [0.545, -0.27], [0.935, 0.016], [1.12, 0.62]] as const) {
      const dx = x - 0.51, dy = y - 0.5;
      add(wing, new THREE.CylinderGeometry(0.021, 0.044, Math.hypot(dx, dy), 5), dark, 0.51 + dx / 2, 0.5 + dy / 2, 0, 0, 0, -Math.atan2(dx, dy));
    }
    return batchSolids(wing, [dark]);
  });
  // Three joints let the barb tuck behind the legs, then whip forward underneath.
  const hip = new THREE.Group(), curl = new THREE.Group(), barb = new THREE.Group();
  hip.name = 'imp-tail';
  hip.position.set(0, -0.153, -0.116);
  body.add(hip);
  hip.add(curl); curl.position.z = 0.55;
  curl.add(barb); barb.position.z = 0.495;
  for (const [part, length] of [[hip, 0.56], [curl, 0.51], [barb, 0.33]] as const) {
    add(part, new THREE.CylinderGeometry(0.055, 0.073, length, 7), dark, 0, 0, length / 2, Math.PI / 2);
  }
  add(barb, new THREE.ConeGeometry(0.116, 0.43, 6), ivory, 0, 0, 0.46, Math.PI / 2).name = 'strike-point';
  batchSolids(body, [skin, dark, ivory]);
  return { root, reach: 1.38, tick(time, mood, since) {
    const dead = mood === 'dead' ? ease(since, 0, 0.46) : 0, low = mood === 'prone' ? 1 : 0;
    const strike = mood === 'attack' ? snap(since) : 0;
    const hurt = mood === 'hurt' ? Math.sin(Math.PI * Math.min(1, since * 3.6)) : 0;
    const hover = 1 - dead - low;
    body.position.y = (1.53 + Math.sin(time * 3) * 0.12 * (1 - strike)) * hover + 0.29 * dead + 0.61 * low - 0.17 * strike;
    body.rotation.x = mood === 'walk' ? 0.35 : dead * 1.55 - 0.39 * strike - 0.33 * hurt;
    eye.visible = dead < 0.52;
    wings.forEach((w, i) => {
      const side = i ? 1 : -1;
      w.rotation.y = side * ((0.46 + Math.sin(time * 16) * 0.61) * hover * (1 - strike) + 0.69 * strike + 1.29 * low);
      w.rotation.z = side * (0.38 * strike - 0.32 * low);
    });
    const idle = hover * (1 - strike);
    hip.rotation.x = (2.63 + 0.24 * Math.sin(time * 4)) * idle + 1.29 * strike + 3.02 * low + 1.57 * dead;
    curl.rotation.x = -1.33 * idle - 0.71 * strike;
    barb.rotation.x = -1.51 * idle - 0.81 * strike;
    curl.rotation.y = -0.95 * dead;
    barb.rotation.y = -1.1 * dead;
  } };
}

export function buildBeast(look: Look): Beast {
  const tint = look.tint ?? '#777777';
  switch (look.body) {
    case 'punch-dog': return punchDog(tint);
    case 'mudhook': return mudhook(tint);
    case 'receiver': return receiver(tint);
    case 'wire-eel': return wireEel(tint);
    case 'night-shift': return nightShift(tint);
    case 'grandfather': return grandfather(tint);
    case 'bell-ray': return bellRay(tint);
    case 'red-kite': return redKite(tint);
    case 'hearth-crab': return hearthCrab(tint);
    case 'excavator': return excavator(tint);
    case 'washer': return runaway(tint);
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
