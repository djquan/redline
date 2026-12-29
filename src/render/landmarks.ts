import { bakeBench, bakeWindow, breadOven } from './bakery';
import { airPump, choirWindow, lockTower, summerChair } from './tidecourt';
import { bookCase, bookCart, readingRug } from './lending-library';
import { seedLibrary } from './seed-library';
import { beanPatch } from './lunch-line';
import { greenStop, walkingPear } from './six-fifteen';
import { bedsidePhone } from './clock-room';
import { birthdayCake, outfielder, partyPost, pennantRail, ringToss } from './ball-field';
import * as THREE from 'three';
import { callBank, listeningWindow } from './long-distance';
import { dispatchDesk, ironPost } from './signal-box';
import { callPoint } from './first-station';
import { stopPost, lampRoom } from './mile-zero';
import { fallenClock, fieldCamera, hurdles, seedBins } from './fell-green';
import { returnLamp } from './ferry';
import { mill, fellHouse } from './low-fell';
import { holly } from './creek';
import { gatehouse } from './bridge';
import { letterpress, typeCase } from './composing';
import { slide, swings } from './recess';
import { alarmBell, classroomDoor, desk, lessonClock, timetable } from './school';
import { checkBoard, schoolCar, tools } from './depot';
import { ballastWagon, brakeStand, switchboard } from './high-road';
import { washer, soapBox } from './laundry';
import { produce, marketSign } from './market';
import { breakfast } from './plover';
import { rowhouse } from './georgetown';
import { ghostTower, memorial, monument } from './mall';
import { metroTrain } from './metro';
import { faregate, graniteBench, kiosk, vault } from './station';
import { bellTrunk, brazier } from './siding';
import { openGrave, registerAltar } from './crypt';
import { SeededRng } from '../rules/core';
import { UNIT } from './ground';

import { batchSolids, box, cyl, glow, mat, sign } from './solids';
import { blackboard, stairRail } from './lecture';
import { banquet, gallery, pedestal, throne } from './coronation';
import { hearth, counter } from './kettle';
import { controlRoom, mixingDesk } from './studio';
import { glassClock } from './glass';
import { handrail, lastCar, velvetSeat } from './carriage';
import { clubClock } from './club-clock';
import { mailCar, mailCart, mailClock } from './yard';
import { nightWindow, cabinets, payphone, parcel, suitcase } from './window';

/** The local destinations appear only after the party learns about them. */
export function departureBoard(destination: string, stops: string[]) {
  const frame = new THREE.Group();
  frame.name = 'departures';
  frame.userData.lines = [destination, ...stops];
  const width = 5.2, height = 1.25 + stops.length * 0.68;
  const text = sign([{ text: destination, color: '#ffcf79', size: 65 },
    ...stops.map(text => ({ text, size: 46 }))], width, height, '#211a17', [], stops.length ? 0.15 : 0.25);
  const iron = mat('#352329'), brass = mat('#d2a968', { metalness: 0.36 });
  box(frame, width + 0.24, height + 0.24, 0.34, 0, -height / 2 - 0.12, -0.12, iron);
  box(frame, width + 0.18, 0.08, 0.28, 0, height / 2 + 0.08, 0, brass);
  for (const side of [-1, 1]) {
    box(frame, 0.2, height + 0.34, 0.36, side * (width / 2 + 0.09), -height / 2 - 0.16, 0, iron);
    for (const y of [-height / 2, height / 2]) box(frame, 0.09, 0.09, 0.06, side * (width / 2 + 0.09), y - 0.04, 0.19, brass);
  }
  box(frame, width, 0.06, 0.1, 0, height / 2 - 0.13, 0.08, glow('#c41c44', 1.3));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), text);
  face.name = 'destination-list';
  face.position.z = 0.09;
  frame.add(face);
  frame.position.set(0.65, 3.55, 0.65);
  frame.rotation.order = 'YXZ';
  frame.rotation.set(-0.22, Math.PI / 4, 0);
  return batchSolids(frame);
}

const BUILDERS: Record<string, (variant: number) => THREE.Group> = {
  'control-room': controlRoom, 'mixing-desk': mixingDesk,
  'glass-clock': glassClock,
  'last-car': lastCar, 'velvet-seat': velvetSeat, handrail,
  'mail-car': mailCar, 'mail-cart': mailCart, 'mail-clock': mailClock, 'club-clock': clubClock,
  'night-window': nightWindow, drawers: cabinets, payphone: () => payphone(), parcel, suitcase,
  bar: counter, holly,
  banquet, gallery, pedestal, throne, blackboard, stairRail,
  'bell-trunk': bellTrunk,
  brazier,
  hearth,
  altar: registerAltar,
  pylon: (v) => {
    const g = new THREE.Group(), bronze = mat('#4a3325', { metalness: 0.35, roughness: 0.55 });
    box(g, 0.95, 4.4, 0.95, 0, 0, 0, bronze);
    g.name = 'station-pylon';
    const lines = v === 0 ? ['FARRAGUT', 'NORTH'] : v === 1 ? ['GEORGETOWN'] : v === 3 ? ['FORT', 'TOTTEN'] : [];
    const face = sign(lines.length ? [...lines.map(text => ({ text, size: 58 })), { text: 'Red Line', size: 44, weight: 400 }] : [], 0.9, 1.5, '#3a281e', lines.length ? ['#bf0d3e'] : []);
    for (const [x, z, ry] of [[0, 0.481, 0], [0.481, 0, Math.PI / 2]] as const) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.47), face); p.position.set(x, 2.9, z); p.rotation.y = ry; g.add(p); }
    if (v === 0 || v === 2) {
      const red = mat('#be2443'), base = mat('#302831'), ivory = mat('#ffe6bd');
      box(g, 1.16, 0.18, 1.16, 0, 0, 0, base);
      box(g, 1.03, 0.23, 1.03, 0, 0.18, 0, base);
      box(g, 1.06, 0.08, 1.06, 0, 4.36, 0, base);
      for (const y of [1.81, 3.92]) box(g, 0.97, 0.14, 0.97, 0, y, 0, red);
      for (const y of [1.77, 4.06]) box(g, 0.97, 0.04, 0.97, 0, y, 0, ivory);
      batchSolids(g, [base, red, ivory]);
    }
    box(g, 0.8, 0.12, 0.8, 0, 4.4, 0, glow('#ffe2b8', 1.6)); return g;
  },
  'granite-bench': graniteBench,
  plinth: () => { const g = new THREE.Group(), s = mat('#c9c5ba'); box(g, 1.5, 0.3, 1.5, 0, 0, 0, s); box(g, 1.1, 1.3, 1.1, 0, 0.3, 0, s); box(g, 1.3, 0.16, 1.3, 0, 1.6, 0, s); return g; },
  faregate, kiosk,
  bollard: () => { const g = new THREE.Group(); cyl(g, 0.18, 0.2, 1.1, 0, 0, 0, mat('#23262b', { metalness: 0.5 })); cyl(g, 0.2, 0.2, 0.12, 0, 0.8, 0, mat('#c9c7bf')); return g; },
  pit: openGrave,
  slab: () => { const g = new THREE.Group(); const s = mat('#5a5a70'); const a = box(g, 2.6, 0.5, 2, 0, 3.4, 0, s); a.rotation.set(0.2, 0.4, -0.14); const b = box(g, 1.1, 0.4, 0.9, 1.8, 4.7, -0.6, s); b.rotation.set(-0.3, 1, 0.3); g.name = 'floating'; return g; },
  train: metroTrain,
  vault,
  obelisk: monument, 'ghost-tower': ghostTower, memorial,
  slide, swings, cake: birthdayCake, balloons: partyPost, bunting: pennantRail,
  'choir-window': choirWindow, 'air-pump': airPump, 'summer-chair': summerChair, 'lock-tower': lockTower,
  'seed-library': seedLibrary, 'walking-pear': walkingPear, 'green-stop': () => greenStop(), 'bean-patch': beanPatch,
  sycamore: () => outfielder(), 'ring-toss': ringToss,
  letterpress, 'type-case': typeCase,
  'bread-oven': breadOven, 'bake-window': bakeWindow, 'bake-bench': bakeBench,
  'book-case': bookCase, 'book-cart': bookCart, 'reading-rug': readingRug,
  'desk-pair': desk, 'school-board': timetable, 'classroom-door': classroomDoor, 'alarm-bell': alarmBell, 'lesson-clock': lessonClock,
  'dispatch-desk': dispatchDesk, 'iron-post': ironPost,
  'message-phone': () => payphone('message'), 'platform-phone': () => payphone('platform'),
  'call-point': callPoint, 'listening-window': listeningWindow, 'call-bank': callBank,
  'home-car': n => schoolCar(n, true), 'zero-post': stopPost, 'lamp-room': lampRoom,
  handcart: () => mailCart(0, true), hurdles, 'fallen-clock': fallenClock, 'seed-bins': seedBins, 'field-camera': fieldCamera,
  mill, 'fell-house': fellHouse,
  'return-lamp': returnLamp,
  'check-board': checkBoard, 'motor-car': schoolCar,
  'school-car': () => schoolCar(), 'tool-trolley': tools,
  switchboard, 'ballast-wagon': ballastWagon, 'brake-stand': brakeStand,
  washer: () => washer().root, 'soap-box': soapBox,
  produce, 'market-sign': marketSign,
  'bedside-phone': bedsidePhone,
  rowhouse, 'number-six': () => rowhouse(5, true), breakfast, 'bridge-gate': gatehouse,
  rift: () => {
    const g = new THREE.Group();
    const shape = (s: number) => { const p = new THREE.Shape(); const pts: [number, number][] = [[0, 6.4], [0.55, 4.6], [0.2, 3.7], [0.95, 2.4], [0.4, 1.2], [0, -0.4], [-0.5, 1], [-0.3, 2.2], [-0.95, 3.2], [-0.35, 4.4]]; pts.forEach(([x, y], i) => (i ? p.lineTo(x * s, y) : p.moveTo(x * s, y))); return new THREE.ShapeGeometry(p); };
    const layer = (s: number, color: string, opacity: number, z: number) => { const m = new THREE.Mesh(shape(s), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.z = z; m.name = 'tear'; g.add(m); };
    layer(2.6, '#5a1fa0', 0.35, 0); layer(1.7, '#b14cff', 0.5, 0.05); layer(0.8, '#ffe6ff', 0.95, 0.1);
    g.rotation.y = Math.PI / 4;
    const out = new THREE.Group(); out.add(g);
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshBasicMaterial({ color: '#3a1266' })); pit.rotation.x = -Math.PI / 2; pit.position.set(0, -2.2, 0); out.add(pit);
    const r = new SeededRng(8); for (let i = 0; i < 16; i++) { const a = r.next() * 6.28, d = 2 + r.next() * 5; const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + r.next() * 0.42), mat(i % 2 ? '#5a5a70' : '#33353d')); rock.position.set(Math.cos(a) * d, 1.5 + r.next() * 5, Math.sin(a) * d); rock.castShadow = true; rock.name = 'floating'; out.add(rock); } return out;
  },
};

export function buildLandmark(id: string, variant = 0): THREE.Group {
  const make = BUILDERS[id];
  if (!make) throw new Error(`No landmark ${id}`);
  return batchSolids(make(variant));
}

/** The far two walls of an indoor scene. The near two stay open so the camera can see in. */
export function wallRun(length: number, horizontal: boolean): { x: number; z: number; turn: number }[] {
  const n = Math.ceil(length / 2);
  return Array.from({ length: n }, (_, i) => (horizontal ? { x: (i * 2 + 1) * UNIT, z: -0.5, turn: 0 } : { x: -0.5, z: (i * 2 + 1) * UNIT, turn: Math.PI / 2 }));
}
