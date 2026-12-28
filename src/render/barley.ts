import * as THREE from 'three';
import type { SeedPrint } from '../story/director';
import { FURROW } from '../world/camp';
import { release } from './assets';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { closeup, printedFace } from './closeup';
import { UNIT } from './ground';
import { swatch } from './wardrobe';

const paper = '#d79348', crease = '#995022', straw = '#ffcf62', oat = '#ffecaa', berry = '#af253e';
const center = new THREE.Vector3((FURROW.x + 0.5) * UNIT, 0.025, (FURROW.y + 0.5) * UNIT);

export function lunchBag(carried = false) {
  const { panel, oval, finish } = swatch('barley-bag');
  panel(paper, 0.89, 1.07, 0.52, 0, 0.54, 0);
  panel(crease, 0.94, 0.19, 0.57, 0, 1.03, 0, -0.05);
  panel('#f2af5b', 0.94, 0.16, 0.58, 0, 1.13, 0, -0.05);
  panel('#fbdc89', 0.93, 0.045, 0.57, 0, 1.21, 0, -0.05);
  panel(berry, 0.09, 1.26, 0.62, -0.19, 0.635, 0);
  panel(oat, 0.45, 0.61, 0.024, 0.13, 0.65, 0.31, -0.14);
  oval(berry, 0.104, 0.11, 0.03, 0.14, 0.69, 0.329);
  if (!carried) for (let i = 0; i < 6; i++) {
    oval(straw, 0.045, 0.037, 0.083, 0.58 * Math.cos(1.7 * i), 0.04, 0.36 + 0.21 * Math.sin(i)).rotation.y = i;
  }
  const bag = finish();
  bag.position.copy(center);
  bag.rotation.y = 0.59;
  return bag;
}

/** Stalks spring up between the tiles, one tuft at a time. */
export function littleField(grow: boolean) {
  const group = new THREE.Group();
  group.name = 'barley-field';
  group.position.copy(center);
  group.rotation.y = Math.PI / 4;
  const bed = swatch('barley-earth');
  for (let i = -3; i <= 3; i++) {
    bed.oval(i % 2 ? '#653a26' : '#4a2d24', 0.39, 0.065, 0.46, i * 0.27, 0.01, 0.07 * Math.cos(i));
  }
  group.add(bed.finish());
  const rows = Array.from({ length: 5 }, (_, i) => {
    const { panel, oval, finish } = swatch('barley-tuft');
    for (let j = -1; j <= 1; j++) {
      const h = 1.1 + 0.3 * Math.cos(i * 1.7 + j) - j * 0.14;
      const x = 0.14 * Math.sin(3 * i + j), z = j * 0.33;
      panel('#90a640', 0.035, h, 0.035, x, h / 2, z);
      for (const side of [-1, 1]) {
        oval(side === 1 ? '#a5b83e' : '#668c36', 0.053, 0.38, 0.063, x + side * 0.13, h * 0.38, z).rotation.z = -side * 0.4;
        for (let n = 0; n < 4; n++) {
          const grain = oval(j === 0 ? '#f6b732' : straw, 0.051, 0.101, 0.044, x + side * 0.05, h + n * 0.086, z);
          grain.rotation.z = -side * 0.52;
        }
        panel(oat, 0.012, 0.32, 0.012, x + side * 0.079, h + 0.42, z, -side * 0.18);
      }
    }
    const tuft = finish();
    tuft.position.x = (i - 2) * 0.39;
    group.add(tuft);
    return tuft;
  });
  const sun = new THREE.PointLight('#ffd774', 3.6, 4.4, 1.8);
  sun.position.set(0, 2.36, 1.23);
  group.add(sun);
  let age = grow ? 0 : 2;
  function tick(t: number, dt: number, still: boolean) {
    age = still ? 2 : Math.min(2, age + dt);
    sun.position.x = age - 1;
    for (const [i, tuft] of rows.entries()) {
      const progress = THREE.MathUtils.smoothstep(age - 0.17 * i, 0, 1.24);
      tuft.scale.y = 0.045 + progress * 0.955;
      tuft.rotation.z = 0.065 * (2 - i) + (still ? 0 : 0.089 * Math.sin(2.4 * t - i * 0.74));
    }
  }
  tick(0, 0, !grow);
  return { group, tick };
}

type Work = ReturnType<typeof swatch>;

function sprig({ panel, oval }: Work, x: number, y: number, z: number) {
  panel('#98702a', 0.034, 1.55, 0.04, x, y - 0.37, z);
  for (const side of [-1, 1]) {
    for (let n = 0; n < 6; n++) {
      const grain = oval(side < 0 ? '#dc8325' : '#ffb728', 0.075, 0.144, 0.075, x + side * 0.086, y + 0.115 * n, z);
      grain.rotation.z = -side * 0.64;
      panel('#b77b22', 0.016, 0.38, 0.016, x + side * 0.17, y + 0.17 + 0.118 * n, z, -side * 0.28);
    }
  }
}

function geranium({ oval, panel, cord }: Work) {
  panel('#345e37', 0.056, 1.65, 0.034, -0.36, -0.24, 0.07, -0.45);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.52;
      const leaf = oval(i % 2 ? '#527839' : '#669044', 0.16, 0.35, 0.027, -0.27 + side * (0.49 + 0.09 * Math.cos(a)), 0.16 * Math.sin(a) - 0.36, 0.05);
      leaf.rotation.z = side * (a + 1.12);
    }
  }
  for (const [x, y, z] of [[-0.59, 0.45, 0.12], [0.11, 0.5, 0.13], [-0.22, 0.82, 0.18], [-0.26, 0.22, 0.24]] as const) {
    for (let i = 0; i < 5; i++) {
      const angle = i * 2 * Math.PI / 5;
      const petal = oval(i % 2 ? '#be1636' : '#ec2938', 0.135, 0.19, 0.045, x - 0.155 * Math.sin(angle), y + 0.155 * Math.cos(angle), z);
      petal.rotation.z = angle;
    }
    oval('#ffd874', 0.073, 0.073, 0.063, x, y, z + 0.064);
  }
  cord('#fff5da', 0.024, [[-0.88, -0.98, 0.09], [-0.56, -0.65, 0.18], [-0.85, -0.52, 0.18],
    [-0.79, -0.74, 0.19], [0.49, -0.59, 0.2], [0.69, -0.49, 0.17], [0.48, -0.75, 0.17], [-0.55, -0.66, 0.21]]);
}

function loaf({ oval, panel }: Work) {
  oval('#9e451e', 1.4, 0.81, 0.42, 0, -0.05, 0.17);
  oval('#db7729', 1.34, 0.75, 0.43, 0, 0, 0.22);
  for (const x of [-0.68, 0, 0.68]) {
    oval('#ffd78a', 0.113, 0.51, 0.054, x, 0.05, 0.65 - Math.abs(x) * 0.111).rotation.z = -0.45;
  }
  for (const side of [-1, 1]) {
    panel('#f2d8ab', 3.58, 0.14, 0.035, 0, side * 1.04, 0.045);
    panel(berry, 3.58, 0.045, 0.044, 0, side * 1.04, 0.05);
  }
}

/** A pair of coffee stains makes the paper recognizable across journeys. */
export function seedPrint(kind: SeedPrint) {
  if (kind === 'coffee') return matchingRing();
  const sheet = new THREE.Group();
  const souvenir = kind === 'bread' || kind === 'flower';
  const face = printedFace('barley-' + kind + '-print', new THREE.PlaneGeometry(3.6, 2.46), 1080, 738, g => {
    g.fillStyle = kind === 'bread' ? '#d6c1a3' : kind === 'flower' ? '#ffe3b8' : '#efbd76';
    g.fillRect(0, 0, 1080, 738);
    g.strokeStyle = '#713a2d'; g.lineWidth = 5; g.strokeRect(24, 24, 1032, 690);
    if (souvenir) return;
    g.fillStyle = '#96511730';
    for (const x of [764, 842]) {
      g.beginPath(); g.ellipse(x, 484, 91, 53, 1.1, 0, 7); g.fill();
    }
    g.strokeStyle = '#8f492788'; g.lineWidth = 14;
    g.beginPath(); g.arc(1080, 527, 180, 1.53, 4.73); g.stroke();
    g.fillStyle = '#96352c'; g.font = 'bold 61px Georgia,serif';
    g.fillText(kind === 'bag' ? 'PAID IN FULL' : 'BY HAND', 80, 141);
    g.fillStyle = '#402c33'; g.font = 'italic bold 90px Georgia,serif';
    const lines = kind === 'bag' ? ['One box', 'of gloves', '— An'] : ['To whoever', 'gets off', 'here.'];
    for (const [i, line] of lines.entries()) g.fillText(line, 82, 313 + 129 * i, 666);
  });
  sheet.add(face);
  const work = swatch('barley-' + kind + '-keepsake');
  if (kind === 'bread') loaf(work);
  else if (kind === 'flower') { geranium(work); sprig(work, 0.49, 0.11, 0.12); }
  else sprig(work, 1.1, 0.1, 0.1);
  const detail = work.finish();
  const light = new THREE.PointLight('#fff3cd', 4.2, 4.5, 1.5);
  light.position.set(0.6, 0.85, 1.94);
  sheet.add(detail, light);
  return closeup(sheet, true, (_, lift) => {
    sheet.position.y = -0.75 * (1 - lift);
    sheet.rotation.set(0.6 * (1 - lift), 0, kind === 'bag' ? -0.035 : 0.04);
  });
}

/** An has the same lunch she was carrying the day the line closed. */
export function anOnBoard(shot: 'an-lunch' | 'an-address' | 'an-bard', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string, set: THREE.Object3D) {
  const an = cast.get('extra-an')?.actor, other = cast.get(shot === 'an-bard' ? 'fizzwick' : hero)?.actor;
  if (!an || !other) return;
  const offering = shot === 'an-lunch';
  const left = other.takeMark(21.84, 9.42, 1.46, {});
  const right = an.takeMark(23.48, 8.03, 0.04, {
    'upperarmr.quaternion': e(1.88, 0, 0.47), 'lowerarmr.quaternion': e(0.13, 0, -0.65),
    'upperarml.quaternion': e(1.88, 0, -0.47), 'lowerarml.quaternion': e(0.13, 0, 0.65),
  });
  const glance = turn(an, 'head', e(0.18, -0.21), e(-0.11, -0.49, 0.08));
  const nod = turn(other, 'head', e(-0.12, 0.37), e(0.21, 0.18));
  const arm = turn(other, 'upperarmr', e(2.09, 0, 0.68), e(1.43, 0, 0.61));
  const bend = turn(other, 'lowerarmr', e(0.11, 0, -0.42), e(0.1, 0, -0.84));
  const props = new THREE.Group(), bag = lunchBag(true);
  bag.scale.setScalar(0.61);
  bag.rotation.y = 0.17;
  const light = new THREE.PointLight('#ffdab0', 4.8, 5.6, 1.7);
  light.position.set(24.08, 2.35, 10.62);
  props.add(light, bag);
  const { panel, oval, finish } = swatch('an-envelope');
  panel('#f4c180', 0.47, 0.29, 0.05, 0, 0, 0);
  panel(crease, 0.3, 0.025, 0.018, 0, 0, 0.03);
  oval(berry, 0.055, 0.055, 0.02, 0.03, 0, 0.044);
  const letter = finish();
  letter.visible = shot !== 'an-bard';
  props.add(letter);
  set.add(props);
  const a = an.root.getObjectByName('handr')!, b = an.root.getObjectByName('handl')!;
  const hand = other.root.getObjectByName('handr')!;
  const second = new THREE.Vector3();
  at.set(22.76, 1.19, 8.87);
  let t = 0;
  return closeUp(cast, [an, other], {
    framing: frame(4.72, 3.55), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const reach = THREE.MathUtils.smoothstep(t, 0.03, 0.74);
      glance(offering ? reach : 1);
      nod(offering ? reach : 0.27 + 0.17 * Math.sin(t * 4));
      if (letter.visible) {
        arm(offering ? reach : 0.1); bend(offering ? reach : 0.1);
        hand.getWorldPosition(letter.position);
        letter.position.y += 0.15;
        letter.position.x += 0.13;
        letter.rotation.set(-0.61, 1.02, 0.14, 'YXZ');
      }
      a.getWorldPosition(bag.position);
      bag.position.lerp(b.getWorldPosition(second), 0.5);
      bag.position.y -= 0.32;
      bag.position.z += 0.08;
    },
    dispose() { left(); right(); props.removeFromParent(); release(props); },
  });
}

function matchingRing() {
  const sheet = new THREE.Group();
  const halves = [-1, 1].map(side => {
    const left = side < 0;
    const half = printedFace(left ? 'barley-coffee-print' : 'barley-lunch-print', new THREE.PlaneGeometry(1.78, 2.35), 534, 705, g => {
      g.fillStyle = left ? '#efbd76' : '#deb26e'; g.fillRect(0, 0, 534, 705);
      g.fillStyle = '#b17c4e'; g.fillRect(0, 41, 534, 10);
      g.fillStyle = berry; g.fillRect(0, 644, 534, 11);
      g.font = 'italic bold 75px Georgia,serif'; g.fillStyle = '#402c33';
      g.fillText(left ? '…gets off' : 'An', 57, 178);
      if (left) g.fillText('here.', 57, 261);
      g.strokeStyle = '#834421a8'; g.lineWidth = 19;
      g.beginPath(); g.arc(left ? 534 : 0, 418, 189, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#96511730';
      for (const x of [104, 182]) { g.beginPath(); g.ellipse(x + (left ? 0 : 202), 432, 74, 49, 1.1, 0, 7); g.fill(); }
    });
    sheet.add(half);
    return half;
  });
  return closeup(sheet, true, (_, lift) => {
    for (const [i, half] of halves.entries()) {
      const side = i ? 1 : -1;
      half.position.set(side * (0.897 + 0.55 * (1 - lift)), side * (1 - lift) * 0.6, 0);
      half.rotation.z = side * (1 - lift) * 0.17;
    }
    sheet.rotation.z = -0.04;
  });
}
