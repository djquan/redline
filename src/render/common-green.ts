import * as THREE from 'three';
import type { CommonBeat } from '../story/director';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { guideAcross } from './mill-yard';
import { foldedCoat } from './mill-bank';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;

function register() {
  const book = swatch('birdies-register');
  book.panel('#234943', 1.05, 0.088, 0.72, 0, 0, 0);
  for (const d of [-1, 1]) {
    book.panel('#ffe1a4', 0.48, 0.072, 0.66, d * 0.246, 0.071, 0, d * 0.077);
    for (let i = 0; i < 6; i++) book.panel('#996557', 0.35, 0.012, 0.018, d * 0.246, 0.11, -0.22 + i * 0.083, d * 0.077);
  }
  book.panel('#b63638', 0.061, 0.028, 0.77, 0.062, 0.118, 0.078);
  return book.finish();
}

/** The only entry in Birdie’s book made in the mother’s hand. */
export function birthBook() {
  const book = new THREE.Group();
  const page = printedFace('birth-book', new THREE.PlaneGeometry(3.77, 2.55), 1024, 692, g => {
    g.fillStyle = '#1c443e'; g.fillRect(0, 0, 1024, 692);
    g.fillStyle = '#b09965'; g.fillRect(24, 26, 977, 648);
    const paper = g.createLinearGradient(28, 0, 996, 40);
    for (const [x, c] of [[0, '#977854'], [0.07, '#f1d49d'], [0.23, '#ffefc5'], [1, '#f9e1a9']] as const) paper.addColorStop(x, c);
    g.fillStyle = paper; g.fillRect(28, 18, 968, 638);
    g.fillStyle = '#972e3b'; g.fillRect(866, 0, 49, 90);
    g.fillStyle = '#244841'; g.font = 'bold 44px Georgia, serif';
    g.fillText('LOW FELL', 114, 107);
    g.font = 'bold 34px Georgia, serif'; g.fillText('PASSENGERS', 540, 105);
    g.fillRect(107, 128, 814, 4); g.fillRect(107, 139, 814, 2);
    g.fillStyle = '#956451'; g.fillRect(223, 139, 3, 472);
    for (let r = 0; r < 4; r++) g.fillRect(107, 244 + r * 122, 814, 2);
    g.font = 'bold 54px Georgia, serif'; g.fillStyle = '#33504c';
    g.fillText('47', 131, 223); g.fillText('10:10', 263, 222);
    g.fillStyle = '#533337'; g.font = 'italic 59px Georgia, serif';
    for (const [i, line] of ['just after her brother', 'lost his boots'].entries()) {
      let x = 269;
      for (const ch of line) {
        g.save();
        g.translate(x, 335 + 118 * i + Math.sin(x * 0.035) * 4 - (x - 269) * 0.026);
        g.rotate(0.048 * Math.cos(x * 0.51));
        g.fillText(ch, 0, 0);
        g.restore();
        x += g.measureText(ch).width + 0.73;
      }
    }
    // The margin has room for a pair of boots and very little else.
    g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#37555b';
    for (const d of [-1, 1]) {
      g.save(); g.translate(791 + d * 60, 510); g.rotate(d * 0.14);
      g.scale(d, 1);
      g.stroke(new Path2D('M-34 -67 H24 V12 Q75 12 70 56 H-34 Z M-35 -44 H24 M-31 41 H65'));
      g.restore();
    }
  });
  book.add(page);
  return closeup(book, true, (_, lift) => {
    book.rotation.z = -0.031 + 0.16 * (1 - lift);
    book.position.y = -0.56 * (1 - lift);
  });
}

function doorstep(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, jump: boolean) {
  const boy = cast.get('extra-boy')?.actor, pella = cast.get('extra-pella')?.actor;
  if (!boy || !pella) return;
  const a = boy.takeMark(30.01, 6.41, 1.51, { 'head.quaternion': e(-0.38, -0.09) });
  const b = pella.takeMark(31.92, 5.12, -0.18, { 'head.quaternion': e(0.05, -0.19) });
  const arms = ['l', 'r'].map((s, i) => turn(boy, 'upperarm' + s, e(0, 0, 0), e(-0.71, 0, (i ? -1 : 1) * 1.93)));
  const boots = [-1, 1].map(side => {
    const leather = swatch('brothers-boot');
    leather.oval('#39282b', 0.209, 0.079, 0.348, 0, -0.086, 0.106);
    leather.oval('#a74a24', 0.207, 0.148, 0.329, 0, -0.014, 0.098);
    leather.round('#934222', 0.207, 0.196, 0.38, 0, 0.129, -0.015);
    leather.round('#ecab4e', 0.228, 0.224, 0.096, 0, 0.31, -0.015);
    leather.round('#45242a', 0.177, 0.177, 0.012, 0, 0.358, -0.015);
    const boot = leather.finish();
    boot.scale.setScalar(boy.look.scale * 1.15);
    const sock = swatch('woolly-sock');
    sock.oval('#f8deb6', 0.17, 0.137, 0.31, 0, -0.019, 0.09);
    sock.round('#edc58a', 0.166, 0.153, 0.19, 0, 0.056, 0);
    const foot = sock.finish();
    foot.rotation.x = -2.374;
    boy.root.getObjectByName(side < 0 ? 'footl' : 'footr')!.add(foot);
    set.add(boot);
    return { boot, foot, side };
  });
  at.set(30.95, 1.04, 5.81);
  let elapsed = 0;
  return closeUp(cast, [boy, pella], {
    framing: frame(5.8, 4.8), nameSide: 'above',
    tick(dt, still) {
      elapsed = still || !jump ? 2 : Math.min(2, elapsed + dt);
      const t = THREE.MathUtils.clamp((elapsed - 0.17) / 0.62, 0, 1);
      const spring = Math.sin(Math.PI * t);
      boy.root.position.set(29.7 + 0.49 * t, spring * 0.79, 6.55 - t * 0.31);
      for (const lift of arms) lift(0.12 + spring * 0.85);
      for (const { boot, side } of boots) {
        const fly = THREE.MathUtils.smoothstep(elapsed, 0.21, side === 1 ? 0.93 : 0.84);
        boot.position.set(29.64 + fly * (0.32 + side * 0.58), 0.13 + (0.38 + side * 0.13) * Math.sin(Math.PI * fly),
          6.55 + side * 0.13 + fly * (0.77 + side * 0.11));
        boot.rotation.set(0, 1.51 + side * fly * 1.77, side * fly * Math.PI * 2);
      }
    },
    dispose() {
      a(); b();
      for (const { boot, foot } of boots) {
        boot.removeFromParent(); release(boot);
        foot.removeFromParent(); release(foot);
      }
    },
  });
}

function byTheCart(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, hero: string, count: boolean) {
  const player = cast.get(hero)?.actor, chief = cast.get('extra-chief')?.actor, pella = cast.get('extra-pella')?.actor;
  if (!player || !chief || !pella) return;
  const a = player.takeMark(15.44, 11.17, 1.39, { 'head.quaternion': e(-0.12, -0.18) });
  const b = chief.takeMark(17.29, 9.71, 0.24, { 'head.quaternion': e(-0.19, -0.11) });
  const c = pella.takeMark(20.6, 11.41, 0.05, { 'head.quaternion': e(0.13, -0.15) });
  const book = count ? register() : undefined;
  if (book) {
    book.position.set(20.46, 1.03, 12.02);
    book.rotation.x = 0.26;
    set.add(book);
  }
  const grip = reachWith(pella, 'r', new THREE.Vector3(0.41, -1, 0.63));
  const corner = new THREE.Vector3(20.04, 1.04, 12.02);
  if (count) at.set(18.57, 0.92, 12.95);
  else at.set(16.36, 1.06, 10.43);
  return closeUp(cast, count ? [player, chief, pella] : [player, chief], {
    framing: count ? frame(8, 6.25) : frame(5.1, 4.64), nameSide: 'above',
    tick() { if (book) grip(corner); },
    dispose() {
      a(); b(); c();
      if (book) { book.removeFromParent(); release(book); }
    },
  });
}

export function onTheCommon(at: THREE.Vector3, cast: Cast, set: THREE.Object3D, hero: string, beat: CommonBeat) {
  if (beat === 'cry' || beat === 'boots') return doorstep(at, cast, set, beat === 'cry');
  if (beat === 'crew' || beat === 'cart') return byTheCart(at, cast, set, hero, beat === 'cart');
  if (beat === 'thimble' || beat === 'shallow') return guideAcross(at, cast, set, beat === 'thimble');
  const coat = beat === 'coat', mark = beat === 'mark', sela = beat === 'sela';
  const left = cast.get(coat || mark || sela ? hero : 'extra-driver')?.actor;
  const right = cast.get(sela ? 'extra-sela' : 'extra-pella')?.actor;
  if (!left || !right) return;
  const x = mark ? 22.26 : 30.91, z = mark ? 5.54 : 5.93;
  const a = left.takeMark(x - (mark ? 1.38 : 0.72), z + (mark ? 1.22 : 0.72), 1.51, { 'head.quaternion': e(left.look.scale < 0.82 ? -0.36 : -0.16, -0.11) });
  const b = right.takeMark(x + 0.72, z - (mark ? 0.29 : 0.72), -0.1, { 'head.quaternion': e(-0.12, -0.12) });
  const prop = coat ? foldedCoat() : !mark && !sela ? register() : undefined;
  if (prop) set.add(prop);
  const look = turn(left, 'head', e(0.21, -0.12), e(-0.46, 0.15));
  const support = reachWith(left, 'l', new THREE.Vector3(-0.46, -1, -0.65));
  const hand = reachWith(right, 'r', new THREE.Vector3(0.21, -1, -0.81));
  const point = new THREE.Vector3(), bookEnd = new THREE.Vector3(0.44, 0.014, -0.19);
  let time = 0;
  if (mark) at.set(22.26, 2.74, 4.03);
  else at.set(x, 1.04, z);
  return closeUp(cast, [left, right], {
    framing: mark ? frame(7.9, 8.72) : frame(5.23, 4.69), nameSide: 'above',
    tick(dt, still) {
      if (!prop) return;
      time = still ? 1 : Math.min(1, time + dt);
      if (coat) {
        hand(point.set(x + 0.31, 1.04, z - 0.31));
        right.grip('main')!.getWorldPosition(prop.position);
        prop.rotation.y = 0.41;
      } else {
        const t = THREE.MathUtils.smoothstep(time, 0.22, 0.76);
        look(beat === 'register' ? t : 1);
        prop.rotation.set(0.12, -0.13, 0.19);
        prop.position.set(x + 0.06, 0.89 + 0.067 * t, z + 0.42);
        support(point.copy(prop.position).addScaledVector(bookEnd, -1));
        hand(point.copy(prop.position).addScaledVector(bookEnd, 1));
      }
    },
    dispose() {
      a(); b();
      if (prop) { prop.removeFromParent(); release(prop); }
    },
  });
}
