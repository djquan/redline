import * as THREE from 'three';
import type { RollBook } from '../story/director';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

export function schoolDesk(shot: 'first-class' | 'map-lesson' | 'sum-lesson', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const teacher = cast.get('ilyrene')?.actor, pupil = cast.get('extra-collector')?.actor;
  if (!teacher || !pupil) return;
  const x = 21.5, z = 9.45;
  const left = teacher.takeMark(x - 0.93, z + 0.93, 1.44, {});
  const right = pupil.takeMark(x + 0.93, z - 0.93, 0.15, {});
  const point = turn(teacher, 'upperarmr', e(1.85, 0, 0.46), e(0.83, 0, 0.92));
  const elbow = turn(teacher, 'lowerarmr', e(0.08, 0, -0.75), e(0.12, 0, -0.23));
  const watch = turn(teacher, 'head', e(0.22, 0.08), e(-0.04, 0.32));
  const nod = turn(pupil, 'head', e(-0.17, -0.24), e(0.12, -0.07));
  const { panel, round, finish } = swatch('night-desk');
  for (const side of [-1, 1]) {
    panel('#5c3529', 0.14, 0.82, 0.77, side * 0.76, 0.41, 0);
    panel('#bc8044', 0.21, 0.12, 0.94, side * 0.76, 0.06, 0);
  }
  panel('#8c4933', 1.96, 0.12, 1.12, 0, 0.85, 0);
  panel('#265244', 1.61, 0.09, 0.92, 0, 0.95, 0);
  for (const side of [-1, 1]) panel('#ffe5ab', 0.74, 0.07, 0.83, side * 0.39, 1.03, 0);
  panel('#b43029', 0.055, 0.01, 0.67, -0.05, 1.072, 0.24);
  if (shot === 'sum-lesson') {
    for (const [col, count] of [2, 5, 3].entries()) {
      for (let i = 0; i < count; i++) round(i % 2 ? '#8795ab' : '#f2f8ff', 0.145, 0.145, 0.065, 0.4 * (col - 1), 1.1 + i * 0.065, 0);
    }
  } else if (shot === 'map-lesson') {
    panel('#c21a30', 1.21, 0.013, 0.054, 0, 1.08, -0.11);
    for (const i of [-1, 0, 1]) round('#a71021', 0.09, 0.09, 0.018, i * 0.58, 1.09, -0.11);
    panel('#c21a30', 0.05, 0.014, 0.37, 0.58, 1.08, 0.07);
  } else {
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) panel('#684834', 0.49, 0.014, 0.028, side * 0.4, 1.08, i * 0.14 - 0.23);
  }
  const desk = finish();
  desk.position.set(x + 0.42, 0, z + 0.42);
  desk.rotation.y = Math.PI / 4;
  const light = new THREE.PointLight('#ffcf9f', 5.5, 5.8, 1.7);
  light.position.set(0, 2.4, 2.25);
  desk.add(light);
  set.add(desk);
  at.set(x + 0.1, 1.15, z + 0.1);
  let t = 0;
  return closeUp(cast, [teacher, pupil], {
    nameSide: 'above', framing: frame(5.3, 3.65),
    tick(dt, still) {
      t += dt;
      const step = still ? 1 : Math.min(1, t / 0.75);
      point(step); elbow(step);
      watch(still ? 0.5 : 0.5 + 0.5 * Math.cos(2.2 * t));
      nod(still ? 0.7 : 0.4 + 0.55 * Math.sin(2.7 * step) ** 2);
    },
    dispose() { left(); right(); desk.removeFromParent(); release(desk); },
  });
}

const ink = '#362738', red = '#aa332c';
function drawing(g: CanvasRenderingContext2D, path: string, fill?: string) {
  const p = new Path2D(path);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  g.stroke(p);
}

function portrait(g: CanvasRenderingContext2D, pupil: boolean) {
  g.lineWidth = 8;
  g.strokeStyle = ink;
  drawing(g, 'M-98 124 Q-135 -65 1 -69 Q129 -64 95 113 Q0 195 -98 124Z', pupil ? '#fff2ca' : '#efbd97');
  drawing(g, 'M-118 165 Q-6 118 115 160 L75 218 L-77 203Z', pupil ? red : '#54488b');
  if (pupil) {
    drawing(g, 'M-82 -47 Q-168 -48 -188 -170 Q-204 -52 -134 10 L137 7 Q205 -52 181 -164 Q168 -57 76 -52Z', '#fff1c8');
    drawing(g, 'M-133 22 Q-130 -135 0 -124 Q120 -120 133 22 Q0 -27 -133 22Z', '#7b7983');
    drawing(g, 'M-12 -121 L14 -121 L23 10 L-23 10Z', '#c9904e');
    drawing(g, 'M-18 96 L0 68 L15 98Z', ink);
    drawing(g, 'M-38 118 l0 20 M-11 121 l0 23 M17 120 l0 20 M43 116 l-2 16');
  } else {
    drawing(g, 'M-92 11 L-177 -17 Q-146 66 -99 64 M92 7 L172 -20 Q154 46 98 63', '#efbd97');
    drawing(g, 'M-122 -43 Q-69 -162 -106 -239 Q37 -217 97 -49Z', '#62559a');
    drawing(g, 'M-106 -68 L85 -92 L107 -43 L-124 -16Z', '#e4a63d');
    drawing(g, 'M-189 6 Q-165 -49 98 -54 Q284 -26 141 0 Q15 -17 -189 6Z', '#463b75');
    drawing(g, 'M-68 -191 l10 21 22 6 -22 10 -5 24 -9 -23 -23 -4 20 -12Z', '#f4d38a');
  }
  for (const x of [-51, 51]) {
    g.beginPath(); g.ellipse(x, 52, pupil ? 23 : 8, 19, x / 190, 0, Math.PI * 2);
    g.fillStyle = ink; g.fill();
  }
  drawing(g, 'M-61 109 Q0 141 63 107');
}

export function rollBook(mode: RollBook) {
  const sheet = new THREE.Group();
  sheet.add(printedFace('night-register', new THREE.PlaneGeometry(3.8, 2.46), 1140, 738, g => {
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#244740'; g.fillRect(0, 0, 1140, 738);
    const paper = g.createLinearGradient(0, 0, 1140, 0);
    for (const [i, color] of ['#dec08f', '#ffedc4', '#b78960', '#ffedc4', '#dec08f'].entries()) paper.addColorStop([0, 0.45, 0.5, 0.55, 1][i]!, color);
    g.fillStyle = paper; g.fillRect(25, 23, 1090, 692);
    g.lineWidth = 3;
    g.strokeStyle = '#ad9979';
    for (let y = 172; y < 700; y += 84) drawing(g, 'M48 ' + y + ' h1043');
    g.strokeStyle = '#b76646'; drawing(g, 'M92 40 v656 M570 25 v688 M638 40 v656');
    g.lineWidth = 8;
    g.strokeStyle = ink;
    if (mode === 'faces') {
      for (let i = 0; i < 3; i++) {
        g.save(); g.translate(280, 180 + 195 * i); g.rotate(0.1 * (i - 1));
        drawing(g, 'M-76 -24 Q-53 -124 67 -47 Q110 53 10 77 Q-82 69 -76 -24Z');
        drawing(g, 'M-27 -4 l2 10 M35 -6 l-2 11 M-15 39 q18 ' + (i === 1 ? -11 : 11) + ' 36 -5');
        drawing(g, ['M-97 -26 h198 M-65 -35 l16 -62 100 9 16 53', 'M-77 -15 q-41 -83 37 -59 q52 -74 95 3 q57 -12 27 64', 'M-79 20 Q-136 26 -108 -43 Q-74 -123 64 -66 Q104 -55 78 16 M-28 70 q29 67 54 -3'][i]!);
        g.restore();
        for (let j = 0; j < [4, 2, 6][i]!; j++) {
          const x = 712 + 55 * j, y = 110 + 195 * i;
          drawing(g, 'M' + x + ' ' + y + ' l-13 111');
        }
      }
      drawing(g, 'M677 589 L911 535');
      return;
    }
    const sketch = mode === 'pupil' || mode === 'tutor';
    g.fillStyle = red; g.font = 'italic bold 73px Georgia,serif';
    g.fillText('Night school', 112, 133, 426);
    g.font = 'bold 55px Georgia,serif';
    g.fillText(mode === 'tutor' ? 'Tutor' : 'Pupil  /  01', 114, 304);
    g.fillStyle = ink;
    g.font = 'bold 123px monospace';
    g.fillText(mode === 'tutor' ? 'ILYRENE' : 'ELLIS', 108, 454, 417);
    if (mode === 'tutor') g.fillText('VASH', 119, 599);
    if (sketch) {
      g.translate(858, 387); g.rotate(-0.09);
      portrait(g, mode === 'pupil');
    } else if (mode === 'maps') {
      g.strokeStyle = red; g.lineWidth = 18;
      drawing(g, 'M733 136 V322 L877 466 H1044 M877 466 V605');
      for (const [x, y] of [[733, 136], [733, 322], [877, 466], [1044, 466], [877, 605]] as const) {
        g.beginPath(); g.arc(x, y, 24, 0, Math.PI * 2); g.fillStyle = '#fff4ce'; g.fill(); g.stroke();
      }
      g.strokeStyle = ink; g.lineWidth = 7;
      drawing(g, 'M935 181 h103 v135 H935Z M954 285 v-9 M971 407 L882 456 L915 385 M882 456 L979 328');
    } else {
      g.font = 'bold 199px Georgia,serif'; g.fillText('50', 720, 289);
      g.font = 'italic 84px Georgia,serif'; g.fillText('silver', 718, 397);
      for (const [x, n] of [[761, 3], [912, 5], [837, 2]] as const) for (let j = 0; j < n; j++) {
        g.beginPath(); g.ellipse(x, (x === 837 ? 623 : 564) - j * 27, 73, 25, 0, 0, 2 * Math.PI);
        g.fillStyle = '#c4c6cb'; g.fill(); g.stroke();
      }
    }
  }));
  return closeup(sheet, true, (_, lift) => {
    sheet.position.y = -0.92 * (1 - lift);
    sheet.rotation.set(0.47 * (1 - lift), 0, -0.035);
  });
}
