import * as THREE from 'three';
import { key, type Pt } from '../rules/grid';
import { UNIT } from './ground';

type Liquid = 'water' | 'oil';
const SIDE = 128, HALF = SIDE / 2, EDGE = HALF - 4;
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

/** All sixteen ways a square can meet its neighbours. A joined side runs
 * into the gutter of the atlas, so filtering can't show a seam there. */
function atlas(liquid: Liquid) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE * 4;
  const g = canvas.getContext('2d')!, oil = liquid === 'oil';
  for (let mask = 0; mask < 16; mask++) {
    g.save();
    g.translate(SIDE * (mask % 4) + HALF, SIDE * (mask >> 2) + HALF);
    g.beginPath();
    g.rect(-HALF, -HALF, SIDE, SIDE);
    g.clip();

    // The curve pulls back from dry neighbours. The same path gives us
    // a narrow dark lip and a broken, pale glint along the meniscus.
    const joined = (side: number) => (mask & (1 << (side % 4))) !== 0;
    const end = (side: number) => joined(side) ? 83 : 46;
    g.beginPath();
    g.moveTo(0, -end(0));
    for (let i = 0; i < 4; i++) {
      const top = -end(i), right = end(i + 1);
      const curved = !joined(i) && !joined(i + 1);
      if (curved) {
        g.bezierCurveTo(18, top, 41, top + 14, 40, -26);
        g.bezierCurveTo(40, -13, right, -14, right, 0);
      } else {
        g.bezierCurveTo(11, top, 17, top + 9, 32, top + 3);
        g.bezierCurveTo(right - 6, top - 5, right + 4, top + 14, right, -32);
        g.bezierCurveTo(right - 7, -17, right, -10, right, 0);
      }
      g.rotate(Math.PI / 2);
    }
    g.closePath();
    g.lineWidth = 6;
    g.strokeStyle = oil ? '#130b08de' : '#1836479c';
    g.stroke();
    // Keep the base tint constant where the atlas tiles meet. The small
    // reflections below fade out before they can cross a tile boundary.
    g.fillStyle = oil ? '#251827ec' : '#397a8ea5';
    g.fill();
    g.lineWidth = 2.2;
    g.strokeStyle = oil ? '#e9aa5dc9' : '#b2ebf4f0';
    g.stroke();
    g.clip();
    g.lineCap = 'round';
    g.rotate(-Math.PI / 4);
    const dx = Math.sin(mask * 4.97) * 10, dy = Math.sin(mask * 2.93) * 15;
    g.translate(dx, dy);
    g.scale(0.78 + (mask % 4) * 0.09, 0.34 + (mask % 3) * 0.10);
    const sheen = g.createRadialGradient(0, 0, 1, 0, 0, 45);
    sheen.addColorStop(0, oil ? '#de975550' : '#c3efff49');
    sheen.addColorStop(0.4, oil ? '#4bbcb84a' : '#81bacc31');
    sheen.addColorStop(0.64, oil ? '#8a518839' : '#7bb4c722');
    sheen.addColorStop(1, '#00000000');
    g.fillStyle = sheen;
    g.fillRect(-46, -46, 92, 92);
    g.strokeStyle = oil ? '#ffd593cc' : '#edf9ffde';
    g.lineWidth = 5;
    g.beginPath();
    const width = 9 + mask * 0.51;
    g.moveTo(-width, -5); g.lineTo(width, -5);
    g.moveTo(-width - 7, 4); g.lineTo(-width + 5, 4);
    if (mask % 2) { g.moveTo(width + 6, -5); g.lineTo(width + 10, -5); }
    g.stroke();
    g.strokeStyle = oil ? '#f49758a8' : '#c2efffc4';
    g.lineWidth = 2.5;
    g.beginPath();
    if (mask % 3 === 0) {
      g.ellipse(-4, -2, 26, 19, 0, 2.58, 5.42);
      g.moveTo(20, 0);
      g.ellipse(-4, -2, 24, 19, 0, 0.09, 1.04);
    } else {
      g.moveTo(3, 4); g.lineTo(width - 3, 4);
    }
    g.stroke();
    g.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** One surface per liquid, regardless of the number of connected patches.
 * Only the real slippery tiles receive geometry, including after an ignition. */
export function spill(liquid: Liquid) {
  const surface = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
  }));
  surface.name = liquid + '-surface';
  surface.visible = false;
  surface.renderOrder = 1;
  let layout = '';
  function lay(cells: readonly Pt[]) {
    const wet = new Map(cells.map(p => [key(p), p])), next = [...wet.keys()].join('|');
    if (next === layout) return;
    layout = next;
    surface.material.map ??= atlas(liquid);
    const positions: number[] = [], uv: number[] = [], indices: number[] = [];
    for (const p of wet.values()) {
      const x = p.x * UNIT, z = p.y * UNIT;
      const mask = directions.reduce((bits, [dx, dy], i) =>
        wet.has(key({ x: p.x + dx, y: p.y + dy })) ? bits | (1 << i) : bits, 0);
      const u = (mask % 4 + 0.5) / 4, v = 1 - ((mask >> 2) + 0.5) / 4, r = EDGE / (SIDE * 4);
      const start = positions.length / 3;
      positions.push(x, 0.035, z, x, 0.035, z + UNIT, x + UNIT, 0.035, z + UNIT, x + UNIT, 0.035, z);
      uv.push(u - r, v + r, u - r, v - r, u + r, v - r, u + r, v + r);
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
    surface.geometry.dispose();
    surface.geometry = new THREE.BufferGeometry();
    surface.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    surface.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    surface.geometry.setIndex(indices);
    surface.visible = cells.length > 0;
  }
  return { surface, lay };
}
