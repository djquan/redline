import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';
import { payphone } from './window';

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
