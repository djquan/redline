import * as THREE from 'three';
import { closeup } from './closeup';

/** The machine cuts the paper, but the conductor's granddaughter coloured in the moons. */
export function moonTicket(destination: string) {
  const paper = document.createElement('canvas');
  paper.width = 1080; paper.height = 600;
  const g = paper.getContext('2d')!;
  const navy = '#1b2946', cream = '#ffe6ad', red = '#9b3326', gold = '#ffc64b';
  g.fillStyle = cream;
  g.beginPath(); g.roundRect(0, 0, 1080, 600, 32); g.fill();
  g.fillStyle = navy;
  g.fillRect(24, 24, 1032, 552);
  g.strokeStyle = cream; g.lineWidth = 3; g.strokeRect(39, 39, 1002, 522);
  g.textAlign = 'center';
  g.fillStyle = gold;
  g.font = 'bold 43px monospace';
  g.fillText('R E D   L I N E', 540, 101);
  for (const x of [83, 779]) g.fillRect(x, 82, 218, 4);
  g.fillStyle = cream;
  g.font = 'bold 97px serif';
  g.fillText('REQUEST STOP', 540, 211, 900);
  g.fillRect(65, 247, 950, 134);
  g.fillStyle = red;
  g.save(); g.translate(540, 342); g.rotate(-0.018);
  g.font = 'bold 87px monospace';
  g.fillText(destination.toUpperCase(), 0, 0, 889);
  g.restore();
  const crescent = new Path2D('M15 -47 C-20 -36 -21 24 35 33 C11 61 -48 43 -48 0 C-48 -30 -19 -55 15 -47Z');
  for (let i = 0; i < 6; i++) {
    g.save();
    g.translate(175 + i * 149, 471 + [1, -8, 5, 0, 5, -7][i]!);
    g.rotate([-0.18, 0.24, -0.33, 0.02, 0.28, -0.33][i]!);
    g.fillStyle = i % 2 ? '#ffd756' : '#ffba43';
    g.fill(crescent);
    g.strokeStyle = cream; g.lineWidth = 4;
    g.translate(5, 3); g.stroke(crescent);
    g.restore();
  }
  g.fillStyle = cream;
  for (let i = 0; i < 7; i++) {
    g.save(); g.translate(96 + i * 148, i % 2 ? 500 : 442);
    g.fill(new Path2D('M0 -17 L5 -5 L15 0 L5 4 L0 17 L-4 4 L-15 0 L-4 -4Z'));
    g.restore();
  }
  const crease = g.createLinearGradient(510, 0, 562, 0);
  crease.addColorStop(0, '#4c281500'); crease.addColorStop(0.54, '#4c28154a');
  crease.addColorStop(0.56, '#ffffcd66'); crease.addColorStop(1, '#ffffcd00');
  g.fillStyle = crease; g.fillRect(510, 0, 52, 600);
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  for (const x of [0, 1080]) {
    g.beginPath(); g.arc(x, 314, 48, 0, Math.PI * 2); g.fill();
  }
  return paper;
}

export function issueTicket(destination: string) {
  const subject = new THREE.Group(), map = new THREE.CanvasTexture(moonTicket(destination));
  map.colorSpace = THREE.SRGBColorSpace;
  const ticket = new THREE.Mesh(new THREE.PlaneGeometry(3.96, 2.2), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false }));
  ticket.name = 'moon-ticket';
  subject.add(ticket);
  const view = closeup(subject, true, (_, lift) => {
    subject.position.y = (lift - 1) * 1.45;
    subject.rotation.set(0.42 * (1 - lift), 0.16 * (lift - 1), -0.046 + 0.15 * (1 - lift));
  });
  return { view, page: undefined };
}
