import * as THREE from 'three';
import { CAMP_DETAILS, type CampDetail } from '../world/camp';
import { travellingLute } from './companions';
import { mat } from './solids';
import { UNIT } from './ground';
import { savedSeat } from './tollgate';
import { swatch } from './wardrobe';

const brass = '#e7ae51', cream = '#ffe7b9', red = '#a12f38', dark = '#382029', hide = '#87402a';

// The rift sun casts away from the hearth. Keep a soft contact patch under
// the props even with shadows disabled, including the gap under the lute neck.
function shade(g: THREE.Group, x: number, y: number, z: number, width: number, depth: number) {
  const geometry = new THREE.RingGeometry(0, 1, 18, 3);
  const vertices = geometry.getAttribute('position');
  const rgba = new Float32Array(vertices.count * 4);
  for (let i = 0; i < vertices.count; i++) {
    const radius = Math.hypot(vertices.getX(i), vertices.getY(i));
    rgba.set([0.021, 0.005, 0.014, 0.63 * (1 - radius * radius)], 4 * i);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  const patch = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(x, y, z);
  patch.scale.set(width, depth, 1);
  patch.renderOrder = 1;
  g.add(patch);
  return patch;
}

export function captainShield(fallen: boolean) {
  const piece = savedSeat();
  piece.visible = true;
  piece.name = 'captains-shield';
  const { panel, round, cord, finish } = swatch('arm-straps');
  round(hide, 0.712, 0.71, 0.05, 0, 0, -0.077).rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const x = side * 0.24;
    cord(dark, 0.077, [[x, -0.38, -0.11], [x, -0.25, -0.25], [x, 0.23, -0.26], [x, 0.38, -0.11]]);
    for (const y of [-0.4, 0.4]) {
      panel(dark, 0.16, 0.195, 0.046, x, y, -0.117);
      round(brass, 0.044, 0.044, 0.047, x, y, -0.148).rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 5; i++) panel(brass, 0.038, 0.032, 0.016, x, -0.123 + i * 0.065, -0.337);
  }
  piece.add(finish());
  piece.rotation.set(fallen ? 1.86 : -0.22, fallen ? 0 : 1.38, fallen ? 0.31 : 0, 'YXZ');
  piece.position.set(0, fallen ? 0.296 : 0.77, 0);
  return piece;
}

function cloth() {
  const { panel, finish } = swatch('folded-napkin');
  panel(red, 1.69, 0.032, 1.04, 0, 0.02, 0);
  for (const sign of [-1, 1]) {
    for (const x of [0.73, 0.776]) panel(cream, 0.022, 0.008, 1.04, sign * x, 0.038, 0);
    for (let i = -6; i <= 6; i++) panel(cream, 0.09, 0.021, 0.041, sign * 0.86, 0.019, 0.076 * i);
  }
  return finish();
}

export function campCup(friend: boolean, filled: boolean) {
  const { round, cord, finish } = swatch(friend ? 'friends-cup' : 'smiths-cup');
  const glaze = friend ? '#316569' : cream;
  const band = friend ? cream : '#316569';
  // The washed cup is really hollow. The line inside is Brannoch’s pouring measure.
  const profile = [[0, 0], [0.195, 0], [0.242, 0.415], [0.241, 0.443], [0.215, 0.443], [0.166, 0.046], [0, 0.046]];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 12), mat(glaze));
  body.castShadow = body.receiveShadow = true;
  const trim = mat(band);
  for (const [y, radius, h] of [[0.326, 0.235, 0.044], [0.065, 0.206, 0.026]] as const) {
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.003, radius - 0.002, h, 12, 1, true), trim);
    stripe.position.y = y;
    body.add(stripe);
  }
  if (filled) round(dark, 0.205, 0.204, 0.014, 0, 0.35, 0);
  for (const [height, radius, thickness, paint] of [[0.433, 0.23, 0.018, mat(brass)], [0.357, 0.205, 0.007, trim]] as const) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 6, 12), paint);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = height;
    body.add(rim);
  }
  cord(glaze, 0.043, [[0.217, 0.34, 0], [0.379, 0.31, 0], [0.379, 0.173, 0], [0.187, 0.103, 0]]);
  const mug = finish();
  mug.add(body);
  return mug;
}

function cups(pair: boolean) {
  const g = cloth();
  for (const i of pair ? [-1, 1] : [0]) {
    const mug = campCup(i < 0, pair);
    shade(g, i * 0.344, 0.051, -i * 0.055, 0.306, 0.284);
    mug.position.set(i * 0.344, 0.045, -i * 0.055);
    mug.rotation.y = i < 0 ? 3.59 : -0.29;
    g.add(mug);
  }
  return g;
}

function papers(item: 'verse-nine' | 'method-page' | 'crossed-name', hero: string) {
  const { panel, finish } = swatch('papers');
  const verse = item === 'verse-nine', coffee = item === 'method-page';
  const layers = verse ? 1 : 5;
  for (let i = 0; i < layers; i++) {
    panel(i % 2 ? '#b98b56' : '#f1d9a9', 1.45, 0.02, 1.24, 0, i * 0.022 + 0.01, 0).rotation.y = (i - layers + 1) * (i % 2 ? 0.05 : -0.025);
  }
  const g = finish(), canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 438;
  const ink = canvas.getContext('2d')!;
  ink.fillStyle = '#fff1c8'; ink.fillRect(0, 0, 512, 438);
  ink.fillStyle = '#301e31';
  ink.font = 'italic bold 98px Georgia, serif';
  ink.fillText(verse ? 'Verse nine' : coffee ? 'Method' : hero, 27, 113, 457);
  if (verse) {
    ink.font = 'italic 130px Georgia, serif';
    ink.fillText('no.', 212, 315);
  } else {
    ink.fillStyle = '#524058';
    ink.font = 'italic 35px Georgia, serif';
    for (const [i, row] of ['8 : 46  →  8 : 47', 'Δt = 1 min', '41,000 ÷ n', 'n = ?', 't₁  +  t₂  +  …'].entries()) ink.fillText(row, 43, 182 + 53 * i);
    ink.lineWidth = 4;
    ink.strokeStyle = '#71596d';
    for (const x of [342, 367]) {
      ink.beginPath(); ink.moveTo(x, 394); ink.bezierCurveTo(x, 300, x + 77, 269, x + 77, 152); ink.stroke();
    }
    ink.fillStyle = '#9c3031';
    for (const [x, y] of [[432, 152], [393, 269], [355, 394]] as const) {
      ink.beginPath(); ink.arc(x, y, 12, 0, 7); ink.fill();
    }
    if (coffee) {
      ink.strokeStyle = '#833417a8'; ink.lineWidth = 12;
      ink.beginPath(); ink.arc(343, 267, 107, 0.36, 6.45); ink.stroke();
      ink.lineWidth = 5;
      ink.beginPath(); ink.arc(347, 265, 113, 0.19, 4.2); ink.stroke();
      ink.fillStyle = '#86351bc0';
      for (const [x, y, r] of [[420, 368, 14], [442, 389, 6], [444, 363, 5]] as const) {
        ink.beginPath(); ink.arc(x, y, r, 0, 7); ink.fill();
      }
    } else {
      ink.strokeStyle = '#861627'; ink.lineWidth = 14;
      ink.beginPath(); ink.moveTo(21, 106); ink.lineTo(485, 51); ink.lineTo(44, 81); ink.stroke();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const page = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.24), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  page.rotation.x = -Math.PI / 2;
  page.position.y = layers * 0.022 + 0.002;
  g.add(page);
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.241), new THREE.MeshStandardMaterial({ color: '#847482', flatShading: true }));
  stone.position.set(-0.515, page.position.y + 0.1, 0.343);
  stone.scale.set(1.17, 0.53, 0.94);
  stone.castShadow = true;
  g.add(stone);
  shade(g, -0.515, page.position.y + 0.007, 0.343, 0.36, 0.263);
  return g;
}

function returnedThings() {
  const g = cloth();
  const { panel, round, cord, finish } = swatch('keepsakes');
  // One bone button, a key, a very small knife, two rings and a fistful of copper.
  round(cream, 0.129, 0.129, 0.033, -0.529, 0.067, 0.28);
  for (const x of [-0.57, -0.493]) round(dark, 0.016, 0.016, 0.013, x, 0.084, 0.28);
  for (const [x, z] of [[-0.51, -0.27], [0.25, 0.23], [0.43, 0.279]] as const) {
    cord(brass, 0.025, Array.from({ length: 13 }, (_, i) => [x + 0.108 * Math.cos(i * Math.PI / 6), 0.078, z + 0.108 * Math.sin(i * Math.PI / 6)]));
  }
  panel(brass, 0.49, 0.05, 0.059, -0.17, 0.073, -0.27);
  for (const x of [-0.05, 0.05]) panel(brass, 0.055, 0.05, 0.12, x, 0.073, -0.196);
  panel('#b6c5d4', 0.27, 0.035, 0.109, -0.024, 0.077, 0.014);
  panel(hide, 0.267, 0.064, 0.1, -0.29, 0.077, 0.014);
  panel(brass, 0.048, 0.068, 0.17, -0.16, 0.08, 0.014);
  for (const [x, z, count] of [[-0.302, 0.31, 1], [-0.096, 0.33, 1], [0.293, -0.257, 3], [0.505, -0.221, 2], [0.382, -0.042, 1]] as const) {
    for (let i = 0; i < count; i++) round(i % 2 ? '#c15734' : brass, 0.094, 0.094, 0.041, x, 0.06 + i * 0.042, z);
  }
  g.add(finish());
  return g;
}

function trail() {
  const { panel, round, finish } = swatch('bootprints');
  for (let i = -3; i <= 8; i++) {
    const x = 0.176 * (i % 2 ? 1 : -1) + 0.085 * Math.sin(i * 1.12), z = i * 0.99;
    for (let j = 0; j < 4; j++) {
      const r = 0.018 + 0.016 * Math.cos(j * 4 + i);
      round('#643b31', r, r, 0.008, x + 0.209 * Math.sin(i + j), 0.004, z + 0.36 * Math.cos(i * j));
    }
    round('#46232a', 0.157, 0.157, 0.012, x, 0.004, z + 0.12).scale.z = 1.33;
    panel('#46232a', 0.244, 0.012, 0.133, x, 0.006, z - 0.19);
    for (const side of [-1, 1]) panel('#965a3e', 0.244, 0.012, 0.028, x, 0.015, z + 0.1 + side * 0.06);
  }
  return finish();
}

type Keepsake = Exclude<CampDetail, 'burnt-stew'>;

function keepsake(item: Keepsake, hero: string) {
  switch (item) {
    case 'fallen-shield': case 'saved-place': return captainShield(item === 'fallen-shield');
    case 'two-cups': case 'washed-cup': return cups(item === 'two-cups');
    case 'method-page': case 'crossed-name': case 'verse-nine': return papers(item, hero);
    case 'grukka-trail': return trail();
    case 'returned-things': return returnedThings();
    case 'silent-lute': {
      const lute = travellingLute();
      lute.rotation.set(Math.PI / 2, -0.63, 0, 'YXZ');
      lute.position.set(0.27, 0.132, -0.36);
      return lute;
    }
  }
}

export function leftBehind(item: Keepsake, hero: string) {
  const { x, y } = CAMP_DETAILS[item];
  const g = new THREE.Group();
  g.name = item;
  g.position.set(x * UNIT, 0.02, y * UNIT);
  g.rotation.y = item === 'grukka-trail' ? -0.34 : item === 'saved-place' ? 0 : 0.68;
  g.add(keepsake(item, hero));
  if (item === 'fallen-shield') shade(g, -0.06, 0, 0.076, 0.98, 0.894);
  if (item === 'saved-place') shade(g, 0, 0, 0, 0.41, 0.8);
  if (item === 'silent-lute') {
    shade(g, 0.27, 0, -0.36, 0.51, 0.48);
    shade(g, -0.19, 0, 0.27, 0.21, 0.63).rotation.z = -0.63;
  }
  return g;
}
