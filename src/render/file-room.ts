import * as THREE from 'three';
import { release } from './assets';
import type { CounterShot, FileShot } from '../story/director';
import { inkAndShoe } from './chalk-railway';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { closeup, printedFace } from './closeup';
import { swatch } from './wardrobe';

type Pen = CanvasRenderingContext2D;
const ink = '#192d36', plum = '#8f2149', brass = '#dc9443';

function paper(g: Pen, width: number, height: number) {
  const pulp = g.createLinearGradient(0, 0, width, height * 0.24);
  for (const [x, color] of [[0, '#c89259'], [0.09, '#f1d59b'], [0.46, '#fff1c7'], [0.48, '#edd6a3'], [0.51, '#fff0c3'], [0.93, '#f2d79e'], [1, '#d29a65']] as const) pulp.addColorStop(x, color);
  g.fillStyle = pulp; g.fillRect(0, 0, width, height);
  g.fillStyle = '#77472630';
  for (let i = 0; i < 1800; i++) g.fillRect((i * 42.13) % width, (i * 73.393) % height, 3, 2);
  g.fillStyle = g.strokeStyle = ink;
}

function jam(g: Pen) {
  g.save();
  g.translate(903, 363); g.rotate(-0.39);
  g.fillStyle = '#ab2a5194';
  g.beginPath(); g.ellipse(0, 0, 71, 90, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = plum; g.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    g.beginPath(); g.ellipse(0, -i * 0.9, 10 + i * 8, 17 + i * 10, 0, 0.75 + i * 0.14, 6.92 + i * 0.085); g.stroke();
  }
  g.fillStyle = plum;
  for (const [x, y, r] of [[63, 62, 14], [74, 49, 9], [87, 76, 7], [-41, -64, 15], [17, -110, 7]] as const) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

function tear() {
  const seam = new Path2D('M0 351 L95 359 L162 355');
  for (let i = 0; i < 7; i++) {
    const x = 162 + i * 81;
    seam.lineTo(x + 37, 377 + i * 13 % 23);
    seam.lineTo(x + 81, 352 + i * 11 % 15);
  }
  seam.lineTo(818, 375); seam.lineTo(931, 359); seam.lineTo(1060, 369);
  return seam;
}

/** Both halves use the same torn edge and thumb ridges, down to the last spot of plum jam. */
function fragment(bottom: boolean, back: boolean) {
  const page = printedFace(back ? 'omitted-slip' : bottom ? 'rule-bottom' : 'rule-top', new THREE.PlaneGeometry(3.84, 2.5), 1060, 690, g => {
    const seam = tear(), mask = new Path2D(seam);
    mask.lineTo(1060, bottom ? 690 : 0); mask.lineTo(0, bottom ? 690 : 0); mask.closePath();
    g.clip(mask);
    paper(g, 1060, 690);
    g.strokeStyle = '#784228b5'; g.lineWidth = 6; g.stroke(seam);
    g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(29, 26, 1002, 637);
    if (back) {
      g.font = 'bold 57px Overpass, sans-serif'; g.fillText('WORDS OMITTED', 70, 504);
      g.font = 'bold 82px Alegreya, serif'; g.fillText('Drawer 147', 69, 600);
    } else {
      g.font = 'bold 51px Overpass, sans-serif'; g.fillText('FIRST STATION', 67, 95);
      g.fillText('DRIVERS', 772, 95);
      g.fillRect(66, 118, 922, 7); g.fillRect(66, 131, 922, 2);
      g.font = 'bold 75px Alegreya, serif';
      g.fillText('A driver may give up', 67, 224);
      g.fillText('the wheel to a pupil', 67, 304);
      g.fillText('of that driver,', 67, 474);
      g.fillText('after one journey', 67, 552);
      g.fillText('made together.', 67, 629);
    }
    jam(g);
  });
  page.material.alphaTest = 0.5;
  return page;
}

export function driversRule(beat: FileShot['reliefRule']) {
  const page = new THREE.Group(), back = beat === 'slip';
  const lower = fragment(true, back);
  if (!back) page.add(fragment(false, false));
  page.add(lower);
  page.rotation.z = -0.023;
  lower.position.z = 0.008;
  return closeup(page, beat !== 'whole', (seconds, lift) => {
    if (back) {
      page.position.y = 0.41 * lift;
      page.rotation.x = -0.48 * (1 - lift);
      return;
    }
    const gap = 1 - THREE.MathUtils.smoothstep(seconds, 0.07, 0.62);
    page.position.y = 0.13 * gap;
    lower.position.set(-0.12 * gap, -0.43 * gap, 0.008);
    lower.rotation.z = 0.082 * gap;
  });
}

export function fileCard(receipt: boolean) {
  const drawer = swatch('card-file');
  drawer.panel('#243c3a', 3.8, 2.6, 0.14, 0, 0, -0.26);
  for (const side of [-1, 1]) {
    drawer.panel('#744528', 0.11, 2.6, 0.23, side * 1.9, 0, -0.18);
    drawer.panel(brass, 0.19, 0.19, 0.26, 1.86 * side, -1.22, -0.17);
  }
  const group = drawer.finish();
  const leaf = printedFace(receipt ? 'printer-fee' : 'w-index', new THREE.PlaneGeometry(3.53, 2.24), 970, 616, g => {
    paper(g, 970, 616);
    g.fillStyle = '#266059'; g.fillRect(28, 27, 914, 97);
    g.fillStyle = '#fff0bc'; g.font = 'bold 61px Overpass, sans-serif';
    g.fillText(receipt ? 'PRINTER’S FEES' : 'INDEX', 57, 99);
    g.textAlign = 'right'; g.fillText(receipt ? '148' : 'W', 907, 99);
    g.textAlign = 'left';
    if (receipt) {
      g.fillStyle = ink; g.font = 'bold 70px Alegreya, serif'; g.fillText('One line omitted', 63, 222);
      g.font = 'bold 52px Overpass, sans-serif'; g.fillText('School rule for drivers', 64, 295);
      g.fillRect(65, 324, 838, 4);
      g.font = 'italic 55px Alegreya, serif'; g.fillText('First Superintendent', 64, 426, 481);
      g.font = 'bold 46px Overpass, sans-serif'; g.fillText('See drawer 147', 66, 540);
      g.translate(739, 448); g.rotate(-0.16);
      g.strokeStyle = g.fillStyle = '#99342b';
      g.lineWidth = 9; g.strokeRect(-145, -82, 290, 164);
      g.textAlign = 'center'; g.font = 'bold 53px Overpass, sans-serif'; g.fillText('PAID', 0, -11);
      g.font = 'bold 65px Alegreya, serif'; g.fillText('6 silver', 0, 55);
    } else {
      for (const [i, entry] of ['Watches', 'Wedding rings', 'Whistles', 'Words omitted in print'].entries()) {
        g.fillStyle = '#486d7466'; g.fillRect(63, 237 + i * 108, 838, 3);
        g.fillStyle = i < 3 ? ink : '#88263d';
        g.font = i < 3 ? 'bold 60px Overpass, sans-serif' : 'italic bold 72px Alegreya, serif';
        g.fillText(entry, 62, 218 + i * 108, 656);
      }
      g.fillText('147', 778, 542);
      g.lineWidth = 5; g.strokeStyle = '#88263d';
      g.stroke(new Path2D('M751 539 Q753 460 864 479 Q929 495 877 554 Q791 590 755 546'));
    }
  });
  group.add(leaf);
  return closeup(group, true, (_, lift) => {
    group.rotation.set(-0.3 * (1 - lift), 0.05, receipt ? 0.04 : -0.025);
    leaf.position.y = -0.4 * (1 - lift);
  });
}

export function wetSign() {
  const board = swatch('wet-board');
  board.panel('#142829', 3.78, 1.22, 0.14, 0, 0, -0.08);
  const plate = board.finish();
  const face = printedFace('destination-low-fell', new THREE.PlaneGeometry(3.72, 1.16), 1116, 348, g => {
    g.fillStyle = '#154952'; g.fillRect(0, 0, 1116, 348);
    g.strokeStyle = g.fillStyle = '#f4edcd'; g.lineWidth = 9; g.strokeRect(17, 16, 1082, 316);
    g.font = 'bold 187px Overpass, sans-serif'; g.textAlign = 'center'; g.fillText('LOW FELL', 558, 244, 923);
    for (const x of [59, 1057]) {
      g.fillStyle = '#11232c'; g.beginPath(); g.arc(x, 174, 17, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#cc9545'; g.beginPath(); g.arc(x, 171, 13, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#6aadb372'; g.fill(new Path2D('M709 348 Q770 284 821 296 Q917 328 937 222 Q967 154 1116 158 L1116 348 Z'));
    for (let i = 0; i < 32; i++) {
      g.fillStyle = i % 3 ? '#1b535abc' : '#cee2cbcf';
      g.fillRect(793 + i * 53 % 202, 194 + i * 13 % 71, 8, 18 + i * 23 % 62);
    }
  });
  plate.add(face);
  const drops = [0.95, 1.23, 1.47].map((x, i) => {
    const bead = swatch('raindrop');
    bead.oval(i === 1 ? '#edf2d6' : '#76c4cd', 0.043, 0.088, 0.046, 0, 0, 0);
    const drop = bead.finish();
    drop.position.x = x; plate.add(drop);
    return drop;
  });
  return closeup(plate, true, (seconds, lift) => {
    plate.rotation.set(-0.55 * (1 - lift), 0, -0.139);
    plate.position.y = 0.31 * lift;
    drops.forEach((drop, i) => {
      const t = Math.max(0, seconds - 0.31 - i * 0.16);
      drop.position.y = -0.61 - 3 * t * t;
      drop.position.z = 0.047;
    });
  });
}

/** The clerk stays behind the counter. The pupils line up beside the brass bell. */
export function nightCounter(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, shot: CounterShot) {
  const arthur = cast.get('extra-arthur')?.actor, girl = cast.get('extra-driver')?.actor;
  const nico = shot === 'file-nico', visitor = cast.get(nico ? 'extra-nico' : 'extra-sylvie')?.actor;
  if (!arthur || !girl || !visitor) return;
  const stand = visitor.takeMark(15.92, 12.98, 1.57, { 'head.quaternion': e(nico ? -0.32 : -0.12, 0.21) });
  const middle = girl.takeMark(17.86, 12.72, 1.53, { 'head.quaternion': e(-0.45, 0.28) });
  const clerk = arthur.takeMark(19.18, 9.48, 0.04, { 'head.quaternion': e(-0.26, -0.22) });
  const removeInk = nico ? inkAndShoe(visitor) : undefined;
  const glance = shot === 'file-teacher' ? turn(girl, 'head', e(-0.45, 0.28), e(-0.42, -1.4)) : undefined;
  at.set(17.79, 1.11, 11.43);
  let t = 0;
  return closeUp(cast, [arthur, girl, visitor], {
    framing: frame(7.34, 4.57), nameSide: 'above',
    tick(dt, still) {
      t += dt;
      glance?.(still ? 1 : THREE.MathUtils.smoothstep(t, 0.06, 0.55));
    },
    dispose() { removeInk?.(); stand(); middle(); clerk(); },
  });
}

/** Cut back from the demonstration to the pupil at the near end of the counter. */
export function drill(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: Performer, set: THREE.Object3D, caught: boolean) {
  const child = cast.get('extra-nico')?.actor, you = hero.actor;
  if (!child) return;
  const left = you.takeMark(18.2, 14.34, 1.54, { 'head.quaternion': e(0.18, 0.49) });
  const right = child.takeMark(19.68, 12.91, -0.27, { 'head.quaternion': e(-0.28, -0.53) });
  const removeInk = inkAndShoe(child);
  const nod = turn(child, 'head', e(0.26, -0.55), e(-0.28, -0.53));
  const hold = reachWith(you, 'r', new THREE.Vector3(0.8, -1, 0.8));
  const target = new THREE.Vector3(19.52, 0, 14.17);
  const hand = you.grip('main')!;
  const pot = caught ? inkBottle() : undefined;
  if (pot) set.add(pot);
  at.set(18.94, 1.18, 13.63);
  let t = 0;
  return closeUp(cast, [you, child], {
    framing: frame(4.62, 3.92), nameSide: 'above',
    tick(dt, still) {
      t = still ? 1 : Math.min(1, t + dt);
      nod(THREE.MathUtils.smoothstep(t, 0.07, 0.45));
      if (!pot) return;
      const wobble = Math.sin(t * 18) * (1 - t) ** 3;
      target.y = (0.9 - wobble * 0.13) * you.look.scale;
      hold(target);
      hand.getWorldPosition(pot.position);
      pot.position.y += 0.18;
      pot.rotation.z = 0.44 * wobble;
    },
    dispose() {
      left(); right(); removeInk();
      if (pot) { pot.removeFromParent(); release(pot); }
    },
  });
}

function inkBottle() {
  const pot = swatch('caught-ink');
  pot.round('#24214b', 0.16, 0.21, 0.29, 0, 0, 0);
  pot.round(brass, 0.13, 0.13, 0.057, 0, 0.16, 0);
  pot.round('#090723', 0.106, 0.106, 0.015, 0, 0.19, 0);
  pot.round('#fff2c8', 0.188, 0.203, 0.1, 0, -0.03, 0);
  return pot.finish();
}

/** Thirty hands on the back of the parcel tag. */
export function parcelTag() {
  const group = new THREE.Group();
  const tag = printedFace('parcel-tag', new THREE.PlaneGeometry(3.84, 2.54), 1152, 762, g => {
    const edge = new Path2D('M0 122 L125 0 H1152 V762 H125 L0 640 Z');
    g.clip(edge);
    paper(g, 1152, 762);
    g.strokeStyle = '#945520'; g.lineWidth = 19; g.stroke(edge);
    g.fillStyle = brass; g.beginPath(); g.arc(78, 381, 39, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#35271e'; g.beginPath(); g.arc(78, 381, 25, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#bd702c'; g.stroke(new Path2D('M-10 328 Q103 364 76 379 Q48 415 -10 415'));
    g.textAlign = 'center';
    const tries = ['Sincerly', 'Sincerely', 'Sinseerly', 'sincerely', 'Sincereley', 'Sincerely', 'sincerelly'];
    for (let i = 0; i < 30; i++) {
      g.save();
      g.translate(295 + 330 * (i % 3) + (23 * i % 33) - 16, 61 + Math.floor(i / 3) * 71);
      g.rotate(-0.068 + (13 * i % 21) * 0.0065);
      g.fillStyle = [ink, '#2c4780', '#865334', plum, '#285546'][i * 7 % 5]!;
      g.font = (i % 2 ? 'bold ' : '') + (i % 3 === 1 || i % 5 ? 'italic ' : '') + (55 + i * 7 % 13) + 'px Alegreya, serif';
      g.fillText(tries[i % tries.length]!, 0, 0, 298);
      if (i % 7 === 2) { g.fillRect(-112, -12, 224, 4); g.fillRect(-85, -23, 218, 3); }
      g.restore();
    }
  });
  tag.material.alphaTest = 0.5;
  group.add(tag);
  return closeup(group, true, (_, lift) => group.rotation.set(-1.48 * (1 - lift), 0, -0.06));
}
