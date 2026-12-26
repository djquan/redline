import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import type { Scene, TimeOfDay } from '../world/scenes';
import { footprintOf } from '../world/props';

/** The same two wheel ruts run up to the post and disappear under the stone. */
export function forestFloor(scene: Scene, g: CanvasRenderingContext2D, px: number) {
  g.save();
  g.scale(px, px);
  const r = new SeededRng(8719);
  if (scene.id === 'ruin') {
    for (const side of [-1, 1]) {
      const rut = new Path2D();
      rut.moveTo(-2, 16 + side * 0.36);
      rut.bezierCurveTo(4, 13 + side * 0.36, 7.5, 11.5 + side * 0.36, 11.9, 9.73 + side * 0.36);
      g.lineCap = 'round';
      for (const [width, color] of [[0.31, '#73452a31'], [0.11, '#49282343'], [0.037, '#cd925c45']] as const) {
        g.setLineDash(width > 0.2 ? [] : [0.87, 0.08, 0.56, 0.22, 1.39, 0.05, 0.23, 0.08]);
        g.lineDashOffset = side * width * 2;
        g.strokeStyle = color; g.lineWidth = width; g.stroke(rut);
      }
    }
    // Wolf tracks from the fire to the gap in the wall.
    for (let i = 0; i < 13; i++) {
      g.save();
      g.translate(14.81 - 0.21 * i, 4.42 + 0.28 * i + 0.11 * Math.sin(i) + 0.07 * (i % 2));
      g.rotate(0.52 + r.next() * 0.4);
      g.fillStyle = '#38202280';
      g.beginPath(); g.ellipse(0, 0, 0.073, 0.054, 0, 0, 7); g.fill();
      for (const toe of [-1.5, -0.5, 0.5, 1.5]) {
        g.beginPath(); g.ellipse(toe * 0.053, 0.124 - 0.029 * Math.abs(toe), 0.019, 0.033, -toe * 0.36, 0, 7); g.fill();
      }
      g.restore();
    }
  }
  // Clumps collect around tree roots and along the lee of the old walls.
  for (const p of [...scene.props, ...(scene.backdrop ?? [])]) {
    const pine = p.prop.startsWith('pine');
    if (!pine && !p.prop.startsWith('wall-') && p.prop !== 'pillar' && p.prop !== 'dead-tree') continue;
    if (scene.id === 'creek' && p.y < 9) continue;
    const [w, h] = footprintOf(p);
    const copper = p.prop.includes('gold') ? '#f6bc51' : '#c8602e';
    for (let i = 0; i < (pine ? 72 : 24); i++) {
      const angle = r.next() * Math.PI * 2, length = 0.32 + r.next() ** 1.6 * (pine ? 1.6 : 0.59);
      const x = p.x + w / 2 + Math.cos(angle) * length * w;
      const y = p.y + h / 2 + Math.sin(angle) * length * h;
      g.save(); g.translate(x, y); g.rotate(r.next() * Math.PI);
      const size = 0.045 + r.next() * 0.091;
      g.fillStyle = '#25121869';
      g.beginPath(); g.ellipse(0.016, 0.022, size, size * 0.49, 0, 0, 7); g.fill();
      g.globalAlpha = 0.56 + r.next() * 0.39;
      g.fillStyle = i % 4 === 1 ? '#d18b36' : i % 4 === 2 ? '#852d18' : copper;
      g.beginPath(); g.moveTo(-size, 0); g.lineTo(0, -size * 0.56); g.lineTo(size, 0);
      g.lineTo(-size * 0.2, size * 0.42); g.fill();
      g.restore();
    }
  }
  g.restore();
}

/** Low clumps give the brush on the map a silhouette. Keep the middle of each square open for feet. */
function bracken(scene: Scene, unit: number) {
  const r = new SeededRng(3479);
  const positions: number[] = [], colors: number[] = [];
  const palette = ['#bac253', '#838f39', '#789447', '#d4ab46', '#6f8846'].map(c => new THREE.Color(c));
  const root = new THREE.Color('#283b29');
  function tuft(x: number, z: number, height: number) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + x, dx = Math.cos(a), dz = Math.sin(a);
      const h = height * (0.48 + r.next() * 0.52), w = h * 0.17, reach = (height - h) + 0.11;
      const tip = palette[Math.floor(r.next() * palette.length)]!;
      const bx = x + dx * 0.13, bz = z + dz * 0.13;
      positions.push(bx - dz * w, 0, bz + dx * w, bx + dz * w, 0, bz - dx * w, bx + dx * reach, h, bz + dz * reach);
      colors.push(root.r, root.g, root.b, tip.r * 0.43, tip.g * 0.43, tip.b * 0.43, tip.r, tip.g, tip.b);
    }
  }
  scene.map.forEach((row, z) => [...row].forEach((ch, x) => {
    if (ch !== '"' || (scene.id === 'creek' && z < 9)) return;
    for (let n = 0; n < 5; n++) {
      const angle = n * 1.26 + r.next() * 0.65;
      tuft((x + 0.5) * unit + 0.72 * Math.cos(angle), (z + 0.5) * unit + 0.72 * Math.sin(angle), 0.34 + r.next() * 0.35);
    }
  }));
  for (const p of scene.props) {
    if (scene.id === 'creek' && p.y < 9) continue;
    if (!p.prop.startsWith('pine') && p.prop !== 'pillar' && !p.prop.startsWith('wall-')) continue;
    const [w, h] = footprintOf(p);
    for (let n = 0; n < 5; n++) {
      const angle = n * 1.26 + r.next();
      tuft((p.x + w / 2) * unit + w * 0.83 * Math.cos(angle), (p.y + h / 2) * unit + h * 0.83 * Math.sin(angle), 0.31 + r.next() * 0.22);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const brush = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  brush.name = 'bracken';
  brush.receiveShadow = true;
  return brush;
}

/** Quiet over the ruin. Across the ford the weather changes exactly at the water. */
export function woodland(scene: Scene, time: TimeOfDay, unit: number) {
  const group = new THREE.Group();
  group.add(bracken(scene, unit));
  const winter = scene.id === 'creek';
  if (!winter && time === 'day') return { group };
  const r = new SeededRng(2303);
  const count = winter ? 164 : 21;
  const flakes = Array.from({ length: count }, () => ({
    x: r.next() * scene.map[0]!.length * unit,
    z: r.next() * (winter ? 13.2 : scene.map.length * unit),
    phase: r.next(), speed: 0.079 + r.next() * 0.09,
  }));
  const geo = new THREE.BufferGeometry();
  const pts = new THREE.BufferAttribute(new Float32Array(count * 12), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pts);
  const indices: number[] = [];
  for (let i = 0; i < count * 4; i += 4) indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  geo.setIndex(indices);
  const drift = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color: winter ? '#def4ff' : '#f3ff87', toneMapped: false, transparent: true, opacity: winter ? 0.77 : 0.96,
    depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
  }));
  drift.name = winter ? 'far-bank-snow' : 'thornwood-fireflies';
  group.add(drift);
  function tick(t: number, still: boolean) {
    drift.visible = !still;
    if (still) return;
    let i = 0;
    for (const flake of flakes) {
      const age = (t * flake.speed + flake.phase) % 1;
      const wave = Math.sin(t * 0.84 + flake.x);
      const x = flake.x + 0.62 * wave, z = flake.z + 0.34 * Math.cos(t * 1.03 + flake.z);
      const y = winter ? 7 * (1 - age) : 0.85 + 0.36 * Math.cos(t + flake.phase * 8);
      const size = winter ? 0.049 * Math.min(1, age * 6, (1 - age) * 8) : 0.079 * Math.sin(age * Math.PI) ** 6;
      pts.setXYZ(i++, x, y + size * 1.6, z);
      pts.setXYZ(i++, x + size, y, z - size);
      pts.setXYZ(i++, x, y - size * 1.6, z);
      pts.setXYZ(i++, x - size, y, z + size);
    }
    pts.needsUpdate = true;
  }
  tick(0, false);
  geo.computeBoundingSphere();
  geo.boundingSphere!.radius += 5;
  return { group, tick };
}
