import * as THREE from 'three';
import { printedFace } from './closeup';
import { batchSolids, box, cyl, mat } from './solids';

export function flowersCase(platform: boolean) {
  const g = new THREE.Group(), lid = new THREE.Group();
  g.name = platform ? 'flowers-case' : 'porter-case';
  const red = mat('#b92527'), wine = mat('#671b21'), thread = mat('#ffe2a7'), brass = mat('#e6aa55');
  const leather = mat('#312235'), lining = mat('#1c564f'), wood = mat('#7e543f');
  const palette = [red, wine, thread, brass, leather, lining, wood];
  if (platform) {
    g.position.set(19, 1.04, 9);
    box(g, 1.69, 0.94, 1.37, 0, -1.04, 0, lining);
    box(g, 1.94, 0.11, 1.47, 0, -0.11, 0, wood);
  } else {
    g.position.set(36.44, 0, 15.49);
    g.scale.setScalar(0.76);
  }
  const base = new THREE.Group();
  base.rotation.y = 0.4;
  g.add(base);
  box(base, 2.1, 0.13, 1.42, 0, 0, 0, wine);
  box(base, 2, 0.09, 1.32, 0, 0.13, 0, lining);
  for (const s of [-1, 1]) {
    box(base, 2.11, 0.41, 0.09, 0, 0.12, s * 0.674, red);
    box(base, 0.09, 0.41, 1.3, s * 1.01, 0.12, 0, red);
    box(base, 0.149, 0.18, 0.047, s * 0.71, 0.397, 0.735, brass);
    box(base, 0.071, 0.08, 0.23, s * 0.24, 0.25, 0.82, brass);
  }
  box(base, 0.62, 0.113, 0.113, 0, 0.235, 0.93, leather);
  lid.name = 'red-lid';
  lid.position.set(0, 0.53, -0.714);
  base.add(lid);
  box(lid, 2.14, 0.108, 1.463, 0, 0.386, 0.714, red);
  box(lid, 2, 0.04, 1.31, 0, 0.36, 0.714, lining);
  for (const s of [-1, 1]) {
    box(lid, 2.133, 0.391, 0.095, 0, 0, 0.714 + s * 0.675, wine);
    box(lid, 0.1, 0.39, 1.33, s * 1.015, 0, 0.714, red);
    box(lid, 0.169, 0.031, 1.452, s * 0.71, 0.493, 0.714, leather);
    box(lid, 0.17, 0.37, 0.044, s * 0.71, 0.07, 1.444, brass);
  }
  const tag = new THREE.Group();
  tag.position.set(0.04, 0.499, 0.68);
  tag.rotation.y = -0.16;
  lid.add(tag);
  box(tag, 0.72, 0.022, 1.01, 0, 0, 0, thread);
  const arc = new THREE.Mesh(new THREE.CylinderGeometry(0.269, 0.269, 0.022, 16, 1, false, Math.PI / 2, Math.PI), red);
  arc.position.set(0, 0.038, -0.08);
  tag.add(arc);
  box(tag, 0.057, 0.022, 0.47, 0, 0.024, 0.117, red);
  box(tag, 0.133, 0.022, 0.052, 0.059, 0.024, 0.333, red);
  // Six separate sockets. Roy gets the front right seat and a strip of masking tape.
  if (platform) for (let i = 0; i < 6; i++) {
    const jar = new THREE.Group();
    jar.name = 'flowers-jar';
    jar.position.set(((i % 3) - 1) * 0.63, 0.22, i < 3 ? -0.31 : 0.31);
    const sock = mat(['#8ab989', '#b07668', '#387faa', '#ce794c', '#75a496', '#ddbf8a'][i]!);
    cyl(jar, 0.25, 0.27, 0.47, 0, 0, 0, sock, 12);
    for (const step of [0.31, 0.376]) cyl(jar, 0.265, 0.265, 0.033, 0, step, 0, thread, 12);
    cyl(jar, 0.206, 0.24, 0.12, 0, 0.47, 0, i === 5 ? brass : wood, 12);
    cyl(jar, 0.24, 0.24, 0.1, 0, 0.58, 0, i === 5 ? wine : brass, 12);
    if (i === 5) {
      const label = printedFace('roy-label', new THREE.PlaneGeometry(0.5, 0.29), 510, 240, g => {
        g.fillStyle = '#ffefd0'; g.fillRect(0, 0, 510, 240);
        g.strokeStyle = '#35203a'; g.lineWidth = 21; g.lineCap = 'round';
        g.stroke(new Path2D('M62 201 L73 39 Q231 49 72 122 L157 196 M264 44 C182 22 160 210 247 196 C313 187 335 43 251 43 M356 47 L399 128 L456 36 M399 128 L389 200'));
      });
      label.rotation.set(-Math.PI / 2, 0.35, 0, 'YXZ');
      label.position.y = 0.684;
      jar.add(label);
    }
    base.add(batchSolids(jar, [...palette, sock]));
  }
  batchSolids(lid, palette);
  return batchSolids(g, palette);
}
