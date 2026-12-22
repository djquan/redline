import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import { UNIT } from './ground';

const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const glow = (color: string, power = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.6 });

function box(g: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
function cyl(g: THREE.Object3D, r0: number, r1: number, h: number, x: number, y: number, z: number, m: THREE.Material, seg = 14): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

export function sign(lines: { text: string; size: number; color?: string; weight?: number }[], w: number, h: number, bg: string, dots: string[] = []): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  let y = c.height * 0.12;
  for (const l of lines) { g.fillStyle = l.color ?? '#f4f1ea'; g.font = `${l.weight ?? 700} ${l.size}px Overpass, sans-serif`; g.textBaseline = 'top'; g.fillText(l.text, 34, y); y += l.size * 1.2; }
  dots.forEach((d, i) => { g.fillStyle = d; g.beginPath(); g.arc(c.width - 60 - i * 70, c.height - 50, 26, 0, 7); g.fill(); });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.6 });
}

const BUILDERS: Record<string, (variant: number) => THREE.Group> = {
  bar: () => { const g = new THREE.Group(), wood = mat('#4a2c1a'), top = mat('#7b4c2a', { roughness: 0.5 }); box(g, 11.6, 1.05, 1.2, 0, 0, 0, wood); box(g, 12, 0.16, 1.6, 0, 1.05, 0, top); for (let i = -5; i <= 5; i++) box(g, 0.12, 0.8, 0.08, i * 1.05, 0.12, 0.62, top); [-4, -1.2, 2.4, 3.1, 4.6].forEach((x, i) => cyl(g, 0.13, 0.13, 0.42, x, 1.21, 0.1 * (i % 3), mat(['#b98a2f', '#3f6b52', '#b98a2f', '#7a3b2e', '#8a8f98'][i]!, { metalness: 0.3, roughness: 0.4 }))); return g; },
  hearth: () => { const g = new THREE.Group(), stone = mat('#6c6660'); box(g, 0.9, 2.2, 1.6, -1.5, 0, 0, stone); box(g, 0.9, 2.2, 1.6, 1.5, 0, 0, stone); box(g, 4.2, 0.5, 1.8, 0, 2.2, 0, mat('#57514c')); box(g, 2.6, 2.4, 1.2, 0, 2.7, -0.2, stone); box(g, 2.2, 0.16, 1.4, 0, 0, 0, mat('#2a2522')); const fire = cyl(g, 0.05, 0.55, 1.1, 0, 0.2, 0, glow('#ff8a2a', 2.2), 7); fire.castShadow = false; fire.name = 'flame'; const f2 = cyl(g, 0.03, 0.32, 0.8, 0.35, 0.2, 0.15, glow('#ffd060', 2.4), 6); f2.castShadow = false; f2.name = 'flame'; return g; },
  pylon: (v) => {
    const g = new THREE.Group(), bronze = mat('#4a3325', { metalness: 0.35, roughness: 0.55 });
    box(g, 0.95, 4.4, 0.95, 0, 0, 0, bronze);
    const face = sign([{ text: ['FARRAGUT', 'GALLERY', 'METRO'][v % 3]!, size: 58 }, { text: ['NORTH', 'PLACE', 'CENTER'][v % 3]!, size: 58 }, { text: 'Red Line', size: 44, weight: 400 }], 0.9, 1.5, '#3a281e', ['#bf0d3e']);
    for (const [x, z, ry] of [[0, 0.481, 0], [0.481, 0, Math.PI / 2]] as const) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.47), face); p.position.set(x, 2.9, z); p.rotation.y = ry; g.add(p); }
    box(g, 0.8, 0.12, 0.8, 0, 4.4, 0, glow('#ffe2b8', 1.6)); return g;
  },
  'granite-bench': () => { const g = new THREE.Group(), s = mat('#8f8b84', { roughness: 0.5 }); box(g, 3.5, 0.7, 1.1, 0, 0.2, 0, s); box(g, 3.1, 0.22, 0.8, 0, 0, 0, mat('#5c5954')); return g; },
  plinth: () => { const g = new THREE.Group(), s = mat('#c9c5ba'); box(g, 1.5, 0.3, 1.5, 0, 0, 0, s); box(g, 1.1, 1.3, 1.1, 0, 0.3, 0, s); box(g, 1.3, 0.16, 1.3, 0, 1.6, 0, s); return g; },
  faregate: () => { const g = new THREE.Group(), s = mat('#9ea3a8', { metalness: 0.6, roughness: 0.35 }); box(g, 0.7, 1.3, 1.8, 0, 0, 0, s); box(g, 0.5, 0.06, 0.5, 0, 1.3, 0.4, glow('#ff3b4f', 1.4)); box(g, 1, 0.7, 0.1, 0.5, 0.45, 0, mat('#c23b2e')); return g; },
  kiosk: () => { const g = new THREE.Group(), frame = mat('#4a3325', { metalness: 0.3 }); box(g, 3.4, 1.2, 1.7, 0, 0, 0, frame); box(g, 3.2, 1.6, 1.5, 0, 1.2, 0, new THREE.MeshStandardMaterial({ color: '#a8c4c8', transparent: true, opacity: 0.35, roughness: 0.1 })); box(g, 3.6, 0.25, 1.9, 0, 2.8, 0, frame); const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.42), sign([{ text: 'STATION MANAGER', size: 40 }], 3.2, 0.42, '#3a281e')); p.position.set(0, 2.55, 0.86); g.add(p); return g; },
  bollard: () => { const g = new THREE.Group(); cyl(g, 0.18, 0.2, 1.1, 0, 0, 0, mat('#23262b', { metalness: 0.5 })); cyl(g, 0.2, 0.2, 0.12, 0, 0.8, 0, mat('#c9c7bf')); return g; },
  pit: () => { const g = new THREE.Group(), side = mat('#3c3833'), rim = mat('#77706a'); for (const [w, d, x, z] of [[4, 0.1, 0, -2], [0.1, 4, -2, 0], [4, 0.1, 0, 2], [0.1, 4, 2, 0]] as const) box(g, w, 1.9, d, x, -1.9, z, side); box(g, 4, 0.1, 4, 0, -2, 0, mat('#14110f')); for (const z of [-2.05, 2.05]) box(g, 4.3, 0.12, 0.22, 0, 0, z, rim); for (const x of [-2.05, 2.05]) box(g, 0.22, 0.12, 4.3, x, 0, 0, rim); return g; },
  slab: () => { const g = new THREE.Group(); const s = mat('#5a5a70'); const a = box(g, 2.6, 0.5, 2, 0, 3.4, 0, s); a.rotation.set(0.2, 0.4, -0.14); const b = box(g, 1.1, 0.4, 0.9, 1.8, 4.7, -0.6, s); b.rotation.set(-0.3, 1, 0.3); g.name = 'floating'; return g; },
  train: () => {
    const g = new THREE.Group(), steel = mat('#b9bec4', { metalness: 0.55, roughness: 0.38 }), dark = mat('#1d2026'), brown = mat('#4a3325'), glass = glow('#ffe6b0', 0.75);
    box(g, 48, 0.1, 5.6, 0, -1.7, 0, mat('#26231f'));
    for (const z of [-0.4, 1.8]) box(g, 48, 0.16, 0.16, 0, -1.6, z, mat('#8f949b', { metalness: 0.8, roughness: 0.3 }));
    for (let c = 0; c < 2; c++) {
      const x = -12.3 + c * 24.4;
      box(g, 23.6, 3.5, 3.8, x, -1.1, 0.6, steel); box(g, 23.6, 0.9, 3.84, x, 0.55, 0.6, brown); box(g, 23, 0.3, 3.2, x, 2.4, 0.6, mat('#8d9298')); box(g, 23, 0.7, 3.2, x, -1.6, 0.6, dark);
      for (let i = 0; i < 9; i++) { const wx = x - 10.2 + i * 2.55; if (i % 4 === 1) { box(g, 1.9, 2.6, 0.06, wx, -0.4, 2.51, mat('#9ca1a7', { metalness: 0.5 })); box(g, 0.62, 1.2, 0.08, wx - 0.45, 0.65, 2.53, glass); box(g, 0.62, 1.2, 0.08, wx + 0.45, 0.65, 2.53, glass); } else box(g, 2, 0.86, 0.08, wx, 0.57, 2.5, glass); }
      const dest = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.42), sign([{ text: 'RD  GLENMONT', size: 46, color: '#ff9b3d' }], 2.8, 0.42, '#0e0d0c')); dest.position.set(x + 3, 1.85, 2.56); g.add(dest);
    }
    return g;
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
  return make(variant);
}

/** The far two walls of an indoor scene. The near two stay open so the camera can see in. */
export function wallRun(length: number, horizontal: boolean): { x: number; z: number; turn: number }[] {
  const n = Math.ceil(length / 2);
  return Array.from({ length: n }, (_, i) => (horizontal ? { x: (i * 2 + 1) * UNIT, z: -0.5, turn: 0 } : { x: -0.5, z: (i * 2 + 1) * UNIT, turn: Math.PI / 2 }));
}
