import * as THREE from 'three';
import type { Letter, PaperBird } from '../story/paper-birds';
import { closeup, printedFace } from './closeup';

const plum = ['#ffecde', '#dd9fab', '#af5569', '#8e2751'] as const;
const blue = ['#e8faff', '#87cfe2', '#4191c3', '#234173'] as const;
const amber = ['#fff4c5', '#ffc452', '#e77a2f', '#be4535'] as const;
const jade = ['#f1ffe2', '#91e0bf', '#21a092', '#1d5a66'] as const;
const paper = { washer: blue, riddle: amber, blank: plum, answer: jade };

type Point = [number, number, number];

export function collarBird(letter: Letter) {
  const { figure } = crane(paper[letter]);
  figure.name = 'collar-bird-' + letter;
  figure.scale.setScalar(0.155);
  return figure;
}

function crane(colors: readonly string[]) {
  const figure = new THREE.Group();
  const sheets = colors.map(color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false }));
  const fold = (parent: THREE.Group, shade: number, ...corners: [Point, Point, Point]) => {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
    parent.add(new THREE.Mesh(shape, sheets[shade]));
  };
  // The tail and neck meet at the tucked point of the two envelope folds.
  const tail: Point = [-1.86, 0.72, 0], back: Point = [-0.48, -0.16, 0], belly: Point = [-0.08, -0.53, 0];
  const neck: Point = [0.4, -0.19, 0], crown: Point = [1.11, 0.98, 0], beak: Point = [1.72, 0.48, 0];
  const chin: Point = [1.03, 0.64, 0.05], throat: Point = [0.74, -0.3, 0.06];
  fold(figure, 0, tail, back, belly);
  fold(figure, 2, tail, belly, [-0.57, -0.42, 0.06]);
  fold(figure, 0, crown, neck, belly);
  fold(figure, 1, crown, belly, throat);
  fold(figure, 2, crown, throat, chin);
  fold(figure, 0, crown, chin, beak);
  fold(figure, 3, chin, [1.29, 0.72, 0.08], beak);
  const crease: Point = [0.06, 0.19, 0.11];
  fold(figure, 0, back, crease, belly);
  fold(figure, 2, belly, crease, throat);
  const wings = [1, -1].map(side => {
    const wing = new THREE.Group();
    wing.position.set(-0.05, -0.32, side * 0.13);
    const left: Point = [-0.72, 0.12, 0], right: Point = [0.69, 0.12, 0];
    const tip: Point = [-0.19, 1.54, side * 0.65], joint: Point = [0.11, 0, side * 0.24];
    fold(wing, side === 1 ? 0 : 1, left, tip, joint);
    fold(wing, side === 1 ? 1 : 2, joint, tip, right);
    fold(wing, 2, joint, left, [-0.48, -0.25, 0]);
    fold(wing, 3, joint, [-0.48, -0.25, 0], [0.41, -0.25, 0]);
    fold(wing, 2, joint, right, [0.41, -0.25, 0]);
    figure.add(wing);
    return wing;
  });
  return { figure, wings };
}

export function paperBird(id: PaperBird) {
  const group = new THREE.Group();
  const flock = id === 'flock';
  const birds = (flock ? [plum, blue, jade, amber, plum, blue, jade, amber] : [paper[id]]).map((palette, i) => {
    const bird = crane(palette);
    const row = Math.floor(i / 3);
    if (flock) {
      bird.figure.scale.setScalar(0.35);
      bird.figure.position.set((i % 3 - (row === 2 ? 0.5 : 1)) * 1.25, 1 - row * 0.79, row * 0.44);
    }
    group.add(bird.figure);
    return bird;
  });
  const band = printedFace('bird-' + id, new THREE.PlaneGeometry(2.73, 0.51), 820, 154, g => {
    g.fillStyle = '#fff2ce'; g.fillRect(0, 0, 820, 154);
    g.strokeStyle = '#c03f32'; g.lineWidth = 6; g.strokeRect(10, 10, 800, 134);
    g.font = 'italic bold 94px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#413047';
    g.fillText(flock ? 'December 25th' : id === 'answer' ? 'With love, S.' : 'For Sylvie', 410, 107);
  });
  band.position.set(0, -1.27, 0.8);
  band.rotation.z = -0.03;
  group.add(band);
  let time = 0;
  return closeup(group, true, (_, lift, dt, still) => {
    if (!still) time += dt;
    group.position.y = -1.18 * (1 - lift);
    birds.forEach(({ figure, wings }, i) => {
      const phase = still ? 0 : Math.sin(time * 3.4 + i * 1.88);
      figure.rotation.set(-0.16, 0.56 + phase * 0.085, 0.02 + phase * 0.048);
      wings[0]!.rotation.x = 0.32 + phase * 0.29;
      wings[1]!.rotation.x = -0.27 - phase * 0.27;
    });
  });
}
