import * as THREE from 'three';
import { registerAltar } from './crypt';
import { SeededRng } from '../rules/core';
import { UNIT } from './ground';

import { batchSolids, box, cyl, glow, mat, sign } from './solids';
import { blackboard, stairRail } from './lecture';
import { banquet, gallery, littleCrown, pedestal } from './coronation';
import { controlRoom, mixingDesk } from './studio';
import { glassClock } from './glass';
import { handrail, lastCar, velvetSeat } from './carriage';
import { mailCar, mailCart, mailClock } from './yard';
import { nightWindow, cabinets, payphone, parcel, suitcase } from './window';

/** The local destinations appear only after the party learns about them. */
export function departureBoard(destination: string, stops: string[]) {
  const frame = new THREE.Group();
  frame.name = 'departures';
  frame.userData.lines = [destination, ...stops];
  const width = 5.2, height = 1.25 + stops.length * 0.68;
  const text = sign([{ text: destination, color: '#ffcf79', size: 65 },
    ...stops.map(text => ({ text, size: 46 }))], width, height, '#211a17');
  const iron = mat('#352329'), brass = mat('#d2a968', { metalness: 0.36 });
  box(frame, width + 0.24, height + 0.24, 0.34, 0, -height / 2 - 0.12, -0.12, iron);
  box(frame, width + 0.18, 0.08, 0.28, 0, height / 2 + 0.08, 0, brass);
  for (const side of [-1, 1]) {
    box(frame, 0.2, height + 0.34, 0.36, side * (width / 2 + 0.09), -height / 2 - 0.16, 0, iron);
    for (const y of [-height / 2, height / 2]) box(frame, 0.09, 0.09, 0.06, side * (width / 2 + 0.09), y - 0.04, 0.19, brass);
  }
  box(frame, width, 0.06, 0.1, 0, height / 2 - 0.13, 0.08, glow('#c41c44', 1.3));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), text);
  face.position.z = 0.09;
  frame.add(face);
  frame.position.set(0.65, 3.55, 0.65);
  frame.rotation.order = 'YXZ';
  frame.rotation.set(-0.22, Math.PI / 4, 0);
  return frame;
}

function bellTrunk() {
  const g = new THREE.Group(), lid = new THREE.Group();
  const wood = mat('#21514f'), brass = mat('#d69c47'), oak = mat('#70381f'), paper = mat('#ffebc6');
  box(g, 1.78, 0.42, 1.16, 0, 0, 0, oak);
  for (const side of [-1, 1]) {
    box(g, 1.8, 0.74, 0.1, 0, 0, 0.53 * side, wood);
    box(g, 0.1, 0.74, 1, 0.85 * side, 0, 0, wood);
    box(g, 0.11, 0.74, 1.2, 0.62 * side, 0, 0, brass);
    box(lid, 0.11, 0.24, 1.2, 0.62 * side, -0.01, 0.58, brass);
  }
  box(g, 0.23, 0.21, 0.06, 0, 0.52, 0.6, brass);
  // A letter and the bakery key sit just below the rim.
  box(g, 1.03, 0.04, 0.74, 0, 0.44, 0, paper).rotation.y = 0.13;
  const key = mat('#cf8124');
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 6, 10), key);
  bow.position.set(-0.25, 0.53, 0); bow.rotation.x = Math.PI / 2;
  g.add(bow);
  box(g, 0.5, 0.07, 0.08, 0.1, 0.49, 0, key);
  box(g, 0.09, 0.07, 0.16, 0.29, 0.49, 0.08, key);
  lid.name = 'chest_lid';
  lid.position.set(0, 0.74, -0.58);
  box(lid, 1.8, 0.22, 1.16, 0, 0, 0.58, wood);
  box(lid, 0.15, 0.28, 0.07, 0, -0.08, 1.19, brass);
  box(lid, 1.06, 0.03, 0.78, 0, -0.03, 0.58, paper);
  g.add(lid);
  batchSolids(lid);
  return g;
}

function supperPot() {
  const pot = new THREE.Group();
  pot.name = 'supper-pot';
  pot.visible = false;
  const iron = mat('#372f37'), enamel = mat('#396365'), lip = mat('#f6c785');
  for (const x of [-0.87, 0.87]) {
    const upright = box(pot, 0.08, 3.12, 0.08, x, 0, 0, iron);
    upright.rotation.z = x * 0.12;
    box(pot, 0.28, 0.12, 0.18, 0.8 * x, 2, 0, iron);
  }
  box(pot, 1.78, 0.11, 0.12, 0, 3.02, 0, iron);
  box(pot, 0.07, 0.27, 0.08, 0, 2.79, 0, iron);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 6, 10, Math.PI), iron);
  handle.position.y = 2.1;
  pot.add(handle);
  cyl(pot, 0.68, 0.36, 0.25, 0, 1.55, 0, iron);
  cyl(pot, 0.67, 0.68, 0.4, 0, 1.8, 0, enamel);
  cyl(pot, 0.69, 0.69, 0.06, 0, 2.2, 0, lip);
  cyl(pot, 0.62, 0.62, 0.03, 0, 2.24, 0, mat('#9e4321'));
  for (const [x, z] of [[0.32, 0.18], [-0.19, -0.33], [-0.28, 0.19]] as const) {
    cyl(pot, 0.11, 0.17, 0.09, x, 2.25, z, lip, 8);
  }
  return batchSolids(pot);
}

function breadPan() {
  const pan = new THREE.Group();
  pan.name = 'bread-pan';
  pan.visible = false;
  const iron = mat('#2e2933'), crust = mat('#c47929'), top = mat('#ffd990');
  for (const x of [-0.55, 0.55]) for (const z of [-0.46, 0.46]) {
    box(pan, 0.12, 1.67, 0.12, x, 0, z, iron);
  }
  cyl(pan, 0.88, 0.8, 0.16, 0, 1.65, 0, iron);
  box(pan, 0.88, 0.09, 0.16, 1.23, 1.72, 0, iron);
  box(pan, 0.45, 0.13, 0.19, 1.5, 1.7, 0, mat('#71412e'));
  cyl(pan, 0.68, 0.74, 0.16, 0, 1.81, 0, crust);
  cyl(pan, 0.57, 0.68, 0.1, 0, 1.97, 0, top);
  for (const z of [-0.27, 0, 0.27]) box(pan, z ? 0.56 : 0.89, 0.012, 0.08, 0, 2.07, z, crust);
  return batchSolids(pan);
}

function brazier() {
  const g = new THREE.Group();
  g.name = 'camp-brazier';
  g.add(supperPot(), breadPan());
  const iron = mat('#302931'), rim = mat('#995636'), bark = mat('#48221b');
  for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) {
    const leg = box(g, 0.12, 0.44, 0.12, x, 0, z, iron);
    leg.rotation.set(-z * 0.65, 0, x * 0.65);
  }
  cyl(g, 0.78, 0.46, 0.42, 0, 0.24, 0, iron, 10);
  cyl(g, 0.82, 0.82, 0.09, 0, 0.64, 0, rim, 10);
  cyl(g, 0.72, 0.72, 0.04, 0, 0.73, 0, glow('#ed410d'), 10);
  // The same three logs are still burning when the party returns.
  for (const z of [-0.24, 0.24]) box(g, 1.25, 0.19, 0.22, 0, 0.76, z, bark);
  box(g, 0.24, 0.2, 1.3, 0.12, 0.94, 0, bark).rotation.y = 0.4;
  const orange = glow('#ff761a', 1.6), gold = glow('#ffd95a', 2);
  for (const [x, z, h] of [[-0.34, 0, 0.72], [0, -0.14, 1.16], [0.36, 0, 0.58], [0, 0.26, 0.8]] as const) {
    const flame = cyl(g, 0, 0.26, h, x, 0.85, z, z > 0 ? gold : orange, 6);
    flame.rotation.z = -0.18;
    flame.castShadow = false;
    flame.name = 'flame';
  }
  return g;
}

const BUILDERS: Record<string, (variant: number) => THREE.Group> = {
  'control-room': controlRoom, 'mixing-desk': mixingDesk,
  'glass-clock': glassClock,
  'last-car': lastCar, 'velvet-seat': velvetSeat, handrail,
  'mail-car': mailCar, 'mail-cart': mailCart, 'mail-clock': mailClock,
  'night-window': nightWindow, drawers: cabinets, payphone, parcel, suitcase,
  bar: () => { const g = new THREE.Group(), wood = mat('#4a2c1a'), top = mat('#7b4c2a', { roughness: 0.5 }); box(g, 11.6, 1.05, 1.2, 0, 0, 0, wood); box(g, 12, 0.16, 1.6, 0, 1.05, 0, top); for (let i = -5; i <= 5; i++) box(g, 0.12, 0.8, 0.08, i * 1.05, 0.12, 0.62, top); [-4, -1.2, 2.4, 3.1, 4.6].forEach((x, i) => cyl(g, 0.13, 0.13, 0.42, x, 1.21, 0.1 * (i % 3), mat(['#b98a2f', '#3f6b52', '#b98a2f', '#7a3b2e', '#8a8f98'][i]!, { metalness: 0.3, roughness: 0.4 })));
    const crown = littleCrown(); crown.position.set(0.6, 1.21, 0); crown.visible = false; g.add(crown);
    return g;
  },
  banquet, gallery, pedestal, blackboard, stairRail,
  'bell-trunk': bellTrunk,
  brazier,
  hearth: () => { const g = new THREE.Group(), stone = mat('#6c6660'); box(g, 0.9, 2.2, 1.6, -1.5, 0, 0, stone); box(g, 0.9, 2.2, 1.6, 1.5, 0, 0, stone); box(g, 4.2, 0.5, 1.8, 0, 2.2, 0, mat('#57514c')); box(g, 2.6, 2.4, 1.2, 0, 2.7, -0.2, stone); box(g, 2.2, 0.16, 1.4, 0, 0, 0, mat('#2a2522')); const fire = cyl(g, 0.05, 0.55, 1.1, 0, 0.2, 0, glow('#ff8a2a', 2.2), 7); fire.castShadow = false; fire.name = 'flame'; const f2 = cyl(g, 0.03, 0.32, 0.8, 0.35, 0.2, 0.15, glow('#ffd060', 2.4), 6); f2.castShadow = false; f2.name = 'flame'; return g; },
  altar: registerAltar,
  pylon: (v) => {
    const g = new THREE.Group(), bronze = mat('#4a3325', { metalness: 0.35, roughness: 0.55 });
    box(g, 0.95, 4.4, 0.95, 0, 0, 0, bronze);
    g.name = 'station-pylon';
    const lines = v === 0 ? ['FARRAGUT', 'NORTH'] : v === 1 ? ['GEORGETOWN'] : v === 3 ? ['FORT', 'TOTTEN'] : [];
    const face = sign(lines.length ? [...lines.map(text => ({ text, size: 58 })), { text: 'Red Line', size: 44, weight: 400 }] : [], 0.9, 1.5, '#3a281e', lines.length ? ['#bf0d3e'] : []);
    for (const [x, z, ry] of [[0, 0.481, 0], [0.481, 0, Math.PI / 2]] as const) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.47), face); p.position.set(x, 2.9, z); p.rotation.y = ry; g.add(p); }
    box(g, 0.8, 0.12, 0.8, 0, 4.4, 0, glow('#ffe2b8', 1.6)); return g;
  },
  'granite-bench': () => { const g = new THREE.Group(), s = mat('#8f8b84', { roughness: 0.5 }); box(g, 3.5, 0.7, 1.1, 0, 0.2, 0, s); box(g, 3.1, 0.22, 0.8, 0, 0, 0, mat('#5c5954')); return g; },
  plinth: () => { const g = new THREE.Group(), s = mat('#c9c5ba'); box(g, 1.5, 0.3, 1.5, 0, 0, 0, s); box(g, 1.1, 1.3, 1.1, 0, 0.3, 0, s); box(g, 1.3, 0.16, 1.3, 0, 1.6, 0, s); return g; },
  faregate: () => {
    const g = new THREE.Group(), steel = mat('#9ea3a8', { metalness: 0.6, roughness: 0.35 });
    box(g, 0.7, 1.3, 1.8, 0, 0, 0, steel);
    box(g, 0.5, 0.06, 0.5, 0, 1.3, 0.4, glow('#ff3b4f', 1.4)).name = 'gate-light';
    const cap = new THREE.Group();
    cap.name = 'driver-cap'; cap.visible = false; cap.position.set(0, 1.3, -0.35); g.add(cap);
    cyl(cap, 0.53, 0.42, 0.27, 0, 0.07, 0, mat('#202940'), 12);
    cyl(cap, 0.43, 0.44, 0.08, 0, 0, 0, mat('#deb252'), 12);
    cyl(cap, 0.38, 0.38, 0.055, 0, 0, 0.29, mat('#141521'), 12);
    box(cap, 0.14, 0.14, 0.05, 0, 0.12, 0.47, mat('#edc679'));
    const arm = new THREE.Group();
    arm.name = 'gate-arm'; arm.position.set(0.34, 0.98, 0); g.add(arm);
    box(arm, 1.16, 0.28, 0.14, 0.58, -0.14, 0, mat('#c23b2e'));
    for (const x of [0.3, 0.84]) box(arm, 0.23, 0.29, 0.15, x, -0.145, 0, mat('#f6ebd4'));
    const handle = mat('#322934');
    cyl(g, 0.14, 0.14, 0.22, 0, 0.68, 0.96, steel).rotation.x = Math.PI / 2;
    box(g, 0.38, 0.08, 0.09, 0.15, 0.75, 1.07, handle);
    cyl(g, 0.075, 0.075, 0.26, 0.31, 0.66, 1.19, handle).rotation.x = Math.PI / 2;
    return g;
  },
  kiosk: () => { const g = new THREE.Group(), frame = mat('#4a3325', { metalness: 0.3 }); box(g, 3.4, 1.2, 1.7, 0, 0, 0, frame); box(g, 3.2, 1.6, 1.5, 0, 1.2, 0, new THREE.MeshStandardMaterial({ color: '#a8c4c8', transparent: true, opacity: 0.35, roughness: 0.1 })); box(g, 3.6, 0.25, 1.9, 0, 2.8, 0, frame); const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.42), sign([{ text: 'STATION MANAGER', size: 40 }], 3.2, 0.42, '#3a281e')); p.position.set(0, 2.55, 0.86); g.add(p); return g; },
  bollard: () => { const g = new THREE.Group(); cyl(g, 0.18, 0.2, 1.1, 0, 0, 0, mat('#23262b', { metalness: 0.5 })); cyl(g, 0.2, 0.2, 0.12, 0, 0.8, 0, mat('#c9c7bf')); return g; },
  pit: () => { const g = new THREE.Group(), side = mat('#3c3833'), rim = mat('#77706a'); for (const [w, d, x, z] of [[4, 0.1, 0, -2], [0.1, 4, -2, 0], [4, 0.1, 0, 2], [0.1, 4, 2, 0]] as const) box(g, w, 1.9, d, x, -1.9, z, side); box(g, 4, 0.1, 4, 0, -2, 0, mat('#14110f')); for (const z of [-2.05, 2.05]) box(g, 4.3, 0.12, 0.22, 0, 0, z, rim); for (const x of [-2.05, 2.05]) box(g, 0.22, 0.12, 4.3, x, 0, 0, rim); return g; },
  slab: () => { const g = new THREE.Group(); const s = mat('#5a5a70'); const a = box(g, 2.6, 0.5, 2, 0, 3.4, 0, s); a.rotation.set(0.2, 0.4, -0.14); const b = box(g, 1.1, 0.4, 0.9, 1.8, 4.7, -0.6, s); b.rotation.set(-0.3, 1, 0.3); g.name = 'floating'; return g; },
  train: (variant) => {
    const tracks = new THREE.Group(), g = new THREE.Group();
    g.name = 'train-cars'; tracks.add(g);
    const riders = new THREE.Group(), shadow = mat('#443439');
    riders.name = 'crowded-windows';
    const left = new THREE.Group(), right = new THREE.Group();
    left.name = 'train-left'; right.name = 'train-right';
    const door = mat('#9ca1a7', { metalness: 0.5 }), sill = glow('#efb85c', 0.45);
    const steel = mat('#b9bec4', { metalness: 0.55, roughness: 0.38 }), dark = mat('#1d2026'), brown = mat('#4a3325'), glass = glow('#ffe6b0', 0.75);
    box(tracks, 48, 0.1, 5.6, 0, -1.7, 0, mat('#26231f'));
    for (const z of [-0.4, 1.8]) box(tracks, 48, 0.16, 0.16, 0, -1.6, z, mat('#8f949b', { metalness: 0.8, roughness: 0.3 }));
    for (let c = 0; c < 2; c++) {
      const x = -12.3 + c * 24.4;
      box(g, 23.6, 3.5, 3.8, x, -1.1, 0.6, steel); box(g, 23.6, 0.9, 3.84, x, 0.55, 0.6, brown); box(g, 23, 0.3, 3.2, x, 2.4, 0.6, mat('#8d9298')); box(g, 23, 0.7, 3.2, x, -1.6, 0.6, dark);
      for (let i = 0; i < 9; i++) {
        const wx = x - 10.2 + i * 2.55;
        if (i % 4 === 1) {
          box(g, 1.9, 2.6, 0.04, wx, -0.4, 2.55, dark);
          box(g, 1.86, 0.1, 0.06, wx, -0.39, 2.57, sill);
          for (const [panel, dx] of [[left, -0.48], [right, 0.48]] as const) {
            box(panel, 0.92, 2.6, 0.05, wx + dx, -0.4, 2.65, door);
            box(panel, 0.62, 1.2, 0.04, wx + dx, 0.65, 2.69, glass);
          }
          continue;
        }
        box(g, 2, 0.86, 0.08, wx, 0.57, 2.5, glass);
        for (let j = -1; j <= 1; j++) {
          const head = wx + j * 0.62 + 0.05 * Math.sin(i + 2 * j + c);
          const height = 0.29 + 0.1 * Math.cos(3 * i + j * 4 + c);
          cyl(riders, 0.14, 0.29, height, head, 0.57, 2.56, shadow, 8).scale.z = 0.15;
          cyl(riders, 0.19, 0.19, 0.07, head, 0.68 + height, 2.57, shadow, 10).rotation.x = Math.PI / 2;
        }
      }
      const dest = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.42), sign([{ text: variant === 3 ? 'RD  FORT TOTTEN' : 'RD  GLENMONT', size: 46, color: '#ff9b3d' }], 2.8, 0.42, '#0e0d0c')); dest.position.set(x + 3, 1.85, 2.56); g.add(dest);
    }
    riders.visible = false;
    for (const part of [riders, left, right]) { batchSolids(part); g.add(part); }
    batchSolids(g);
    return tracks;
  },
  vault: () => {
    const g = new THREE.Group(), concrete = mat('#8f8a80', { roughness: 0.95, side: THREE.DoubleSide }), deep = mat('#5b574f', { side: THREE.DoubleSide });
    const cx = 24, radius = 13;
    for (let row = 0; row < 6; row++) for (let col = 0; col < 14; col++) {
      const angle = (row + 0.5) * 0.2;
      const panel = new THREE.Group();
      panel.position.set(1.75 + col * 3.45, Math.sin(angle) * radius - 0.6, 4 - Math.cos(angle) * radius * 0.62);
      panel.rotation.x = angle;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.1, 0.12), deep);
      back.position.z = -0.4;
      panel.add(back);
      for (const [w, h, x, y] of [[3.45, 0.42, 0, 1.2], [3.45, 0.42, 0, -1.2], [0.4, 2.7, -1.55, 0], [0.4, 2.7, 1.55, 0]] as const) { const rib = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.7), concrete); rib.position.set(x, y, 0); rib.receiveShadow = true; panel.add(rib); }
      g.add(panel);
    }
    box(g, 48, 0.2, 0.3, cx, 0.2, -3.6, glow('#ffdca0', 2.2)); box(g, 48, 1.8, 0.6, cx, -1.7, -3.9, concrete);
    for (const z of [8 - 0.1, 30 + 0.1]) box(g, 48, 1.7, 0.2, cx, -1.72, z - 2, mat('#77736b'));
    box(g, 48, 0.1, 6, cx, -1.75, 31, mat('#201d1a')); for (const z of [30.2, 32.3]) box(g, 48, 0.16, 0.16, cx, -1.65, z, mat('#8f949b', { metalness: 0.8, roughness: 0.3 }));
    g.position.set(-1, 0, 1); return g;
  },
  obelisk: () => {
    const g = new THREE.Group();
    const spire = () => { const o = new THREE.Group(), stone = (c: string) => mat(c, { flatShading: true }); cyl(o, 1.9, 2.15, 8, 0, 0, 0, stone('#d8d0bf'), 4); cyl(o, 1.25, 1.9, 18, 0, 8, 0, stone('#e8e2d4'), 4); cyl(o, 0.02, 1.25, 2.1, 0, 26, 0, stone('#e8e2d4'), 4); o.rotation.y = Math.PI / 4; return o; };
    const mirrored = spire(); mirrored.scale.y = -1; mirrored.position.y = -0.4;
    mirrored.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = false; o.receiveShadow = false; (o.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; } });
    g.add(spire(), mirrored);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = Math.cos(a) * 3.7, z = Math.sin(a) * 3.7; cyl(g, 0.04, 0.04, 2.6, x, 0, z, mat('#cfd2d6')); box(g, 0.8, 0.5, 0.04, x + 0.4, 2, z, mat(i % 2 ? '#a8323c' : '#e9e6df')); }
    return g;
  },
  'ghost-tower': () => {
    const g = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ color: '#9fb4e8', emissive: '#6f86d8', emissiveIntensity: 0.55, transparent: true, opacity: 0.42, depthWrite: false }), bell = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffc860', emissiveIntensity: 0.8, transparent: true, opacity: 0.7 });
    box(g, 5.2, 9, 4, 0, 0, 0, stone); for (const x of [-2, 2]) box(g, 1.2, 5.4, 3.4, x, 9, 0, stone); box(g, 5.6, 1.1, 4.2, 0, 14.4, 0, stone); cyl(g, 0.05, 3.4, 3.6, 0, 15.5, 0, stone, 4).rotation.y = Math.PI / 4;
    cyl(g, 0.35, 1, 1.7, 0, 11.6, 0, bell); cyl(g, 1, 1.25, 0.35, 0, 11.3, 0, bell);
    g.traverse((o) => { o.castShadow = false; }); g.name = 'floating'; return g;
  },
  memorial: () => { const g = new THREE.Group(), marble = mat('#e4ddcd'); box(g, 26, 1, 14, 0, 0, 0, marble); box(g, 24, 1, 12, 0, 1, 0, marble); for (let i = 0; i < 9; i++) cyl(g, 0.55, 0.65, 6.4, -10 + i * 2.5, 2, 5, marble); box(g, 21, 6.4, 8, 0, 2, 0, mat('#b8ad98')); box(g, 23.5, 1.4, 12, 0, 8.4, 0, marble); box(g, 20, 1.6, 9, 0, 9.8, 0, marble); return g; },
  rowhouse: (v) => {
    const g = new THREE.Group(), r = new SeededRng(v * 31 + 5), wall = mat(['#8c4a3c', '#c9b48a', '#5f7486', '#a85a48', '#d8d2c4', '#6f7f66', '#7a3b3b'][v % 7]!), trim = mat('#ece6d8'), dark = mat('#23262b');
    const h = 8.4 + (v % 3) * 1.1;
    box(g, 7.9, h, 5.6, 0, 0, 0, wall); box(g, 8.1, 0.45, 6, 0, h, 0, trim); if (v % 2) box(g, 7.9, 1.5, 5, 0, h + 0.4, -0.3, dark);
    for (let f = 1; f < 3; f++) for (const x of [-2.5, 0, 2.5]) { const y = 1 + f * 2.7; box(g, 1.3, 1.8, 0.14, x, y, 2.8, trim); box(g, 1, 1.5, 0.16, x, y + 0.15, 2.84, r.next() < 0.45 ? glow('#ffcf87', 0.9) : mat('#2c3947', { roughness: 0.2, metalness: 0.4 })); if (v % 3 === 0) for (const d of [-0.9, 0.9]) box(g, 0.34, 1.8, 0.1, x + d, y, 2.84, dark); }
    const shop = v % 2 === 0;
    if (shop) { box(g, 5, 2.3, 0.18, -1.1, 0.5, 2.8, glow('#ffe0a8', 0.55)); const aw = box(g, 5.4, 0.12, 1.4, -1.1, 2.9, 3.3, mat(['#a8323c', '#2d6a68', '#35568a', '#4d6b3a'][(v / 2) % 4]!)); aw.rotation.x = 0.35; const p = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.55), sign([{ text: ['CUPCAKES', 'BOOKS & MAPS', 'GEORGETOWN DELI', 'VINYL'][(v / 2) % 4]!, size: 46 }], 4.6, 0.55, '#23262b')); p.position.set(-1.1, 3.35, 2.92); g.add(p); }
    else { box(g, 1.3, 1.6, 0.16, -2.2, 1.1, 2.82, trim); box(g, 1, 1.3, 0.18, -2.2, 1.25, 2.84, mat('#2c3947', { metalness: 0.4, roughness: 0.2 })); }
    box(g, 1.4, 2.6, 0.16, 2.6, 0.5, 2.82, trim); box(g, 1.1, 2.3, 0.2, 2.6, 0.5, 2.84, mat(['#7a1f2b', '#2d4f3f', '#23262b'][v % 3]!)); for (let i = 0; i < 2; i++) box(g, 1.7, 0.25 * (2 - i), 0.5, 2.6, 0, 3.05 + i * 0.45, mat('#8f8b84')); return g;
  },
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
