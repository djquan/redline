import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import type { Scene } from '../world/scenes';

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

const PAINT: Record<Scene['ground'], Painter> = {
  planks: (g, x, y, _, r) => { for (let i = 0; i < 4; i++) { const h = PX / 4; g.fillStyle = '#2f1d13'; g.fillRect(x, y + i * h, PX, h); g.fillStyle = jitter('#6b4629', r, 0.035); g.fillRect(x, y + i * h + 1, PX, h - 2); if (r.next() < 0.3) { g.fillStyle = '#2f1d13'; g.fillRect(x + r.next() * PX, y + i * h, 2, h); } } },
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

/** Lines and marks that cross many squares. */
function markings(s: Scene, g: Ctx, w: number) {
  const line = (x0: number, y0: number, x1: number, y1: number, color: string, width: number, dash: number[] = []) => { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.beginPath(); g.moveTo(x0 * PX, y0 * PX); g.lineTo(x1 * PX, y1 * PX); g.stroke(); g.setLineDash([]); };
  if (s.id === 'glass') {
    for (const r of [2.35, 2.43, 2.58]) {
      g.strokeStyle = '#deb680'; g.lineWidth = r === 2.58 ? 5 : 2;
      if (r === 2.58) g.setLineDash([3, Math.PI * r * PX / 30 - 3]);
      g.beginPath(); g.arc(8.5 * PX, 6.5 * PX, r * PX, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    }
    for (const y of [5, 6, 7, 8]) line(1, y, 16, y, '#c7a77f', 2);
  }
  if (s.id === 'carriage') for (const y of [4.04, 4.16, 8.84, 8.96]) line(-MARGIN, y, w + MARGIN, y, '#c39854', 2);
  if (s.id === 'georgetown') { line(-MARGIN, 7, w + MARGIN, 7, '#c9a23a', 5, [PX * 1.2, PX * 0.8]); line(-MARGIN, 4.1, w + MARGIN, 4.1, '#c9c7bf', 3); line(-MARGIN, 9.9, w + MARGIN, 9.9, '#c9c7bf', 3); }
  if (s.id === 'hall') { g.fillStyle = '#7a1428'; g.fillRect(9.6 * PX, 2 * PX, 1.9 * PX, 13 * PX); g.fillStyle = '#c9973f'; for (const x of [9.6, 11.4]) g.fillRect(x * PX, 2 * PX, 6, 13 * PX); }
  if (s.id === 'rift') for (let i = 0; i < 6; i++) line(17 + i * 1.1, 15.2, 17 + i * 1.1, 17, '#cfcdc4', 26);
  if (s.id === 'metro') for (const y of [3.18, 14.82]) for (let x = 0.5; x < w; x++) { g.fillStyle = '#ffe9c2'; g.beginPath(); g.arc(x * PX, y * PX, 5, 0, 7); g.fill(); g.fillStyle = '#ffe9c222'; g.beginPath(); g.arc(x * PX, y * PX, 13, 0, 7); g.fill(); }
}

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
    if (ch === 'x' || ch === '~') { holes.push([x, y]); continue; }
    PAINT[s.ground](g, x * PX, y * PX, ch, rng);
    TERRAIN_PAINT[ch]?.(g, x * PX, y * PX, ch, rng);
  }
  if (s.ground === 'forest') s.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '=') trodden(g, x * PX, y * PX, rng); }));
  markings(s, g, w);
  for (let i = 0; i < 34; i++) { const x = (left + rng.next() * (right - left)) * PX, y = (top + rng.next() * (bottom - top)) * PX, rad = PX * (1 + rng.next() * 2.4); const grad = g.createRadialGradient(x, y, 0, x, y, rad); grad.addColorStop(0, rng.next() < 0.6 ? '#0000002a' : '#ffffff10'); grad.addColorStop(1, '#00000000'); g.fillStyle = grad; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  // The stone cover under the arch slides away to reveal stairs below floor level.
  if (s.id === 'ruin') g.clearRect(11.30 * PX, 9.43 * PX, 1.40 * PX, 1.54 * PX);
  for (const [x, y] of holes) g.clearRect(x * PX - 0.5, y * PX - 0.5, PX + 1, PX + 1);

  const fade = (x0: number, y0: number, x1: number, y1: number, edge: [number, number, number, number]) => { const grad = g.createLinearGradient(x0 * PX, y0 * PX, x1 * PX, y1 * PX); grad.addColorStop(0, '#000f'); grad.addColorStop(1, '#0000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = grad; g.fillRect(edge[0] * PX, edge[1] * PX, edge[2] * PX, edge[3] * PX); g.globalCompositeOperation = 'source-over'; };
  const span = s.walls ? 1.2 : MARGIN - 1, W = right - left, H = bottom - top;
  if (!s.walls) { fade(left, 0, left + span, 0, [left, top, span, H]); fade(0, top, 0, top + span, [left, top, W, span]); }
  fade(right, 0, right - span, 0, [right - span, top, span, H]); fade(0, bottom, 0, bottom - span, [left, bottom - span, W, span]);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const wet = s.ground === 'glass' || s.ground === 'yard' || s.ground === 'metro' || s.ground === 'street' || s.ground === 'rift';
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry((right - left) * UNIT, (bottom - top) * UNIT), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: wet ? 0.72 : 0.95, metalness: 0 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(((left + right) / 2) * UNIT, 0, ((top + bottom) / 2) * UNIT);
  mesh.receiveShadow = true;
  const out = new THREE.Group();
  out.add(mesh);
  if (s.map.some((r) => r.includes('~'))) out.add(water(s, left, right));
  return out;
}

function water(s: Scene, left: number, right: number): THREE.Mesh {
  const rows = s.map.map((r, y) => (r.includes('~') ? y : -1)).filter((y) => y >= 0);
  const y0 = rows[0]!, y1 = rows.at(-1)! + 1;
  const m = new THREE.Mesh(new THREE.PlaneGeometry((right - left) * UNIT, (y1 - y0) * UNIT, 1, 1), new THREE.MeshStandardMaterial({ color: '#4f7f96', roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.8 }));
  m.name = 'water';
  m.rotation.x = -Math.PI / 2;
  m.position.set(((left + right) / 2) * UNIT, -0.22, ((y0 + y1) / 2) * UNIT);
  m.receiveShadow = true;
  return m;
}
