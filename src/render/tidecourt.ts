import * as THREE from 'three';
import type { BlueMove } from '../story/director';
import type { Actor } from './actor';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { throne } from './coronation';
import { box, glow, mat } from './solids';
import { swatch } from './wardrobe';

const iron = '#19475b', green = '#22978a', copper = '#bd6f3f', brass = '#f7ba56', cream = '#fff2b1';

/** Fin keeps the wrench. Her train is anchored to the hydrant until the first meeting ends. */
export function finAtWork(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: Actor, caught: boolean) {
  const queen = cast.get('extra-fin')?.actor;
  if (!queen) return;
  const regal = queen.takeMark(19, 9, caught ? 1.29 : 0.19, {});
  const beside = caught ? hero.takeMark(20.99, 8.31, -0.73, {}) : hero.takeMark(17.51, 10.16, 1.72, {});
  const look = turn(queen, 'head', e(0.35, 0.12), e(-0.15, caught ? 0.2 : -0.23, -0.08));
  const hold = caught && reachWith(hero, 'r', new THREE.Vector3(-1, -0.4, 0));
  const silk = new THREE.Vector3(20.46, 0.46, 8.87);
  const bend = turn(hero, 'spine', e(0), e(0.65, 0.06));
  const nod = turn(hero, 'head', e(0.09, 0.26), e(caught ? -0.52 : 0.21, 0.3));
  at.set(caught ? 20.1 : 18.27, 1.22, caught ? 8.88 : 9.55);
  let t = 0;
  return closeUp(cast, [queen, hero], {
    nameSide: 'above', framing: frame(5.1, 4.06),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      look(THREE.MathUtils.smoothstep(t, 0.25, 1.05));
      const lower = THREE.MathUtils.smoothstep(t, 0, 0.62);
      nod(lower);
      if (hold) { bend(lower); hold(silk); }
    },
    dispose() { regal(); beside(); },
  }, queen);
}

/** The two pressure vessels have the same stone shoes, copper seams and gauge marks. */
function tank(name: string) {
  const { panel, round, oval, finish } = swatch(name);
  panel(iron, 7.8, 0.5, 1.82, 0, 0.25, 0);
  panel(green, 7.95, 0.12, 1.9, 0, 0.49, 0);
  panel(brass, 7.6, 0.09, 1.77, 0, 0.59, 0);
  panel(iron, 7.7, 4.5, 0.25, 0, 2.75, -0.88);
  panel(iron, 7.78, 0.31, 1.45, 0, 5.1, -0.18);
  panel(green, 7.94, 0.12, 1.48, 0, 5.31, -0.18);
  panel(copper, 7.7, 0.16, 0.14, 0, 4.93, 0.55);
  for (const s of [-1, 1]) {
    const x = s * 3.76;
    round(green, 0.23, 0.23, 5.56, x, 2.78, 0.22);
    round(brass, 0, 0.25, 0.54, x, 5.81, 0.22);
    for (const y of [0.47, 0.86, 4.96, 5.42]) round(copper, 0.32, 0.32, 0.21, x, y, 0.22);
    for (let i = 0; i < 14; i++) panel(cream, i % 4 ? 0.12 : 0.3, 0.046, 0.047, x, 1.22 + i * 0.253, 0.46);
    for (let i = 0; i < 8; i++) oval(brass, 0.062, 0.062, 0.045, s * (i * 0.45 + 0.27), 0.25, 0.92, 8);
  }
  return finish();
}

function bubble(name: string, radius: number) {
  const g = new THREE.Group();
  g.name = name;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10),
    mat('#9fefff', { emissive: '#55cbff', emissiveIntensity: 0.56, transparent: true, opacity: 0.52, depthWrite: false }));
  const { oval, cord, finish } = swatch('glint');
  oval('#ffffff', 0.23, 0.15, 0.08, -0.35, 0.6, 0.74, 8);
  oval('#f3ffff', 0.089, 0.087, 0.068, 0.005, 0.71, 0.705, 8);
  cord('#b7fff4', 0.045, [[0.84, -0.27, 0.43], [0.63, -0.64, 0.43], [0.25, -0.86, 0.43]]);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.957, 0.069, 5, 24), glow('#97f7fb', 0.83));
  g.add(shell, finish(), edge);
  g.rotation.set(-0.66, Math.PI / 4, 0, 'YXZ');
  g.scale.setScalar(radius);
  g.visible = false;
  return g;
}

function singer(i: number) {
  const { oval, panel, round, finish } = swatch('chorister');
  const cap = i === 2 ? '#f22625' : ['#33bdc6', '#ffb92d', '#c293ee', '#81ebb8'][i % 4]!;
  const skin = ['#9682cb', '#239698', '#74d6bc', '#4691cf', '#668dd9', '#32959e'][i % 6]!;
  const coral = '#ff987f', eye = '#1e1739';
  oval(skin, 0.47, 0.45, 0.442, 0, 0, 0);
  oval(iron, 0.32, 0.47, 0.28, 0, -0.69, -0.032);
  round(cream, 0.35, 0.3, 0.106, 0, -0.466, -0.046);
  for (const s of [-1, 1]) {
    const arm = oval(skin, 0.112, 0.246, 0.124, s * 0.33, -0.654, 0.055, 8);
    arm.rotation.z = 0.4 * s;
    if (i === 2 && s > 0) arm.name = 'sprat-arm';
    oval(cap, 0.138, 0.24, 0.075, s * 0.18, -1.08, -0.15, 8).rotation.z = 0.65 * s;
    for (let k = 0; k < 3; k++) {
      oval(coral, 0.174, 0.046, 0.067, s * 0.486, 0.09 - k * 0.116, 0, 8).rotation.z = (0.5 - k * 0.42) * s;
    }
    oval(eye, 0.047, 0.075, 0.036, s * 0.158, 0.04, 0.422, 8);
    oval(skin, 0.132, 0.12, 0.093, s * 0.217, -0.114, 0.36, 8);
    oval('#ffad96', 0.068, 0.026, 0.023, s * 0.202, -0.1, 0.445, 8);
  }
  oval(cap, 0.486, 0.298, 0.471, 0, 0.247, -0.028);
  round(cream, 0.486, 0.48, 0.062, 0, 0.208, -0.028);
  oval(cream, 0.085, 0.09, 0.075, -0.166, 0.375, 0.331, 8);
  panel(eye, 0.13, 0.036, 0.04, 0, -0.135, 0.43);
  const g = finish();
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.084, 8, 6), mat(eye));
  mouth.name = 'singing-mouth';
  mouth.position.set(0, -0.13, 0.446);
  mouth.visible = false;
  g.add(mouth);
  g.rotation.set(-0.46, 0.56 + (2 - i % 5) * 0.08, (i % 3 - 1) * 0.1, 'YXZ');
  g.position.set((i % 5 - 2) * 1.37 - (i < 5 ? 0 : 0.19), i < 5 ? 1.78 : 3.71, 0.46);
  if (i === 2) {
    const stick = swatch('sprat-baton');
    stick.round('#c5e4fa', 0.03, 0.042, 0.86, 0, 0.355, 0);
    stick.oval('#f8ca53', 0.157, 0.211, 0.083, 0, 0.831, 0);
    stick.oval('#fff1ca', 0.1, 0.142, 0.052, 0, 0.832, 0.046);
    stick.oval(skin, 0.14, 0.13, 0.125, 0, 0, 0);
    const spoon = stick.finish();
    spoon.position.set(0.38, -0.46, 0.55);
    spoon.visible = false;
    g.add(spoon);
  }
  return g;
}

export function choirWindow() {
  const g = tank('choir-window');
  box(g, 7.29, 4.41, 0.05, 0, 0.53, -0.713, glow('#074462', 0.62));
  const kelp = swatch('kelp');
  for (let i = 0; i < 18; i++) {
    const x = i * 0.396 - 3.35;
    const h = 1 + (Math.cos(i * 1.72) + 1) * 0.66;
    kelp.cord(i % 2 ? '#197581' : '#1c918a', 0.056, [[x, 0.48, -0.43], [x - 0.21, h, -0.36], [x + 0.05, h + 0.6, -0.43]]);
    kelp.oval('#99f6e0', 0.043, 0.05, 0.03, x + 0.1, h + 1.23, -0.49, 8);
  }
  const lid = swatch('brass-flap');
  lid.panel(copper, 2.24, 0.53, 0.092, 0, -0.265, 0);
  lid.panel(brass, 2.08, 0.38, 0.095, 0, -0.265, 0.021);
  lid.round(cream, 0.098, 0.098, 2.49, 0, 0, 0).rotation.z = Math.PI / 2;
  for (let i = -3; i <= 3; i++) lid.panel(iron, 0.094, 0.18, 0.04, i * 0.245, -0.25, 0.074, -0.31);
  const hinge = lid.finish();
  hinge.position.set(0, 5.32, 0.69);
  g.add(hinge, kelp.finish());
  for (let i = 0; i < 10; i++) g.add(singer(i), bubble('singing-bubble', 0.16));
  return g;
}

export function airPump() {
  const g = tank('air-pump'), frame = swatch('pipework');
  for (const side of [-1, 1]) {
    const x = side * 2.75;
    frame.cord(copper, 0.277, [[x, 0.36, 0], [x, 2.44, 0], [x, 4.01, 0], [x - side * 0.7, 4.36, 0], [0, 4.36, 0]]);
    for (const y of [0.92, 1.32, 3.58]) frame.round(brass, 0.36, 0.36, 0.14, x, y, 0);
    for (const [r, z, color] of [[0.77, 0.21, iron], [0.71, 0.46, brass], [0.6, 0.51, cream]] as const) {
      frame.round(color, r, r, 0.21, x, 2.52, z).rotation.x = Math.PI / 2;
    }
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.38;
      frame.panel(i > 1 ? '#ce281e' : '#075949', 0.108, 0.155, 0.04, x - Math.sin(a) * 0.48, 2.52 + Math.cos(a) * 0.48, 0.63, a);
    }
    const arrow = swatch('air-gauge');
    arrow.panel('#17172d', 0.098, 0.56, 0.075, 0, 0.186, 0);
    arrow.oval(copper, 0.1, 0.1, 0.095, 0, 0, 0);
    const needle = arrow.finish();
    needle.position.set(x, 2.52, 0.69);
    needle.rotation.z = -0.12;
    g.add(needle);
    for (const y of [1.89, 3.36]) frame.panel(green, 1.5, 0.23, 0.24, x * 0.73, y, -0.31);
  }
  frame.round(iron, 1.97, 1.97, 0.22, 0, 2.67, -0.4).rotation.x = Math.PI / 2;
  frame.round('#217373', 1.81, 1.81, 0.15, 0, 2.67, -0.22).rotation.x = Math.PI / 2;
  const rotor = swatch('pump-wheel');
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, x = Math.cos(a), y = Math.sin(a);
    rotor.panel(copper, 1.76, 0.16, 0.36, 0.91 * x, 0.91 * y, 0, a);
    rotor.panel(brass, 1.55, 0.062, 0.055, 0.91 * x, 0.91 * y, 0.19, a);
    rotor.panel(iron, 0.24, 0.96, 0.73, 1.6 * x, 1.6 * y, 0, a);
    rotor.panel(green, 0.17, 0.77, 0.74, 1.58 * x, 1.58 * y, 0, a);
    rotor.oval(cream, 0.077, 0.077, 0.054, 1.6 * x, 1.6 * y, 0.39, 8);
    rotor.panel(i ? copper : cream, 0.56, 0.29, 0.53, 1.78 * x, 1.78 * y, -0.063, a + 0.42);
  }
  for (const [r, z, color] of [[0.63, 0.12, iron], [0.56, 0.23, brass], [0.43, 0.29, copper], [0.22, 0.41, brass]] as const) {
    rotor.round(color, r, r, 0.39, 0, 0, z).rotation.x = Math.PI / 2;
  }
  const wheel = rotor.finish();
  wheel.position.set(0, 2.67, 0.21);
  g.add(frame.finish(), wheel);
  return g;
}

export function summerChair() {
  const g = new THREE.Group(), seat = throne();
  seat.name = 'royal-seat';
  g.add(seat, bubble('royal-bubble', 1));
  return g;
}

/** Every pose can be restored directly when a player reopens the story. */
export function tideCourt(set: THREE.Group) {
  const kids = set.getObjectsByProperty('name', 'chorister').map(child => ({
    child, y: child.position.y, facing: child.rotation.y, mouth: child.getObjectByName('singing-mouth')!,
  }));
  const notes = set.getObjectsByProperty('name', 'singing-bubble');
  const flap = set.getObjectByName('brass-flap')!, baton = set.getObjectByName('sprat-baton')!;
  const arm = set.getObjectByName('sprat-arm')!;
  const wheel = set.getObjectByName('pump-wheel')!, chair = set.getObjectByName('royal-seat')!;
  const ball = set.getObjectByName('royal-bubble')!;
  const [west, east] = set.getObjectsByProperty('name', 'air-gauge');
  const robe = swatch('court-train');
  for (let i = -5; i <= 5; i++) {
    const border = Math.abs(i) === 4;
    robe.cord(border ? brass : i % 2 ? '#118575' : '#064e5c', border ? 0.078 : 0.071, [
      [18.79, 1.17, 8.64 + i * 0.039], [19.5, 0.16, 8.56 + i * 0.1],
      [20.01, 0.13 + Math.abs(i % 2) * 0.037, 8.67 + i * 0.124], [20.44, 0.33, 8.93 + i * 0.06],
      [20.73, 0.74, 9 + i * 0.028],
    ]);
  }
  const train = robe.finish();
  train.visible = false;
  set.add(train);
  let pumping = false, solo = false, rationed = false;
  function conduct(t: number) {
    solo = t > 0;
    arm.rotation.x = -1.48 * t;
    arm.position.set(0.33, -0.654 + t * 0.16, 0.055 + t * 0.228);
    for (const [i, { child, facing }] of kids.entries()) {
      child.rotation.y = facing + Math.sign(2 - i % 5) * 0.65 * t;
      if (i === 2) child.position.z = 0.46 + 0.48 * t;
    }
  }
  return {
    tick(time: number, dt: number, still: boolean) {
      if (pumping && !still) wheel.rotation.z += 0.76 * dt;
      for (let i = 0; i < kids.length; i++) {
        const k = kids[i]!;
        const anchored = i === 2 && solo;
        k.child.position.y = k.y + (anchored ? -0.06 : still ? 0 : Math.sin(time * 1.7 + i * 0.78) * 0.082);
      }
    },
    move(cue: BlueMove, t: number) {
      switch (cue) {
        case 'chair-afloat':
          ball.visible = true;
          ball.scale.setScalar(1.49 * t);
          ball.position.y = 1.51 * t;
          chair.position.y = 2.74 * t;
          chair.rotation.z = -0.22 * t;
          chair.rotation.y = 0.5 * t;
          return;
        case 'ward-reserve':
          west!.rotation.z = -0.12 + 1.35 * t;
          rationed = true;
          return;
        case 'pump-on':
          west!.rotation.z = (rationed ? 1.23 : -0.12) * (1 - t) - t * 1.14;
          east!.rotation.z = -0.12 - t * 1.02;
          wheel.rotation.z = 2 * Math.PI * t;
          pumping = t === 1;
          return;
        case 'flap-free':
        case 'flap-open':
          flap.rotation.x = -0.23 - 1.21 * t;
          if (cue === 'flap-free') {
            conduct(t);
            baton.visible = true;
            baton.rotation.z = -0.33;
            baton.rotation.x = 0.4 + Math.sin(t * 4 * Math.PI) * 0.45;
          }
          return;
        case 'flap-sticks':
          flap.rotation.x = -0.23 * t - 1.13 * Math.sin(t * Math.PI);
          break;
        case 'choir-sprat':
          conduct(t);
          baton.visible = true;
          baton.rotation.z = -1.38 + 1.03 * t;
          return;
        case 'choir-sing':
          if (solo) baton.rotation.z = -0.35 - t;
          break;
        case 'choir-rest':
          baton.visible = false;
          if (solo) conduct(1 - t);
          break;
      }
      const rising = cue === 'flap-sticks', fading = cue === 'choir-rest';
      const puff = rising || fading ? 1 : t;
      for (const [i, note] of notes.entries()) {
        const { child, mouth } = kids[i]!;
        const u = rising ? Math.min(1, t * 1.2) : 0;
        mouth.visible = !fading && !rising;
        note.visible = (!rising && !fading) || t < 1;
        note.scale.setScalar(fading ? 0.265 * (1 - t) : rising ? 0.265 * (1 - u) : t * (cue === 'choir-miss' ? 0.56 : 0.265));
        note.position.set((child.position.x + 0.2 - 0.23 * puff) * (1 - u), child.position.y + puff * 0.87, child.position.z + 0.41 + 0.37 * puff);
        note.position.y += (5.24 - note.position.y) * u;
      }
    },
  };
}

export function lockTower() {
  const { round, panel, oval, finish } = swatch('lock-tower');
  round(iron, 0.69, 0.86, 0.62, 0, 0.31, 0);
  round(green, 0.49, 0.58, 2.8, 0, 1.94, 0);
  for (const y of [0.62, 1.04, 2.78, 3.24]) round(copper, 0.65, 0.65, 0.127, 0, y, 0);
  round(iron, 0.68, 0.42, 0.38, 0, 3.48, 0);
  round(brass, 0.74, 0.74, 0.08, 0, 3.71, 0);
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI * i / 4, x = Math.sin(angle), z = Math.cos(angle);
    round(brass, 0.044, 0.059, 1.63, x * 0.53, 1.91, z * 0.53);
    round(iron, 0.048, 0.072, 0.95, x * 0.51, 4.17, z * 0.51);
    panel(cream, 0.17, 0.17, 0.05, x * 0.66, 3.6, z * 0.66).rotation.set(0, angle, Math.PI / 4, 'YXZ');
  }
  round(green, 0.089, 0.81, 0.67, 0, 4.94, 0);
  oval(brass, 0.119, 0.23, 0.119, 0, 5.29, 0);
  const tower = finish();
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.395, 12, 8), glow('#72fce9', 1.2));
  light.position.y = 4.16;
  tower.add(light);
  return tower;
}

/** Brass inlay traces the water's edge. A compass rose sits beneath the two
 * petitioners' chairs, with one small pearl per lock along its outer rim. */
export function tideTiles(g: CanvasRenderingContext2D, size: number, map: string[]) {
  g.save();
  g.scale(size, size);
  for (const [y, row] of map.entries()) for (let x = 0; x < row.length; x++) {
    if (row[x] === '~') continue;
    g.save();
    g.translate(x + 0.5, y + 0.5);
    if (row[x] === '=') {
      g.fillStyle = '#11848857';
      g.fillRect(-0.476, -0.476, 0.952, 0.952);
      // A fish-scale mosaic, distinct from the two arcs that mark a legal move.
      g.strokeStyle = '#74d9cd49';
      g.lineWidth = 0.024;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        g.beginPath();
        g.arc((i - 1.75 + j % 2 * 0.5) / 4, (j - 1.26) / 4, 0.118, Math.PI, Math.PI * 2);
        g.stroke();
      }
    }
    for (const edge of [map[y - 1]?.[x], row[x + 1], map[y + 1]?.[x], row[x - 1]]) {
      if (edge === '~') {
        g.fillStyle = '#143449';
        g.fillRect(-0.5, -0.5, 1, 0.19);
        g.fillStyle = '#dca557';
        g.fillRect(-0.5, -0.397, 1, 0.032);
        for (let n = 0; n < 5; n++) {
          g.fillStyle = n === 2 ? '#f2ce7b' : '#51baae';
          g.fillRect(-0.488 + n * 0.2, -0.49, 0.172, 0.061);
        }
      }
      g.rotate(Math.PI / 2);
    }
    g.restore();
  }
  g.translate(10, 3.47);
  for (const [radius, fill] of [[1.44, '#0e3248'], [1.38, '#e5ae5d'], [1.34, '#195267'], [1, '#142d4d']] as const) {
    g.fillStyle = fill;
    g.beginPath(); g.arc(0, 0, radius, 0, 2 * Math.PI); g.fill();
  }
  for (let i = 0; i < 9; i++) {
    g.fillStyle = '#e7d594';
    g.beginPath(); g.arc(0, 1.19, 0.058, 0, 2 * Math.PI); g.fill();
    g.rotate(2 * Math.PI / 9);
  }
  for (let i = 0; i < 8; i++) {
    for (const side of [-1, 1]) {
      g.fillStyle = side === 1 ? '#ecb657' : '#4cb8b2';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(side * 0.153, 0.29);
      g.lineTo(0, i % 2 ? 0.61 : 1.03); g.fill();
    }
    g.rotate(Math.PI / 4);
  }
  g.restore();
}
