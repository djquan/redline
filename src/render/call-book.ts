import * as THREE from 'three';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';
import type { Actor } from './actor';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { PhoneCord } from './whitlocks';
import { closeup, printedFace } from './closeup';
import { payphone } from './window';
import type { Placed } from '../world/props';

const RECEIVER = { x: 1, y: 7 };

/** Eleven phones share one model and rate card. The twelfth needs a working cord. */
export function exchangeProps() {
  const fixed = payphone('fixed');
  return (p: Placed) => p.prop === 'payphone' && (p.x !== RECEIVER.x || p.y !== RECEIVER.y) ? fixed.clone() : undefined;
}

function callBook() {
  const g = new THREE.Group();
  g.name = 'call-book';
  const red = mat('#a72226'), page = mat('#ffe8c9'), ink = mat('#30333c'), leather = mat('#472337');
  box(g, 2.1, 0.075, 1.42, 0, 0, 0, leather);
  for (const side of [-1, 1]) {
    box(g, 0.92, 0.16, 1.33, side * 0.5, 0.07, 0, page);
    for (let i = 0; i < 7; i++) {
      box(g, 0.42 + (i % 3) * 0.107, 0.012, 0.04, side * 0.5 - 0.134 + (i % 3) * 0.0535, 0.23, -0.48 + 0.15 * i, i ? ink : red);
    }
  }
  for (const z of [-0.42, 0, 0.42]) {
    cyl(g, 0.053, 0.053, 0.05, 0, 0.225, z, leather);
  }
  box(g, 0.61, 0.04, 0.96, 0.66, 0.249, 0.26, red).rotation.y = 0.09;
  box(g, 0.54, 0.02, 0.9, 0.66, 0.29, 0.26, page).rotation.y = 0.09;
  const arc = new THREE.Mesh(new THREE.CylinderGeometry(0.219, 0.219, 0.017, 14, 1, false, Math.PI / 2, Math.PI), red);
  arc.position.set(0.65, 0.321, 0.21);
  g.add(arc);
  box(g, 0.04, 0.016, 0.48, 0.65, 0.31, 0.27, red);
  box(g, 0.111, 0.015, 0.042, 0.69, 0.311, 0.51, red);
  box(g, 0.072, 0.079, 1.15, -1.36, 0.01, -0.11, red).rotation.y = 0.15;
  box(g, 0.078, 0.079, 0.13, -1.28, 0.01, 0.44, ink);
  return batchSolids(g, [red, page, ink, leather]);
}

/** The same three banks remain lit when the call is restored or motion is reduced. */
export function exchange(set: THREE.Object3D) {
  const g = new THREE.Group();
  g.position.set(20, 0, 1);
  const brass = mat('#e3a646'), black = mat('#112737'), edge = mat('#6a4133'), lamp = glow('#fff4a6', 1.42), cable = glow('#ffa431', 0.52);
  const banks: THREE.Group[] = [];
  box(g, 9.46, 3.68, 0.59, 0, 0.41, 0.87, edge);
  for (const [name, x, count] of [['car', -3.13, 3], ['row', 0, 1], ['seat', 3.13, 4]] as const) {
    const bank = new THREE.Group();
    bank.name = 'jack-' + name;
    bank.position.set(x, 2.43, 1.17);
    banks.push(bank);
    g.add(bank);
    box(g, 2.95, 3.51, 0.1, x, 0.5, 1.17, black);
    box(g, 2.35, 0.72, 0.06, x, 3.12, 1.24, sign([{ text: name.toUpperCase(), size: 121 }], 2.35, 0.72, '#113837'));
    for (let i = 0; i < 4; i++) {
      const dx = -1.02 + i * 0.68;
      cyl(g, 0.312, 0.312, 0.12, x + dx, 2.37, 1.28, brass).rotation.x = Math.PI / 2;
      cyl(g, 0.247, 0.247, 0.095, x + dx, 2.3825, 1.322, black).rotation.x = Math.PI / 2;
      if (i < count) {
        const bulb = cyl(bank, 0.226, 0.226, 0.128, dx, -0.064, 0.184, lamp);
        bulb.rotation.x = Math.PI / 2;
        bulb.name = 'call-lamp';
      }
    }
    for (const offset of [-0.71, 0, 0.71]) {
      cyl(g, 0.15, 0.15, 0.2, x + offset, 1.5, 1.28, brass).rotation.x = Math.PI / 2;
      cyl(g, 0.09, 0.09, 0.12, x + offset, 1.54, 1.35, black).rotation.x = Math.PI / 2;
    }
  }
  for (const start of [-3.13, 0]) {
    const points = [[0, 1.6, 1.4], [0.19, 1.32, 1.77], [1.56, 0.6, 1.68], [2.98, 1.3, 1.72], [3.13, 1.6, 1.4]];
    const path = new THREE.CatmullRomCurve3(points.map(([u, v, w]) => new THREE.Vector3(start + u!, v, w)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 19, 0.082, 6), cable));
  }
  set.add(batchSolids(g, [brass, black, edge]));
  const book = callBook();
  book.position.set(20, 1, 13);
  book.rotation.y = 0.26;
  set.add(book);
  const phone = set.getObjectsByProperty('name', 'payphone').find(p => p.position.x === 2 * RECEIVER.x + 1 && p.position.z === 2 * RECEIVER.y + 1);
  const receiver = phone?.getObjectByName('blue-receiver'), cord = phone?.getObjectByName('phone-cord');
  if (receiver) receiver.name = 'exchange-receiver';
  let follow: (() => void) | undefined;
  return {
    lights(t: number) {
      for (const [i, bank] of banks.entries()) for (const l of bank.children) l.visible = t >= 0.25 + i * 0.333;
    },
    answer(operator?: Actor) {
      const hand = operator?.grip('main');
      if (!operator || !phone || !receiver || !(cord instanceof PhoneCord) || !hand) return;
      operator.takeMark(4.76, 14.62, 0.39, { 'lowerarml.quaternion': e(-0.18, 0, 0.62) });
      const arm = turn(operator, 'upperarmr', e(2.88, 0, 0.37), e(1.96, 0, 0.72));
      const elbow = turn(operator, 'lowerarmr', e(-0.27, 0, -0.29), e(-0.82, 0, 0.42));
      const listen = turn(operator, 'head', e(0.12, 0.28), e(-0.12, -0.21, -0.12));
      const grip = new THREE.Vector3(), home = receiver.position.clone(), rest = receiver.quaternion.clone();
      const held = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.64, 0.39 - Math.PI / 2, 0, 'YXZ'))
        .multiply(new THREE.Quaternion().setFromEuler(e(0, -Math.PI / 2)));
      let lift = 0;
      follow = () => {
        arm(lift); elbow(lift); listen(lift);
        phone.worldToLocal(hand.getWorldPosition(grip));
        receiver.position.lerpVectors(home, grip, lift);
        receiver.position.z += lift * (1 - lift);
        receiver.quaternion.slerpQuaternions(rest, held, lift);
        cord.connect(receiver);
      };
      return (t: number) => { lift = t; follow?.(); };
    },
    tick() { follow?.(); },
  };
}

/** Keep the handset in the operator’s right hand while she cups her free ear. */
export function quietLine(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const luz = cast.get('extra-luz')?.actor;
  if (!luz) return;
  const arm = turn(luz, 'upperarml', e(2.88, 0, -0.37), e(1.93, 0, -0.67));
  const elbow = turn(luz, 'lowerarml', e(-0.18, 0, 0.62), e(-0.89, 0, -0.42));
  const head = turn(luz, 'head', e(-0.12, -0.21, -0.12), e(-0.34, 0.24, -0.18));
  at.copy(luz.root.position).add(new THREE.Vector3(-0.53, 1.49, 0.11));
  let t = 0;
  return closeUp(cast, [luz], {
    framing: frame(4.78, 4.16), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const listen = THREE.MathUtils.smoothstep(t, 0, 0.62);
      arm(listen); elbow(listen); head(listen);
    },
    dispose() { arm(0); elbow(0); head(0); },
  });
}

/** The red umbrella identifies the check again when the luggage comes through. */
export function flowersEntry(shot: 'flowers-ledger' | 'flowers-ticket') {
  const ticket = shot === 'flowers-ticket';
  const set = new THREE.Group();
  const paper = printedFace(shot, new THREE.PlaneGeometry(3.84, 2.36), 960, 590, g => {
    const red = '#a21c2c', ink = '#182d3e';
    g.fillStyle = ticket ? red : '#522c2c'; g.fillRect(0, 0, 960, 590);
    const stock = g.createLinearGradient(40, 10, 810, 640);
    stock.addColorStop(0, '#ebc98b'); stock.addColorStop(0.56, '#fff1cf'); stock.addColorStop(1, '#edce9e');
    g.fillStyle = stock; g.fillRect(15, 15, 930, 560);
    g.fillStyle = ticket ? red : ink; g.fillRect(42, 42, 876, 100);
    g.textAlign = 'center'; g.font = 'bold 57px sans-serif'; g.fillStyle = '#fff4d5';
    g.fillText(ticket ? 'BAGGAGE  ·  DUPLICATE' : 'TELEPHONE EXCHANGE', 480, 113);
    g.fillStyle = ink; g.font = 'italic bold 79px Georgia, serif';
    g.fillText('Flowers, May', 480, 241);
    g.fillStyle = red; g.fillRect(43, 270, 874, 5);
    if (ticket) {
      g.lineWidth = 16; g.strokeStyle = red; g.lineCap = 'round';
      g.beginPath(); g.moveTo(202, 310); g.lineTo(202, 473); g.arc(172, 473, 30, 0, Math.PI); g.stroke();
      g.fill(new Path2D('M80 412 Q86 320 202 320 Q318 320 324 412 Q283 385 243 412 Q202 385 161 412 Q121 385 80 412'));
      g.fillStyle = ink; g.font = 'bold 65px Georgia, serif';
      g.fillText('One small case', 634, 375, 548);
      g.fillStyle = red; g.font = 'bold 61px sans-serif';
      g.fillText('↑  KEEP UPRIGHT  ↑', 634, 479, 556);
      for (let y = 22; y < 580; y += 26) g.fillRect(3, y, 21, 12);
    } else {
      for (const [i, label] of ['CAR', 'ROW', 'SEAT'].entries()) {
        const x = 188 + 292 * i;
        g.font = 'bold 52px sans-serif'; g.fillStyle = red; g.fillText(label, x, 351);
        g.fillStyle = ink; g.font = 'bold 153px Georgia, serif'; g.fillText('314'[i]!, x, 511);
        if (i < 2) g.fillRect(x + 144, 300, 3, 235);
      }
      for (let y = 68; y < 573; y += 89) g.fillRect(0, y, 32, 14);
    }
  });
  set.add(paper);
  return closeup(set, true, (_, lift) => {
    paper.position.x = (1 - lift) * (ticket ? -0.8 : 0);
    paper.rotation.set(0.38 * (1 - lift), 0, ticket ? -0.034 : 0.019);
  });
}
