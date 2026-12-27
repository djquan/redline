import * as THREE from 'three';
import type { StreetName } from '../story/street-names';
import { closeup } from './closeup';

/** The machine prints in black. The only marks in blue are the ones
 * passengers add themselves after the train pulls in. */
export function registerPaper(names: StreetName[]) {
  const paper = document.createElement('canvas');
  const width = paper.width = 1050, height = paper.height = 222 + names.length * 166;
  const g = paper.getContext('2d')!;
  const stock = g.createLinearGradient(0, 0, width, height);
  stock.addColorStop(0, '#ffeec6'); stock.addColorStop(0.45, '#f0dbb1'); stock.addColorStop(1, '#fff4d4');
  g.fillStyle = stock; g.fillRect(0, 0, width, height);
  g.strokeStyle = '#c4a987'; g.lineWidth = 4;
  for (let x = 56; x < width; x += 56) {
    g.beginPath(); g.moveTo(x, 23); g.lineTo(x + 29, 23); g.stroke();
    g.beginPath(); g.moveTo(x, height - 22); g.lineTo(x + 29, height - 22); g.stroke();
  }
  g.fillStyle = '#a22738';
  g.fillRect(43, 47, 964, 96);
  g.fillStyle = '#fff3ce'; g.font = 'bold 63px monospace';
  g.fillText('M STREET', 80, 116);
  g.textAlign = 'right'; g.fillText('8:47', 966, 116);
  g.textAlign = 'left';
  g.fillStyle = '#b23840'; g.fillRect(532, 143, 3, height - 200);
  g.strokeStyle = '#916956'; g.lineWidth = 3;
  for (const [i, person] of names.entries()) {
    const y = 143 + 166 * i;
    g.beginPath(); g.moveTo(43, y + 166); g.lineTo(1007, y + 166); g.stroke();
    g.fillStyle = '#2a2831'; g.font = 'bold 60px monospace';
    g.fillText(person.name, 57, y + 104, 449);
    if (!person.note) continue;
    g.save();
    g.translate(562, y + 109);
    g.strokeStyle = g.fillStyle = '#233e70'; g.lineCap = g.lineJoin = 'round';
    if (person.id === 'miriam') {
      g.rotate(-0.044);
      g.font = 'italic bold 54px serif'; g.fillText(person.note, 0, 0, 324);
      g.lineWidth = 6; g.stroke(new Path2D('M393 -76L363 34M323 23L402 46M330 26L324 44M345 30L339 48M361 35L355 53M377 40L372 57M394 44L389 62'));
    } else if (person.id === 'aldis') {
      g.rotate(-0.046);
      g.font = 'italic 60px serif';
      const split = person.note.lastIndexOf(' ', 11);
      g.fillText(person.note.slice(0, split), 0, -28, 410);
      g.fillText(person.note.slice(split + 1), 33, 34, 380);
    } else {
      g.rotate(0.025);
      g.font = 'italic bold 72px serif'; g.fillText(person.note, 22, -8, 385);
      g.lineWidth = 5;
      g.stroke(new Path2D('M198 18Q268 9 334 12M215 27L321 22'));
    }
    g.restore();
  }
  return paper;
}

export function readRegister(names: StreetName[]) {
  const slip = new THREE.Group();
  const paper = registerPaper(names);
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 3.9 * paper.height / paper.width), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  face.name = 'street-register';
  slip.add(face);
  const view = closeup(slip, true, (_, lift) => {
    slip.position.y = -1.2 * (1 - lift);
    slip.rotation.set(0.6 * (1 - lift), 0, -0.024);
  });
  return { view, page: undefined };
}
