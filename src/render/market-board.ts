import * as THREE from 'three';
import type { Shift } from '../story/shifts';
import { closeup, printedFace } from './closeup';

const tags = [
  ['laundry', 'Alba', 'Laundry', '#a32b21'],
  ['roofs', 'Kavi', 'Rooftops', '#195a53'],
  ['exchange', 'Luz', 'Exchange', '#613873'],
] as const;

function jobTag(g: CanvasRenderingContext2D, [, name, place, ink]: typeof tags[number], done: boolean) {
  g.save();
  const outline = new Path2D('M-121 -113 L-79 -155 H79 L121 -113 V155 H-121 Z');
  g.fillStyle = '#381c13';
  g.translate(5, 9); g.fill(outline); g.translate(-5, -9);
  const paper = g.createLinearGradient(0, -145, 0, 160);
  paper.addColorStop(0, '#f4cc87'); paper.addColorStop(0.54, '#fff3c8'); paper.addColorStop(1, '#f3da9f');
  g.fillStyle = paper; g.fill(outline);
  g.fillStyle = '#a16e34'; g.beginPath(); g.arc(0, -125, 18, 0, 2 * Math.PI); g.fill();
  g.fillStyle = '#301c1d'; g.beginPath(); g.arc(0, -125, 10, 0, 2 * Math.PI); g.fill();
  g.strokeStyle = '#e7c7a1'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(0, -125); g.quadraticCurveTo(-36, -210, 3, -192); g.quadraticCurveTo(31, -181, 0, -125); g.stroke();
  g.fillStyle = '#291922'; g.beginPath(); g.arc(0, -186, 11, 0, 2 * Math.PI); g.fill();
  g.fillStyle = '#d1a16f'; g.beginPath(); g.arc(-2, -189, 6, 0, 2 * Math.PI); g.fill();
  g.textAlign = 'center'; g.fillStyle = ink;
  g.font = 'bold 68px Georgia, serif'; g.fillText(name, 0, -33);
  g.fillRect(-102, -14, 204, 4);
  g.font = 'bold 44px sans-serif'; g.fillText(place, 0, 42, 220);
  g.fillRect(-121, 73, 242, 82);
  g.fillStyle = '#fff3cd'; g.font = 'bold 40px sans-serif'; g.fillText('10 silver', 0, 127);
  if (done) {
    g.lineCap = 'round'; g.strokeStyle = '#841e18'; g.lineWidth = 11;
    g.beginPath(); g.moveTo(-103, 112); g.lineTo(103, -111); g.stroke();
    g.fillStyle = '#442522'; g.beginPath(); g.arc(90, 114, 19, 0, 2 * Math.PI); g.fill();
  }
  g.restore();
}

/** The same three tags hang on the board at noon and at dusk. */
export function marketBoard(completed: Shift | null) {
  const board = printedFace('market-jobs', new THREE.PlaneGeometry(3.92, 2.35), 940, 564, g => {
    g.fillStyle = '#3a211e'; g.fillRect(0, 0, 940, 564);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = ['#6c3626', '#773d2b', '#83422b'][i % 3]!;
      g.fillRect(9, i * 69 + 7, 922, 66);
    }
    g.fillStyle = '#182533'; g.fillRect(9, 7, 922, 97);
    g.fillStyle = '#fff1c4'; g.textAlign = 'center'; g.font = 'bold 60px sans-serif';
    g.fillText('UNION MARKET  ·  SHIFTS', 470, 78);
    for (const [i, tag] of tags.entries()) {
      g.save(); g.translate(173 + 296 * i, 364); g.rotate([0.036, -0.065, 0.02][i]!);
      jobTag(g, tag, completed === tag[0]);
      g.restore();
    }
  });
  const set = new THREE.Group();
  set.add(board);
  return closeup(set, true, (_, lift) => {
    board.position.y = (lift - 1) * 0.58;
    board.rotation.x = (lift - 1) * 0.41;
  });
}
