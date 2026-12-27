import * as THREE from 'three';
import { closeup } from './closeup';
import { ridersHand } from './handwriting';
import { swatch } from './wardrobe';

type Guest = 'MARCUS' | 'DENISE';

/** The last scrap of paper from the campfire travels with the bowl. */
function note(guest: Guest) {
  const c = document.createElement('canvas');
  c.width = 540; c.height = 290;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffeac0'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#bb916d'; g.fillRect(31, 155, 478, 3);
  g.strokeStyle = '#292542'; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 10;
  g.save();
  g.translate(64, 30); g.transform(1, -0.018, -0.07, 1, 0, 0);
  ridersHand(g, guest);
  g.restore();
  g.translate(51, 188); g.scale(0.64, 0.65);
  g.strokeStyle = '#9f2933';
  ridersHand(g, 'STILL WARM');
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.05), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  tag.name = 'supper-label';
  tag.position.set(0.10, 0.54, 0);
  tag.rotation.set(-Math.PI / 2, 0, -0.048);
  return tag;
}

export function packedBowl(guest: Guest) {
  const { panel, round, cord, finish } = swatch('supper-for-' + guest);
  const red = '#ab3444', cream = '#ffd8a2', fold = '#d84647';
  round(red, 1.48, 1.06, 0.75, 0, -0.06, 0).scale.z = 0.79;
  round(fold, 1.44, 1.51, 0.21, 0, 0.32, 0).scale.z = 0.79;
  for (const side of [-1, 1]) {
    for (const d of [0.76, 0.86]) panel(cream, 1.67, 0.021, 0.05, 0, 0.433, side * d);
    panel(red, 0.39, 0.08, 1.27, side * 1.09, 0.42, 0, -side * 0.16);
    cord(cream, 0.032, [[-1.38, 0.25, 0], [-1.49, 0.35, side * 0.14], [-1.29, 0.52, side * 0.26], [-1.15, 0.5, 0]]);
  }
  cord(cream, 0.032, [[-1.19, 0.46, -0.58], [-1.19, 0.5, 0], [-1.11, 0.53, 0.54], [-0.98, 0.29, 0.91]]);
  const parcel = finish();
  parcel.add(note(guest));
  return parcel;
}

export function readParcel(guest: Guest) {
  const parcel = packedBowl(guest);
  const view = closeup(parcel, true, (_, lift) => {
    parcel.rotation.set(1.13, -0.08, 0.05);
    parcel.position.y = -1.48 * (1 - lift);
  });
  return { view, page: undefined };
}
