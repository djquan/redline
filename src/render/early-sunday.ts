import * as THREE from 'three';
import type { SundayShot } from '../story/director';
import { closeup, printedFace } from './closeup';
import { glasshouse } from './masterworks';
import { swatch } from './wardrobe';

function gravyBoat() {
  const { oval, round, cord, finish } = swatch('wedding-silver');
  const silver = '#c7d4e8', edge = '#fff0c6';
  round(silver, 0.38, 0.74, 0.18, 0, -1.13, 0).scale.z = 0.76;
  oval('#8690b2', 0.47, 0.31, 0.42, 0, -0.93, 0);
  oval(silver, 1.27, 0.61, 0.76, 0, -0.55, 0);
  oval(edge, 1.31, 0.19, 0.81, 0, -0.24, 0);
  oval('#522d28', 1.19, 0.17, 0.73, 0, -0.17, 0);
  // Spout to the left, the handle curls back into a swan.
  oval(silver, 0.73, 0.22, 0.45, -1.11, -0.31, 0).rotation.z = -0.55;
  cord(silver, 0.1, [[1, -0.67, 0], [1.6, -0.47, 0], [1.67, 0.02, 0], [1.37, 0.47, 0], [1.53, 0.77, 0]]);
  oval(silver, 0.22, 0.154, 0.15, 1.58, 0.76, 0);
  oval('#19233d', 0.044, 0.044, 0.036, 1.63, 0.79, 0.14);
  oval('#ffa537', 0.16, 0.07, 0.08, 1.83, 0.72, 0).rotation.z = -0.21;
  return finish();
}

function milkCarton() {
  const { panel, finish } = swatch('school-milk');
  panel('#ffeed4', 1.53, 1.42, 1.46, 0, -0.8, 0);
  panel('#5e3227', 1.42, 0.05, 1.35, 0, -0.1, 0);
  for (const y of [-1.36, -0.29]) panel('#277fba', 1.55, 0.16, 1.48, 0, y, 0);
  const milk = finish();
  const dairy = printedFace('dairy', new THREE.PlaneGeometry(1.5, 0.77), 384, 192, g => {
    g.fillStyle = '#ffeed4'; g.fillRect(0, 0, 384, 192);
    g.fillStyle = '#166aa4'; g.textAlign = 'center';
    g.font = '900 116px sans-serif'; g.fillText('MILK', 192, 120);
    g.font = 'bold 30px sans-serif'; g.fillText('★   HALF PINT   ★', 192, 166);
  });
  dairy.position.set(0, -0.86, 0.74);
  milk.add(dairy);
  return milk;
}

export function earlySunday(vessel: SundayShot) {
  const housed = vessel === 'case' || vessel === 'home';
  const carton = vessel === 'carton' || vessel === 'saturday';
  const { cord, oval, finish } = swatch('low-fell-potato');
  oval('#c68236', 0.48, 0.27, 0.35, 0, 0, 0);
  oval('#ffe288', 0.41, 0.16, 0.29, 0, 0.115, 0.02);
  cord('#6b9b38', 0.052, [[0, 0.2, 0], [0.1, 0.48, 0], [-0.06, 0.87, 0], [0.05, 1.31, 0]]);
  for (const side of [-1, 1]) for (let i = 0; i < 2; i++) {
    const x = (0.4 - i * 0.14) * side, y = 0.73 + 0.45 * i + 0.09 * side;
    oval(i ? '#a7d52e' : '#4ca03a', 0.49 - i * 0.15, 0.19, 0.11, x, y, 0).rotation.z = side * 0.53;
    oval('#e0ef77', 0.29 - i * 0.11, 0.02, 0.023, x, y, 0.102).rotation.z = side * 0.53;
  }
  if (vessel === 'saturday' || vessel === 'home') {
    oval('#d0f840', 0.115, 0.239, 0.064, 0.064, 1.413, 0.086).rotation.z = -0.17;
    oval('#6f9b14', 0.012, 0.162, 0.024, 0.063, 1.386, 0.15).rotation.z = -0.17;
  }
  const sprout = finish(), model = new THREE.Group();
  model.add(sprout);
  if (housed) {
    const house = glasshouse(true);
    house.scale.setScalar(6.25);
    house.position.y = -0.28;
    sprout.position.set(0, -0.7, 0.16);
    for (const y of [-0.91, -1.1]) {
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.052, 0.04), new THREE.MeshBasicMaterial({ color: '#a4ed75' }));
      mark.position.set(-1.13, y, 0.77);
      model.add(mark);
    }
    model.add(house);
  } else model.add(vessel === 'boat' ? gravyBoat() : milkCarton());
  const tag = printedFace('sunday-' + vessel, new THREE.PlaneGeometry(1.87, 0.36), 560, 108, g => {
    g.fillStyle = '#ffebb4'; g.fillRect(0, 0, 560, 108);
    g.strokeStyle = '#a25a21'; g.lineWidth = 7; g.strokeRect(4, 4, 552, 100);
    g.fillStyle = '#462412'; g.font = 'italic bold 64px serif'; g.textAlign = 'center';
    g.fillText('Early Sunday', 280, 76);
  });
  tag.position.set(carton ? -0.04 : 0, housed ? -1.22 : carton ? -0.32 : -0.62, 0.88);
  tag.rotation.z = housed ? 0 : -0.06;
  if (carton) tag.rotation.y = -0.11;
  model.add(tag);
  return closeup(model, true, (_, lift) => {
    model.rotation.set(0.13, (carton ? 0.36 : -0.19) + (1 - lift) * 0.62, 0);
    model.position.y = -1.4 * (1 - lift);
  });
}
