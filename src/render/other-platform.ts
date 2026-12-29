import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';
import type { Actor } from './actor';
import { release } from './assets';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';
import { payphone } from './window';

/** Leave the bench fixed. Ada tilts her face up to the passenger beside her. */
export function onTheBench(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: Actor, stem: boolean) {
  const ada = cast.get('extra-ada')?.actor;
  if (!ada) return;
  const { x, y, z } = ada.root.position;
  const sit = ada.takeMark(x, z, 1.05, {}, 'Sit_Chair_Idle');
  ada.root.position.y = y;
  const stand = hero.takeMark(x + 1.54, z - 0.44, -0.88, {});
  const look = turn(ada, 'head', e(0.18, 0.16), e(-0.31, 0.57, -0.1));
  const listen = turn(hero, 'head', e(0.09, -0.11), e(0.17, -0.08, 0.12));
  const hand = ada.grip('off')!;
  const hold = stem && reachWith(ada, 'l', new THREE.Vector3(0.9, -1, -0.2));
  const point = new THREE.Vector3();
  const key = stem ? swatch('pear-stem') : undefined;
  key?.panel('#864622', 0.06, 0.37, 0.058, 0, 0.27, 0, -0.12);
  key?.oval('#799934', 0.11, 0.041, 0.068, 0.11, 0.2, 0).rotateZ(0.34);
  const twig = key?.finish();
  if (twig) ada.root.add(twig);
  at.set(x + 0.84, 1.12, z - 0.31);
  let t = 0;
  const echo = cast.get('extra-reflection')?.actor;
  return closeUp(cast, echo ? [ada, hero, echo] : [ada, hero], {
    nameSide: 'above', framing: frame(4.73, 3.57),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const lift = THREE.MathUtils.smoothstep(t, 0.13, 0.74);
      look(lift); listen(lift);
      if (twig && hold) {
        hold(point.set(x + 0.33 + lift * 0.57, 1.03 + lift * 0.19, z - 0.1));
        ada.root.worldToLocal(hand.getWorldPosition(twig.position));
      }
    },
    dispose() { if (twig) { twig.removeFromParent(); release(twig); } sit(); stand(); },
  });
}

/** A door onto a second platform. The destination can only be read from the far side. */
export function otherPlatform() {
  const g = new THREE.Group();
  g.name = 'other-platform';
  g.position.set(19.15, 0, 6.06);
  const rail = mat('#273044'), red = mat('#ae1530'), nickel = mat('#bbc7db'), blue = glow('#7eedff', 0.93);
  const edge = glow('#ffcf85', 0.75);
  const glass = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.36, color: '#8cffff', depthWrite: false });
  box(g, 4.6, 4.25, 0.065, 0, 0.06, 0, glass).castShadow = false;
  for (const side of [-1, 1]) {
    const x = side * 2.33;
    box(g, 0.31, 4.62, 0.33, x, 0, 0, nickel);
    box(g, 0.17, 4.26, 0.22, x, 0.1, 0.17, red);
    box(g, 0.058, 4.25, 0.085, x - side * 0.19, 0.1, 0.18, blue);
    for (const y of [0.68, 3.42]) cyl(g, 0.086, 0.086, 0.41, x + side * 0.18, y, 0.17, rail, 8);
  }
  box(g, 4.94, 0.17, 0.75, 0, 0, 0.21, nickel);
  box(g, 4.94, 0.041, 0.1, 0, 0.17, 0.51, edge);
  box(g, 4.94, 0.64, 0.37, 0, 4.32, 0, rail);
  box(g, 4.21, 0.07, 0.18, 0, 4.23, 0.15, edge);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(4.84, 0.55),
    sign([{ text: ' FARRAGUT NORTH', size: 51 }], 4.84, 0.55, '#9b1123'));
  panel.position.set(0, 4.64, 0.2);
  panel.scale.x = -1;
  g.add(panel);
  for (let i = 0; i < 3; i++) {
    box(g, i === 2 ? 0.2 : 0.077, 3.98, 0.012, 0.78 + i * 0.21, 0.25, 0.13, glass).rotation.z = -0.26;
  }
  const phone = payphone();
  phone.position.set(4.06, 0, 0.72);
  g.add(phone);
  return batchSolids(g, [rail, red, nickel]);
}
