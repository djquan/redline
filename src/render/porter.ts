import * as THREE from 'three';
import type { PorterBeat } from '../story/director';
import { release } from './assets';
import { printedFace } from './closeup';
import { closeUp, frame, type Performer } from './performance';
import { swatch } from './wardrobe';

function roomKey() {
  const key = swatch('porter-key');
  key.round('#db963d', 0.17, 0.17, 0.09, 0, 0, 0).rotation.z = Math.PI / 2;
  key.round('#fec95c', 0.055, 0.055, 0.56, 0.29, 0, 0).rotation.z = Math.PI / 2;
  const ring: [number, number, number][] = [];
  for (let i = 0; i <= 16; i++) ring.push([0.72 + 0.19 * Math.cos(i * Math.PI / 8), 0.19 * Math.sin(i * Math.PI / 8), 0]);
  key.cord('#f5bb53', 0.051, ring);
  key.cord('#ede0ac', 0.022, [[0.71, -0.1, 0.04], [0.67, -0.26, -0.06], [0.63, -0.47, 0.01], [0.74, -0.17, 0.09]]);
  const group = key.finish();
  group.position.set(0.57, 1.66, 8.89);
  const tag = printedFace('night-porter', new THREE.PlaneGeometry(1.16, 0.76), 580, 380, g => {
    g.fillStyle = '#ffedbd'; g.fillRect(0, 0, 580, 380);
    g.strokeStyle = '#c1432b'; g.lineWidth = 11; g.strokeRect(19, 19, 542, 342);
    g.fillStyle = '#463031'; g.beginPath(); g.arc(290, 61, 19, 0, 2 * Math.PI); g.fill();
    g.font = 'bold 108px Georgia, serif'; g.textAlign = 'center';
    g.fillText('NIGHT', 290, 196); g.fillText('PORTER', 290, 310);
  });
  tag.rotation.set(-0.52, 0.88, -0.11, 'YXZ');
  tag.position.set(0.62, -0.74, 0.07);
  group.add(tag);
  return group;
}

function plaque() {
  const plaque = printedFace('room-plaque', new THREE.PlaneGeometry(3.42, 1.44), 1140, 480, g => {
    const brass = g.createLinearGradient(0, 0, 860, 480);
    for (const [i, color] of ['#bd7436', '#f9d984', '#e0a24b', '#edd589', '#bc7937'].entries()) brass.addColorStop(i / 4, color);
    g.fillStyle = brass; g.fillRect(0, 0, 1140, 480);
    g.strokeStyle = '#754019'; g.lineWidth = 9; g.strokeRect(18, 18, 1104, 444);
    g.textAlign = 'center'; g.fillStyle = '#482919'; g.font = 'bold 84px Georgia, serif';
    g.fillText('PLEASE LEAVE', 570, 142); g.fillText('THE ROOM AS', 570, 269); g.fillText('YOU FOUND IT', 570, 396);
    for (const x of [66, 1074]) for (const y of [64, 416]) {
      g.beginPath(); g.arc(x, y, 19, 0, 2 * Math.PI); g.fill();
      g.fillStyle = '#f1c87c'; g.fillRect(x - 14, y - 3, 28, 6); g.fillStyle = '#482919';
    }
  });
  const box = swatch('packing-paper');
  box.panel('#774739', 3.92, 0.22, 2.18, 0, 0.28, 0);
  for (const side of [-1, 1]) {
    box.panel('#b67c4d', 4.04, 0.36, 0.12, 0, 0.44, side * 1.07);
    box.panel('#a26a42', 0.12, 0.36, 2.23, side * 1.96, 0.44, 0);
    box.panel('#c18a58', 0.79, 0.092, 2.21, side * 2.36, 0.41, 0, -0.39 * side);
    box.panel('#e7d7ae', 3.72, 0.04, 1.29, 0, 0.41, side * 0.31).rotation.y = side * 0.071;
    for (let i = 0; i < 3; i++) box.panel('#8f826e', 2.74 - i * 0.29, 0.02, 0.04, 0, 0.45, side * (0.93 - i * 0.08));
  }
  const group = box.finish();
  group.position.set(13.43, 0.02, 11.4);
  group.rotation.y = 0.77;
  plaque.position.y = 0.58;
  plaque.rotation.x = -1.46;
  group.add(plaque);
  return group;
}

export function porter(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, beat: PorterBeat) {
  if (beat === 'key' || beat === 'plaque') {
    const key = beat === 'key', prop = key ? roomKey() : plaque();
    set.add(prop);
    at.copy(prop.position).add(key ? new THREE.Vector3(0.52, -0.44, 0.06) : new THREE.Vector3(0, 0.56, 0));
    return closeUp(cast, [], {
      framing: key ? frame(2.47, 2.39) : frame(4.56, 2.97),
      tick() {}, dispose() { prop.removeFromParent(); release(prop); },
    });
  }
  const gift = set.getObjectByName(beat === 'rope' ? 'bell-pull' : 'loft-' + beat);
  if (!gift) return;
  gift.getWorldPosition(at);
  const em = cast.get('extra-em')?.actor;
  if (!em) return;
  at.y += beat === 'lantern' ? 1 : beat === 'rope' ? 0 : 0.59;
  at.lerp(em.root.position, 0.46);
  at.y += 0.44;
  return closeUp(cast, [em], {
    featured: gift, framing: frame(6.17, beat === 'lantern' ? 7.45 : beat === 'rope' ? 6.38 : 5.57),
    nameSide: 'above', tick() {}, dispose() {},
  });
}
