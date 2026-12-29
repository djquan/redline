import * as THREE from 'three';
import type { SupperList } from '../story/guest-list';
import { release } from './assets';
import { closeUp, e, frame, reachWith, type Performer } from './performance';
import { swatch } from './wardrobe';

export function guestList({ guests, offer }: SupperList) {
  const list = document.createElement('canvas');
  list.width = 1060;
  list.height = 746;
  const g = list.getContext('2d')!;
  const paper = g.createLinearGradient(0, 700, 1060, 0);
  paper.addColorStop(0, '#f2c286'); paper.addColorStop(0.56, '#ffedc7'); paper.addColorStop(1, '#f9d69f');
  g.fillStyle = paper; g.fillRect(0, 0, 1060, 746);
  g.fillStyle = '#42707c46';
  for (let y = 112; y < 746; y += 85) g.fillRect(0, y, 1060, 3);
  g.fillStyle = '#b0453063'; g.fillRect(53, 0, 3, 746);
  g.fillStyle = '#572938'; g.textAlign = 'center';
  g.font = 'bold 67px Georgia, serif';
  g.fillText('Em’s first birthday', 530, 91);
  g.font = 'italic 52px Georgia, serif'; g.fillText('A year from yesterday', 530, 177);
  g.fillStyle = '#273141'; g.font = 'bold 53px Georgia, serif';
  g.fillText('ANYBODY WHO CAN GET HERE', 530, 261, 960);
  g.font = 'italic 57px Georgia, serif';
  const people = ['Em', ...guests];
  for (const [i, person] of people.entries()) {
    const col = i % 3, row = Math.floor(i / 3);
    g.fillText(person, 226 + col * 318, 350 + row * 85 + (i % 2) * 4, 287);
  }
  g.fillStyle = '#6b2a21'; g.font = 'italic bold 50px Georgia, serif';
  g.fillText('Em brings cake.', 530, 605);
  g.fillText(offer ? offer + ' from you.' : 'Send a word if you can.', 530, 691, 941);
  return list;
}

function notepaper() {
  const paper = swatch('em-notepaper');
  paper.panel('#5b3436', 1.05, 0.06, 0.81, 0, 0, 0);
  paper.panel('#fff1c2', 1, 0.02, 0.78, 0, 0.046, 0);
  for (let i = 0; i < 5; i++) paper.panel('#67524a', 0.73 - i % 3 * 0.13, 0.01, 0.023, -0.04, 0.061, -0.23 + i * 0.11);
  return paper.finish();
}

/** Put the paper between them, clear of the departure board at the platform edge. */
export function atTheList(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string, set: THREE.Object3D, signing: boolean) {
  const you = cast.get(hero)?.actor, em = cast.get('extra-em')?.actor;
  if (!you || !em) return;
  const a = you.takeMark(33.32, 23.69, 1.55, { 'head.quaternion': e(signing ? 0.28 : -0.04, 0.06) });
  const b = em.takeMark(34.81, 22.2, -0.02, { 'head.quaternion': e(signing ? 0.25 : -0.08, -0.1) });
  const height = Math.min(you.height, em.height) * 0.53;
  const list = signing ? notepaper() : undefined;
  list?.position.set(34.31, height, 23.17);
  list?.rotation.set(0.21, 0.75, -0.08, 'YXZ');
  if (list) set.add(list);
  const hold = reachWith(em, 'r', new THREE.Vector3(-0.46, -1, 0.51));
  const take = reachWith(you, 'l', new THREE.Vector3(0.9, -0.65, -0.62));
  const p = new THREE.Vector3();
  at.set(34.11, height + 0.06, 22.99);
  return closeUp(cast, [you, em], {
    nameSide: 'above', framing: frame(4.93, 4.27),
    tick() {
      if (!list) return;
      hold(list.localToWorld(p.set(0.45, 0, 0.1)));
      take(list.localToWorld(p.set(-0.45, 0, 0.1)));
    },
    dispose() {
      if (list) { list.removeFromParent(); release(list); }
      a(); b();
    },
  });
}
