import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { swatch } from './wardrobe';

// Arthur has been carrying the picture since the call on M Street.
// Give the print just enough relief for the handle to catch the drawer.
export function carolsKitchen() {
  const { panel, round, cord, oval, finish } = swatch('whitlock-kitchen');
  const cream = '#fff2ce', gold = '#eda634', ochre = '#cd6d24', iron = '#292733', teal = '#145653';
  panel(cream, 3.88, 2.97, 0.08, 0, 0, -0.16);
  panel('#e8a32f', 3.62, 2.36, 0.054, 0, 0.14, -0.083);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) {
    panel((i + j) % 2 ? '#ffd579' : '#faca5f', 0.285, 0.276, 0.03, i * 0.3 - 1.65, 0.27 + j * 0.292, -0.037);
  }
  // A lit window across the street, and the sill where Carol keeps the basil.
  panel(cream, 1.44, 1.15, 0.035, -0.89, 0.735, 0);
  panel('#324579', 1.32, 1.04, 0.02, -0.89, 0.735, 0.032);
  for (let i = 0; i < 4; i++) {
    const x = -1.38 + i * 0.326, top = [0.79, 0.67, 0.84, 0.73][i]!;
    panel('#212842', 0.33, top - 0.22, 0.02, x, (top + 0.22) / 2, 0.049);
    for (const offset of [-0.07, 0.07]) panel(i === 1 ? '#405775' : '#ffbb56', 0.074, 0.12, 0.01, x + offset, top - 0.135, 0.07);
  }
  panel(cream, 0.053, 1.04, 0.053, -0.89, 0.735, 0.084);
  panel(cream, 1.4, 0.05, 0.053, -0.89, 0.89, 0.085);
  panel(cream, 1.58, 0.084, 0.29, -0.89, 0.17, 0.12);
  round('#bc4828', 0.16, 0.11, 0.226, -1.32, 0.321, 0.16);
  for (let i = -2; i <= 2; i++) {
    oval(i % 2 ? '#429559' : '#66b942', 0.07, 0.161, 0.039, -1.32 + i * 0.084, 0.549 - i * i * 0.023, 0.17).rotation.z = -i * 0.56;
  }
  panel(ochre, 2.18, 1.1, 0.31, -0.71, -0.48, 0.105);
  for (const x of [-1.247, -0.173]) for (const y of [-0.19, -0.52, -0.85]) {
    const jammed = x > -1 && y === -0.19;
    const z = jammed ? 0.382 : 0.28;
    panel(gold, 1.04, 0.301, jammed ? 0.24 : 0.06, x, y, z);
    panel('#7f4434', 0.37, 0.044, 0.09, x, y, jammed ? 0.548 : 0.36);
  }
  panel('#a04a2a', 2.18, 0.1, 0.48, -0.71, 0.04, 0.18);
  round('#378d9a', 0.133, 0.159, 0.31, -0.385, 0.25, 0.31);
  round('#89d7cd', 0.152, 0.152, 0.053, -0.385, 0.389, 0.31);
  for (let i = -1; i <= 1; i++) {
    const x = -0.385 + i * 0.166, y = 0.721 - Math.abs(i) * 0.077;
    cord(cream, 0.019, [[-0.385 + i * 0.061, 0.373, 0.31], [x, y, 0.31]]);
    oval(cream, 0.063, 0.102, 0.037, x, y, 0.31).rotation.z = -0.37 * i;
  }
  panel(teal, 1.38, 1.11, 0.47, 1.099, -0.47, 0.22);
  panel(iron, 1.155, 0.512, 0.05, 1.095, -0.673, 0.463);
  panel('#3a3d51', 0.988, 0.366, 0.05, 1.095, -0.673, 0.501);
  for (const x of [0.64, 0.92, 1.28, 1.56]) oval(cream, 0.081, 0.081, 0.074, x, -0.088, 0.48);
  panel(iron, 1.49, 0.1, 0.55, 1.052, 0.11, 0.226);
  panel(cream, 1.5, 0.078, 0.092, 1.006, -0.298, 0.571);
  // Red enamel kettle.
  const red = '#c83220';
  cord(iron, 0.039, [[0.83, 0.476, 0.23], [0.8, 0.798, 0.23], [1.11, 0.92, 0.23], [1.4, 0.798, 0.23], [1.386, 0.476, 0.23]]);
  cord(red, 0.063, [[0.97, 0.31, 0.231], [0.733, 0.43, 0.231], [0.615, 0.591, 0.231]]);
  round(red, 0.215, 0.343, 0.382, 1.103, 0.355, 0.233);
  round(iron, 0.22, 0.23, 0.041, 1.103, 0.55, 0.233);
  oval(iron, 0.083, 0.055, 0.064, 1.103, 0.613, 0.233);
  const scene = finish();
  const note = printedFace('m-street-photo', new THREE.PlaneGeometry(3.84, 0.421), 960, 105, g => {
    g.fillStyle = cream; g.fillRect(0, 0, 960, 105);
    g.fillStyle = '#166156'; g.font = 'italic bold 66px Alegreya, serif';
    g.fillText('M Street', 638, 75);
  });
  note.position.set(0, -1.26, -0.082);
  scene.add(note);
  return closeup(scene, true, (_, lift) => {
    scene.rotation.set(-0.26 * (1 - lift) + 0.038, -0.056, 0.048);
    scene.position.y = -1.2 * (1 - lift);
  });
}
