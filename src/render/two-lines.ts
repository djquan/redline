import * as THREE from 'three';
import { PORTER_NUMBER, RIDER_NUMBER } from '../story/services';
import { closeup, printedFace } from './closeup';

const w = 1056, h = 352;
type Ink = CanvasRenderingContext2D;

function sticker(g: Ink, number: string, name?: string) {
  const ink = number === PORTER_NUMBER ? '#9c1d36' : '#183e64';
  g.save();
  g.fillStyle = '#fff2c9';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#e7bd79';
  g.fillRect(0, 0, w, 29);
  g.fillStyle = '#ffde9d';
  for (let x = 4; x < w; x += 14) g.fillRect(x, 0, 5, 29);
  g.fillStyle = g.strokeStyle = ink;
  g.lineWidth = 6;
  g.strokeRect(21, 45, w - 42, h - 66);
  g.fillRect(25, 48, 280, 280);
  g.fillStyle = '#fff3cf';
  g.beginPath(); g.arc(165, 171, 91, 0, Math.PI * 2); g.fill();
  g.fillStyle = ink;
  g.beginPath(); g.arc(165, 171, 42, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 10; i++) {
    const a = 0.65 - i * 0.535;
    g.beginPath(); g.arc(165 + 64 * Math.cos(a), 171 + 64 * Math.sin(a), 12, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#fff3cf';
  g.font = 'bold 29px monospace';
  g.textAlign = 'center';
  g.fillText('FIRST STATION', 165, 306);
  g.fillStyle = ink;
  g.font = 'bold 168px monospace';
  g.fillText(number, 670, 201, 652);
  g.setLineDash([6, 7]);
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(352, 298); g.lineTo(989, 298); g.stroke();
  if (name) {
    g.translate(674, 282);
    g.rotate(-0.041);
    g.fillStyle = '#244e91';
    g.font = 'italic bold 82px Alegreya, serif';
    g.fillText(name, 0, 0, 592);
  }
  g.restore();
}

export function phoneNumbers(hero: string) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h * 2 + 18;
  const g = canvas.getContext('2d')!;
  sticker(g, RIDER_NUMBER, hero);
  g.translate(0, h + 18);
  sticker(g, PORTER_NUMBER, 'Em');
  return canvas;
}

/** Glue strips catch on each other before the two new lines come apart. */
export function twoLines(beat: 'two-lines' | 'picked-line' | 'first-caller') {
  const subject = new THREE.Group(), single = beat === 'first-caller';
  const label = (name: string, number: string) => printedFace(name, new THREE.PlaneGeometry(3.78, 1.26), w, h,
    g => sticker(g, number, single ? 'Em' : undefined));
  const em = label('line-603', PORTER_NUMBER);
  const hero = single ? undefined : label('line-602', RIDER_NUMBER);
  subject.add(em);
  if (hero) subject.add(hero);
  if (beat !== 'two-lines') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.017, 5, 56),
      new THREE.MeshBasicMaterial({ color: '#23519f', toneMapped: false }));
    ring.name = 'number-circle';
    ring.position.set(1.52, 0.16, 0.012);
    ring.scale.x = 0.82;
    ring.rotation.z = -0.14;
    em.add(ring);
  }
  return closeup(subject, beat !== 'picked-line', (_, lift) => {
    if (hero) {
      hero.position.set(-0.04, 0.71 - (1 - lift) * 1.6, 0);
      hero.rotation.z = 0.023;
    }
    em.position.set(0.024, single ? 0 : -0.71, 0.025);
    em.rotation.z = single ? 0.039 : -0.024;
    if (single) em.position.y = -0.86 * (1 - lift);
  });
}
