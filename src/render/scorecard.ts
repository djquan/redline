import * as THREE from 'three';
import type { GameShot } from '../story/director';
import { closeup, printedFace } from './closeup';
import { inkFind } from './ink';
import { looseFind } from './worn';

function lettering(g: CanvasRenderingContext2D, rule: string) {
  for (let size = 62; size >= 38; size -= 2) {
    g.font = 'bold italic ' + size + 'px serif';
    const lines = [''];
    for (const word of rule.split(' ')) {
      const line = (lines.at(-1) + ' ' + word).trim();
      if (g.measureText(line).width > 680) lines.push(word);
      else lines[lines.length - 1] = line;
    }
    if (lines.length * size > 318) continue;
    lines.forEach((line, i) => g.fillText(line, 58, 417 + (i - (lines.length - 1) / 2) * 72));
    return;
  }
}

export function paintRules(g: CanvasRenderingContext2D, title: string, rule: string) {
  g.fillStyle = '#fff1cc'; g.fillRect(0, 0, 1200, 750);
  g.fillStyle = '#156360'; g.fillRect(0, 0, 1200, 92);
  g.lineWidth = 4; g.strokeStyle = '#156360'; g.strokeRect(14, 14, 1172, 722);
  g.font = 'bold 46px monospace'; g.fillStyle = '#fff1cc';
  g.fillText('PLOVER ST.  ★  THIRD BASE', 50, 62, 663);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i === 8 ? '#ffa545' : '#fff1cc'; g.fillRect(765 + i * 43, 25, 40, 44);
    g.fillStyle = '#156360'; g.fillText(String(i + 1), 771 + i * 43, 63);
  }
  g.fillStyle = '#b32d40'; g.font = 'bold 82px serif'; g.fillText(title, 53, 194, 1090);
  g.strokeStyle = '#8dabb152'; g.lineWidth = 3;
  for (let y = 217; y <= 650; y += 72) {
    g.beginPath(); g.moveTo(26, y); g.lineTo(1174, y); g.stroke();
  }
  g.fillStyle = '#243964'; lettering(g, rule);
  g.strokeStyle = '#da794a'; g.lineWidth = 8;
  g.stroke(new Path2D('M798 429L950 272 1114 429 950 595Z'));
  g.font = 'italic bold 49px serif'; g.fillText('A. Bell', 52, 699);
  g.fillStyle = '#b32d40'; g.fillText('+ B. Bell', 222, 702);
}

/** The original toy sits on Ada’s card. The face bearing the owner's stamp looks up. */
export function scorecard({ toy, title, rule, stamp }: GameShot) {
  const card = new THREE.Group();
  const paper = printedFace('playground-rules', new THREE.PlaneGeometry(3.84, 2.4), 1200, 750,
    g => paintRules(g, title, rule));
  card.add(paper);
  const item = looseFind(toy)!;
  item.name = 'toy-' + toy;
  const mark = inkFind(item, toy, stamp)!;
  item.quaternion.copy(mark.quaternion).invert();
  item.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -0.26);
  item.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), 0.18);
  const bounds = new THREE.Box3().setFromObject(item, true), size = bounds.getSize(new THREE.Vector3());
  const scale = 1.23 / Math.max(size.x, size.y, size.z);
  const center = bounds.getCenter(new THREE.Vector3());
  item.scale.multiplyScalar(scale);
  item.position.set(1.12 - center.x * scale, -0.18 - center.y * scale, 0.03 - bounds.min.z * scale);
  card.add(item);
  return closeup(card, true, (_, lift) => {
    card.position.y = -1.18 * (1 - lift);
    card.rotation.set(0.47 * (1 - lift), 0, 0.028);
  });
}
