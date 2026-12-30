import * as THREE from 'three';
import { SHIFT_CREW } from '../rules/time-cards';
import type { SleeveArt } from '../story/mornings';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import type { Actor } from './actor';
import { closeUp, e, frame, reachWith, turn, type Performance, type Performer } from './performance';

type Ink = CanvasRenderingContext2D;
const ink = '#173c42', red = '#b63821', cream = '#ffedc6', gold = '#f6a332';
function text(g: Ink, words: string, x: number, y: number, size: number, color = ink) {
  g.font = 'bold ' + size + 'px sans-serif';
  g.fillStyle = color; g.textAlign = 'center'; g.fillText(words, x, y);
}

function circle(g: Ink, x: number, y: number, r: number, color: string) {
  g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}

/** The label survives long enough for the rider to recognize the paw print. */
export function burningRecord(set: THREE.Object3D): Performance | undefined {
  const furnace = set.getObjectByName('furnace-3')?.parent;
  if (!furnace) return;
  const record = printedFace('dog-record', new THREE.PlaneGeometry(1.91, 1.91, 18, 18), 320, 320, g => {
    circle(g, 160, 160, 159, '#fa642c');
    circle(g, 160, 160, 154, '#1c1525');
    g.strokeStyle = '#6a5263'; g.lineWidth = 3;
    for (let r = 87; r < 151; r += 13) {
      g.beginPath(); g.arc(160, 160, r, 0, 2 * Math.PI); g.stroke();
    }
    circle(g, 160, 160, 76, gold);
    circle(g, 160, 181, 32, ink);
    for (const x of [-46, -17, 17, 46]) circle(g, 160 + x, Math.abs(x) > 30 ? 147 : 125, 14, ink);
    circle(g, 160, 160, 6, cream);
  });
  record.material.alphaTest = 0.5;
  record.material.side = THREE.DoubleSide;
  record.scale.setScalar(0.84);
  furnace.add(record);
  const points = record.geometry.getAttribute('position');
  let t = 0;
  return {
    featured: furnace, framing: frame(8.1, 7.42),
    tick(dt, still) {
      if (t >= 1.67) return;
      t = still ? 2 : t + dt;
      const soften = THREE.MathUtils.smoothstep(t, 0.21, 1.67);
      record.position.set(0, 1.35 - 0.12 * soften, 1.47 - 0.39 * soften);
      record.rotation.set(-0.71 + 0.39 * soften, 0.38, 0.48 - 0.59 * soften);
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i), y = points.getY(i);
        points.setZ(i, soften * (0.57 * x * x - 0.28 * y * y));
      }
      points.needsUpdate = true;
    },
    dispose() { record.removeFromParent(); release(record); },
  };
}

/** The back of the file cabinet faces the time clock at Furnace No. 3. */
export function shiftRack() {
  const rack = printedFace('shift-rack', new THREE.PlaneGeometry(5.78, 3.48), 600, 360, g => {
    g.fillStyle = '#452d28'; g.fillRect(0, 0, 600, 360);
    g.fillStyle = '#ac7942'; g.fillRect(8, 8, 584, 344);
    g.fillStyle = '#2c2925'; g.fillRect(13, 13, 574, 334);
    text(g, 'NIGHT SHIFT', 300, 65, 51, '#ecb36a');
    ['Vera', ...SHIFT_CREW].forEach((name, i) => {
      const x = 24 + (i % 8) * 70, y = 84 + Math.floor(i / 8) * 86;
      g.fillStyle = '#1c1719'; g.fillRect(x, y + 10, 63, 70);
      g.fillStyle = i ? '#d4a568' : '#e8be88'; g.fillRect(x + 5, y, 53, 65);
      g.fillStyle = i ? '#65412f' : red; g.fillRect(x + 5, y, 53, 12);
      text(g, name, x + 31, y + 31, 13);
      g.fillStyle = '#664134'; g.fillRect(x, y + 45, 63, 28);
      g.fillStyle = '#b37948'; g.fillRect(x, y + 45, 63, 5);
    });
  });
  rack.rotation.y = Math.PI;
  rack.position.set(0, 1.85, -0.74);
  return rack;
}

export function timeCard() {
  const sheet = new THREE.Group();
  sheet.add(printedFace('noon-time-card', new THREE.PlaneGeometry(2.44, 3.04), 610, 760, g => {
    g.fillStyle = '#f4d793'; g.fillRect(0, 0, 610, 760);
    g.fillStyle = ink; g.fillRect(0, 0, 610, 103);
    text(g, 'MEMORY WORKS', 305, 73, 54, cream);
    text(g, 'VERA NOON', 305, 195, 75);
    g.strokeStyle = ink; g.lineWidth = 4;
    g.strokeRect(38, 244, 534, 240);
    for (const y of [324, 404]) g.strokeRect(38, y, 534, 1);
    g.strokeRect(287, 244, 1, 240);
    text(g, 'MON', 160, 302, 49); text(g, 'NO. 3', 430, 302, 49);
    text(g, 'IN', 160, 382, 49); text(g, '06:00', 430, 382, 49);
    text(g, 'OUT', 160, 462, 49); text(g, '10:00', 430, 462, 49);
    for (let i = 0; i < 10; i++) circle(g, 62 + 54 * i, 707, 14, '#59372c');
    g.translate(310, 586); g.rotate(-0.11);
    g.strokeStyle = red; g.lineWidth = 10; g.strokeRect(-245, -57, 490, 114);
    text(g, '4 HRS   BURNED', 0, 21, 55, red);
  }));
  return closeup(sheet, true, (_, lift) => {
    sheet.position.y = lift - 1;
    sheet.rotation.set(0.35 * (1 - lift), 0, -0.043);
  });
}

function picture(g: Ink, art: SleeveArt) {
  const pen = (path: string, fill?: string) => {
    const p = new Path2D(path);
    if (fill) { g.fillStyle = fill; g.fill(p); }
    g.stroke(p);
  };
  g.lineJoin = g.lineCap = 'round'; g.lineWidth = 14; g.strokeStyle = ink;
  if (art === 'breakfast') {
    pen('M252 536 L252 394 C120 225 655 188 549 394 L549 536 Z', '#d87729');
    pen('M286 502 L286 385 C169 242 606 233 515 380 L515 502 Z', '#ffd384');
    pen('M344 384 L447 357 L462 417 L360 441 Z', '#ffec73');
    pen('M299 202 q-28 -34 3 -67 M398 189 q-27 -34 7 -68 M495 200 q-29 -33 1 -59');
  } else if (art === 'whistle') {
    pen('M254 323 L242 149 L370 236 L514 169 L492 308 L529 355 L598 370 L572 472 L416 502 L351 551 L240 502 Z', '#94aaba');
    pen('M267 309 L341 252 L404 338 L321 411 Z', '#668194');
    pen('M300 471 L367 541 L329 574 L250 502 Z', red);
    pen('M543 366 L603 371 L589 410 L542 409 Z', ink);
    circle(g, 446, 329, 33, ink); circle(g, 446, 329, 17, gold);
    circle(g, 307, 519, 18, gold);
  } else if (art === 'waltz') {
    for (const x of [300, 500]) {
      g.save(); g.translate(x, 368); g.rotate(x === 300 ? -0.32 : 0.32);
      pen('M-74 -125 C-92 -238 85 -252 74 -125 L55 23 C91 245 -98 239 -66 23 Z', red);
      pen('M-40 -127 C-42 -190 45 -190 41 -128 L33 54 Q-4 79 -34 53 Z', '#f8d3a2');
      pen('M-58 12 L54 0 L53 34 L-59 46 Z', red);
      circle(g, 37, 19, 15, gold);
      g.restore();
    }
  } else if (art.startsWith('spent-')) {
    if (art === 'spent-cup') {
      g.strokeStyle = '#85412180'; g.lineWidth = 17;
      pen('M263 335 A159 147 0 1 0 345 222');
      for (const [x, y, r] of [[219, 272, 20], [263, 211, 7], [559, 516, 6], [579, 485, 15]] as const) circle(g, x, y, r, '#8943308a');
    } else if (art === 'spent-map') {
      for (const x of [268, 533]) {
        g.strokeStyle = '#79431e66'; pen('M' + x + ' 25 v600');
        g.strokeStyle = '#fffada'; pen('M' + (x + 10) + ' 25 v600');
      }
      g.strokeStyle = '#39505b77'; g.lineWidth = 8; g.setLineDash([14, 18]);
      pen('M111 242 H275 V146 H554 V525 H693'); g.setLineDash([]);
    } else {
      g.save(); g.translate(572, 286); g.rotate(-0.17); g.scale(-1, 1);
      text(g, 'FINAL', 0, -68, 63, '#26333b80');
      text(g, '4 – 3', 0, 13, 76, '#26333b77');
      g.strokeStyle = '#26333b44'; g.lineWidth = 9;
      for (let i = 0; i < 7; i++) pen('M-84 ' + (61 + i * 33) + ' h161');
      g.restore();
    }
    g.lineWidth = 14;
    g.translate(400, 378); g.rotate(-0.18); g.strokeStyle = red;
    g.strokeRect(-187, -66, 374, 132);
    text(g, 'USED', 0, 36, 101, red);
  } else if (art === 'map') {
    pen('M178 247 L336 189 L468 238 L612 179 L628 474 L464 526 L336 470 L188 537 Z', cream);
    pen('M335 196 L336 470 M468 240 L464 526');
    g.strokeStyle = red; g.setLineDash([17, 20]);
    pen('M223 421 L269 403 L269 322 L373 294 L438 370 L561 327');
    circle(g, 223, 421, 23, red); circle(g, 560, 327, 23, red);
  } else if (art === 'seat') {
    pen('M254 423 L231 521 M549 422 L578 518');
    pen('M174 430 L201 364 L591 364 L627 430 Z M202 361 L203 217 L588 217 L590 361 Z', '#6fb593');
    pen('M210 285 H583');
    pen('M300 358 L462 364 L489 478 L291 476 Z', cream);
    pen('M326 393 L443 394 M318 430 L457 433');
  } else {
    pen('M251 222 L547 222 L512 530 L289 530 Z', cream);
    pen('M230 226 L240 166 L566 166 L579 226 Z', '#89b2ab');
    pen('M333 375 Q389 434 458 371');
    for (const x of [348, 441]) circle(g, x, 300, 16, ink);
    pen('M272 432 L520 430 L527 478 L279 478 Z M520 448 L600 478 L606 520 L516 477 Z', red);
  }
}

function cover(g: Ink, art: SleeveArt) {
  const song = art === 'breakfast', used = art.startsWith('spent-'), blue = art === 'whistle' || art === 'waltz';
  g.fillStyle = blue ? '#226699' : song ? red : '#dbaf72'; g.fillRect(0, 0, 800, 800);
  g.fillStyle = cream; g.fillRect(22, 22, 756, 756);
  circle(g, 400, 355, 274, blue ? '#96dcf4' : song ? gold : '#f3d7a5');
  g.save(); picture(g, art); g.restore();
  g.fillStyle = ink; g.fillRect(22, 629, 756, 149);
  const [title, line] = art === 'whistle' ? ['COME HOME', 'CLANCY']
    : art === 'waltz' ? ['FIRST DANCE', 'VERA   &   IMOGEN']
    : song ? ['PLOVER STREET', 'A   /   BREAKFAST']
    : used ? ['WASHINGTON', 'A   /   FIRST MORNING'] : ['SATURDAY', 'B   /   EM'];
  text(g, title, 400, 699, 64, cream);
  text(g, line, 400, 752, 40, '#ffca69');
}

export function lastCrumb(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: Actor, tap: boolean) {
  const vera = cast.get('extra-vera')?.actor;
  if (!vera) return;
  const x = 18.52, z = 12.93;
  const span = 0.63 * hero.look.scale;
  const you = hero.takeMark(x - span, z + span, 1.92, {});
  const work = vera.takeMark(x + 0.66, z - 0.66, -0.35, {});
  const front = new THREE.Vector3(1, -1, 1);
  const show = reachWith(vera, 'l', front), take = reachWith(hero, 'r', front);
  const sleeve = printedFace('veras-breakfast', new THREE.PlaneGeometry(0.91, 0.91), 320, 320, g => {
    g.scale(0.4, 0.4); cover(g, 'breakfast');
  });
  const crumb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.105), new THREE.MeshBasicMaterial({ color: '#e89431' }));
  crumb.name = 'toast-crumb';
  const hand = hero.grip('main')!, grip = vera.grip('off')!;
  const watch = turn(hero, 'head', e(-0.03, 0.19), e(0.38, 0.29));
  const lower = turn(vera, 'head', e(-0.14, -0.04), e(0.07, 0.02));
  const point = new THREE.Vector3();
  set.add(sleeve, crumb);
  at.set(x, 1.1, z);
  let t = 0;
  return closeUp(cast, [hero, vera], {
    framing: frame(4.44, 3.69), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const tilt = tap ? THREE.MathUtils.smoothstep(t, 0.02, 0.49) : 0;
      const lift = tap ? THREE.MathUtils.smoothstep(t, 0.64, 1.04) : 0;
      const fall = tap ? THREE.MathUtils.clamp((t - 0.44) / 0.31, 0, 1) : 0;
      show(point.set(x + 0.44 + lift * 0.11, 1.19 + 0.16 * tilt, z + 0.12 - lift * 0.23));
      take(point.set(x + 0.04, hero.look.scale * (0.79 + 0.13 * lift), z + 0.56));
      grip.getWorldPosition(sleeve.position);
      sleeve.rotation.set(-0.42, 0.79, -0.12 + tilt * 0.77 - lift * 0.48, 'YXZ');
      sleeve.translateX(-0.26);
      crumb.visible = tilt === 1;
      sleeve.localToWorld(crumb.position.set(-0.38, 0, 0.05));
      hand.getWorldPosition(point);
      point.y += 0.14;
      crumb.position.lerp(point, fall * fall);
      watch(fall); lower(tilt);
    },
    dispose() { you(); work(); sleeve.removeFromParent(); crumb.removeFromParent(); release(sleeve); release(crumb); },
  });
}

export function recordSleeve(art: SleeveArt) {
  const group = new THREE.Group();
  const blue = art === 'whistle' || art === 'waltz';
  const jacket = printedFace(blue ? 'works-' + art : 'works-sleeve', new THREE.PlaneGeometry(2.7, 2.7), 800, 800, g => cover(g, art));
  group.add(jacket);
  const disc = blue || art === 'breakfast' ? printedFace('works-record', new THREE.CircleGeometry(1.3, 80), 800, 800, g => {
    g.fillStyle = blue ? '#084d97' : '#171827'; g.fillRect(0, 0, 800, 800);
    g.lineWidth = 6; g.strokeStyle = blue ? '#2979be' : '#384357';
    for (let r = 178; r < 391; r += 19) {
      g.beginPath(); g.arc(400, 400, r, 0, 2 * Math.PI); g.stroke();
    }
    for (const angle of [-0.7, 1.6, 3.5]) {
      g.beginPath(); g.moveTo(400, 400); g.arc(400, 400, 391, angle, angle + 0.44);
      g.fillStyle = '#92affb44'; g.fill();
    }
    if (art === 'waltz') {
      g.strokeStyle = '#cbecff'; g.lineWidth = 5;
      g.stroke(new Path2D('M563 346 L596 389 L614 387 L697 501'));
    }
    circle(g, 400, 400, 157, gold); circle(g, 400, 400, 24, ink);
    text(g, 'A', 400, 367, 86);
  }) : undefined;
  if (disc) group.add(disc);
  return closeup(group, true, (_, lift) => {
    group.position.y = 0.94 * (lift - 1);
    group.rotation.set(0.45 * (1 - lift), 0, -0.035);
    if (disc) {
      jacket.position.x = -0.57 * lift;
      disc.position.set(0.62 * lift, 0.06, -0.05);
      disc.rotation.z = 1.26 * (1 - lift);
    }
  });
}

function bootMaps(inHand: boolean) {
  const size = inHand ? 0.5 : 1;
  const paper = printedFace(inHand ? 'boot-maps' : 'shift-insoles', new THREE.PlaneGeometry(2.91, 3.04), 862 * size, 900 * size, g => {
    g.scale(size, size);
    g.lineCap = g.lineJoin = 'round';
    const sole = new Path2D('M-103 183 C-102 41 -193 -80 -159 -253 C-134 -385 -12 -458 82 -393 C208 -301 134 -93 109 54 C91 179 172 406 13 414 C-125 427 -99 281 -103 183Z');
    for (const dir of [-1, 1]) {
      g.save();
      g.translate(431 + dir * 196, 455);
      g.rotate(dir * 0.12);
      g.scale(-dir, 1);
      const gradient = g.createLinearGradient(0, -413, 0, 410);
      ['#ae7043', '#ffedc2', '#f2c487', '#c99262'].forEach((color, i) => gradient.addColorStop(i / 3, color));
      g.fillStyle = gradient; g.fill(sole);
      g.strokeStyle = '#493436'; g.lineWidth = 9; g.stroke(sole);
      g.save(); g.scale(0.91, 0.96);
      g.lineWidth = 4; g.setLineDash([8, 11]); g.stroke(sole); g.restore();
      g.scale(-dir, 1);
      text(g, dir < 0 ? 'COAL' : 'HOME', 0, -267, 61);
      const mark = (d: string, color = ink) => {
        g.lineWidth = 12; g.strokeStyle = color; g.stroke(new Path2D(d));
      };
      if (dir < 0) {
        mark('M-90 -206 H-46 V-160 H0 V-114 H46 V-68 H90');
        mark('M-57 -43 L-60 157 M-82 127 L-60 157 L-35 126', red);
        mark('M-54 259 L-34 218 L4 210 L23 241 L48 250 L63 302 L-48 309 Z M-48 309 L-3 252 L4 210 M-3 252 L23 241');
      } else {
        mark('M-77 -129 L-1 -199 L78 -131 M-51 -146 L-48 -58 H52 L51 -147 M-14 -61 V-102 H16 V-61');
        mark('M-53 196 L-53 0 M-76 28 L-53 -2 L-24 30', red);
        mark('M-63 245 V318 H63 V245 M-39 290 H37');
        circle(g, 6, 278, 16, red);
        mark('M44 151 L12 249 M-6 212 L12 249 L44 226', red);
      }
      g.restore();
    }
  });
  paper.material.transparent = !inHand;
  paper.material.alphaTest = 0.35;
  return paper;
}

export function shiftWorkers(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, hero: Actor, boots: boolean) {
  const worker = cast.get(boots ? 'extra-shift-rosa' : 'extra-vera')?.actor;
  if (!worker) return;
  const x = boots ? 19.77 : 33.53, z = boots ? 13.68 : 4.64;
  const face = worker.takeMark(x + 0.66, z - 0.66, 0.08, { 'head.quaternion': e(-0.27, -0.49) });
  const wait = hero.takeMark(x - 0.66, z + 0.66, 2.04, { 'head.quaternion': e(-0.07, 0.29) });
  const maps = boots ? bootMaps(true) : undefined;
  if (maps) {
    maps.scale.setScalar(0.33);
    set.add(maps);
  }
  const offer = reachWith(worker, 'l', new THREE.Vector3(1, -1, 1));
  const point = new THREE.Vector3();
  const look = turn(worker, 'head', e(0.11, -0.35), e(-0.18, -0.48));
  let t = 0;
  at.set(x, 1.2, z);
  return closeUp(cast, [worker, hero], {
    framing: frame(4.8, 3.8), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const show = THREE.MathUtils.smoothstep(t, 0.1, 0.74);
      look(show);
      if (maps) {
        offer(point.set(x + 0.36, 0.84 + 0.21 * show, z + 0.05));
        worker.grip('off')!.getWorldPosition(maps.position);
        maps.rotation.set(-0.42, 0.76, 0.13 - 0.28 * show, 'YXZ');
        maps.translateX(-0.16);
      }
    },
    dispose() {
      if (maps) { maps.removeFromParent(); release(maps); }
      face(); wait();
    },
  });
}

export function insoles() {
  const card = new THREE.Group(), paper = bootMaps(false);
  paper.renderOrder = 6;
  card.add(paper);
  return closeup(card, true, (_, lift) => {
    card.position.y = lift - 1;
    card.rotation.set(0.42 * (1 - lift), 0, 0.025);
  });
}
