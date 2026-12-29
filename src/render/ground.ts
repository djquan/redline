import { tideTiles } from './tidecourt';
import { ballField } from './ball-field';
import { concourseFloor } from './first-station';
import { highWater } from './low-fell';
import { playground } from './recess';
import * as THREE from 'three';
import { forestFloor } from './woodland';
import { SeededRng } from '../rules/core';
import type { Scene } from '../world/scenes';
import { footprintOf } from '../world/props';

export const UNIT = 2;
const PX = 56;
const MARGIN = 6;

type Ctx = CanvasRenderingContext2D;
type Painter = (g: Ctx, x: number, y: number, ch: string, r: SeededRng) => void;

const shade = (hex: string, by: number) => { const c = new THREE.Color(hex); const l = { h: 0, s: 0, l: 0 }; c.getHSL(l); return `#${c.setHSL(l.h, l.s, Math.min(1, Math.max(0, l.l + by))).getHexString()}`; };
const jitter = (hex: string, r: SeededRng, amount = 0.03) => shade(hex, (r.next() - 0.5) * 2 * amount);
const tile = (g: Ctx, x: number, y: number, w: number, h: number, color: string, gap: string) => { g.fillStyle = gap; g.fillRect(x, y, w, h); g.fillStyle = color; g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3); };

function speckle(g: Ctx, x: number, y: number, colors: string[], n: number, size: number, r: SeededRng) {
  for (let i = 0; i < n; i++) { g.fillStyle = colors[Math.floor(r.next() * colors.length)]!; g.globalAlpha = 0.25 + r.next() * 0.45; const s = size * (0.4 + r.next()); g.beginPath(); g.ellipse(x + r.next() * PX, y + r.next() * PX, s, s * 0.6, r.next() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
function hexes(g: Ctx, x: number, y: number, color: string, gap: string, r: SeededRng) {
  g.fillStyle = gap; g.fillRect(x, y, PX, PX);
  const w = PX / 2, h = PX / 2;
  for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) {
    const cx = x + i * w + (j % 2 ? w / 2 : 0) + w / 2, cy = y + j * h + h / 2;
    g.fillStyle = jitter(color, r, 0.022);
    g.beginPath();
    for (let k = 0; k < 6; k++) g.lineTo(cx + Math.sin((k * Math.PI) / 3) * w * 0.545, cy + Math.cos((k * Math.PI) / 3) * h * 0.63);
    g.fill();
  }
}
const grass = (base: string, tips: string[]): Painter => (g, x, y, _, r) => { g.fillStyle = base; g.fillRect(x, y, PX + 1, PX + 1); speckle(g, x, y, tips, 16, 6, r); };
function flags(g: Ctx, x: number, y: number, color: string, gap: string, r: SeededRng) {
  const half = PX / 2;
  if (r.next() < 0.45) tile(g, x, y, PX, PX, jitter(color, r), gap);
  else for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) tile(g, x + i * half, y + j * half, half, half, jitter(color, r), gap);
  if (r.next() < 0.12) { g.strokeStyle = gap; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + r.next() * PX, y); g.lineTo(x + r.next() * PX, y + half); g.lineTo(x + r.next() * PX, y + PX); g.stroke(); }
}
function bricks(g: Ctx, x: number, y: number, color: string, gap: string, r: SeededRng) {
  const w = PX / 4, h = PX / 8;
  for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const bx = Math.max(x, x + i * w + (j % 2 ? w / 2 : 0)); tile(g, bx, y + j * h, Math.min(w, x + PX - bx), h, jitter(color, r, 0.05), gap); }
}
function cobbles(g: Ctx, x: number, y: number, color: string, gap: string, r: SeededRng) {
  g.fillStyle = gap; g.fillRect(x, y, PX, PX);
  const n = 5, s = PX / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = jitter(color, r, 0.05); g.beginPath(); g.roundRect(x + i * s + 1, y + j * s + 1, s - 2, s - 2, 4); g.fill(); }
}
const asphalt = (color: string): Painter => (g, x, y, _, r) => { g.fillStyle = color; g.fillRect(x, y, PX + 1, PX + 1); speckle(g, x, y, [shade(color, 0.04), shade(color, -0.04)], 18, 3, r); };

const planks: Painter = (g, x, y, _, r) => {
  const h = PX / 4;
  g.fillStyle = '#321e19';
  g.fillRect(x, y, PX, PX);
  for (let i = 0; i < 4; i++) {
    const top = y + i * h;
    g.fillStyle = jitter('#71492f', r, 0.029);
    g.fillRect(x, top + 1, PX, h - 1.5);
    g.fillStyle = '#ffcd8536';
    g.fillRect(x, top + 1, PX, 1);
    for (let j = 0; j < 4; j++) {
      g.fillStyle = j % 2 ? '#3e211923' : '#ffca821a';
      g.fillRect(x + r.next() * 27, top + 2 + r.next() * 10, 5 + r.next() * 24, 1);
    }
    if (r.next() < 0.33) {
      const end = x + Math.floor(7 + r.next() * (PX - 14));
      g.fillStyle = '#341e18';
      g.fillRect(end, top, 1.5, h);
      for (const dx of [-4, 4]) {
        g.fillRect(end + dx, top + 6, 2, 2);
        g.fillStyle = '#936948';
        g.fillRect(end + dx, top + 8, 2, 1);
        g.fillStyle = '#341e18';
      }
    }
  }
};

const PAINT: Record<Scene['ground'], Painter> = {
  planks,
  forest: grass('#56683a', ['#67794a', '#475730', '#86783f', '#94582f']),
  flagstone: (g, x, y, ch, r) => (ch === '=' ? flags(g, x, y, '#5a5f68', '#23262c', r) : flags(g, x, y, '#454a54', '#1b1e24', r)),
  yard: (g, x, y, ch, r) => {
    if (ch === '=') {
      g.fillStyle = '#413d40'; g.fillRect(x, y, PX, PX);
      speckle(g, x, y, ['#838086', '#141313'], 80, 4, r);
      for (let n = 0; n < 3; n++) tile(g, x + n * PX / 3, y + 2, 12, PX - 4, jitter('#664739', r), '#302925');
      for (const off of [9, PX - 13]) {
        g.fillStyle = '#1a1d23'; g.fillRect(x, y + off, PX, 7);
        g.fillStyle = '#a3a4a7'; g.fillRect(x, y + off, PX, 3);
      }
      return;
    }
    tile(g, x, y, PX, PX, jitter('#6a6765', r), '#444446');
    if (ch === '-') {
      g.fillStyle = '#c59141'; g.fillRect(x, y + 21, PX, 12);
      g.fillStyle = '#242323';
      for (let i = 0; i < 2; i++) {
        const a = x + i * PX / 2, b = y + 21;
        g.beginPath(); g.moveTo(a, b); g.lineTo(a + 12, b); g.lineTo(a + 24, b + 12); g.lineTo(a + 12, b + 12); g.fill();
      }
    }
    speckle(g, x, y, ['#b7ac99', '#393532'], 32, 1.5, r);
  },
  office: (g, x, y, ch, r) => {
    const alt = (x + y) % (PX * 2) === 0;
    const floor = ch === '=' ? (alt ? '#394645' : '#3d504f') : (alt ? '#75877d' : '#68796f');
    tile(g, x, y, PX, PX, jitter(floor, r), '#39443f');
    speckle(g, x, y, ['#bec4a6', '#262c2a'], 45, 1.6, r);
    if (ch === '-') {
      g.fillStyle = '#dfae4b'; g.fillRect(x, y + PX - 6, PX, 5);
      g.fillStyle = '#362f29'; g.fillRect(x, y + PX - 9, PX, 3);
    }
  },
  glass: (g, x, y, ch, r) => {
    const floor = ch === '=' ? '#2a354f' : ch === '-' ? '#956a48' : (x + y) % (PX * 2) ? '#596485' : '#555c7c';
    tile(g, x, y, PX, PX, jitter(floor, r, 0.035), '#252839');
    g.save();
    g.translate(x + PX / 2, y + PX / 2);
    g.rotate(Math.PI / 4);
    if (ch !== '.') {
      g.fillStyle = ch === '-' ? '#fdd599' : '#8cadcf';
      g.fillRect(-6, -6, 12, 12);
      g.fillStyle = '#2c3045';
      g.fillRect(-3, -3, 6, 6);
    }
    g.restore();
  },
  carpet: (g, x, y, ch, r) => {
    if (ch === '-') {
      for (let i = 0; i < 4; i++) tile(g, x, y + i * PX / 4, PX, PX / 4, jitter('#956246', r, 0.06), '#603c30');
      return;
    }
    tile(g, x, y, PX, PX, jitter('#3e676a', r), '#344f55');
    speckle(g, x, y, ['#5e7b7d', '#264344'], 120, 1.5, r);
    g.fillStyle = '#8f9d8b';
    g.save(); g.translate(x + PX / 2, y + PX / 2); g.rotate(Math.PI / 4);
    g.fillRect(-2, -2, 4, 4); g.restore();
  },
  metro: (g, x, y, ch, r) => {
    if (ch !== '-') return hexes(g, x, y, '#8d5a45', '#4c2f27', r);
    g.fillStyle = '#9a968e'; g.fillRect(x, y, PX, PX); speckle(g, x, y, ['#b3afa6', '#7f7b74'], 22, 2, r);
    g.fillStyle = '#6f6b64'; g.fillRect(x, y, 1.5, PX);
  },
  mall: (g, x, y, ch, r) => {
    if (ch === '=') { grass('#a8946f', ['#b9a680', '#94805d', '#c4b28d'])(g, x, y, ch, r); return; }
    if (ch === '-') { tile(g, x, y, PX, PX, jitter('#b9b6ac', r, 0.02), '#85837b'); return; }
    grass('#4f7038', ['#5f8344', '#42602f', '#6f8f4b'])(g, x, y, ch, r);
  },
  street: (g, x, y, ch, r) => {
    if (ch === '=') { cobbles(g, x, y, '#4d4e55', '#2c2d33', r); return; }
    if (ch === '-') { tile(g, x, y, PX, PX, jitter('#8d8b86', r, 0.02), '#5d5b57'); return; }
    bricks(g, x, y, '#8a4a3a', '#4b2a23', r);
  },
  rift: (g, x, y, ch, r) => (ch === '=' ? asphalt('#33353d')(g, x, y, ch, r) : flags(g, x, y, '#4a4a5c', '#1c1a28', r)),
};

const TERRAIN_PAINT: Record<string, Painter> = {
  ',': (g, x, y, _, r) => speckle(g, x, y, ['#8b877d', '#5f5c55', '#a39f94'], 26, 7, r),
  '"': (g, x, y, _, r) => speckle(g, x, y, ['#6f8a3a', '#2f3d1f', '#8a9a45', '#4c6a2c'], 40, 8, r),
};

function trodden(g: Ctx, x: number, y: number, r: SeededRng) {
  const cx = x + PX / 2, cy = y + PX / 2, radius = PX * 1.05;
  const grad = g.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, '#82694aee'); grad.addColorStop(0.55, '#82694aa0'); grad.addColorStop(1, '#82694a00');
  g.fillStyle = grad; g.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  speckle(g, x, y, ['#94805e', '#6b563c'], 9, 4, r);
}

/** Baked into the floor so even the low graphics setting grounds the furniture. */
function contactShadows(s: Scene, g: Ctx) {
  for (const prop of s.props) {
    if (prop.prop === 'rug' || prop.prop === 'train' || prop.prop === 'pit') continue;
    const [w, h] = footprintOf(prop);
    const scale = prop.prop === 'bones' ? 0.32 : prop.prop === 'streetlight' ? 0.42 : prop.prop === 'trash' || prop.prop === 'litter' ? 0.36 : prop.prop === 'cardboard-box' ? 0.68 : 1;
    g.save();
    g.translate((prop.x + w / 2) * PX, (prop.y + h / 2) * PX);
    g.scale((w + 0.6) * PX * scale / 2, (h + 0.6) * PX * scale / 2);
    const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, '#170e13c0');
    shade.addColorStop(0.54, '#1c101580');
    shade.addColorStop(1, '#28121a00');
    g.fillStyle = shade;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
}

function royalRunner(g: Ctx) {
  g.save();
  g.scale(PX, PX);
  g.translate(10.5, 0);
  const velvet = g.createLinearGradient(-1.21, 0, 1.21, 0);
  velvet.addColorStop(0, '#54132d'); velvet.addColorStop(0.4, '#94213b'); velvet.addColorStop(1, '#6a0c27');
  g.fillStyle = velvet;
  g.fillRect(-1.21, 0, 2.42, 14.91);
  const r = new SeededRng(822);
  for (let i = 0; i < 850; i++) {
    g.fillStyle = i % 2 ? '#eb854113' : '#43091c19';
    g.fillRect(-1.18 + r.next() * 2.25, r.next() * 14.91, 0.03 + r.next() * 0.1, 0.024);
  }
  for (const side of [-1, 1]) {
    g.fillStyle = '#e1ae58';
    g.fillRect(side * 1.16 - 0.04, 0, 0.08, 14.91);
    g.fillRect(side * 0.88 - 0.015, 0, 0.03, 14.91);
    for (let j = 0; j < 44; j++) {
      g.save();
      g.translate(side * 1, 0.24 + j * 0.335);
      g.rotate(Math.PI / 4);
      g.fillRect(-0.056, -0.056, 0.112, 0.112);
      g.restore();
    }
  }
  for (let j = 1; j <= 7; j++) {
    g.save();
    g.translate(0, 2 * j);
    g.strokeStyle = '#d9754d86'; g.lineWidth = 0.036;
    g.rotate(Math.PI / 4);
    g.strokeRect(-0.33, -0.33, 0.66, 0.66);
    g.strokeRect(-0.18, -0.18, 0.36, 0.36);
    g.restore();
  }
  for (let x = -1.2; x < 1.21; x += 0.053) g.fillRect(x, 14.89, 0.036, 0.11 + r.next() * 0.041);
  g.restore();
}

function academyFloor(g: Ctx) {
  g.save();
  g.scale(PX, PX);
  g.transform(1, 0, -0.36, 1, 0, 0);
  const glass = g.createLinearGradient(0, 0, 0, 5.7);
  glass.addColorStop(0, '#93c7ff13'); glass.addColorStop(0.3, '#8eb7f85a'); glass.addColorStop(1, '#a4b9fe00');
  g.fillStyle = glass;
  for (const x of [5.6, 6.885, 14.115, 15.4]) {
    for (let i = -2; i < 2; i++) for (let j = 0; j < 4; j++) {
      g.fillRect(x + i * 0.284, 0.26 + j * 1.36, 0.25, 1.25);
    }
  }
  g.restore();
  g.save();
  g.scale(PX, PX);
  g.translate(10.5, 2.74);
  g.strokeStyle = '#bb835d88'; g.lineWidth = 0.036;
  for (const r of [2, 2.12]) {
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = '#c4936f75';
  for (let i = 0; i < 24; i++) {
    g.rotate(Math.PI / 12);
    g.fillRect(-0.021, 1.8, 0.042, 0.19);
    if (i % 3 === 0) {
      g.beginPath(); g.moveTo(-0.09, 1.36); g.lineTo(0, 1.75); g.lineTo(0.09, 1.36); g.lineTo(0, 0.38); g.fill();
    }
  }
  g.restore();
}

function innFloor(g: Ctx) {
  // Grukka is watching for a trail. The mud stops at the mat.
  g.save();
  g.translate(17 * PX, 1.05 * PX);
  g.rotate(-0.055);
  g.fillStyle = '#25162499';
  g.fillRect(-54, -30, 110, 66);
  g.fillStyle = '#235e62';
  g.fillRect(-52, -32, 104, 64);
  g.strokeStyle = '#d5944a';
  g.lineWidth = 2;
  g.strokeRect(-47, -28, 94, 56);
  for (const side of [-1, 1]) {
    g.fillStyle = '#c89960';
    for (let y = -30; y < 31; y += 4) g.fillRect(side * 52, y, side * 6, 2);
    for (let y = -20; y <= 20; y += 10) {
      g.fillStyle = y % 20 ? '#b86234' : '#f1c071';
      g.fillRect(side * 40 - 2, y - 2, 4, 4);
    }
  }
  for (let i = -26; i < 28; i += 3) {
    g.fillStyle = '#f9dfa421';
    g.fillRect(-46, i, 92, 1);
  }
  for (const side of [-1, 1]) {
    g.save();
    g.translate(side * 12, side * 4);
    g.rotate(side * -0.22);
    g.fillStyle = '#482714ac';
    g.beginPath(); g.ellipse(0, 6, 7, 10, 0, 0, 7); g.fill();
    g.fillRect(-5, -14, 10, 8);
    for (let y = -16; y <= 15; y += 3) {
      g.fillStyle = '#30574d88';
      g.fillRect(-9, y, 13 + y % 4, 1);
      g.fillStyle = '#4d291ad0';
      g.fillRect(8 + y % 5, y, 2, 1.5);
    }
    g.restore();
  }
  g.restore();
}

/** A strip of platform stranded in the leaves, with ragged paint and raised dots. */
const sidingEdge: Painter = (g, x, y, ch, r) => {
  PAINT.metro(g, x, y, ch, r);
  g.fillStyle = '#50483f'; g.fillRect(x, y + 26, PX, 27);
  g.fillStyle = jitter('#efad33', r); g.fillRect(x + 1, y + 27, PX - 2, 24);
  for (let i = 0; i < 7; i++) {
    for (const row of [32, 39, 46]) {
      const dx = x + 4 + i * 8;
      g.fillStyle = '#956128'; g.beginPath(); g.arc(dx, y + row + 1, 2.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd875'; g.beginPath(); g.arc(dx, y + row, 2, 0, Math.PI * 2); g.fill();
    }
  }
  speckle(g, x, y, ['#817e70', '#634834'], 16, 3, r);
  for (let i = 0; i < 18; i++) {
    g.fillStyle = i % 3 ? '#4d5633' : '#9e5832';
    g.beginPath(); g.ellipse(x + r.next() * PX, y + r.next() * 13, 2 + r.next() * 4, 2.4, r.next() * 3, 0, 7); g.fill();
  }
};

/** A scorched circle and two headlight beams. Keep the edges soft under the move grid. */
function clearing(g: Ctx) {
  g.save();
  g.translate(9.5 * PX, 7.5 * PX);
  const r = new SeededRng(312);
  const scorch = g.createRadialGradient(0, 0, 0, 0, 0, 74);
  scorch.addColorStop(0, '#231726'); scorch.addColorStop(0.46, '#37232dde'); scorch.addColorStop(1, '#633a2100');
  g.fillStyle = scorch; g.fillRect(-74, -74, 148, 148);
  for (let i = 0; i < 142; i++) {
    const angle = r.next() * Math.PI * 2, dist = 22 + r.next() * 38;
    g.fillStyle = i % 8 ? '#26172180' : '#efe8c158';
    g.beginPath(); g.ellipse(Math.cos(angle) * dist, Math.sin(angle) * dist, r.next() * 4, 1.8, angle * 2, 0, 7); g.fill();
  }
  g.restore();
  for (const side of [-1, 1]) {
    g.save();
    g.translate((18.5 + 0.34 * side) * PX, 7.12 * PX);
    g.rotate(-0.09 * side);
    const beam = g.createLinearGradient(0, 0, 0, 3.2 * PX);
    beam.addColorStop(0, '#fff2a89f'); beam.addColorStop(0.5, '#ffdc7644'); beam.addColorStop(1, '#fad86000');
    g.fillStyle = beam;
    g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.lineTo(51, 3.2 * PX); g.lineTo(-51, 3.2 * PX); g.fill();
    g.restore();
  }
}

/** On the last night the station has grown in from the edge, one hexagon at a time. */
export function encroachingPlatform(s: Scene) {
  const width = s.map[0]!.length, height = 8;
  const canvas = document.createElement('canvas');
  canvas.width = width * PX / 2; canvas.height = height * PX / 2;
  const g = canvas.getContext('2d')!, r = new SeededRng(847);
  g.scale(0.5, 0.5); g.translate(0, -6 * PX);
  for (let x = 0; x < width; x++) {
    const edge = Math.round(10 + 2 * Math.sin(x * 0.4) + 1.5 * r.next());
    for (let y = edge; y < 14; y++) {
      hexes(g, x * PX, y * PX, '#805248', '#423239', r);
    }
  }
  g.globalCompositeOperation = 'source-atop';
  clearing(g);
  contactShadows(s, g);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const paving = new THREE.Mesh(new THREE.PlaneGeometry(width * UNIT, height * UNIT), new THREE.MeshStandardMaterial({ map, alphaTest: 0.5 }));
  paving.rotation.x = -Math.PI / 2;
  paving.position.set(width * UNIT / 2, 0.009, 10 * UNIT);
  paving.receiveShadow = true;
  paving.name = 'siding-platform';
  return paving;
}

/** A brass funeral walk. From a distance the studs make a line of station stops. */
function funeralWalk(g: Ctx) {
  g.save();
  g.translate(11 * PX, 0);
  g.globalAlpha = 0.78;
  for (const side of [-1, 1]) {
    for (const x of [16, 22]) {
      g.fillStyle = '#211c27'; g.fillRect(side * x - 2, 0, 4, 13 * PX);
      g.fillStyle = '#b7945f'; g.fillRect(side * x - 1, 0, 2, 13 * PX);
    }
    for (let i = 0; i < 26; i++) {
      g.fillStyle = i % 3 ? '#998467' : '#584341';
      g.fillRect(side * 19 - 2, (i + 0.5) * PX / 2, 4, 3);
    }
  }
  g.fillStyle = '#291d25'; g.fillRect(-6, 0, 12, 13 * PX);
  g.fillStyle = '#9b3743'; g.fillRect(-4, 0, 8, 13 * PX);
  for (let i = 1; i <= 13; i += 2) {
    for (const [radius, color] of [[14, '#302832'], [12, '#c5a269'], [9, '#443341'], [5, '#cfb791']] as const) {
      g.fillStyle = color;
      g.beginPath(); g.arc(0, i * PX, radius, 0, Math.PI * 2); g.fill();
    }
  }
  // Interrupt the metal along the joints between slabs.
  g.fillStyle = '#1c1c28aa';
  for (let i = 1; i < 13; i++) {
    if (i % 2) continue;
    g.fillRect(-24, i * PX - 1, 48, 2);
  }
  g.restore();
}

function lawn(g: Ctx, w: number) {
  g.save(); g.scale(PX, PX);
  const rng = new SeededRng(182);
  for (let x = -MARGIN; x < w + MARGIN; x += 3) {
    g.fillStyle = '#deffa30d'; g.fillRect(x, -MARGIN, 1.5, 9); g.fillRect(x, 10, 1.5, 14);
  }
  // At the base, worn radial paving under the flags.
  g.translate(9.5, 1.5);
  g.fillStyle = '#988d7b'; g.strokeStyle = '#776958'; g.lineWidth = 0.026;
  g.beginPath(); g.arc(0, 0, 2.18, 0, 7); g.fill(); g.stroke();
  for (let n = 0; n < 24; n++) {
    g.rotate(Math.PI / 12);
    g.beginPath(); g.moveTo(0.9, 0); g.lineTo(2.18, 0); g.stroke();
  }
  for (const r of [1.5, 1.64, 2.06]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  g.translate(-9.5, -1.5);
  // Fallen leaves collect against the curbs, well away from the ferry puzzle.
  for (let i = 0; i < 374; i++) {
    const x = rng.next() * w, y = (i % 2 ? 3 : 10) + (rng.next() - 0.5) * (rng.next() * 2.4);
    g.fillStyle = ['#c47a32a0', '#f3c3618c', '#843f25ae', '#b64b2eae'][i % 4]!;
    g.beginPath(); g.ellipse(x, y, 0.05 + rng.next() * 0.048, 0.042, rng.next() * Math.PI, 0, 7); g.fill();
  }
  for (const y of [4.92, 8.04]) {
    g.fillStyle = '#504752'; g.fillRect(-MARGIN, y, w + MARGIN * 2, 0.044);
  }
  g.restore();
}

function platformFloor(g: Ctx, w: number) {
  g.save();
  g.scale(PX, PX);
  for (const side of [1, -1]) {
    g.save();
    g.translate(0, side === 1 ? 3 : 15); g.scale(1, side);
    // The lamps sit in bronze sockets along the continuous concrete coping.
    g.fillStyle = '#a29e94'; g.fillRect(-MARGIN, 0, w + MARGIN * 2, 0.8);
    g.fillStyle = '#5d4e47'; g.fillRect(-MARGIN, 0.8, w + MARGIN * 2, 0.24);
    g.fillStyle = '#d29f4a'; g.fillRect(-MARGIN, 0.83, w + MARGIN * 2, 0.14);
    for (let x = -MARGIN; x < w + MARGIN; x++) {
      g.fillStyle = '#3d3232aa'; g.fillRect(x, 0, 0.019, 1.04);
      g.fillStyle = '#7f776d';
      for (let i = 0; i < 6; i++) for (const y of [0.46, 0.63]) {
        g.beginPath(); g.arc(x + (i + 0.5) / 6, y, 0.042, 0, Math.PI * 2); g.fill();
      }
      for (const [size, color] of [[0.14, '#695241'], [0.093, '#fff0c4'], [0.27, '#ffe9c236']] as const) {
        g.fillStyle = color; g.beginPath(); g.arc(x + 0.5, 0.18, size, 0, 7); g.fill();
      }
    }
    g.restore();
  }
  // Inlaid wayfinding at the crank. Keep the passage clear of physical props.
  g.fillStyle = '#452c33a8'; g.fillRect(-0.5, 9, 5.45, 1.01);
  g.fillStyle = '#f1cf91';
  for (const y of [9.04, 9.91]) g.fillRect(-0.5, y, 5.45, 0.045);
  g.save(); g.scale(1 / PX, 1 / PX);
  g.font = 'bold 37px Overpass, sans-serif';
  g.fillText('EXIT', 3.03 * PX, 9.76 * PX, 1.76 * PX);
  g.restore();
  for (const x of [1.14, 2.12]) {
    g.beginPath(); g.moveTo(x, 9.5); g.lineTo(x + 0.4, 9.2); g.lineTo(x + 0.4, 9.39);
    g.lineTo(x + 0.76, 9.39); g.lineTo(x + 0.76, 9.61); g.lineTo(x + 0.4, 9.61);
    g.lineTo(x + 0.4, 9.8); g.fill();
  }
  g.restore();
}

/** Leave a clear boundary between the two crowds. The cab has stopped short
 * of the double yellow, the cruiser has slewed across it. */
function mStreet(g: Ctx, w: number) {
  const rand = new SeededRng(8047);
  g.save();
  g.scale(PX, PX);
  const width = w + MARGIN * 2;
  for (const x of [0.45, 8.45, 16.45, 24.45]) {
    const cast = g.createLinearGradient(0, 0, 0, 2.9);
    cast.addColorStop(0, '#ffba62ac'); cast.addColorStop(1, '#ffc57200');
    g.fillStyle = cast;
    for (let i = -1; i <= 1; i++) {
      const left = x - 0.36 + i * 0.86;
      g.beginPath(); g.moveTo(left, 0); g.lineTo(left + 0.75, 0);
      g.lineTo(left + 1.28, 2.9); g.lineTo(left + 0.54, 2.9); g.fill();
    }
  }
  g.fillStyle = '#151c2c4d'; g.fillRect(-MARGIN, 4, width, 6);
  for (const edge of [4, 10]) {
    g.save(); g.translate(0, edge); g.scale(1, edge === 4 ? 1 : -1);
    g.fillStyle = '#31243393'; g.fillRect(-MARGIN, 0, width, 0.22);
    g.fillStyle = '#e4d8c4'; g.fillRect(-MARGIN, -0.08, width, 0.08);
    for (const x of [3, 7, 11, 15, 19, 23]) {
      g.fillStyle = '#dcd9c399'; g.fillRect(x, 0.14, 0.06, 1.21); g.fillRect(x - 0.39, 1.29, 0.84, 0.06);
      g.fillStyle = '#171c23'; g.fillRect(x - 0.9, 0.02, 0.74, 0.26);
      g.fillStyle = '#686369';
      for (let i = 0; i < 8; i++) g.fillRect(x - 0.85 + i * 0.084, 0.024, 0.038, 0.25);
    }
    for (let i = 0; i < 130; i++) {
      g.fillStyle = i % 3 ? '#b56229bd' : '#e4ab49c4';
      g.beginPath(); g.ellipse(rand.next() * w, rand.next() ** 3 * 0.97 - 0.2, 0.035, 0.08, rand.next() * Math.PI, 0, 7); g.fill();
    }
    g.restore();
  }
  g.fillStyle = '#efdfc7a1';
  for (const x of [0.3, 23.4]) for (let i = 0; i < 10; i++) g.fillRect(x, 4.2 + i * 0.58, 2.25, 0.32);
  g.fillStyle = '#eeb539';
  for (const y of [6.84, 7.05]) g.fillRect(2.65, y, 20.65, 0.11);
  g.fillStyle = '#423940aa';
  for (let i = 0; i < 240; i++) g.fillRect(2.65 + rand.next() * 20.65, 6.84 + rand.next() * 0.32, 0.03 + rand.next() * 0.13, 0.025);
  g.strokeStyle = '#17152269'; g.lineWidth = 0.18;
  for (const side of [-0.43, 0.43]) {
    g.beginPath(); g.moveTo(18, 5.3 + side); g.bezierCurveTo(16, 5.3 + side, 14 + side, 5.1, 14 + side, 7); g.stroke();
  }
  g.restore();
}

/** Lines and marks that cross many squares. */
/** Two trolley lanes and the warm spill from the windows of the night mail.
 * Painted on the paving so these survive with dynamic shadows switched off. */
function loadingBay(g: Ctx, width: number) {
  const r = new SeededRng(1912);
  g.save();
  g.scale(PX, PX);
  for (const y of [1, 7]) {
    for (const z of [0.22, 0.81]) {
      for (let i = 0; i < 3 * (width + 2 * MARGIN); i++) {
        const x = i / 3 + 0.11 - MARGIN;
        g.fillStyle = '#201a1eb0';
        g.fillRect(x - 0.074, y + z - 0.095, 0.148, 0.19);
        g.fillStyle = '#dabb89';
        g.fillRect(x - 0.033, y + z - 0.08, 0.052, 0.048);
      }
      g.fillStyle = '#dac3a2';
      g.fillRect(-MARGIN, y + z - 0.065, width + MARGIN * 2, 0.018);
    }
  }
  for (const y of [4.64, 10.92]) {
    g.strokeStyle = '#3322214c';
    for (let k = 0; k < 6; k++) {
      const off = k % 2 ? 0.41 : -0.41;
      g.lineWidth = 0.025 + r.next() * 0.063;
      g.beginPath();
      g.moveTo(-1, y + off - 0.5 + r.next() * 0.4);
      g.bezierCurveTo(6, y + off + 1.3, 17, y + off - 1.5, 24, y + off + r.next() * 0.44);
      g.stroke();
    }
  }
  for (const x of [5.75, 6.65, 7.55, 8.45, 11.55, 12.45, 13.35, 14.25]) {
    const spill = g.createLinearGradient(x, 1.9, x, 4.8);
    spill.addColorStop(0, '#ffd08e6b'); spill.addColorStop(1, '#ef933400');
    g.fillStyle = spill;
    g.beginPath(); g.moveTo(x - 0.28, 1.9); g.lineTo(x + 0.28, 1.9);
    g.lineTo(x + 0.73, 4.8); g.lineTo(x - 0.12, 4.8); g.fill();
  }
  for (const x of [3.3, 10.5, 18.2]) {
    g.fillStyle = '#292529ce'; g.fillRect(x, 8.95, 1.44, 0.36);
    for (let n = 0; n < 12; n++) {
      g.fillStyle = '#6c5e58'; g.fillRect(x + 0.04 + n * 0.118, 8.98, 0.038, 0.3);
    }
  }
  // Loose letters and red stamps in the lee of the stacked parcels.
  for (const [x, y] of [[3.2, 6.59], [8.2, 3.72], [15.5, 10.6], [18.3, 4.84], [2.6, 11.4]] as const) {
    for (let n = 0; n < 5; n++) {
      g.save();
      g.translate(x + r.next() * 1.4 - 0.37, y + r.next() * 0.72);
      g.rotate(r.next() * 3);
      g.fillStyle = '#1a1520a1'; g.fillRect(-0.15, -0.08, 0.33, 0.2);
      g.fillStyle = n % 2 ? '#dbc9ac' : '#bebcaa'; g.fillRect(-0.16, -0.1, 0.32, 0.19);
      g.fillStyle = '#9b3b37'; g.fillRect(0.07, -0.08, 0.067, 0.066);
      g.fillStyle = '#474350'; g.fillRect(-0.11, 0.014, 0.18, 0.021);
      g.restore();
    }
  }
  g.restore();
}

function compass(g: Ctx) {
  g.save();
  g.scale(PX, PX);
  g.translate(8.5, 5.5);
  g.globalAlpha = 0.57;
  for (const r of [1.58, 1.44, 0.3]) {
    g.strokeStyle = '#ffe598';
    g.lineWidth = 0.047;
    g.beginPath(); g.arc(0, 0, r, 0, 2 * Math.PI); g.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 ? 1.18 : 1.82;
    for (const side of [-1, 1]) {
      g.fillStyle = side > 0 ? '#479995' : '#ffde8b';
      g.beginPath(); g.moveTo(0, 0.29); g.lineTo(0, radius); g.lineTo(0.16 * side, 0.43); g.fill();
    }
    g.rotate(Math.PI / 4);
  }
  g.restore();
}

function markings(s: Scene, g: Ctx, w: number) {
  if (s.id === 'plover') {
    // Alba's safety line follows the curb up to the barricade.
    g.save();
    g.scale(PX, PX);
    g.fillStyle = '#402529';
    g.fillRect(4, 3.71, 11.52, 0.27);
    g.fillStyle = '#ffcf38';
    for (let x = 4; x <= 15; x++) g.fillRect(x + 0.01, 3.75, x === 15 ? 0.5 : 0.98, 0.19);
    g.restore();
  }
  if (s.id === 'saucer') compass(g);
  if (s.id === 'ruin' || s.id === 'creek' || s.id === 'orchard') forestFloor(s, g, PX);
  if (s.id === 'ruin' || s.id === 'zero' || s.id === 'saucer') contactShadows(s, g);
  if (s.id === 'distance') {
    contactShadows(s, g);
    g.save();
    g.scale(PX, PX);
    g.translate(11, 7.48);
    const circle = (r: number, color: string, width: number) => {
      g.lineWidth = width; g.strokeStyle = color;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
    };
    circle(2.04, '#12213fa1', 1.42);
    for (const r of [0.97, 1.33, 2.67, 2.79]) circle(r, '#ecb561', 0.042);
    for (let i = 0; i < 10; i++) {
      g.save(); g.rotate(0.3 + i * 0.526); g.translate(1.99, 0);
      circle(0.37, '#da9a56', 0.057); circle(0.29, '#329ca7', 0.18);
      g.restore();
    }
    g.restore();
  }
  if (s.id === 'first') concourseFloor(g, PX);
  if (s.id === 'composing') {
    g.save();
    g.scale(PX, PX);
    const r = new SeededRng(369);
    for (const [y, row] of s.map.entries()) for (let x = 0; x < row.length; x++) {
      if (row[x] !== 'i') continue;
      g.fillStyle = '#241844e6';
      g.fillRect(x, y, 1, 1);
      for (let i = 0; i < 24; i++) {
        g.fillStyle = i % 5 ? '#251838cc' : '#6297dd7a';
        g.beginPath();
        g.ellipse(x - 0.13 + 1.26 * r.next(), y - 0.13 + 1.26 * r.next(), 0.025 + r.next() ** 2 * 0.19, 0.07, r.next(), 0, 7);
        g.fill();
      }
    }
    g.restore();
    contactShadows(s, g);
  }
  if (s.id === 'birthday') { ballField(g, PX); contactShadows(s, g); }
  if (s.id === 'recess') { playground(g, PX); contactShadows(s, g); }
  if (s.id === 'yard') { loadingBay(g, w); contactShadows(s, g); }
  if (s.id === 'siding') clearing(g);
  if (s.id === 'metro') platformFloor(g, w);
  if (s.id === 'mall') lawn(g, w);
  if (s.id === 'georgetown') mStreet(g, w);
  if (s.id === 'creek') {
    g.save();
    g.scale(PX, PX);
    const chill = g.createLinearGradient(0, -1, 0, 7.2);
    chill.addColorStop(0, '#bfd6e4ea'); chill.addColorStop(0.59, '#a9becbe0'); chill.addColorStop(1, '#8196acb0');
    g.fillStyle = chill; g.fillRect(-MARGIN, -MARGIN, w + 2 * MARGIN, 7 + MARGIN);
    const r = new SeededRng(1219);
    for (let i = 0; i < 1350; i++) {
      g.fillStyle = i % 5 ? '#e2ebec46' : '#37253035';
      g.beginPath(); g.ellipse(r.next() * w, r.next() * 7, 0.048 + r.next() ** 4 * 0.41, 0.053, r.next() - 0.5, 0, 7); g.fill();
    }
    for (let i = 0; i < 19; i++) {
      g.fillStyle = '#46435899';
      g.beginPath(); g.ellipse(7.2 + Math.sin(i * 0.43) * 0.42 + (i % 2 ? 0.07 : -0.07), i * 0.3, 0.063, 0.124, 0.3 * Math.cos(i * 0.43), 0, 7); g.fill();
    }
    // Vreka dragged the sack by its cord. The paws follow this furrow
    // even where it parts company with her boot prints.
    for (const [dx, ink] of [[0.065, '#e4f2ffbf'], [0, '#5d61888c']] as const) {
      g.strokeStyle = ink; g.lineWidth = 0.088;
      g.beginPath(); g.moveTo(7.95 + dx, 0);
      g.bezierCurveTo(9.23 + dx, 2.35, 7.39 + dx, 3.28, 7.99 + dx, 5.78); g.stroke();
    }
    g.fillStyle = '#4c3d57ad';
    for (let i = 0; i < 9; i++) {
      const x = 8.09 + i * 0.299, z = 4.2 - 0.41 * Math.sin(i * 0.41) + (i % 2 ? 0.103 : -0.103);
      g.beginPath(); g.ellipse(x, z, 0.056, 0.073, 0, 0, 7); g.fill();
      for (const side of [-1, 0, 1]) {
        g.beginPath(); g.arc(x - (side ? 0.063 : 0.1), z + side * 0.065, 0.028, 0, 7); g.fill();
      }
    }
    g.restore();
    contactShadows(s, g);
  }
  if (s.id === 'tidecourt') tideTiles(g, PX, s.map);
  if (s.id === 'library' || s.id === 'school' || s.id === 'depot' || s.id === 'exchange' || s.id === 'laundry' || s.id === 'market' || s.id === 'loft' || s.id === 'kitchen' || s.id === 'plover' || s.id === 'tidecourt' || s.id === 'annuity' || s.id === 'kiln' || s.id === 'tavern' || s.id === 'siding' || s.id === 'metro' || s.id === 'mall' || s.id === 'georgetown') contactShadows(s, g);
  if (s.id === 'tavern') innFloor(g);
  if (s.id === 'lecture') { academyFloor(g); contactShadows(s, g); }
  if (s.id === 'crypt') funeralWalk(g);
  const line = (x0: number, y0: number, x1: number, y1: number, color: string, width: number, dash: number[] = []) => { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.beginPath(); g.moveTo(x0 * PX, y0 * PX); g.lineTo(x1 * PX, y1 * PX); g.stroke(); g.setLineDash([]); };
  if (s.id === 'glass') {
    for (const r of [2.35, 2.43, 2.58]) {
      g.strokeStyle = '#deb680'; g.lineWidth = r === 2.58 ? 5 : 2;
      if (r === 2.58) g.setLineDash([3, Math.PI * r * PX / 30 - 3]);
      g.beginPath(); g.arc(8.5 * PX, 6.5 * PX, r * PX, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    }
    for (const y of [5, 6, 7, 8]) line(1, y, 16, y, '#c7a77f', 2);
  }
  if (shallowFlood(s)) contactShadows(s, g);
  if (s.id === 'runout') {
    contactShadows(s, g);
    for (const y of [0.73, 2.27]) {
      line(-MARGIN, y, w + MARGIN, y, '#392c25', 10);
      line(-MARGIN, y, w + MARGIN, y, '#a29688', 4);
    }
    for (const x of [2, 8, 14]) {
      line(x - 0.54, 3.06, x - 0.54, 3.92, '#ebdfab', 3);
      line(x + 0.54, 3.06, x + 0.54, 3.92, '#ebdfab', 3);
    }
    for (const y of [6.01, 7.97]) line(0, y, w, y, '#b9aa84', 2, [18, 16]);
  }
  if (s.id === 'carriage') for (const y of [4.04, 4.16, 8.84, 8.96]) line(-MARGIN, y, w + MARGIN, y, '#c39854', 2);
  if (s.id === 'hall') { royalRunner(g); contactShadows(s, g); }
  if (s.id === 'rift') for (let i = 0; i < 6; i++) line(17 + i * 1.1, 15.2, 17 + i * 1.1, 17, '#cfcdc4', 26);
}

/** Scum sticks to the tile while the water below it moves. */
function soapFoam(g: Ctx, puddles: [number, number][], at: (x: number, y: number) => string) {
  const rng = new SeededRng(2308);
  g.save();
  for (const [x, y] of puddles) {
    if (at(x, y) !== '~') continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      if (at(x + dx, y + dy) === '~') continue;
      const startX = (x + 0.5 + dx * 0.5) * PX, startY = (y + 0.5 + dy * 0.5) * PX;
      const size = 2 + rng.next() ** 2 * 7;
      for (let i = 0; i < 15; i++) {
        const along = PX * (rng.next() - 0.5), across = size * (rng.next() ** 2 * 2.4 - 0.5);
        const u = startX + dy * along - dx * across, v = startY + dx * along - dy * across;
        const r = 1.5 + rng.next() * size;
        g.fillStyle = i % 3 ? '#d6f6f4' : '#9edbe1';
        g.beginPath(); g.arc(u, v, r, 0, Math.PI * 2); g.fill();
        if (r > 4) {
          g.strokeStyle = '#ffffff'; g.lineWidth = 1.7;
          g.beginPath(); g.arc(u, v, r * 0.68, Math.PI, Math.PI * 1.53); g.stroke();
        }
      }
    }
  }
  g.restore();
}

const shallowFlood = (s: Scene) => s.id === 'lowfell' || s.id === 'green';

/** Paints the whole floor once. Chasms and water are left as holes for the surfaces beneath. */
export function buildGround(s: Scene): THREE.Group {
  const w = s.map[0]!.length, h = s.map.length;
  const north = s.walls ? 0 : MARGIN, west = s.walls ? 0 : MARGIN;
  const left = -west, top = -north, right = w + (s.walls ? 1.5 : MARGIN), bottom = h + (s.walls ? 1.5 : MARGIN);
  const canvas = document.createElement('canvas');
  canvas.width = (right - left) * PX; canvas.height = (bottom - top) * PX;
  const g = canvas.getContext('2d')!;
  g.translate(-left * PX, -top * PX);
  const rng = new SeededRng(s.name.length * 97 + w);
  const charAt = (x: number, y: number) => s.map[Math.min(h - 1, Math.max(0, y))]![Math.min(w - 1, Math.max(0, x))]!;
  const holes: [number, number][] = [];
  for (let y = Math.floor(top); y < bottom; y++) for (let x = Math.floor(left); x < right; x++) {
    const ch = charAt(x, y);
    if (ch === 'x' || (ch === '~' && !shallowFlood(s))) { holes.push([x, y]); continue; }
    const paint = s.id === 'siding' && ch === '-' ? sidingEdge : PAINT[s.ground];
    paint(g, x * PX, y * PX, ch, rng);
    TERRAIN_PAINT[ch]?.(g, x * PX, y * PX, ch, rng);
  }
  if (s.ground === 'forest') s.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '=') trodden(g, x * PX, y * PX, rng); }));
  if (shallowFlood(s)) highWater(g, charAt, PX, left, top, right, bottom);
  markings(s, g, w);
  for (let i = 0; i < 34; i++) { const x = (left + rng.next() * (right - left)) * PX, y = (top + rng.next() * (bottom - top)) * PX, rad = PX * (1 + rng.next() * 2.4); const grad = g.createRadialGradient(x, y, 0, x, y, rad); grad.addColorStop(0, rng.next() < 0.6 ? '#0000002a' : '#ffffff10'); grad.addColorStop(1, '#00000000'); g.fillStyle = grad; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  // The stone cover under the arch slides away to reveal stairs below floor level.
  if (s.id === 'ruin') g.clearRect(11.30 * PX, 9.43 * PX, 1.40 * PX, 1.54 * PX);
  for (const [x, y] of holes) g.clearRect(x * PX - 0.5, y * PX - 0.5, PX + 1, PX + 1);
  if (s.id === 'laundry') soapFoam(g, holes, charAt);

  const fade = (x0: number, y0: number, x1: number, y1: number, edge: [number, number, number, number]) => { const grad = g.createLinearGradient(x0 * PX, y0 * PX, x1 * PX, y1 * PX); grad.addColorStop(0, '#000f'); grad.addColorStop(1, '#0000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = grad; g.fillRect(edge[0] * PX, edge[1] * PX, edge[2] * PX, edge[3] * PX); g.globalCompositeOperation = 'source-over'; };
  if (s.id === 'saucer' || s.id === 'zero' || s.id === 'first' || s.id === 'lock') {
    g.clearRect(left * PX, top * PX, (right - left) * PX, -top * PX);
    g.clearRect(left * PX, h * PX, (right - left) * PX, (bottom - h) * PX);
    g.clearRect(left * PX, 0, -left * PX, h * PX);
    g.clearRect(w * PX, 0, (right - w) * PX, h * PX);
  }
  const span = s.walls ? 1.2 : MARGIN - 1, W = right - left, H = bottom - top;
  if (!s.walls) { fade(left, 0, left + span, 0, [left, top, span, H]); fade(0, top, 0, top + span, [left, top, W, span]); }
  fade(right, 0, right - span, 0, [right - span, top, span, H]); fade(0, bottom, 0, bottom - span, [left, bottom - span, W, span]);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const wet = s.ground === 'glass' || s.ground === 'yard' || s.ground === 'metro' || s.ground === 'street' || s.ground === 'rift';
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry((right - left) * UNIT, (bottom - top) * UNIT), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: wet ? 0.72 : 0.95, metalness: 0 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(((left + right) / 2) * UNIT, 0, ((top + bottom) / 2) * UNIT);
  // Draw the transparent floor before the moonlight, snow and fireflies.
  if (s.id === 'tavern' || s.id === 'ruin' || s.id === 'creek' || s.id === 'orchard') mesh.renderOrder = -1;
  mesh.receiveShadow = true;
  const out = new THREE.Group();
  out.add(mesh);
  if (s.id === 'saucer' || (s.id !== 'creek' && !shallowFlood(s) && s.map.some((r) => r.includes('~')))) out.add(water(s, left, right));
  return out;
}

/** A tiled layer of broken reflections. Its UVs drift independently of the shoreline. */
function reflections(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!, rng = new SeededRng(117);
  g.fillStyle = '#94bed4';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const x = rng.next() * 512, y = rng.next() * 512, len = 4 + rng.next() * 30, hi = rng.next() * 2 + 0.9;
    g.fillStyle = ['#3b658555', '#d6fcff77', '#59a6ac44', '#faffffaa'][i % 4]!;
    for (const offset of [-512, 0, 512]) {
      g.beginPath();
      g.ellipse(x + offset, y, len, hi, -0.19, 0, Math.PI * 2);
      g.fill();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(w / 5.2, h / 5.2);
  map.anisotropy = 4;
  return map;
}

function water(s: Scene, left: number, right: number): THREE.Mesh {
  const rows = s.map.map((r, y) => (r.includes('~') ? y : -1)).filter((y) => y >= 0);
  const ferry = s.id === 'saucer', openRiver = s.id === 'tidecourt' || ferry;
  const margin = ferry ? 16 : MARGIN;
  if (ferry) { left = -margin; right = s.map[0]!.length + margin; }
  if (s.id === 'lock' || s.id === 'laundry') { left = 0; right = s.map[0]!.length; }
  const y0 = openRiver ? -margin : rows[0]!, y1 = openRiver ? s.map.length + margin : rows.at(-1)! + 1;
  const m = new THREE.Mesh(new THREE.PlaneGeometry((right - left) * UNIT, (y1 - y0) * UNIT, 1, 1), new THREE.MeshStandardMaterial({ color: '#4f7f96', roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.8 }));
  m.name = 'water';
  if (openRiver) {
    const mask = document.createElement('canvas');
    mask.width = mask.height = 256;
    const ctx = mask.getContext('2d')!;
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0.61, '#fff'); gradient.addColorStop(0.98, '#000');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 256, 256);
    m.material.alphaMap = new THREE.CanvasTexture(mask);
  }
  if (s.id === 'lock' || s.id === 'laundry' || openRiver) {
    m.material.map = reflections(right - left, y1 - y0);
    m.material.opacity = 0.94;
    m.material.metalness = 0.14;
    m.material.color.set(s.id === 'laundry' ? '#58b8cb' : '#288c9e');
    m.material.emissive.set('#123743');
  }
  // Draw the pool and its glints before the alpha-cut path can write depth over them.
  m.renderOrder = -2;
  m.rotation.x = -Math.PI / 2;
  m.position.set(((left + right) / 2) * UNIT, s.id === 'laundry' ? -0.04 : -0.22, ((y0 + y1) / 2) * UNIT);
  if (ferry) {
    m.position.y = -2.15;
    m.material.emissive.set('#135064');
  }
  m.receiveShadow = true;
  return m;
}
