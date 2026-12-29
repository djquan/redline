import * as THREE from 'three';
import { frame, type Performance } from './performance';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** The rods on either side of the gate carry the high water mark. */
export function ironPost() {
  const g = new THREE.Group();
  const iron = mat('#303649'), jade = mat('#337279'), copper = mat('#c07b45'), bone = mat('#ffe9bf');
  cyl(g, 0.81, 1.04, 0.6, 0, 0, 0, iron, 8);
  cyl(g, 0.57, 0.74, 3.5, 0, 0.56, 0, jade, 8);
  for (const h of [0.51, 0.91, 3.47, 3.91]) cyl(g, 0.77, 0.77, 0.135, 0, h, 0, copper, 8);
  for (let i = 0; i < 9; i++) {
    const len = i % 4 === 0 ? 0.48 : 0.29;
    box(g, len, 0.078, 0.1, 0, i * 0.24 + 1.23, 0.71 - 0.01 * i, bone);
  }
  cyl(g, 0.94, 0.79, 0.31, 0, 4, 0, iron, 8);
  cyl(g, 0.5, 0.52, 0.46, 0, 4.31, 0, glow('#ffe383', 0.8), 8);
  cyl(g, 0.29, 0.65, 0.32, 0, 4.77, 0, copper, 8);
  return batchSolids(g, [iron, jade, copper, bone]);
}

/** A microphone and enamelware piled on the dry end. */
export function dispatchDesk() {
  const g = new THREE.Group(), oak = mat('#7e3c29'), iron = mat('#202838'), brass = mat('#d79649');
  const red = mat('#cb362a'), cream = mat('#fff0b9'), jade = mat('#28535a'), lit = glow('#fead39', 0.6);
  box(g, 7.48, 1.14, 1.36, 0, 0, -0.12, jade);
  box(g, 7.84, 0.18, 1.81, 0, 1.14, 0, oak);
  for (let i = 0; i < 6; i++) {
    const x = 1.2 * i - 3;
    box(g, 1.12, 0.7, 0.08, x, 0.28, 0.57, iron);
    box(g, 0.42, 0.1, 0.1, x, 0.65, 0.65, brass);
    if (i > 2) continue;
    box(g, 1.14, 0.23, 1.26, x, 1.32, -0.17, iron);
    for (let j = 0; j < 3; j++) {
      const at = x + j * 0.35 - 0.35;
      box(g, 0.2, 0.05, 0.25, at, 1.55, -0.54, i === j ? lit : jade);
      cyl(g, 0.054, 0.08, 0.54, at, 1.52, 0, brass).rotation.x = i === j ? 0.44 : -0.36;
      cyl(g, 0.11, 0.125, 0.17, at, 1.97, i === j ? 0.11 : -0.095, red);
    }
  }
  cyl(g, 0.32, 0.38, 0.17, -0.21, 1.32, 0.25, brass);
  cyl(g, 0.057, 0.096, 0.91, -0.21, 1.44, 0.25, iron);
  box(g, 0.55, 0.72, 0.34, -0.21, 2.22, 0.25, brass);
  for (let i = 0; i < 5; i++) box(g, 0.37, 0.061, 0.03, -0.21, 2.32 + 0.125 * i, 0.43, iron);
  box(g, 0.93, 0.026, 1.15, 0.91, 1.33, -0.08, cream).rotation.y = -0.26;
  box(g, 0.06, 0.04, 1.16, 0.89, 1.36, 0.08, brass).rotation.y = 0.51;
  for (const x of [1.7, 2.27]) {
    cyl(g, 0.24, 0.19, 0.38, x, 1.33, 0.48, cream);
    cyl(g, 0.2, 0.2, 0.028, x, 1.698, 0.48, oak);
  }
  cyl(g, 0.4, 0.56, 0.73, 3.08, 1.32, -0.07, red);
  cyl(g, 0.17, 0.42, 0.13, 3.08, 2.05, -0.07, cream);
  cyl(g, 0.08, 0.19, 0.62, 2.55, 1.65, -0.07, red).rotation.z = 0.92;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.067, 6, 16, Math.PI), iron);
  handle.position.set(3.08, 1.95, -0.07);
  g.add(handle);
  return batchSolids(g, [oak, iron, brass, red, cream, jade]);
}

function hatch() {
  const g = new THREE.Group(), iron = mat('#2a3646'), red = mat('#ad3a2e'), brass = mat('#fcb952');
  g.name = 'lock-gate';
  g.position.set(21, -4.5, 14);
  box(g, 0.53, 3.5, 4.87, 0, 0.1, 0, red);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) box(g, 0.1, 3.21, 0.13, side * 0.3, 0.25, i * 1.23 - 1.845, iron);
    for (const y of [0.16, 1.64, 3.12]) box(g, 0.14, 0.24, 4.8, side * 0.37, y, 0, iron);
    for (let i = 0; i < 8; i++) box(g, 0.11, 0.18, 0.35, side * 0.44, 3.15, i * 0.57 - 2, brass).rotation.x = 0.5;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.12, 6, 20), brass);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(side * 0.62, 1.81, 0);
    g.add(wheel);
    for (let i = 0; i < 3; i++) box(g, 0.09, 1.49, 0.09, side * 0.62, 1.065, 0, brass).rotation.x = i * Math.PI / 3;
  }
  box(g, 1, 0.16, 4.9, 0, 3.57, 0, iron);
  return batchSolids(g, [iron, red, brass]);
}

/** A porthole is a single painting on the back of the glass. */
function shoal() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d')!;
  const sea = ctx.createLinearGradient(0, 0, 140, 475);
  sea.addColorStop(0, '#aafff0'); sea.addColorStop(0.52, '#219ca3'); sea.addColorStop(1, '#13314b');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#89f9e82a';
  for (let i = 0; i < 8; i++) {
    const x = i * 79;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 35, 0); ctx.lineTo(x - 145, 440); ctx.fill();
  }
  for (let i = 0; i < 11; i++) {
    ctx.save();
    ctx.translate(110 + i * 73 % 311, 119 + i * 179 % 250);
    const r = 8 + i * 7 % 16;
    ctx.rotate(-0.27); ctx.scale(r, r);
    ctx.fillStyle = i % 3 === 1 ? '#165665' : '#0c3c4d';
    ctx.beginPath(); ctx.ellipse(0, 0, 1.27, 0.54, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-0.56, 0); ctx.lineTo(-1.8, -0.63); ctx.lineTo(-1.8, 0.63); ctx.fill();
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: texture });
}

export function signalBox() {
  const room = new THREE.Group(), slate = mat('#354557'), iron = mat('#192532'), brass = mat('#ceb16a');
  const copper = mat('#ab5932'), jade = mat('#207373'), ivory = mat('#dae0bb'), ice = glow('#74d8ea', 0.55);
  const glass = shoal();
  box(room, 44, 7.1, 0.61, 22, -0.86, -0.36, slate);
  for (let i = 0; i < 11; i++) {
    const x = 2 + i * 4;
    box(room, 3.93, 3.07, 0.18, x, 0, 0, jade);
    box(room, 3.93, 0.19, 0.32, x, 3.07, 0, ivory);
    box(room, 0.43, 6.58, 0.62, x - 2, 0, 0, iron);
    box(room, 0.62, 0.22, 0.68, x - 2, 3.04, 0, brass);
    if (i % 2 === 0 && i < 6) {
      cyl(room, 1.94, 1.96, 0.41, x, 3.34, 0.24, copper, 32).rotation.x = Math.PI / 2;
      const window = new THREE.Mesh(new THREE.CircleGeometry(1.59, 40), glass);
      window.position.set(x, 3.55, 0.51);
      room.add(window);
      for (let n = 0; n < 12; n++) {
        const a = n * Math.PI / 6;
        box(room, 0.13, 0.13, 0.09, x + 1.77 * Math.cos(a), 3.49 + 1.77 * Math.sin(a), 0.46, brass);
      }
    }
  }
  for (let i = 0; i < 3; i++) cyl(room, 0.13, 0.13, 44, 22, 5.83 + 0.39 * i - 22, 0.29, i === 1 ? brass : copper).rotation.z = Math.PI / 2;
  box(room, 7, 1.23, 0.22, 34, 4.75, 0.33, sign([{ text: 'SIGNAL BOX   •   01', size: 48 }], 7, 1.23, '#172934'));
  for (const x of [0, 44]) {
    box(room, 0.49, 1.05, 28, x, -1.03, 14, iron);
    for (let i = 0; i < 14; i++) {
      box(room, 0.38, 0.86, 0.41, x, 0, 1 + 2 * i, jade);
      box(room, 0.29, 0.08, 0.29, x, 0.86, 1 + 2 * i, i % 3 === 1 ? ice : brass);
    }
    box(room, 0.17, 0.17, 28, x, 0.65, 14, copper);
  }
  for (const z of [12.09, 15.91]) {
    box(room, 44, 0.06, 0.16, 22, 0.025, z, brass);
    for (let i = 0; i < 44; i++) box(room, 0.53, 0.04, 0.14, i + 0.5, 0.089, z, iron);
  }
  for (let i = 0; i < 18; i++) box(room, 0.41, 0.03, 3.57, 16.24 + 0.56 * i, 0.026, 14, i % 2 === 0 ? jade : slate);
  box(room, 44.2, 0.94, 0.14, 22, -0.96, 28, slate);
  room.add(hatch());
  return batchSolids(room, [slate, iron, brass, copper, jade, ivory]);
}

/** Each repair leaves its own way back across the brass footway. */
export function lockPath(name: string) {
  const g = new THREE.Group(), iron = mat('#273846'), brass = mat('#cda24a');
  const light = glow('#f7b049', 0.83), timber = mat('#946439');
  g.name = name;
  if (name === 'lock-wire' || name === 'lock-live') {
    const live = name === 'lock-live';
    // The broken run dips into the channel. Its replacement skirts the near iron post.
    const wire = live ? glow('#ffac24', 0.46) : mat('#c82d32');
    const points = live ? [[13, 1.23, 7.1], [12.21, 0.37, 7.55], [11.3, 0.12, 9.46], [13.4, 0.12, 11.85],
      [16.1, 0.22, 13.07], [20.29, 0.23, 12.91], [25.81, 0.22, 13.11], [27.1, 0.14, 12.56], [30.13, 0.12, 7.4],
      [32.86, 0.13, 6.68], [33, 0.61, 5.91]]
      : [[13, 1.23, 7.1], [13.48, 0.34, 7.27], [14.4, 0.22, 7.64], [17.4, -0.42, 8.04],
        [22.28, -0.24, 8.48], [26.61, 0.12, 8.39], [29.21, 0.14, 7.06], [32.8, 0.11, 6.5], [33, 0.61, 5.91]];
    const cord = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const cable = new THREE.Mesh(new THREE.TubeGeometry(cord, 72, 0.099, 7), wire);
    if (live) cable.name = 'live-cord';
    g.add(cable);
    for (const [i, z] of [5.71, 5.85, 5.98].entries()) {
      const r = 0.33 - 0.05 * i;
      cyl(g, r, r, 0.16, 33, 0.53, z, i === 0 ? iron : i === 1 ? glow(live ? '#3fe3b8' : '#59baff', 0.72) : brass).rotation.x = Math.PI / 2;
    }
    return g;
  }
  g.position.set(21, 0.14, 14);
  if (name === 'lock-green' || name === 'lock-blue') {
    const root = name === 'lock-green';
    const leaf = mat('#77b041'), hose = mat('#1d87d5'), cyan = glow('#b3ffff', 0.54);
    for (const side of [-1, 1]) {
      const points = Array.from({ length: 15 }, (_, n) => new THREE.Vector3(n - 7,
        root ? 0.01 + 0.1 * Math.cos(n) : 0.1, (1.6 + 0.26 * Math.sin(n * 1.6 + side)) * side));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 44, root ? 0.28 : 0.14, 7), root ? timber : hose);
      g.add(tube);
      for (let i = 1; i < 14; i += 2) {
        const p = points[i]!;
        if (root) {
          for (const dir of [-1, 1]) {
            const blade = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), leaf);
            blade.position.set(p.x + dir * 0.22, 0.26, p.z + side * 0.21);
            blade.scale.set(0.41, 0.13, 0.2);
            blade.rotation.z = dir * 0.54;
            g.add(blade);
          }
          if (i % 3 === 0) cyl(g, 0.1, 0.19, 0.34, p.x, 0.33, p.z, brass, 7);
        } else {
          cyl(g, 0.185, 0.185, 0.31, p.x, p.y - 0.155, p.z, brass).rotation.z = Math.PI / 2;
          for (let j = 1; j < 4; j++) {
            const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.111 - j * 0.018, 6, 4), cyan);
            bubble.position.set(p.x + 0.17 * Math.cos(j + p.x), j * 0.22, p.z + 0.08 * j);
            g.add(bubble);
          }
        }
      }
    }
    return batchSolids(g, [leaf, hose, timber, brass]);
  }
  if (name === 'lock-orange') {
    for (const side of [-1, 1]) {
      box(g, 12, 0.12, 0.32, 0, 0, side * 1.67, iron);
      for (let i = -5; i <= 5; i++) {
        box(g, 0.79, 0.04, 0.22, i, 0.12, side * 1.67, light);
        if (i % 2 === 0) cyl(g, 0.18, 0.18, 0.38, i, 0, side * 1.67, brass, 8).rotation.x = Math.PI / 2;
      }
    }
  } else {
    const silver = glow('#e1defb', 0.54);
    const dial = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.058, 6, 40), silver);
    dial.rotation.x = Math.PI / 2;
    g.add(dial);
    const face = new THREE.Group();
    face.rotation.y = Math.PI / 4;
    g.add(face);
    for (let i = 1; i < 12; i++) {
      const a = i * Math.PI / 6;
      box(face, 0.08, 0.046, 0.32, -Math.sin(a) * 1.28, 0, -Math.cos(a) * 1.28, silver).rotation.y = a;
    }
    const needle = new THREE.Group();
    needle.name = 'last-second';
    const tip = glow('#ff943b', 1.05);
    box(needle, 0.09, 0.06, 1.45, 0, 0.073, -0.5, tip);
    cyl(needle, 0.14, 0.14, 0.081, 0, 0.071, 0, brass);
    const other = new THREE.Group();
    box(other, 0.09, 0.05, 1.18, 0, 0.06, -0.59, silver);
    needle.add(other);
    other.name = 'other-hand';
    other.visible = false;
    face.add(needle);
    box(face, 0.16, 0.066, 0.31, 0, 0.033, -1.28, brass);
    for (const side of [-1, 1]) for (let i = 2; i <= 5; i++) box(g, 0.72, 0.04, 0.09, i * side, 0, 0, silver);
  }
  return batchSolids(g, [iron, brass]);
}

/** Resolve the choice on the brass footway. Reading the options never runs down the clock. */
export function countSeconds(at: THREE.Vector3, set: THREE.Object3D, seconds: number): Performance | undefined {
  const needle = set.getObjectByName('last-second');
  if (!needle) return;
  const other = needle.getObjectByName('other-hand')!;
  needle.getWorldPosition(at);
  let elapsed = 0;
  const setTime = (n: number) => {
    needle.rotation.y = -n * Math.PI / 30;
    other.visible = n > 60;
    if (other.visible) other.rotation.y = -needle.rotation.y;
  };
  return {
    framing: frame(5.4, 3.26),
    tick(dt, still) {
      elapsed += dt;
      setTime(still ? seconds : seconds * THREE.MathUtils.smoothstep(elapsed, 0.12, 1.88));
    },
    dispose() { setTime(seconds); },
  };
}
