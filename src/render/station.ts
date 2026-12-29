import * as THREE from 'three';
import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import { kioskNotice } from './station-print';
import { operatorCap } from './uniform';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** A cutaway through the concrete shell. Each ring of a coffer follows the
 * same arc so its rim meets its neighbours, even at the top of the vault. */
function coffers() {
  const vertices: number[] = [], colors: number[] = [], indices: number[] = [];
  const concrete = new THREE.Color('#bca585'), shade = new THREE.Color('#574a47');
  const radius = 15, panel = 2.75;
  for (let col = -2; col < 14; col++) for (let row = 0; row < 4; row++) {
    const start = vertices.length / 3;
    for (const [inset, depth, color] of [[0, 0, concrete], [0.19, 0, concrete], [0.56, 0.55, shade]] as const) {
      for (const [x, y] of [[inset, inset], [4 - inset, inset], [4 - inset, panel - inset], [inset, panel - inset]] as const) {
        const a = (row * panel + y) / radius;
        vertices.push(4 * col + x, 5.35 + Math.sin(a) * (radius + depth), radius - 1.55 - Math.cos(a) * (radius + depth));
        colors.push(color.r, color.g, color.b);
      }
    }
    for (const ring of [start, start + 4]) for (let i = 0; i < 4; i++) {
      const a = ring + i, b = ring + (i + 1) % 4;
      indices.push(a, b, b + 4, a, b + 4, a + 4);
    }
    indices.push(start + 8, start + 9, start + 10, start + 8, start + 10, start + 11);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return new THREE.Mesh(flat, mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide }));
}

export function vault(variant = 0) {
  // The backdrop anchor is tile (0, -1). Build in the platform's coordinates.
  const root = new THREE.Group(), g = new THREE.Group();
  g.position.set(-1, 0, 1); root.add(g);
  const iron = mat('#302834'), rail = mat('#8d8280'), bed = mat('#1b1923'), stone = mat('#746862');
  const red = mat('#ad2039'), cable = mat('#493839'), lamp = glow('#ffcf8d', 0.8);
  g.add(coffers());
  // Cap the cut edge, where the curved shell turns away from the camera.
  box(g, 64, 0.18, 0.76, 24, 15.28, 2.24, stone).rotation.x = -0.75;
  escalator(g, rail, iron, cable);
  box(g, 64, 7.05, 0.55, 24, -1.7, -1.83, stone);
  box(g, 64, 2.17, 0.13, 24, 2.76, -1.5, iron);
  box(g, 64, 0.18, 0.16, 24, 2.74, -1.47, red);
  box(g, 64, 0.12, 0.3, 24, 5.05, -1.35, lamp);
  box(g, 64, 0.18, 0.46, 24, 4.9, -1.34, cable);
  const station = variant === 3 ? 'FORT TOTTEN' : 'FARRAGUT NORTH';
  const name = sign([{ text: station, size: 54 }], 11.2, 1.8, '#302834', variant === 3 ? ['#07855f', '#d21f43'] : ['#d21f43']);
  name.name = station;
  for (const x of [12, 36]) {
    const lettering = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 1.8), name);
    lettering.name = 'station-name';
    lettering.position.set(x, 3.93, -1.423);
    g.add(lettering);
  }
  for (const y of [0.28, 0.53, 1.85]) box(g, 64, 0.13, 0.2, 24, y, -1.38, iron);
  for (let x = -6; x < 56; x += 4) box(g, 0.23, 2.9, 0.36, x, -0.25, -1.34, cable);
  box(g, 64, 0.14, 7.58, 24, -1.86, 2.23, bed);
  for (const z of [6.05, 29.95]) {
    box(g, 64, 1.72, 0.17, 24, -1.73, z, stone);
    box(g, 64, 0.27, 0.28, 24, -0.61, z, cable);
  }
  box(g, 64, 0.13, 5.3, 24, -1.76, 32.65, bed);
  for (let x = -7.5; x < 56; x += 1.25) box(g, 0.32, 0.15, 4.38, x, -1.63, 32.6, cable);
  for (const z of [31.4, 33.8]) {
    box(g, 64, 0.19, 0.14, 24, -1.48, z, iron);
    box(g, 64, 0.05, 0.18, 24, -1.29, z, rail);
  }
  return batchSolids(root, [iron, rail, bed, stone, red, cable]);
}

const step = 0.54, rise = 0.28, count = 13;

/** On the last tread the incline levels out into the mezzanine. */
export function stairPosition(index: number, advance: number) {
  const tread = (2 - index) * 3 + advance;
  return new THREE.Vector3(-0.5 - (tread + 0.5) * step, Math.min(count, tread + 1) * rise, index === 1 ? 19.55 : 18.55);
}

/** A broken escalator beyond the playable tiles, aligned with the exit stripe.
 * The rails climb away from Denise so they never cover her or the hand crank. */
function escalator(g: THREE.Group, steel: THREE.Material, dark: THREE.Material, casing: THREE.Material) {
  const tread = mat('#a89869');
  for (let i = 0; i < count; i++) {
    const x = -(i + 0.5) * step - 0.5;
    box(g, step, (i + 1) * rise, 3.45, x, 0, 19, steel);
    box(g, 0.09, 0.03, 3.45, x + 0.21, (i + 1) * rise, 19, tread);
  }
  const length = count * Math.hypot(step, rise), tilt = -Math.atan2(rise, step);
  for (const z of [17.18, 20.82]) {
    const x = -0.5 - step * count / 2, y = count * rise / 2;
    box(g, length, 1.75, 0.32, x, y - 0.38, z, casing).rotation.z = tilt;
    box(g, length + 0.36, 0.14, 0.4, x, y + 1.43, z, dark).rotation.z = tilt;
    box(g, 1.04, 1.37, 0.33, -0.62, 0, z, casing);
    box(g, 1.08, 0.13, 0.39, -0.6, 1.37, z, dark);
  }
  box(g, 1.03, 0.06, 3.46, -0.5, 0, 19, dark);
  // The upper landing continues into an unlit mezzanine.
  const landing = count * rise;
  box(g, 2.61, landing, 4.37, -8.82, 0, 19, casing);
  box(g, 0.15, 3.25, 4.37, -10.06, landing, 19, mat('#0a0a11'));
  for (const z of [17, 21]) box(g, 3.24, 3.22, 0.41, -8.53, landing, z, dark);
  box(g, 3.55, 0.68, 4.72, -8.47, landing + 3.16, 19, casing);
  box(g, 0.24, 0.09, 3.82, -6.95, landing + 3.05, 19, glow('#ffe1a9', 0.72));
  box(g, 0.18, 6.81, 0.46, -7.08, 0, 20.99, casing);
}

/** One draw for both platform edges. The permanent lamps are baked into the floor. */
export function platformLights(halo: THREE.Texture) {
  const lights: THREE.PlaneGeometry[] = [];
  for (const z of [6.36, 29.64]) for (let x = -7; x < 56; x += 2) {
    lights.push(new THREE.PlaneGeometry(1.62, 1.62).rotateX(-Math.PI / 2).translate(x, 0.022, z));
  }
  const light = new THREE.Mesh(mergeGeometries(lights), new THREE.MeshBasicMaterial({
    map: halo, color: '#ffcb68', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  }));
  light.name = 'platform-alert';
  light.visible = false;
  light.renderOrder = 1;
  return light;
}

export function faregate() {
  const g = new THREE.Group(), steel = mat('#9ea3a8', { metalness: 0.6, roughness: 0.35 });
  const trim = mat('#252635'), panel = mat('#56606b'), brass = mat('#e1b756');
  box(g, 0.87, 0.13, 1.97, 0, 0, 0, trim);
  box(g, 0.74, 1.17, 1.8, 0, 0.13, 0, steel);
  box(g, 0.8, 0.09, 1.88, 0, 1.15, 0, trim);
  box(g, 0.64, 0.04, 0.7, 0, 1.3, 0.46, trim);
  box(g, 0.61, 0.16, 0.03, 0, 0.95, 0.91, trim);
  box(g, 0.42, 0.03, 0.03, 0, 1.01, 0.93, brass);
  box(g, 0.035, 0.69, 1.28, 0.38, 0.26, 0, panel);
  for (let i = 0; i < 4; i++) box(g, 0.04, 0.044, 0.48, 0.4, 0.39 + 0.1 * i, -0.19, trim);
  cyl(g, 0.21, 0.21, 0.14, 0.42, 0.9, 0, trim, 10).rotation.z = Math.PI / 2;
  box(g, 0.5, 0.06, 0.53, 0, 1.339, 0.46, glow('#ff3b4f', 1.4)).name = 'gate-light';
  const cap = operatorCap(MONSTER_LOOKS.motorman!);
  cap.name = 'driver-cap'; cap.visible = false;
  cap.position.set(0, 0.765, 0.59); cap.rotation.y = 0.45;
  cap.scale.setScalar(0.82); g.add(cap);
  const arm = new THREE.Group();
  arm.name = 'gate-arm'; arm.position.set(0.48, 0.98, 0); g.add(arm);
  box(arm, 1.16, 0.28, 0.14, 0.58, -0.14, 0, mat('#c23b2e'));
  for (const x of [0.3, 0.84]) box(arm, 0.23, 0.29, 0.15, x, -0.145, 0, mat('#f6ebd4'));

  cyl(g, 0.14, 0.14, 0.22, 0, 0.68, 0.96, steel).rotation.x = Math.PI / 2;
  const crank = new THREE.Group();
  crank.name = 'fare-crank'; crank.position.set(0, 0.79, 1.07); g.add(crank);
  box(crank, 0.44, 0.1, 0.09, 0.18, -0.05, 0, trim);
  const pin = cyl(crank, 0.089, 0.089, 0.34, 0.37, -0.17, 0.15, brass);
  pin.name = 'crank-pin'; pin.rotation.x = Math.PI / 2;
  return batchSolids(g, [trim, panel, brass]);
}

export function graniteBench() {
  const g = new THREE.Group(), seat = mat('#aea79d'), lip = mat('#8f8b84'), foot = mat('#504e55');
  box(g, 3.52, 0.26, 1.12, 0, 0.52, 0, lip);
  box(g, 3.46, 0.14, 1.08, 0, 0.78, 0, seat);
  for (const x of [-1.18, 1.18]) {
    box(g, 0.58, 0.48, 0.98, x, 0, 0, foot);
    box(g, 0.68, 0.09, 1.01, x, 0.46, 0, lip);
  }
  return batchSolids(g, [seat, lip, foot]);
}

export function kiosk(variant = 0) {
  const g = new THREE.Group(), frame = mat('#4a3325'), grille = mat('#211f29'), rail = mat('#ae9f89');
  const paper = mat('#d8cfb0'), red = mat('#aa3142'), glass = mat('#3f4a51');
  box(g, 3.4, 1.2, 1.7, 0, 0, 0, frame);
  box(g, 3.6, 0.14, 1.9, 0, 1.2, 0, rail);
  box(g, 3.35, 1.55, 0.09, 0, 1.34, -0.8, glass);
  for (const x of [-1.6, 1.6]) for (const z of [-0.77, 0.77]) box(g, 0.16, 1.56, 0.16, x, 1.34, z, frame);
  box(g, 3.68, 0.26, 1.99, 0, 2.9, 0, frame);
  box(g, 3.48, 0.04, 1.79, 0, 3.16, 0, grille);
  box(g, 3.29, 0.08, 1.62, 0, 2.82, 0, glow('#ffdfa8', 0.85));
  for (let i = 0; i < 6; i++) box(g, 0.15, 0.03, 1, 0.47 + i * 0.17, 3.2, 0, frame);
  // Abandoned desk. A handset in its cradle, the red binder, two loose sheets.
  box(g, 0.52, 0.16, 0.4, -0.97, 1.34, 0.27, grille);
  box(g, 0.65, 0.13, 0.15, -0.97, 1.5, 0.19, rail);
  box(g, 0.52, 0.08, 0.69, 0.83, 1.34, 0.43, red).rotation.y = 0.15;
  for (const yaw of [-0.17, 0.31]) box(g, 0.42, 0.019, 0.54, yaw, 1.34, 0.53, paper).rotation.y = yaw;
  const name = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.45), sign([{ text: 'STATION MANAGER', size: 46 }], 3.2, 0.45, '#3a281e'));
  name.position.set(0, 2.66, 0.86); g.add(name);
  if (variant === 1) g.add(kioskNotice('bike'), kioskNotice('bell'));
  return batchSolids(g, [frame, grille, rail, paper, red, glass]);
}
