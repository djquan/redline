import * as THREE from 'three';
import { closeup, printedFace } from './closeup';

/** The family copy and the carbon made by the same hand, forty years apart. */
function impression(g: CanvasRenderingContext2D, closed: boolean) {
  const paper = closed ? '#aed7ec' : '#fff7dc', ink = closed ? '#18436b' : '#653742';
  g.fillStyle = paper;
  g.fillRect(0, 0, 480, 670);
  g.lineWidth = 4; g.strokeStyle = g.fillStyle = ink;
  g.strokeRect(21, 21, 438, 628);
  g.fillRect(21, 21, 438, 83);
  g.font = 'bold 49px Overpass, sans-serif'; g.textAlign = 'center'; g.fillStyle = paper;
  g.fillText(closed ? 'SCHOOL' : 'FAMILY', 240, 80);
  g.lineWidth = 2;
  g.strokeStyle = ink + '4a';
  for (let i = 0; i < 7; i++) g.strokeRect(41, 140 + 65 * i, 398, 0);
  g.fillStyle = ink;
  g.font = 'italic bold 52px Alegreya, serif'; g.fillText('Sylvie Bell', 240, 620);
  g.save();
  g.translate(240, closed ? 341 : 376);
  g.rotate(closed ? 0.11 : -0.12);
  g.fill(new Path2D('M-110 -55 Q-114 -84 -74 -81 L70 -84 Q116 -82 103 -4 L126 66 Q124 114 72 144 L46 155 L-54 155 Q-112 127 -110 -55'));
  const pad = (x: number, y: number, w: number, h: number, angle: number) => {
    g.beginPath(); g.ellipse(x, y, w, h, angle, 0, Math.PI * 2); g.fill();
  };
  if (closed) {
    for (let i = 0; i < 4; i++) {
      const x = -85 + i * 56, y = -96 - 9 * Math.sin(i);
      pad(x, y, 26, 54, -0.06);
      pad(x, y + 69, 23, 20, -0.06);
    }
    pad(92, 15, 45, 84, 0.37);
    g.strokeStyle = paper; g.lineWidth = 8; g.lineCap = 'round';
    g.stroke(new Path2D('M101 -36 Q56 -29 8 -36 C-33 -42 -23 -1 6 9 L55 26 Q34 45 32 80'));
  } else {
    pad(-115, -112, 20, 65, -0.37);
    pad(-62, -151, 22, 89, -0.16);
    pad(0, -156, 23, 100, 0.02);
    pad(63, -135, 24, 89, 0.15);
    pad(131, 12, 30, 86, 0.83);
    g.strokeStyle = paper; g.lineWidth = 11;
    g.stroke(new Path2D('M131 -46 L169 3 M-78 -35 Q-31 -14 3 -29 M-44 100 Q-37 56 39 33'));
  }
  // Flecks of dry ink, fixed between frames and on a restored page.
  g.fillStyle = paper + '9e';
  for (let i = 0; i < 1800; i++) {
    g.fillRect(312 * Math.sin(76 * i) - 2, 263 * Math.sin(i * 4.82), 2 + i % 7, 1 + i % 4);
  }
  g.restore();
}

export function separateCopies() {
  const group = new THREE.Group();
  const pages = ['family-print', 'school-print'].map((id, i) => {
    const sheet = printedFace(id, new THREE.PlaneGeometry(1.91, 2.67), 480, 670, g => impression(g, i === 1));
    group.add(sheet);
    return sheet;
  });
  return closeup(group, true, (seconds, lift) => {
    const spread = THREE.MathUtils.smoothstep(seconds, 0.12, 0.81);
    for (const [i, sheet] of pages.entries()) {
      const side = i ? 1 : -1;
      sheet.position.set(side * spread, 0.48 * (lift - 1), i ? 0 : 0.06);
      sheet.rotation.z = -0.027 * side;
    }
  });
}
