import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { swatch } from './wardrobe';

/** A valley fold swallows just the missing span. Both banks stay flat,
 * so the coach can run the length of the bridge without changing scale. */
export function paperBridge() {
  const sheet = new THREE.PlaneGeometry(4, 2.7, 4, 1);
  const xy = sheet.getAttribute('position'), uv = sheet.getAttribute('uv');
  const span = 0.39;
  const columns = [-2, -span, 0, span, 2];
  for (let i = 0; i < xy.count; i++) uv.setX(i, 0.5 + columns[i % 5]! / 4);
  const map = printedFace('folded-river', sheet, 1000, 675, g => {
    const ink = '#423539';
    const line = (path: string, color: string, width: number) => {
      g.strokeStyle = color; g.lineWidth = width; g.stroke(new Path2D(path));
    };
    g.fillStyle = '#ffebbb'; g.fillRect(0, 0, 1000, 675);
    for (let j = 0; j < 6; j++) {
      g.save(); g.translate(0, 23 * j);
      line('M0 109 Q166 16 277 92 T706 114 T1014 75 M0 483 Q155 412 325 534 T752 491 T1010 506', '#dfbe83', 4);
      g.restore();
    }
    const river = new Path2D('M463 0 Q340 173 396 325 T362 675 H588 Q680 502 613 323 T651 0Z');
    g.fillStyle = '#78b7b9'; g.fill(river);
    g.strokeStyle = '#387476'; g.lineWidth = 6; g.stroke(river);
    for (const [x, y] of [[442, 98], [498, 194], [441, 301], [506, 393], [474, 543], [435, 614]] as const) {
      g.save(); g.translate(x, y); line('M0 0q17 18 34 0q17 18 34 0', '#edf1d1', 8); g.restore();
    }
    for (const x of [0, 597]) {
      g.fillStyle = '#dcc9a3'; g.fillRect(x, 365, 403, 58);
      for (const y of [353, 435]) {
        g.fillStyle = ink; g.fillRect(x, y, 403, 11);
      }
      for (let j = 0; j < 14; j++) {
        g.fillStyle = '#8d6040'; g.fillRect(x + 10 + j * 29, 341, 8, 115);
      }
    }
    for (const [x, y] of [[123, 301], [190, 276], [87, 548], [257, 597], [872, 187], [918, 264]] as const) {
      g.save(); g.translate(x, y); line('M0 0V-36', ink, 8);
      g.fillStyle = '#52704e'; g.fill(new Path2D('M-30 -8 L-15 -36 L-23 -36 L0 -83 L23 -36 L15 -36 L30 -8Z')); g.restore();
    }
    for (const [x, y] of [[688, 199], [766, 148], [794, 256], [709, 557], [818, 615], [908, 548]] as const) {
      g.save(); g.translate(x, y); g.fillStyle = '#fff8d5'; g.fillRect(-26, -48, 52, 48);
      line('M-26 -48 V0 H26 V-48 M0 -19 V0', ink, 6);
      g.fillStyle = '#a74834'; g.fill(new Path2D('M-39 -43 L0 -82 L39 -43Z')); g.restore();
    }
    g.fillStyle = ink; g.font = 'bold 68px Georgia, serif'; g.fillText('Low Fell', 54, 133, 300);
    g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(18, 18, 964, 639);
    const crease = g.createLinearGradient(402, 0, 598, 0);
    crease.addColorStop(0, '#fff2aa44'); crease.addColorStop(0.5, '#19324699'); crease.addColorStop(1, '#fff2aa44');
    g.fillStyle = crease; g.fillRect(402, 0, 196, 675);
  });

  const { panel, oval, finish } = swatch('paper-coach');
  panel('#a71b30', 0.68, 0.37, 0.21, 0, 0.269, 0);
  panel('#312736', 0.76, 0.076, 0.28, 0, 0.48, 0);
  panel('#efb256', 0.68, 0.028, 0.02, 0, 0.207, 0.11);
  for (const x of [-0.22, 0, 0.22]) panel('#ffda82', 0.154, 0.138, 0.028, x, 0.338, 0.108);
  for (const x of [-0.22, 0.22]) {
    oval('#271e22', 0.102, 0.102, 0.044, x, 0.089, 0.081);
    oval('#f0b751', 0.044, 0.044, 0.021, x, 0.089, 0.128);
  }
  const car = finish();
  map.add(car);
  let last = -1;
  return closeup(new THREE.Group().add(map), true, seconds => {
    const fold = THREE.MathUtils.smoothstep(seconds, 0.12, 0.54);
    if (fold !== last) {
      const shift = span * (1 - Math.cos(1.53 * fold));
      const depth = -span * Math.sin(1.53 * fold);
      for (let i = 0; i < xy.count; i++) {
        const x = columns[i % 5]!;
        xy.setX(i, x - Math.sign(x) * shift);
        xy.setZ(i, x === 0 ? depth : 0);
      }
      xy.needsUpdate = true;
      last = fold;
    }
    const run = THREE.MathUtils.smoothstep(seconds, 0.48, 1);
    car.position.set(-1.34 + 2.02 * run + 0.37 * fold, -0.235 + 0.027 * Math.abs(Math.sin(8 * Math.PI * run)), 0.13);
    map.rotation.set(0.29 - fold * 0.13, 0.12 * (1 - fold), -0.045);
  });
}
