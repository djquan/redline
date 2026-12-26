import * as THREE from 'three';
import { closeup } from './closeup';
import { type Keepsake, type Sitter, miloPaper, paw } from './milo';
import { batchSolids, box, cyl, mat } from './solids';

export function pencilCase() {
  const kit = new THREE.Group(), tin = mat('#484150'), lip = mat('#aca396'), ink = mat('#70218e');
  const card = mat('#fff0c8'), red = mat('#c83427'), blue = mat('#26598d'), yellow = mat('#f4b430'), wood = mat('#d59a66');
  kit.name = 'milo-kit';
  kit.position.set(0.39, 0.923, 0);
  // The raised lid lets you see the purple pad from across the platform.
  const pad = new THREE.Group();
  pad.position.set(-0.51, 0, -0.029);
  pad.rotation.y = -0.16;
  kit.add(pad);
  box(pad, 0.78, 0.10, 0.57, 0, 0, 0, tin);
  box(pad, 0.76, 0.02, 0.55, 0, 0.10, 0, lip);
  box(pad, 0.67, 0.024, 0.46, 0, 0.12, 0, ink);
  box(pad, 0.124, 0.064, 0.029, 0, 0.048, 0.29, lip);
  const lid = new THREE.Group();
  lid.position.set(0, 0.1, -0.28);
  lid.rotation.x = -0.35;
  pad.add(lid);
  box(lid, 0.78, 0.57, 0.06, 0, 0, 0, tin);
  box(lid, 0.694, 0.49, 0.02, 0, 0.04, 0.03, lip);
  box(lid, 0.49, 0.32, 0.02, 0, 0.13, 0.041, card);
  for (const x of [-0.14, 0, 0.14]) box(lid, 0.085, 0.148, 0.017, x, 0.216, 0.057, ink);

  // A few spare timetables and stubby coloured pencils.
  const pages = new THREE.Group();
  pages.position.set(0.58, 0, 0);
  pages.rotation.y = 0.13;
  kit.add(pages);
  box(pages, 1.07, 0.036, 0.78, 0, 0, 0, card).rotation.y = -0.21;
  box(pages, 1.05, 0.025, 0.77, 0, 0.036, 0, card);
  box(pages, 1.05, 0.006, 0.12, 0, 0.063, -0.294, red);
  for (let i = -2; i < 3; i++) box(pages, 0.069, 0.005, 0.031, 0.17 * i, 0.071, -0.294, card);
  for (const [i, color] of [blue, red, yellow].entries()) {
    const pencil = new THREE.Group();
    pencil.position.set(-0.212 + i * 0.216, 0.12, 0.099);
    pencil.rotation.set(Math.PI / 2, 0.14 + 0.23 * i, 0, 'YXZ');
    pages.add(pencil);
    cyl(pencil, 0.052, 0.052, 0.57, 0, -0.34, 0, color, 6);
    cyl(pencil, 0.019, 0.052, 0.11, 0, 0.23, 0, wood, 6);
    cyl(pencil, 0.004, 0.019, 0.037, 0, 0.34, 0, color, 6);
  }
  return batchSolids(kit, [tin, lip, ink, card, red, blue, yellow, wood]);
}

export function markedSeat() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.translate(128, 128);
  paw(g);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const print = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshBasicMaterial({
    map, transparent: true, toneMapped: false, depthWrite: false,
  }));
  print.name = 'bench-paw';
  print.rotation.set(-Math.PI / 2, 0, -1.09);
  print.position.set(-1.14, 0.925, 0);
  return print;
}

/** A thumb over the corner of the timetable, the rest of the glove behind. */
function glove({ look }: Sitter) {
  const hand = new THREE.Group(), leather = mat('#8d4d31'), palm = mat('#b97447');
  const seam = mat('#67372b'), stitch = mat('#f1b875'), cloth = mat(look.cloth), piping = mat(look.accent);
  const pad = (x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.Material, turn = 0) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), color);
    p.position.set(x, y, z); p.scale.set(w, h, d);
    p.rotation.z = turn;
    hand.add(p);
  };
  pad(-0.04, -0.12, -0.15, 0.35, 0.51, 0.27, leather, -0.31);
  for (let i = 0; i < 4; i++) {
    const x = -0.156 + i * 0.179;
    pad(x, 0.22 + i * 0.052, -0.297, 0.141, 0.371, 0.13, leather, -0.28);
  }
  pad(-0.108, 0, 0.109, 0.174, 0.33, 0.154, leather, -0.45);
  pad(0.036, 0.219, 0.159, 0.144, 0.241, 0.128, palm, -0.62);
  for (let i = 0; i < 4; i++) box(hand, 0.044, 0.013, 0.017, -0.063 + i * 0.052, 0.208 - i * 0.033, 0.271 - (i - 1.5) ** 2 * 0.009, stitch).rotation.z = -0.56;
  cyl(hand, 0.31, 0.55, 4, -0.16, -4.35, -0.19, cloth, 10);
  cyl(hand, 0.348, 0.36, 0.18, -0.16, -0.52, -0.19, seam, 10);
  for (const y of [-0.55, -0.39]) cyl(hand, 0.365, 0.37, 0.048, -0.16, y, -0.19, piping, 10);
  return batchSolids(hand, [leather, palm, seam, stitch, cloth, piping]);
}

/** The paper straightens along its old fold as the player pulls the corners apart. */
export function openReward(kind: Keepsake, hero: Sitter, animate: boolean) {
  const subject = new THREE.Group(), map = new THREE.CanvasTexture(miloPaper(kind, hero));
  map.colorSpace = THREE.SRGBColorSpace;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.1, 2, 1), new THREE.MeshBasicMaterial({
    map, toneMapped: false, side: THREE.DoubleSide,
  }));
  paper.name = 'milo-' + kind;
  subject.add(paper);
  const left = glove(hero), right = left.clone();
  right.scale.x = -1;
  subject.add(left, right);
  const points = paper.geometry.getAttribute('position');
  let opened = false;
  return closeup(subject, animate, (_seconds, lift) => {
    if (opened) return;
    opened = lift === 1;
    const fold = 0.12 + 0.94 * (1 - lift);
    const side = 1.75 * Math.cos(fold), z = 1.75 * Math.sin(fold);
    for (let i = 0; i < 6; i++) {
      const dx = i % 3 - 1;
      points.setX(i, dx * side);
      points.setZ(i, dx ? z : 0);
    }
    points.needsUpdate = true;
    left.position.set(-side, -0.931, z);
    right.position.set(side, -0.874, z);
    left.rotation.set(-0.04, fold, -0.29, 'YXZ');
    right.rotation.set(-0.04, -fold, 0.29, 'YXZ');
    subject.position.y = 0.025 - (1 - lift) * 1.28;
    subject.rotation.set(-0.06 - (1 - lift) * 0.41, 0.036, 0.048 + (1 - lift) * 0.07);
  });
}
