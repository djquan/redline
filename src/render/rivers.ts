import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import { batchSolids, box, cyl, mat } from './solids';

/** The deep channel and shadows stay put. Only the thin layer of broken
 * reflections moves downstream. No animated lights or per-frame painting. */
function waterway(deep: boolean) {
  const rng = new SeededRng(deep ? 573 : 105);
  const g = new THREE.Group();
  const length = deep ? 94 : 72, width = deep ? 90 : 4.54;
  g.position.set(deep ? 26 : 24, deep ? -8.4 : -0.19, deep ? 13 : 16);
  if (deep) g.rotation.y = -Math.PI / 2;
  const bed = document.createElement('canvas');
  bed.width = 1024; bed.height = deep ? 1024 : 128;
  const b = bed.getContext('2d')!;
  const w = bed.width, h = bed.height;
  const depth = b.createLinearGradient(0, 0, 0, h);
  depth.addColorStop(0, deep ? '#0e1521' : '#274253');
  depth.addColorStop(0.19, deep ? '#16283d' : '#427a85');
  depth.addColorStop(0.46, deep ? '#25435a' : '#305b71');
  depth.addColorStop(0.74, deep ? '#192f48' : '#447d82');
  depth.addColorStop(1, deep ? '#0e1521' : '#283b45');
  b.fillStyle = depth; b.fillRect(0, 0, w, h);
  for (let i = 0; i < (deep ? 2700 : 740); i++) {
    const x = rng.next() * w, y = rng.next() * h, span = 5 + 51 * rng.next();
    b.fillStyle = i % 3 === 0 ? '#87bad320' : '#0d192d27';
    b.beginPath(); b.ellipse(x, y, span, 0.6 + rng.next() * 2.7, -0.06 + 0.12 * rng.next(), 0, 7); b.fill();
  }
  if (deep) {
    // Soft shadow of the deck and the warm streaks from its pools of lamplight.
    const shadow = b.createLinearGradient(370, 0, 647, 0);
    shadow.addColorStop(0, '#070e1900'); shadow.addColorStop(0.24, '#070e19e3');
    shadow.addColorStop(0.77, '#070e19e3'); shadow.addColorStop(1, '#070e1900');
    b.fillStyle = shadow; b.fillRect(370, 0, 277, h);
    for (const x of [396, 627]) for (const y of [409, 728]) {
      for (let i = 0; i < 43; i++) {
        const dx = (rng.next() - 0.5) * 96;
        b.fillStyle = i % 3 ? '#f3b76761' : '#ffc67d2e';
        b.fillRect(x + dx, y + (rng.next() - 0.5) * 40, 2 + rng.next() * 10, 1.5);
      }
    }
  }
  if (deep) {
    // Short wakes break around each pier. Keep them fixed to the masonry
    // while the current runs through them.
    for (const x of [2, 14, 26, 38, 50]) for (const side of [-1, 1]) {
      b.save();
      b.translate(w * (0.5 + side * 7 / length), h * (0.5 + (26 - x) / width));
      for (let k = 0; k < 43; k++) {
        const angle = 0.32 + rng.next() * (Math.PI * 2 - 0.64);
        const r = 13 + rng.next() * 10;
        b.fillStyle = k % 4 ? '#91bbcc61' : '#b7d4e1a6';
        b.beginPath();
        b.ellipse(Math.cos(angle) * r * 1.21 + 2, Math.sin(angle) * r * 0.88, 1 + rng.next() * 2, 0.8, angle + Math.PI / 2, 0, 7);
        b.fill();
      }
      b.restore();
    }
  }
  const mask = b.createLinearGradient(0, 0, w, 0);
  mask.addColorStop(0, '#0000'); mask.addColorStop(0.16, '#000'); mask.addColorStop(0.84, '#000'); mask.addColorStop(1, '#0000');
  b.globalCompositeOperation = 'destination-in'; b.fillStyle = mask; b.fillRect(0, 0, w, h);
  const base = new THREE.CanvasTexture(bed);
  base.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.PlaneGeometry(length, width);
  const pool = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: base, transparent: true, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2;
  pool.renderOrder = -4;
  g.add(pool);

  const streaks = document.createElement('canvas');
  streaks.width = 512; streaks.height = 256;
  const c = streaks.getContext('2d')!;
  for (let i = 0; i < 165; i++) {
    const x = rng.next() * 512, y = rng.next() * 256;
    c.fillStyle = i % 6 ? '#9ec5db38' : '#d0e2de9c';
    const span = 4 + rng.next() ** 2 * 37;
    for (const shift of [0, -512]) {
      c.beginPath(); c.moveTo(x + shift, y);
      c.lineTo(x + span + shift, y + 1); c.lineTo(x + span * 0.75 + shift, y + 2.6); c.fill();
    }
  }
  const map = new THREE.CanvasTexture(streaks);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(deep ? 6 : 4, deep ? 10 : 1);
  // Alpha maps sample green. A short linear ramp keeps the moving foam
  // visible in the dark, and fades it away at the same edges as the river.
  const ramp = new Uint8Array(64 * 4);
  for (let i = 0; i < 64; i++) ramp.fill(Math.min(255, Math.min(i, 63 - i) * 25), i * 4, i * 4 + 4);
  const alphaMap = new THREE.DataTexture(ramp, 64, 1);
  alphaMap.magFilter = THREE.LinearFilter;
  alphaMap.needsUpdate = true;
  const current = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, alphaMap, opacity: deep ? 0.54 : 0.73,
  }));
  current.renderOrder = -3; current.rotation.x = -Math.PI / 2; current.position.y = 0.012;
  current.name = 'river-current';
  g.add(current);
  return { g, map };
}

/** A vaulted crossing with real openings all the way through. No rail at the
 * edge of the playing surface: it must still read as a dangerous drop. */
function viaduct() {
  const g = new THREE.Group();
  g.name = 'bridge-arches';
  const ashlar = mat('#677483'), trim = mat('#b1a596'), granite = mat('#384355'), dark = mat('#42495c');
  const span = 12, spring = -6.74, r = 5.25;
  const wall = new THREE.Shape();
  wall.moveTo(-10, -0.06); wall.lineTo(-10, -9.2);
  for (let x = -4; x <= 56; x += span) {
    wall.lineTo(x - r, -9.2); wall.lineTo(x - r, spring);
    wall.absarc(x, spring, r, Math.PI, 0, true);
    wall.lineTo(x + r, -9.2);
  }
  wall.lineTo(62, -9.2); wall.lineTo(62, -0.06); wall.closePath();
  const core = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, { depth: 13.98, bevelEnabled: false, curveSegments: 10 }), dark);
  core.position.z = 6.01; core.receiveShadow = true;
  g.add(core);
  for (const side of [-1, 1]) {
    const z = 13 + 7 * side;
    box(g, 72, 0.39, 0.32, 26, -0.46, z, granite);
    box(g, 72, 0.15, 0.36, 26, -0.15, z, trim);
    for (let x = -4; x <= 56; x += span) {
      for (let i = 0; i < 19; i++) {
        const a = (i + 0.5) * Math.PI / 19, key = i === 9;
        const rise = key ? 1.01 : 0.59;
        const voussoir = box(g, 0.91, rise, key ? 0.48 : 0.27,
          x + Math.cos(a) * 5.56, spring + Math.sin(a) * 5.56 - rise / 2, z, key ? trim : i % 3 ? ashlar : dark);
        voussoir.rotation.z = a - Math.PI / 2;
      }
      if (x === 56) continue;
      const foot = x + span / 2;
      cyl(g, 1.03, 1.47, 3.95, foot, -8.8, z, granite, 7);
      cyl(g, 1.11, 1.12, 0.34, foot, -4.99, z, ashlar, 7);
      for (const y of [-4.54, -3.2, -1.86]) box(g, 1.17, 1.28, 0.58, foot, y, z, ashlar);
      box(g, 1.58, 0.34, 0.85, foot, -0.76, z, trim);
    }
  }
  return batchSolids(g, [ashlar, trim, granite, dark]);
}

export function river(bridge: boolean) {
  const group = new THREE.Group(), water = waterway(bridge);
  group.add(water.g);
  if (bridge) group.add(viaduct());
  return {
    group,
    tick(dt: number) {
      water.map.offset.x = (water.map.offset.x - dt * (bridge ? 0.103 : 0.054)) % 1;
    },
  };
}
