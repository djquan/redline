import * as THREE from 'three';
import type { Placed } from '../world/props';
import { UNIT } from './ground';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

export function desk(variant: number, pupil = false) {
  const g = new THREE.Group();
  const wood = mat('#ac5c36'), rim = mat('#613431'), leg = mat('#314345'), page = mat('#fff0bb');
  const ink = mat(['#42487b', '#904331', '#3c5c46', '#ebac35'][variant % 4]!);
  box(g, 3.56, 0.19, 1.24, 0, 1.04, -0.29, wood);
  box(g, 3.61, 0.1, 1.22, 0, 0.99, -0.29, rim);
  box(g, 3.45, 0.16, 0.57, 0, 0.61, 0.67, wood);
  for (const x of [-1.49, 1.49]) {
    box(g, 0.16, 1, 0.16, x, 0, -0.46, leg);
    box(g, 0.16, 0.61, 0.16, x, 0, 0.68, leg);
    box(g, 0.19, 0.11, 1.64, x, 0.05, 0.04, leg);
  }
  if (pupil) {
    for (const side of [-1, 1]) box(g, 0.054, 0.055, 0.76, side * 1.59, 1.23, -0.32, ink).rotation.y = 0.13 * side;
    return batchSolids(g, [wood, rim, leg, ink]);
  }
  box(g, 0.83, 0.11, 0.89, 0.98, 1.23, -0.24, ink).rotation.y = variant % 2 ? 0.21 : -0.11;
  if (variant % 3) {
    box(g, 0.69, 0.028, 0.94, -0.87, 1.23, -0.29, page).rotation.y = 0.16;
    box(g, 0.61, 0.074, 0.05, -0.81, 1.26, -0.28, ink).rotation.y = 0.67;
  }
  return batchSolids(g, [wood, rim, leg, page, ink]);
}

// The fifteen double desks share a model. All thirty books are open to the same sum.
export function classDesks(places: Placed[]) {
  const room = new THREE.Group();
  if (!places.length) return room;
  const body = desk(3, true).children.find(part => part instanceof THREE.Mesh)!;
  const desks = new THREE.InstancedMesh(body.geometry, body.material, places.length);
  desks.name = 'pupil-desks';
  desks.castShadow = desks.receiveShadow = true;
  const spread = document.createElement('canvas');
  spread.width = 384; spread.height = 256;
  const g = spread.getContext('2d')!;
  g.fillStyle = '#3a5451'; g.fillRect(0, 0, 384, 256);
  g.fillStyle = '#fff0be'; g.fillRect(9, 8, 366, 237);
  g.fillStyle = '#856243'; g.fillRect(186, 8, 12, 237);
  g.fillStyle = '#94adc5';
  for (let y = 43; y < 240; y += 37) g.fillRect(9, y, 366, 2);
  g.fillStyle = '#18203e'; g.font = 'italic bold 46px serif';
  g.fillText('10 + 5 =', 24, 80);
  g.fillText('15', 251, 80);
  for (const y of [144, 180]) g.fillRect(29, y, 117, 7);
  g.strokeStyle = '#9d312b'; g.lineWidth = 6;
  g.stroke(new Path2D('M305 65 l13 13 32 -47'));
  const map = new THREE.CanvasTexture(spread);
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  const pages = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.24, 0.84), new THREE.MeshStandardMaterial({ map }), 2 * places.length);
  pages.name = 'exercise-books';
  pages.receiveShadow = true;
  const point = new THREE.Object3D(), deskPose = new THREE.Matrix4();
  for (const [i, place] of places.entries()) {
    const x = (place.x + 1) * UNIT, z = (place.y + 0.5) * UNIT;
    desks.setMatrixAt(i, deskPose.makeTranslation(x, 0, z));
    for (let j = 0; j < 2; j++) {
      const n = 2 * i + j;
      point.position.set(x + (j ? 0.81 : -0.81), 1.245, z - 0.28 + 0.04 * Math.sin(n));
      point.rotation.set(-Math.PI / 2, 0.14 * Math.sin(13 + n * 5), 0, 'YXZ');
      point.updateMatrix();
      pages.setMatrixAt(n, point.matrix);
    }
  }
  room.add(desks, pages);
  return room;
}

export function timetable() {
  const g = new THREE.Group(), wood = mat('#865034'), cream = mat('#f3cf8d'), chalk = mat('#ecf0df');
  const slate = mat('#12382e'), vermilion = mat('#d6523b'), yellow = mat('#edb936'), blue = mat('#66cbdf');
  box(g, 11.92, 5.56, 0.56, 0, 0, -0.12, wood);
  box(g, 11.55, 4.62, 0.2, 0, 0.76, 0.25, slate);
  box(g, 11.91, 0.19, 0.88, 0, 0.59, 0.37, cream);
  box(g, 0.83, 0.09, 0.12, 2.1, 0.78, 0.6, chalk).rotation.y = 0.21;
  box(g, 0.79, 0.27, 0.39, 3.3, 0.78, 0.54, wood);
  const title = sign([{ text: 'THURSDAY', size: 67 }, { text: 'Practice  10:10', size: 57 }, { text: 'Home     10:15', size: 57 }], 4.4, 3.3, '#17392d');
  // The slate already casts the whole board's shadow. Keep the lettering out
  // of the shared shadow pass so it can't re-upload the map after scene disposal.
  box(g, 4.4, 3.3, 0.08, -3.25, 1.47, 0.37, title).castShadow = false;
  for (const [i, color] of [blue, yellow, chalk, vermilion].entries()) {
    const y = 4.35 - 0.92 * i;
    box(g, 4.85, 0.105, 0.06, 1.77, y, 0.4, color);
    box(g, 0.105, 0.94, 0.06, 4.18, y, 0.4, color);
    for (const x of [-0.39, 0.75, 2.1, 3.37]) cyl(g, 0.17, 0.17, 0.09, x, y, 0.47, color).rotation.x = Math.PI / 2;
  }
  box(g, 0.19, 3.81, 0.07, 4.93, 1.23, 0.4, chalk);
  for (let i = 0; i < 4; i++) box(g, 0.85, 0.13, 0.07, 4.55, 1.92 + i * 0.92, 0.43, chalk);
  return batchSolids(g, [wood, cream, chalk, slate, vermilion, yellow, blue]);
}

export function classroomDoor() {
  const g = new THREE.Group(), frame = mat('#503126'), wood = mat('#954828'), cream = mat('#f9cf82');
  const gold = mat('#f8ae27'), edge = mat('#381c24');
  box(g, 4, 5.54, 0.59, 0, 0, -0.16, frame);
  box(g, 3.61, 5.33, 0.33, 0, 0, 0.27, wood);
  box(g, 3.03, 1.58, 0.13, 0, 3.32, 0.47, frame);
  box(g, 2.85, 1.43, 0.13, 0, 3.39, 0.53, glow('#ffda83', 0.78));
  for (const x of [-0.48, 0.48]) box(g, 0.09, 1.47, 0.11, x, 3.36, 0.6, frame);
  box(g, 3.37, 0.19, 0.07, 0, 0.29, 0.45, cream);
  // The square spindle is low enough for a pupil to operate unaided.
  box(g, 0.44, 0.86, 0.09, 1.27, 0.78, 0.47, frame);
  box(g, 0.17, 0.17, 0.13, 1.27, 1.14, 0.51, edge);
  const knob = new THREE.Group();
  knob.name = 'inside-handle';
  knob.position.set(1.27, 1.21, 1);
  knob.visible = false;
  g.add(knob);
  box(knob, 0.15, 0.15, 0.25, 0, -0.075, -0.4, edge);
  cyl(knob, 0.32, 0.32, 0.35, 0, -0.175, -0.18, gold).rotation.x = Math.PI / 2;
  cyl(knob, 0.16, 0.23, 0.12, 0, -0.06, 0, cream).rotation.x = Math.PI / 2;
  box(knob, 0.047, 0.207, 0.018, 0, -0.1, 0.06, frame);
  return batchSolids(g, [frame, wood, cream, edge]);
}

export function alarmBell() {
  const g = new THREE.Group(), red = mat('#af281e'), rim = mat('#562623'), gold = mat('#f0b742'), cord = mat('#f6dfb1');
  box(g, 1.5, 5, 0.33, 0, 0, -0.48, rim);
  cyl(g, 0.86, 0.94, 0.45, 0, 3.9, -0.17, red, 22).rotation.x = Math.PI / 2;
  cyl(g, 0.17, 0.17, 0.27, 0, 4, 0.11, gold).rotation.x = Math.PI / 2;
  cyl(g, 0.05, 0.05, 1.44, 0, 2.69, 0.23, cord);
  cyl(g, 0.13, 0.11, 0.23, 0, 2.56, 0.23, gold);
  const extension = new THREE.Group();
  extension.name = 'bell-extension';
  extension.visible = false;
  g.add(extension);
  cyl(extension, 0.065, 0.065, 1.42, 0, 1.18, 0.23, cord);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.063, 6, 16), cord);
  loop.position.set(0, 0.73, 0.23);
  loop.scale.y = 1.38;
  extension.add(loop);
  return batchSolids(g, [red, rim, gold, cord]);
}

export function lessonClock() {
  const g = new THREE.Group(), rim = mat('#21493c'), frame = mat('#ae7041'), dark = mat('#152b2c'), face = mat('#fff2c2');
  box(g, 1.43, 3.32, 0.97, 0, 0, -0.16, frame);
  box(g, 1.1, 2.44, 0.34, 0, 0.35, 0.25, rim);
  cyl(g, 0.92, 0.92, 0.41, 0, 3.28, 0.06, rim, 24).rotation.x = Math.PI / 2;
  cyl(g, 0.78, 0.78, 0.11, 0, 3.43, 0.3, face, 24).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    box(g, 0.039, 0.1, 0.03, Math.sin(a) * 0.69, 3.45 + Math.cos(a) * 0.69, 0.38, dark).rotation.z = -a;
  }
  for (const angle of [-Math.PI / 3, Math.PI / 3]) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 3.5, 0.4);
    pivot.rotation.z = angle;
    if (angle < 0) pivot.name = 'school-minute';
    box(pivot, 0.08, angle < 0 ? 0.64 : 0.45, 0.06, 0, 0, 0, dark);
    g.add(pivot);
  }
  const seconds = new THREE.Group();
  seconds.position.set(0, 3.5, 0.48);
  seconds.name = 'school-second';
  const tip = mat('#b9351c');
  box(seconds, 0.038, 0.79, 0.04, 0, -0.11, 0, tip);
  cyl(seconds, 0.067, 0.067, 0.12, 0, -0.06, 0.02, tip, 12).rotation.x = Math.PI / 2;
  g.add(seconds);
  box(g, 0.99, 0.67, 0.04, 0, 1.56, 0.44, sign([{ text: 'THU', size: 187 }], 1, 0.67, '#ce4827'));
  const mirror = new THREE.Group();
  mirror.name = 'fast-mirror';
  mirror.visible = false;
  g.add(mirror);
  mirror.rotation.y = 0.31;
  mirror.position.set(0.19, 0.02, 0.74);
  box(mirror, 1.67, 1.58, 0.11, 0, 0.04, 0, dark);
  box(mirror, 1.47, 1.39, 0.06, 0, 0.13, 0.08, sign([{ text: 'THU', size: 155 }, { text: '10:10', size: 165 }], 1.47, 1.39, '#316485'));
  return batchSolids(g, [rim, frame, dark, face]);
}
