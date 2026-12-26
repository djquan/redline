import * as THREE from 'three';
import type { Stamp } from '../rules/stamps';
import { impression } from './ink';
import { closeup, type Closeup } from './closeup';
import { batchSolids, box, cyl, mat } from './solids';

function print(w: number, h: number, paint: (ink: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round(512 * h / w);
  paint(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
}

/** A fall of brass dust above the boots, or the cold light of the carriage in the crypt. */
function backlight(crypt: boolean) {
  const wash = print(5.2, 5.2, ink => {
    const light = ink.createRadialGradient(256, 206, 50, 256, 206, 212);
    light.addColorStop(0, crypt ? '#6baaa6ed' : '#ed983ade');
    light.addColorStop(0.6, crypt ? '#7098a05c' : '#e294435c');
    light.addColorStop(1, '#1a111800');
    ink.fillStyle = light;
    ink.fillRect(0, 0, 512, 512);
    ink.translate(256, 385);
    ink.scale(1, 0.23);
    const shadow = ink.createRadialGradient(0, 0, 46, 0, 0, 178);
    shadow.addColorStop(0, '#150e19d9');
    shadow.addColorStop(1, '#150e1900');
    ink.fillStyle = shadow;
    ink.fillRect(-180, -180, 360, 360);
  });
  wash.position.z = -1.85;
  wash.material.transparent = true;
  wash.material.depthWrite = false;
  wash.renderOrder = 6;
  const stars = print(4, 3, ink => {
    for (const [x, y, r] of [[92, 90, 15], [129, 54, 6], [430, 141, 14], [450, 102, 4], [69, 213, 6], [365, 58, 8]] as const) {
      ink.fillStyle = crypt ? '#aefff1' : '#ffed9b';
      ink.shadowBlur = r;
      ink.shadowColor = ink.fillStyle;
      ink.beginPath();
      ink.moveTo(x, y - r * 1.4);
      ink.quadraticCurveTo(x + 1, y - 1, x + r, y);
      ink.quadraticCurveTo(x + 1, y + 1, x, y + r * 1.4);
      ink.quadraticCurveTo(x - 1, y + 1, x - r, y);
      ink.quadraticCurveTo(x - 1, y - 1, x, y - r * 1.4);
      ink.fill();
    }
  });
  stars.material.transparent = true;
  stars.material.depthWrite = false;
  stars.renderOrder = 7;
  return { wash, stars };
}

/** Winged ankle clasps, red laces and the note pushed down the wearer's left boot. */
function expressBoots() {
  const pair = new THREE.Group(), leather = mat('#783a25'), welt = mat('#c57840'), sole = mat('#341f29');
  const cuff = mat('#9d2834'), brass = mat('#ffc959'), lace = mat('#ec4d39');
  pair.name = 'express-boots';
  for (const side of [-1, 1]) {
    const foot = new THREE.Group();
    foot.position.set(0.292 * side, 0, -0.116);
    foot.rotation.y = -0.21 + side * 0.115;
    pair.add(foot);
    // Layer the toe above the dark sole and the welt.
    for (const [y, radius, height, finish] of [
      [0, 0.203, 0.077, sole], [0.077, 0.21, 0.04, welt], [0.116, 0.193, 0.11, leather],
    ] as const) {
      cyl(foot, radius, radius, height, 0, y, 0.156, finish, 12).scale.z = 1.85;
    }
    const toe = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), leather);
    toe.scale.set(0.186, 0.133, 0.321);
    toe.position.set(0, 0.199, 0.174);
    foot.add(toe);
    cyl(foot, 0.195, 0.166, 0.617, 0, 0.135, 0, leather, 10);
    for (const y of [0.238, 0.57]) cyl(foot, 0.2, 0.2, 0.051, 0, y, 0, sole, 10);
    cyl(foot, 0.242, 0.214, 0.14, 0, 0.613, 0, cuff, 10);
    cyl(foot, 0.246, 0.243, 0.032, 0, 0.752, 0, brass, 10);
    cyl(foot, 0.188, 0.188, 0.014, 0, 0.784, 0, sole, 10);
    box(foot, 0.079, 0.079, 0.025, 0, 0.648, 0.224, brass).rotation.z = Math.PI / 4;
    for (let i = -3; i <= 3; i++) {
      const stitch = box(foot, 0.025, 0.01, 0.011, Math.sin(i * 0.31) * 0.194, 0.179, 0.156 + Math.cos(i * 0.31) * 0.357, welt);
      stitch.rotation.y = i * 0.39;
    }
    for (let row = 0; row < 3; row++) {
      const y = 0.337 + row * 0.084;
      for (const sign of [-1, 1]) {
        box(foot, 0.167, 0.021, 0.024, 0, y, 0.179 + row * 0.005, lace).rotation.z = sign * 0.44;
        box(foot, 0.03, 0.032, 0.03, sign * 0.091, y + 0.016, 0.155 + row * 0.004, brass);
      }
    }
    for (let i = 0; i < 3; i++) {
      const feather = box(foot, 0.053, 0.051, 0.386 - i * 0.074, side * (0.235 - i * 0.014), 0.521 - 0.083 * i, -0.116 + 0.02 * i, brass);
      feather.rotation.set(0.71 - i * 0.25, -side * 0.46, 0);
    }
    cyl(foot, 0.081, 0.081, 0.045, side * 0.19, 0.386, 0.018, brass, 8).rotation.z = Math.PI / 2;
  }
  const note = print(0.36, 0.323, ink => {
    ink.fillStyle = '#ffe6af';
    ink.fillRect(0, 0, 512, 416);
    ink.textAlign = 'center';
    ink.fillStyle = '#693127';
    ink.font = 'italic bold 72px Georgia, serif';
    ink.fillText('If the bell', 256, 81);
    ink.fillText('rings twice,', 256, 165);
    ink.fillStyle = '#ae2028';
    ink.font = 'italic bold 136px Georgia, serif';
    ink.fillText('run.', 256, 280);
    ink.fillRect(144, 300, 222, 7);
    ink.fillStyle = '#dbb37e';
    ink.fillRect(0, 344, 512, 4);
  });
  note.position.set(0.3, 0.9, -0.082);
  note.rotation.set(-0.22, 0.31, -0.15);
  note.name = 'boot-note';
  pair.add(note);
  return batchSolids(pair, [leather, welt, sole, cuff, brass, lace]);
}

function wrapped(label: string, stamp?: Stamp) {
  const g = new THREE.Group(), paper = mat('#eac58d'), string = mat('#872331'), seal = mat('#e32932'), gilt = mat('#ffce6e');
  g.name = 'timetable-parcel';
  box(g, 1.31, 0.348, 0.84, 0, 0, 0, paper);
  const schedule = print(1.31, 0.84, ink => {
    ink.fillStyle = '#e2cea6';
    ink.fillRect(0, 0, 512, 330);
    ink.fillStyle = '#91342f';
    ink.fillRect(14, 16, 484, 36);
    ink.fillStyle = '#ffefc8';
    ink.font = 'bold 26px Georgia, serif';
    ink.fillText('RED LINE     •     NORTHBOUND', 38, 43);
    ink.font = 'bold 16px monospace';
    const stops = ['Farragut N', 'Metro Center', 'Gallery Pl', 'Judiciary', 'Union', 'Takoma', 'Silver Spring', 'Forest Glen', 'Wheaton', 'Glenmont'];
    for (const [i, stop] of stops.entries()) {
      ink.fillStyle = i % 2 ? '#f5e7c2' : '#c8b898';
      ink.fillRect(14, 56 + i * 26, 484, 26);
      ink.fillStyle = '#34334a';
      ink.fillText(stop, 22, 74 + i * 26, 115);
      for (let j = 0; j < 5; j++) ink.fillText((5 + j) + ':' + (20 + i * 3), 144 + j * 73, 74 + i * 26);
    }
  });
  schedule.position.y = 0.349;
  schedule.rotation.x = -Math.PI / 2;
  schedule.name = 'parcel-print';
  g.add(schedule);
  const folded = schedule.clone();
  folded.name = 'parcel-fold';
  folded.position.set(0.657, 0.174, 0);
  folded.rotation.set(0, Math.PI / 2, 0);
  folded.scale.set(0.64, 0.412, 1);
  g.add(folded);
  box(g, 1.324, 0.356, 0.032, 0, 0, -0.05, string);
  box(g, 0.035, 0.361, 0.856, 0.447, 0, 0, string);
  const tag = print(0.94, 0.258, ink => {
    ink.fillStyle = '#fff1ce';
    ink.fillRect(0, 0, 512, 142);
    ink.strokeStyle = '#c78f5b';
    ink.lineWidth = 6;
    ink.strokeRect(7, 7, 498, 127);
    ink.font = 'bold 78px Georgia, serif';
    ink.textAlign = 'center';
    ink.fillStyle = '#412731';
    ink.fillText(label, 256, 93, 466);
  });
  tag.name = 'parcel-label';
  tag.userData.label = label;
  tag.position.set(-0.132, 0.174, 0.424);
  g.add(tag);
  cyl(g, 0.111, 0.114, 0.042, 0.445, 0.149, 0.45, seal, 10).rotation.x = Math.PI / 2;
  if (stamp) {
    const map = new THREE.CanvasTexture(impression(stamp));
    map.colorSpace = THREE.SRGBColorSpace;
    const wax = new THREE.Mesh(new THREE.CircleGeometry(0.101, 24), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    wax.position.set(0.445, 0.149, 0.475);
    wax.name = 'parcel-seal';
    wax.userData.stamp = stamp;
    g.add(wax);
  } else box(g, 0.093, 0.093, 0.018, 0.445, 0.125, 0.476, gilt).rotation.z = Math.PI / 4;
  return batchSolids(g, [paper, string, seal, gilt]);
}

/** Borrow the open chest for the shot. Put it back empty when the finds enter the pack. */
export function treasure(chest: THREE.Object3D, label: string | undefined, animate: boolean, stamp?: Stamp): Closeup {
  const root = new THREE.Group(), prop = new THREE.Group(), goods = new THREE.Group();
  const parent = chest.parent!, pos = chest.position.clone(), slip = chest.getObjectByName('fare-slip');
  slip?.updateMatrix();
  const hinge = slip?.matrix.clone();
  const { wash, stars } = backlight(!!slip);
  root.add(prop, wash, stars);
  prop.add(chest, goods);
  chest.position.setScalar(0);
  prop.position.y = -1.18;
  prop.rotation.set(0.26, -0.3, 0);
  if (label) goods.add(wrapped(label, stamp));
  else box(goods, 1.36, 0.1, 0.923, 0, -0.065, 0, mat('#62182d'));
  const boots = slip ? null : expressBoots();
  if (boots) goods.add(boots);
  if (slip) {
    goods.add(slip);
    slip.visible = true;
    slip.position.set(0.18, label ? 0.83 : 0.67, -0.2);
    slip.rotation.set(-0.35, 0.27, -0.125);
    slip.scale.setScalar(1.34);
    if (label) {
      // End the twine at the punched hole, in the parcel's coordinate system.
      slip.updateMatrix();
      const eye = slip.getObjectByName('twine-hole')!.position.clone().applyMatrix4(slip.matrix);
      const twine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.45, 0.35, 0.38), new THREE.Vector3(0.45, 0.43, 0.12),
        new THREE.Vector3(0.41, 0.5, -0.073), eye,
      ]);
      goods.add(new THREE.Mesh(new THREE.TubeGeometry(twine, 12, 0.014, 5), mat('#aa3940')));
    }
  }
  const shadows: THREE.Object3D[] = [];
  chest.traverse(o => { if (o.castShadow) shadows.push(o); });
  const shot = closeup(root, animate, (elapsed, lift) => {
    wash.material.opacity = lift;
    stars.position.set(0, -0.45 * (1 - elapsed), 0.6);
    stars.material.opacity = lift * (0.65 + 0.35 * Math.sin(Math.PI * elapsed));
    prop.rotation.y = -0.3 - (1 - lift) * 0.36;
    prop.scale.setScalar(1.36 * (0.7 + 0.3 * lift));
    goods.position.y = (label ? 0.59 : 0.53) - 0.4 * (1 - lift);
    if (boots) boots.position.y = (label ? 0.36 : 0.04) + 0.056 * Math.sin(Math.PI * Math.min(elapsed / 0.62, 1));
  });
  shot.restore = () => {
    if (slip && hinge) {
      chest.add(slip);
      hinge.decompose(slip.position, slip.quaternion, slip.scale);
      slip.visible = false;
    }
    parent.add(chest);
    chest.position.copy(pos);
    for (const o of shadows) o.castShadow = o.receiveShadow = true;
  };
  return shot;
}
