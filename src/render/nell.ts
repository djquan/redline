import * as THREE from 'three';
import type { PaySlip } from '../story/director';
import { swatch } from './wardrobe';
import { closeup, printedFace } from './closeup';

type Ink = CanvasRenderingContext2D;

function stock(g: Ink) {
  const paper = g.createLinearGradient(0, 0, 960, 640);
  paper.addColorStop(0, '#f5d398');
  paper.addColorStop(0.45, '#fff4d6');
  paper.addColorStop(1, '#ecc691');
  g.fillStyle = paper;
  g.fillRect(0, 0, 960, 640);
  g.lineCap = g.lineJoin = 'round';
}

/** Uneven block capitals in Nell’s pencil. */
function print(g: Ink, words: string, x: number, y: number, size: number) {
  g.font = 'bold ' + size + 'px Overpass, sans-serif';
  for (const [i, letter] of [...words].entries()) {
    g.save();
    g.translate(x, y + 0.055 * size * Math.sin(i * 7.2));
    g.rotate(0.077 * Math.cos(i * 3.4));
    g.fillText(letter, 0, 0);
    g.restore();
    x += g.measureText(letter).width + size * 0.04;
  }
}

function envelope(g: Ink) {
  stock(g);
  g.strokeStyle = '#be8b58';
  g.lineWidth = 4;
  g.stroke(new Path2D('M0 15 L480 365 L960 15 M0 630 L344 273 M960 630 L616 273'));
  g.fillStyle = '#fff9e3';
  g.fillRect(778, 28, 146, 175);
  g.fillStyle = '#166e70';
  g.fillRect(786, 36, 130, 159);
  g.save();
  g.translate(852, 111);
  g.rotate(Math.PI);
  g.textAlign = 'center';
  g.fillStyle = '#fff0be';
  g.font = 'bold 112px serif';
  g.fillText('7', 0, 28);
  g.font = 'bold 23px Overpass, sans-serif';
  g.fillText('POST', 0, 60);
  g.restore();
  g.strokeStyle = '#632d51aa';
  g.lineWidth = 6;
  g.beginPath(); g.arc(703, 143, 78, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 3; i++) {
    const y = 102 + i * 29;
    g.beginPath(); g.moveTo(775, y); g.bezierCurveTo(838, y + 28, 875, y - 20, 942, y); g.stroke();
  }
  g.fillStyle = '#632d51bf';
  g.font = 'bold 48px monospace'; g.fillText('8:46', 645, 158);
  drawPony(g);
  g.fillStyle = '#343952';
  print(g, 'NELL', 676, 517, 67);
  print(g, 'ROOM 7', 669, 578, 45);
}

function drawPony(g: Ink) {
  // Four legs. Her father's version, if it comes back, has five.
  g.fillStyle = '#b56b3c';
  g.strokeStyle = '#502c39';
  g.lineWidth = 11;
  const pony = new Path2D('M235 366 Q274 252 428 302 L489 157 L497 101 L536 139 L585 112 L570 171 L658 262 Q660 311 607 302 L533 274 L514 377 L572 471 L528 476 L454 389 L336 403 L284 507 L241 508 L275 401 Q224 409 235 366Z');
  g.fill(pony); g.stroke(pony);
  g.stroke(new Path2D('M264 327 Q166 244 110 388 Q160 344 185 360 Q207 367 237 343 M305 416 L354 491 H325 M492 379 L486 502 H517 M489 157 L412 201 L447 211 L377 258 L432 252'));
  g.fillStyle = '#352733'; g.beginPath(); g.arc(552, 198, 10, 0, Math.PI * 2); g.fill();
}

function letter(g: Ink) {
  stock(g);
  g.strokeStyle = '#527c983f'; g.lineWidth = 4;
  for (let y = 68; y < 640; y += 55) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(960, y); g.stroke();
  }
  g.fillStyle = '#a630334d'; g.fillRect(53, 0, 4, 640);
  g.fillStyle = '#43445b';
  print(g, 'DEAR PERSON SITTING', 78, 60, 47);
  print(g, 'NEXT TO MY DAD,', 83, 114, 46);
  const lines = ['Would you ask him what I do', 'about the horse? I know', 'where it goes but I lost it.',
    'We only have one set.', 'He has the white ones', 'with him.', 'Yours truly,'];
  for (const [i, line] of lines.entries()) print(g, line, 85, 169 + 55 * i, 30);
  print(g, 'NELL, ROOM 7', 102, 562, 49);
  g.translate(573, 210);
  g.rotate(-0.058);
  g.fillStyle = '#cfad74'; g.fillRect(-9, -9, 378, 378);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = (x + y) % 2 ? '#633d44' : '#fff4cc';
    g.fillRect(x * 45, y * 45, 46, 46);
  }
  g.strokeStyle = '#8733a0'; g.lineWidth = 12;
  g.stroke(new Path2D('M66 66 V158 H112 M202 248 H294 V293'));
  g.beginPath(); g.arc(112, 158, 17, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#442a2066'; g.fillRect(177, 0, 6, 360); g.fillRect(0, 177, 360, 6);
}

function rubbing(g: Ink, names: boolean) {
  stock(g);
  // The pencil skips over the creases where the paper was folded.
  g.lineWidth = 6;
  for (let i = 0; i < 330; i++) {
    g.strokeStyle = 'rgba(50,42,62,' + (0.055 + 0.035 * Math.cos(i * 8)) + ')';
    const x = 38 + i * 2.5, y = 49 + 16 * Math.sin(i * 2.7);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 56, 580 + 23 * Math.cos(i * 0.8)); g.stroke();
  }
  g.fillStyle = '#fff7dc80'; g.fillRect(0, 324, 960, 7);
  g.strokeStyle = '#433642'; g.lineWidth = 11;
  g.stroke(new Path2D('M375 546 V94 H586 V546 M405 139 H556 V253 H405 Z M479 94 V546 M376 513 H586'));
  g.fillStyle = '#c18731'; g.fillRect(413, 308, 133, 87);
  g.strokeRect(413, 308, 133, 87);
  g.stroke(new Path2D('M450 352 H511 M479 335 V370'));
  g.strokeStyle = '#512e68';
  g.stroke(new Path2D('M123 344 Q200 336 339 351 L295 317 M339 351 L289 381'));
  g.strokeStyle = '#24597a';
  g.stroke(new Path2D('M839 362 Q738 338 618 352 L673 309 M618 352 L671 383'));
  g.fillStyle = '#3d3341'; g.font = 'bold 45px monospace';
  g.fillText('LAST CAR', 113, 540); g.fillText('PLATFORM', 630, 540);
  if (!names) return;
  g.fillStyle = '#512e68'; g.font = 'italic bold 107px serif';
  g.fillText('ME', 134, 259);
  g.fillStyle = '#24597a'; print(g, 'ME TOO', 619, 260, 68);
}

export function inspectMail(item: 'nell-envelope' | 'pencil-rubbing' | 'found-tag') {
  if (item === 'found-tag') return foundTag();
  const group = new THREE.Group(), front = item === 'nell-envelope';
  const page = (name: string, draw: (g: Ink) => void) =>
    printedFace(name, new THREE.PlaneGeometry(3.84, 2.56), 960, 640, draw);
  const first = front ? page('room-seven', envelope) : page('catch-outline', g => rubbing(g, false));
  const second = front ? page('nell-note', letter) : page('me-too', g => rubbing(g, true));
  group.add(first, second);
  second.visible = false;
  const view = closeup(group, true, (_, lift) => {
    group.position.y = -1.1 * (1 - lift);
    group.rotation.set((1 - lift) * 0.35, 0, first.visible ? -0.052 : 0.028);
  });
  return { view, page(line: number) { first.visible = line === 1; second.visible = !first.visible; } };
}

/** Thirty rows of thirty signatures. Each little scribble has a different slant,
 * number of uprights, pen and flourish. The tag turns over on the player's tap. */
function foundTag() {
  const tag = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-1.92, -0.79);
  shape.lineTo(-1.51, -1.16); shape.lineTo(1.92, -1.16);
  shape.lineTo(1.92, 1.16); shape.lineTo(-1.51, 1.16); shape.lineTo(-1.92, 0.79);
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(-1.53, 0, 0.093, 0, 2 * Math.PI, true);
  shape.holes.push(hole);
  function face(back: boolean) {
    const page = new THREE.ShapeGeometry(shape);
    const pos = page.getAttribute('position'), uv = page.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 1.92) / 3.84, 0.5 + pos.getY(i) / 2.32);
    const sheet = printedFace(back ? 'nine-hundred' : 'found-tag', page, 1152, 696, g => {
      g.fillStyle = '#e7bc81'; g.fillRect(0, 0, 1152, 696);
      g.strokeStyle = '#7d4934'; g.lineWidth = 10;
      g.beginPath(); g.arc(117, 348, 54, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#fae5bc'; g.fillRect(204, 26, 920, 644);
      if (back) {
        g.lineCap = 'round';
        for (let n = 0; n < 900; n++) {
          g.save();
          g.translate(210 + n % 30 * 30, 46 + Math.floor(n / 30) * 21);
          g.rotate(Math.sin(n * 8.3) * 0.19);
          g.strokeStyle = ['#392448', '#485476', '#3b3029', '#73404c', '#24374d'][n % 5]!;
          g.lineWidth = 1.5 + 0.59 * Math.sin(n * 7);
          g.beginPath(); g.moveTo(0, 0);
          const loops = 2 + (n * 7 + Math.floor(n / 3)) % 5;
          for (let i = 0; i < loops; i++) {
            const x = i * 22 / loops, h = i === 0 ? 15 : 8 + 5 * Math.cos(n + i * 6.9);
            g.bezierCurveTo(x + 14, -h * 1.7, x - 5, -h, x + 22 / loops, 0);
          }
          g.lineTo(26, -6 + 6 * Math.cos(n)); g.stroke();
          g.restore();
        }
        return;
      }
      g.fillStyle = '#452629'; g.font = 'bold 46px monospace'; g.fillText('NIGHT MAIL    /    8:46', 266, 112);
      g.fillRect(251, 144, 814, 7);
      g.font = 'bold 48px monospace'; g.fillText('RETURN ADDRESS', 264, 526);
      g.fillStyle = '#985545'; g.fillRect(259, 608, 817, 5);
      g.strokeStyle = '#912836'; g.lineWidth = 16; g.lineCap = 'round';
      g.stroke(new Path2D('M253 598 Q652 533 1062 555 L278 564 L1049 608'));
      g.translate(664, 372); g.rotate(-0.065); g.textAlign = 'center';
      g.fillStyle = '#49326a'; g.font = 'bold italic 192px serif'; g.fillText('FOUND', 0, 0);
      g.strokeStyle = '#49326a'; g.lineWidth = 7;
      g.stroke(new Path2D('M-305 32 Q-45 13 339 35'));
    });
    tag.add(sheet);
    return sheet;
  }
  const back = face(true), front = face(false);
  front.rotation.x = Math.PI;
  let turn = false, t = 0;
  const view = closeup(tag, true, (_, lift, dt, still) => {
    if (turn) t = still ? 1 : Math.min(1, t + dt / 0.48);
    tag.rotation.set((1 - lift) * 0.4 + Math.PI * THREE.MathUtils.smoothstep(t, 0, 1), 0, -0.045, 'ZXY');
    back.visible = t < 0.5;
    front.visible = !back.visible;
    tag.position.y = -1.24 * (1 - lift);
  });
  return { view, page(line: number) { turn = line > 1; } };
}

function namePlate(g: Ink, name: string) {
  g.fillStyle = '#6e1724';
  g.fillRect(0, 0, 960, 640);
  const brass = g.createLinearGradient(0, 0, 955, 320);
  for (const [i, shade] of ['#ac5c1e', '#f4bd5a', '#ffedac', '#d99337', '#fadd7f', '#9e4914'].entries()) {
    brass.addColorStop(i / 5, shade);
  }
  g.fillStyle = brass;
  g.beginPath(); g.roundRect(24, 26, 912, 588, 52); g.fill();
  g.strokeStyle = '#70421e'; g.lineWidth = 8; g.stroke();
  g.beginPath(); g.roundRect(47, 48, 866, 544, 36); g.stroke();
  g.lineWidth = 4;
  for (const x of [93, 867]) for (const y of [94, 546]) {
    g.save();
    g.translate(x, y); g.rotate(Math.cos(2 * x + y));
    g.fillStyle = '#ffd881';
    g.beginPath(); g.arc(0, 0, 20, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#562c18'; g.fillRect(-16, -4, 32, 8);
    g.restore();
  }
  g.textAlign = 'center';
  for (const [offset, fill] of [[4, '#fff1af'], [0, '#462427']] as const) {
    g.fillStyle = fill;
    g.font = 'bold 48px Overpass, sans-serif';
    g.fillText('E C K I N G T O N', 480, 149 + offset);
    g.fillText('N I G H T   M A I L', 480, 536 + offset);
    g.font = 'bold 95px serif';
    g.fillText('Isaac Green', 480, 283 + offset);
    g.fillText(name, 480, 424 + offset, 755);
    g.fillRect(298, 332 + offset, 364, 5);
  }
}

function rollBook(g: Ink, name: string) {
  stock(g);
  g.fillStyle = '#20594e'; g.fillRect(0, 0, 45, 640);
  g.fillStyle = '#ad413e'; g.fillRect(134, 0, 5, 640);
  g.fillStyle = '#47858d77';
  for (let y = 135; y < 640; y += 112) g.fillRect(45, y, 915, 4);
  g.fillStyle = '#4d3158'; print(g, 'ROOM 7', 202, 108, 80);
  g.save();
  g.translate(725, -6); g.scale(0.28, 0.28);
  drawPony(g);
  g.restore();
  g.fillStyle = '#16305b';
  g.font = 'bold italic 88px serif';
  g.fillText('Nell', 184, 233); g.fillText('Isaac Green', 184, 345);
  g.fillText(name, 184, 457, 597);
  g.strokeStyle = '#b9333b'; g.lineWidth = 13;
  for (const y of [209, 319, 433]) {
    g.beginPath(); g.moveTo(819, y); g.lineTo(843, y + 21); g.lineTo(903, y - 43); g.stroke();
  }
  g.fillStyle = '#a22737'; print(g, 'ALL HERE', 250, 557, 62);
}

function graphite(g: Ink, name: string) {
  stock(g);
  g.fillStyle = '#79312b'; g.textAlign = 'center';
  g.font = 'bold 51px monospace'; g.fillText('ECKINGTON  /  PAY  № 4', 480, 91);
  g.fillRect(48, 120, 864, 5);
  g.lineWidth = 11;
  for (let i = 0; i < 400; i++) {
    g.strokeStyle = 'rgba(50,42,62,' + (0.16 + 0.076 * Math.cos(i * 7.1)) + ')';
    const y = 181 + i, x = 99 + 24 * Math.sin(i * 2.7);
    g.beginPath(); g.moveTo(x, y); g.lineTo(854 + 26 * Math.cos(i * 0.43), y - 22 + 13 * Math.sin(i)); g.stroke();
  }
  g.fillStyle = '#fff1ce'; g.font = 'italic bold 108px serif';
  g.fillText('Isaac Green', 480, 302, 726);
  g.font = 'bold 45px monospace'; g.fillText('SIGNED OUT BY', 480, 389);
  g.font = 'italic bold 100px serif'; g.fillText(name, 480, 509, 718);
}

/** A soft pencil picks out the two indentations. The register and the coach plate keep them. */
export function paySlip({ paySlip: name, copy }: PaySlip) {
  const group = new THREE.Group();
  const face = printedFace('pay-' + copy, new THREE.PlaneGeometry(3.84, 2.56), 960, 640,
    g => ({ book: rollBook, door: namePlate, pencil: graphite })[copy](g, name));
  group.add(face);
  if (copy !== 'pencil') return closeup(group, true, (_, lift) => {
    group.rotation.set(0.48 * (1 - lift), 0, copy === 'book' ? -0.047 : 0);
    group.position.y = (lift - 1) * 1.2;
  });

  const blank = printedFace('unmarked', new THREE.PlaneGeometry(3.84, 2.56), 960, 640, stock);
  blank.position.z = 0.008;
  const { round, finish } = swatch('nell-pencil');
  round('#d98816', 0.069, 0.069, 1.11, 0, 0.75, 0);
  round('#fce6b7', 0.069, 0.019, 0.16, 0, 0.115, 0);
  round('#433740', 0.019, 0.009, 0.035, 0, 0.017, 0);
  round('#3c5f77', 0.074, 0.074, 0.085, 0, 1.29, 0);
  round('#e16c67', 0.069, 0.069, 0.09, 0, 1.37, 0);
  const pencil = finish();
  group.add(blank, pencil);
  return closeup(group, true, (seconds, lift) => {
    group.rotation.z = -0.04;
    group.position.y = (lift - 1) * 0.74;
    const t = THREE.MathUtils.smoothstep(seconds, 0.11, 0.94);
    const y = 0.76 - t * 2.04;
    blank.scale.y = (1 - t) * 0.796875;
    blank.position.y = (y - 1.28) / 2;
    blank.visible = t < 1;
    const sweep = Math.sin(t * Math.PI * 8);
    pencil.rotation.z = -Math.PI / 2 + 0.22 * sweep;
    pencil.position.set(0.86 * sweep - 0.49, y + 0.1 * t, 0.09);
  });
}
