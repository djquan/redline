import * as THREE from 'three';
import { BOONS } from '../rules/boons';
import type { ReceiptShot } from '../story/director';
import { closeup, printedFace } from './closeup';
import { impression } from './ink';

/** Print the reward on taxi stock. The owners use whatever space is left. */
export function returnedFind({ receipt, silver, note, stamp }: ReceiptShot) {
  const slip = new THREE.Group();
  const face = printedFace('cab-receipt', new THREE.PlaneGeometry(3.9, 2.65), 1170, 795, g => {
    const paper = g.createLinearGradient(0, 0, 36, 795);
    paper.addColorStop(0, '#ffe4ae');
    paper.addColorStop(0.51, '#fff2cc');
    paper.addColorStop(0.52, '#efdaad');
    paper.addColorStop(1, '#fff2d0');
    g.fillStyle = paper; g.fillRect(0, 0, 1170, 795);
    g.fillStyle = '#ffc02e'; g.fillRect(0, 0, 1170, 78);
    g.fillStyle = '#30252b';
    for (let i = 0; i < 30; i++) g.fillRect(i * 39, (i % 2) * 39, 39, 39);
    g.font = 'bold 52px monospace';
    g.fillText('LOST PROPERTY', 58, 154);
    g.textAlign = 'right'; g.fillText(silver + ' SILVER', 1110, 154);
    g.textAlign = 'left'; g.font = 'bold 72px serif';
    g.fillText(BOONS[receipt]!.name, 56, 244, stamp ? 914 : 1052);
    if (stamp) g.drawImage(impression(stamp), 992, 166, 106, 106);
    g.fillStyle = '#a06743';
    for (let x = 58; x < 1110; x += 37) g.fillRect(x, 284, 21, 5);
    g.translate(58, 303); g.rotate(-0.018);
    g.fillStyle = '#253764';
    const lines: string[] = [];
    for (let size = 76; size >= 46; size -= 2) {
      g.font = 'italic ' + size + 'px serif';
      lines.length = 0;
      let line = '';
      for (const word of note.split(' ')) {
        const next = line ? line + ' ' + word : word;
        if (g.measureText(next).width > 1040) { lines.push(line); line = word; }
        else line = next;
      }
      lines.push(line);
      if (lines.length * size * 1.14 <= 446) break;
    }
    const step = Math.min(90, 446 / lines.length);
    lines.forEach((line, i) => g.fillText(line, 0, 238 + (i - (lines.length - 1) / 2) * step));
    g.resetTransform();
    g.globalCompositeOperation = 'destination-out';
    for (let x = 0; x <= 1170; x += 30) {
      g.beginPath(); g.arc(x, 795, 10, 0, Math.PI * 2); g.fill();
    }
  });
  face.material.alphaTest = 0.5;
  slip.add(face);
  const view = closeup(slip, true, (_, lift) => {
    slip.rotation.set(0.68 * (1 - lift), 0, -0.047);
    slip.position.y = -1.85 * (1 - lift);
  });
  return { view, page: undefined };
}
