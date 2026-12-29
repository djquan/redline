import * as THREE from 'three';
import type { ProofSide } from '../story/director';
import { closeup, printedFace, showPrint } from './closeup';
import { bellSignature } from './permission';

type Pen = CanvasRenderingContext2D;
const ink = '#172e53', light = '#cae6ed', vermilion = '#a6312a';

function schoolCopy(g: Pen) {
  g.fillStyle = ink;
  g.font = 'bold 60px Alegreya, serif'; g.fillText('FIRST STATION', 70, 103);
  g.font = 'bold 37px Overpass, sans-serif'; g.fillText('SCHOOL COPY', 661, 97);
  g.fillRect(68, 122, 864, 7); g.fillRect(68, 134, 864, 2);
  g.font = 'bold 36px Overpass, sans-serif'; g.fillText('NEW DRIVER', 72, 200);
  g.font = 'bold 106px Alegreya, serif'; g.fillText('Ada Bell', 69, 300);
  g.fillRect(69, 320, 485, 4);
  g.font = 'bold 38px Overpass, sans-serif'; g.fillText('ROOM NINE', 75, 394);
  g.font = 'bold 78px Alegreya, serif'; g.fillText('10:10', 72, 478);
  g.strokeStyle = ink; g.lineWidth = 3;
  g.setLineDash([13, 9]); g.strokeRect(616, 178, 312, 236); g.setLineDash([]);
  g.font = 'bold 35px Overpass, sans-serif'; g.fillText('HANDPRINT', 673, 471);
  g.save();
  g.translate(435, 426); g.rotate(-0.25);
  g.fillStyle = g.strokeStyle = vermilion; g.lineWidth = 9;
  g.strokeRect(-129, -53, 258, 106); g.lineWidth = 3; g.strokeRect(-120, -44, 240, 88);
  g.font = 'bold 63px Overpass, sans-serif'; g.fillText('PROOF', -102, 24, 207);
  g.restore();
}

function signature(g: Pen) {
  g.fillStyle = ink;
  g.font = 'bold 50px Alegreya, serif'; g.fillText('Permission to travel', 77, 109);
  g.fillRect(77, 135, 828, 4);
  g.save(); g.translate(0, 90); bellSignature(g); g.restore();
  g.fillStyle = ink; g.fillRect(77, 334, 815, 3);
  g.font = 'bold 36px Overpass, sans-serif'; g.fillText('PARENT OR GUARDIAN', 77, 389);
  // A scrap of Nico’s exercise book masks the drawing, apart from Miss Keene’s bun.
  g.lineWidth = 6; g.strokeStyle = '#4a5670';
  g.stroke(new Path2D('M704 485 Q727 349 834 406 Q842 352 894 368 Q928 390 886 432 M866 385 Q928 398 862 423 M738 440 Q808 404 817 405'));
  g.save(); g.translate(640, 423); g.rotate(-0.05);
  g.fillStyle = '#34587c55'; g.fillRect(-3, 7, 296, 100);
  g.fillStyle = '#faefcf'; g.fillRect(0, 0, 296, 100);
  g.fillStyle = '#bba76499'; g.fillRect(92, -13, 110, 29);
  g.fillStyle = '#403743'; g.font = 'italic bold 54px Alegreya, serif'; g.fillText('No peeking', 22, 69, 249);
  g.restore();
}

function rubbing(g: Pen) {
  g.fillStyle = '#f9edd2'; g.fillRect(0, 0, 1000, 560);
  g.fillStyle = '#758ebe55';
  for (let i = 0; i < 8; i++) g.fillRect(0, 40 + i * 70, 1000, 3);
  g.fillStyle = '#b25a4e77'; g.fillRect(58, 0, 3, 560);
  g.fillStyle = '#403743'; g.font = 'italic bold 57px Alegreya, serif'; g.fillText('From the back of Ada’s form', 87, 108);
  // Light graphite strokes around the ridges, dark where the type has bitten.
  g.save(); g.translate(0, 89);
  g.strokeStyle = '#3f37401d'; g.lineWidth = 5;
  for (let i = 0; i < 410; i++) {
    const x = 56 + i * 2, y = 78 + 16 * Math.cos(i / 39) + i * 11 % 32;
    g.beginPath(); g.moveTo(x + 48, y); g.lineTo(x + i * 7 % 12, y + 116 + i * 29 % 59); g.stroke();
  }
  bellSignature(g);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff7eb43';
  for (let i = 0; i < 5400; i++) g.fillRect(61 + (i * 79.2) % 844, 102 + i * 29.39 % 145, 2, 3.5);
  g.restore();
  g.font = 'italic 64px Alegreya, serif'; g.fillText('Nico Park', 585, 482);
  g.lineWidth = 6; g.strokeStyle = '#4c4552';
  g.stroke(new Path2D('M96 478 l16 -48 18 48 -42 -26 48 0 -40 26 M156 463 Q314 440 488 461 M477 449 l25 13 -29 9'));
}

function draw(g: Pen, side: ProofSide) {
  g.lineJoin = g.lineCap = 'round';
  if (side === 'rubbing') rubbing(g);
  else {
    g.fillStyle = '#aed5e6'; g.fillRect(0, 0, 1000, 560);
    g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(34, 29, 932, 502);
    for (const x of [34, 966]) for (const y of [29, 531]) {
      g.fillStyle = light; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.stroke();
      g.fillStyle = ink; g.fillRect(x - 22, y - 2, 44, 4); g.fillRect(x - 2, y - 22, 4, 44);
    }
    if (side === 'front') schoolCopy(g);
    else signature(g);
  }
  const curl = g.createLinearGradient(0, 0, 1000, 0);
  curl.addColorStop(0, '#29203f4a'); curl.addColorStop(0.08, '#fffaf018');
  curl.addColorStop(0.42, '#fffaf000'); curl.addColorStop(0.92, '#fffaf026'); curl.addColorStop(1, '#29203f44');
  g.fillStyle = curl; g.fillRect(0, 0, 1000, 560);
}

export function blueProof(side: ProofSide) {
  const paper = document.createElement('canvas');
  paper.width = 1000; paper.height = 560; paper.dataset.side = side;
  draw(paper.getContext('2d')!, side);
  return paper;
}

export function showProof(side: ProofSide | 'turn') {
  const width = 3.86;
  if (side !== 'turn') return showPrint(blueProof(side), 'proof-' + side, width).view;
  const sheet = new THREE.Group();
  for (const face of ['front', 'back'] as const) {
    const geometry = new THREE.PlaneGeometry(width, width * 0.56);
    const print = printedFace('proof-' + face, geometry, 1000, 560, g => draw(g, face));
    if (face === 'back') print.rotation.y = Math.PI;
    sheet.add(print);
  }
  return closeup(sheet, true, seconds => {
    const turn = THREE.MathUtils.smoothstep(seconds, 0.08, 0.67);
    sheet.rotation.set(-0.18 * Math.sin(Math.PI * turn), Math.PI * turn, -0.024, 'YXZ');
  });
}

/** The class roll at the lift precedes the blue proof in the print shop. */
export function schoolRoll(unfolded: boolean) {
  const sheet = new THREE.Group();
  const h = unfolded ? 891 : 683;
  sheet.add(printedFace(unfolded ? 'school-roll' : 'school-names', new THREE.PlaneGeometry(3.87, h / 300), 1161, h, g => {
    const paper = g.createLinearGradient(0, 0, 1161, 0);
    for (const [p, c] of [[0, '#d6ae72'], [0.1, '#f9e7bd'], [0.49, '#ffedc2'], [0.5, '#ddc49d'], [0.53, '#f8dfb4'], [1, '#eaca95']] as const) paper.addColorStop(p, c);
    g.fillStyle = paper; g.fillRect(0, 0, 1161, 891);
    g.fillStyle = ink; g.font = 'bold 69px Alegreya, serif';
    g.fillText('FIRST STATION', 70, 92);
    g.font = 'bold 46px Overpass, sans-serif'; g.fillText('SCHOOL ROLL', 747, 88);
    g.fillRect(65, 111, 1031, 8); g.fillRect(65, 124, 1031, 2);
    // Each signature is a separate pen stroke. Keep the pencilled addition legible at phone size.
    g.strokeStyle = ink; g.lineWidth = 4; g.lineCap = 'round';
    g.font = 'bold 26px monospace';
    for (let i = 0; i < 30; i++) {
      const x = 72 + Math.floor(i / 15) * 548, y = 163 + i % 15 * 32;
      g.fillText(String(i + 1).padStart(2, '0'), x, y);
      g.fillStyle = '#60687e61'; g.fillRect(x + 44, y + 4, 422, 2); g.fillStyle = ink;
      g.beginPath();
      let k = x + 65;
      for (let word = 0; word < 2; word++) {
        g.moveTo(k - 20, y - 10);
        g.bezierCurveTo(k + 36, y - 36, k - 16, y + 12, k + 9, y - 3);
        for (let n = 0; n < 5 + (i * 5 + word * 3) % 7; n++) {
          const a = (i * 13 + n * 7 + word) % 16;
          g.bezierCurveTo(k + 28, y - 9 - a, k + a - 4, y + a / 2, k + 16, y - 4);
          k += 15;
        }
        k += 51;
      }
      g.stroke();
    }
    g.fillStyle = vermilion; g.fillRect(65, 638, 1031, 4);
    if (!unfolded) return;
    g.fillStyle = '#4c4552'; g.translate(88, 805); g.rotate(-0.03);
    g.font = 'italic bold 139px Alegreya, serif'; g.fillText('Ada Bell', 0, 0, 478);
    g.font = 'bold 39px Overpass, sans-serif'; g.fillText('FIRST DAY OF SERVICE', 537, -60, 460);
    g.font = 'italic bold 74px Alegreya, serif'; g.fillText('9th birthday', 528, 17, 468);
  }));
  return closeup(sheet, !unfolded, (_, lift) => {
    sheet.position.y = -1.15 * (1 - lift);
    sheet.rotation.set(0.26 * (1 - lift), 0, -0.031);
  });
}
