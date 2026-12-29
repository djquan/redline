import type { WindowSign } from '../story/window-sign';
import { drawSign } from './window-sign';
import * as THREE from 'three';
import type { Charcoal } from '../story/charcoal';
import { closeup, printedFace } from './closeup';

type Pen = CanvasRenderingContext2D;

/** A soft stroke with a broken edge. Both passes follow the same pencil line. */
function stroke(g: Pen, path: string, width = 10) {
  const p = new Path2D(path);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = width;
  g.stroke(p);
  g.globalAlpha *= 0.32;
  g.setLineDash([3, 7, 2, 4, 9, 5]);
  g.lineWidth = width * 1.45;
  g.stroke(p);
  g.restore();
}

function harbor(g: Pen, dad: boolean, roof: boolean) {
  // The same little boat has to leave enough wrist for a whole port.
  g.save();
  g.translate(261, 268);
  stroke(g, 'M-129 5 Q-53 15 143 -3 L92 54 L-82 56 Z M-17 7 L-24 -174 L89 -49 L-16 -42 M-39 -112 L-101 -34 L-42 -39 Z');
  stroke(g, 'M-24 -170 L-85 -161 L-73 -148 L-92 -132 L-25 -139');
  stroke(g, 'M-166 63 q26 -21 46 0 t45 0 t46 0 t40 0 t49 0 t48 0 t54 0 M-91 98 q17 -12 32 0 t31 0 M40 87 q17 -15 33 0 t26 0', 8);
  if (roof) stroke(g, 'M11 1 L10 -57 L61 -100 L117 -58 L116 -4 M-3 -48 L60 -103 L132 -50 M50 -2 L49 -36 L75 -35 L76 -1');
  g.restore();
  if (!dad) return;
  stroke(g, 'M468 265 l355 -5 M489 267 l2 92 M515 268 l-6 94 M782 264 l5 96 M745 265 l2 95 M471 347 q33 -17 56 0 t49 0 t45 0');
  stroke(g, 'M673 258 L692 61 L730 64 L763 259 M473 91 L787 53 L787 82 L474 97 L477 161 q-23 24 10 25 l8 -9 M681 159 l52 38 -51 38 M693 102 l22 -32 12 25', 8);
  stroke(g, 'M557 166 C519 152 537 105 572 120 C607 140 578 174 557 166 M562 167 l-4 51 -19 37 M559 218 l20 37 M557 183 l-35 15 M563 181 l24 13 27 -4', 9);
  stroke(g, 'M587 209 l70 -12 M599 203 l-1 -23 36 -9 8 28', 8);
}

function beast(g: Pen, pet: boolean) {
  stroke(g, 'M115 247 Q183 246 228 160 L228 104 L269 138 L298 72 L343 120 L384 68 L417 123 L479 64 L538 88 L508 150 L592 163 L538 207 L482 240 L591 267 L559 307 L428 295 L425 343 L449 355 L444 382 L385 379 L363 307 L308 303 L288 352 L310 371 L255 374 L248 294 Q160 308 115 247 Z');
  stroke(g, 'M508 147 L480 151 M448 132 l3 3 M510 220 l9 -32 20 18 M501 246 l17 -20 8 25 20 -15 13 21 M271 210 l-8 7 M305 191 l5 9 M318 237 l7 -2', 15);
  if (pet) {
    g.strokeStyle = '#a43226';
    stroke(g, 'M363 123 Q348 241 426 293 M388 125 Q377 218 449 290 M427 298 a25 25 0 1 0 4 -2', 15);
    return;
  }
  g.save();
  g.translate(616, 213);
  g.rotate(-0.29);
  g.font = 'bold 94px serif'; g.fillText('½', -35, 33);
  g.restore();
  g.font = 'bold 86px serif'; g.fillText('+ ¼', 683, 245);
}

function copybook(g: Pen, shot: Charcoal) {
  g.fillStyle = '#ffefc7'; g.fillRect(0, 0, 960, 480);
  g.fillStyle = '#95bac5';
  for (let y = 46; y < 480; y += 62) g.fillRect(0, y, 960, 3);
  g.fillStyle = '#cf7e66'; g.fillRect(85, 0, 4, 480);
  g.fillStyle = g.strokeStyle = '#263859';
  if (shot.sketch === 'beasts') beast(g, false);
  else if (shot.sketch === 'own-name') {
    g.font = 'italic bold 98px serif'; g.fillText(shot.name, 134, 168, 610);
    g.font = 'bold 77px sans-serif'; g.fillText(shot.name, 150, 350, 620);
    g.fillStyle = '#dfa016'; g.font = 'bold 112px sans-serif';
    g.fillText('★', 793, 173); g.fillText('★', 805, 354);
  } else {
    for (let i = 0; i < 3; i++) {
      g.save(); g.translate(251 + i * 258, 237); g.rotate(0.035 - i * 0.032);
      stroke(g, 'M-99 124 L-98 -93 Q-92 -146 -49 -140 L61 -141 Q104 -138 99 -86 L102 122 Z M-74 117 Q-65 73 0 69 Q58 70 71 118 M-55 -13 Q-62 65 2 66 Q58 63 52 -13 M-20 12 l1 4 M18 12 l1 4 M-12 37 q14 14 27 1');
      g.fillStyle = ['#bd4130', '#236c75', '#664a93'][i]!;
      g.fill(new Path2D(i === 0 ? 'M-90 -8 L-35 -116 L65 -20 L93 -1 Z' : i === 1 ? 'M-86 -6 L-87 -23 L-52 -25 L-48 -97 L46 -97 L51 -24 L87 -25 L92 -5 Z' : 'M-64 -8 Q-69 -128 51 -83 L74 -21 L84 -6 Z'));
      g.restore();
    }
  }
}

function stone(g: Pen) {
  const glow = g.createLinearGradient(0, 0, 0, 480);
  glow.addColorStop(0, '#a8532e'); glow.addColorStop(0.21, '#ffb563'); glow.addColorStop(1, '#b37e61');
  g.fillStyle = glow; g.fillRect(0, 0, 960, 480);
  g.fillStyle = '#683b33'; g.fillRect(0, 458, 960, 22);
}

export function drawingTogether(mark: WindowSign, complete: boolean) {
  let add: ReturnType<typeof drawSign>;
  const face = printedFace('begin-' + mark, new THREE.PlaneGeometry(3.84, 1.92), 960, 480, g => {
    stone(g);
    g.strokeStyle = '#321f24';
    add = drawSign(g, mark, 87, 24, 780, false);
    g.fillStyle = '#ffc37755';
    for (let i = 0; i < 3900; i++) g.fillRect(6 + i * 193 % 945, i * i * 17.23 % 480, 4, 2);
  });
  const group = new THREE.Group();
  group.add(face);
  let progress = 0;
  return closeup(group, !complete, (_, lift, dt, still) => {
    group.position.y = (lift - 1) * 1.8;
    if (!complete || progress === 1) return;
    progress = still ? 1 : Math.min(1, progress + dt / 0.86);
    if (add?.(progress)) face.material.map!.needsUpdate = true;
    if (progress === 1) face.name = 'finish-' + mark;
  });
}

function signature(g: Pen, shot: Charcoal) {
  if (shot.sketch === 'windows') g.translate(-180, 0);
  g.fillStyle = g.strokeStyle = '#2d1e26';
  g.save();
  g.translate(13, 37); g.scale(0.74, 0.82);
  if (shot.sketch === 'boats') harbor(g, false, true);
  else if (shot.sketch === 'beasts') { g.translate(-65, 0); beast(g, true); }
  else if (shot.sketch === 'own-name') { g.font = 'italic bold 100px serif'; g.fillText(shot.name, 43, 285, 500); }
  g.restore();
  g.save();
  g.globalAlpha = 0.55;
  stroke(g, 'M536 81 l70 -3 1 88 -62 2 M601 118 h-48 M676 94 l57 -9 5 78 -66 6 M726 119 l-50 3');
  stroke(g, 'M511 164 l106 -99 M653 177 l98 -109', 6);
  g.restore();
  stroke(g, 'M607 224 L473 233 L482 392 L614 383 M484 312 L575 307 M668 301 L672 377 Q676 294 718 290 Q754 287 755 366 Q760 276 807 281 Q853 278 853 373', 23);
}

export function hearthPrint(shot: Charcoal | null, mark?: WindowSign) {
  const paper = document.createElement('canvas');
  paper.width = 960; paper.height = shot && mark ? 900 : 480;
  const g = paper.getContext('2d')!;
  g.fillStyle = '#ffe7b7'; g.fillRect(0, 0, 960, paper.height);
  g.translate(960, 0); g.scale(-1, 1);
  g.globalAlpha = 0.73;
  if (shot) { g.save(); signature(g, shot); g.restore(); }
  if (mark) {
    g.strokeStyle = '#321f24';
    drawSign(g, mark, 97, shot ? 450 : 34, 760);
  }
  g.fillStyle = '#ffe7b7';
  for (let i = 0; i < 7000; i++) g.fillRect(i * 241 % 960, i * i * 9.37 % paper.height, 5, 2);
  return paper;
}

function wrist(g: Pen, shot: Charcoal) {
  g.fillStyle = shot.skin; g.fillRect(0, 0, 960, 480);
  g.fillStyle = g.strokeStyle = new THREE.Color(shot.skin).g < 0.16 ? '#ffe4bc' : '#2b181d';
  if (shot.sketch === 'boats') harbor(g, shot.charcoal !== 'arm', false);
  else if (shot.sketch === 'beasts') beast(g, false);
  else {
    g.font = 'italic bold 126px serif'; g.fillText(shot.name, 116, 277, 689);
    stroke(g, 'M128 322 Q417 290 741 319 Q803 339 663 347', 6);
  }
  g.fillStyle = shot.cloth; g.fillRect(860, 0, 100, 480);
  g.fillStyle = shot.accent; g.fillRect(877, 0, 18, 480); g.fillRect(906, 0, 6, 480);
  g.strokeStyle = '#150b154f';
  stroke(g, 'M54 58 Q101 193 50 410 M97 76 L103 120 M860 0 V480', 6);
  const shade = g.createLinearGradient(0, 0, 0, 480);
  shade.addColorStop(0, '#3216218c'); shade.addColorStop(0.28, '#ffcd8726'); shade.addColorStop(0.6, '#ffcc7800'); shade.addColorStop(1, '#140b1acd');
  g.fillStyle = shade; g.fillRect(0, 0, 960, 480);
}

function littleFinger(skin: string) {
  const finger = new THREE.Group();
  finger.name = 'niles-little-finger';
  const color = new THREE.Color(skin);
  const pad = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.38, 5, 12), new THREE.MeshStandardMaterial({ color }));
  pad.position.y = 0.69;
  const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: color.clone().lerp(new THREE.Color('#efaf80'), 0.45) }));
  nail.scale.set(0.12, 0.135, 0.031);
  nail.position.set(0, 0.063, 0.146);
  const joint = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), pad.material);
  joint.scale.set(0.188, 0.19, 0.175); joint.position.y = 0.48;
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.93, 5, 6, 14), pad.material);
  palm.position.set(-0.68, 4.32, -0.12);
  finger.add(pad, nail, joint, palm);
  finger.rotation.z = 0.73;
  return finger;
}

export function charcoalDrawing(shot: Charcoal) {
  const arm = shot.charcoal === 'arm' || shot.charcoal === 'quay' || (shot.charcoal === 'school' && shot.sketch === 'boats');
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(3.84, 1.92, 1, 12);
  if (arm) {
    const points = geometry.getAttribute('position');
    for (let i = 0; i < points.count; i++) {
      const y = points.getY(i);
      points.setZ(i, -0.58 * y * y);
    }
  }
  const face = printedFace('charcoal-' + shot.charcoal + '-' + shot.sketch, geometry, 960, 480, g => {
    if (arm) wrist(g, shot);
    else if (shot.charcoal === 'hearth') { stone(g); signature(g, shot); }
    else copybook(g, shot);
    g.fillStyle = '#48251a1f';
    for (let i = 0; i < 3900; i++) g.fillRect(6 + i * 193 % 945, i * i * 17.23 % 480, 4, 2);
  });
  group.add(face);
  if (arm) {
    // Continue the sleeve and hand out of frame, keeping the drawing centred on all phones.
    for (const side of [-1, 1]) {
      const end = geometry.clone();
      const uv = end.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, side < 0 ? 0 : 1);
      const fabric = new THREE.Mesh(end, face.material);
      fabric.position.x = side * 21.12; fabric.scale.x = 10;
      group.add(fabric);
    }
  }
  const finger = shot.finger ? littleFinger(shot.finger) : null;
  if (finger) group.add(finger);
  return closeup(group, true, (seconds, lift) => {
    if (finger) {
      const reach = (1 - Math.min(1, seconds / 0.84)) ** 2;
      finger.position.set(-0.77 - 1.1 * reach, -0.1 + 1.8 * reach, 0.166 + 0.3 * reach);
    }
    group.position.y = -1.3 * (1 - lift);
    group.rotation.set((1 - lift) * 0.6, 0, arm ? 0.17 : -0.063);
  });
}

/** The red offcut joins the two inside stiles. Unlike the charcoal rubbings
 * on the back, Em writes the guests' names straight onto the page. */
export function supperChairs(pair: readonly [string, string]) {
  const paper = document.createElement('canvas');
  paper.width = 960; paper.height = 598;
  paper.dataset.chairs = pair.join(' and ');
  paper.setAttribute('aria-hidden', 'true');
  const g = paper.getContext('2d')!;
  const sheet = g.createLinearGradient(0, 0, 960, 510);
  sheet.addColorStop(0, '#ffd896'); sheet.addColorStop(0.47, '#fff1ce'); sheet.addColorStop(1, '#fbd69c');
  g.fillStyle = sheet; g.fillRect(0, 0, 960, 598);
  g.strokeStyle = '#99594447';
  for (let y = 106; y < 598; y += 58) stroke(g, 'M0 ' + y + ' h960', 2);
  g.fillStyle = g.strokeStyle = '#382632';
  g.textAlign = 'center'; g.font = 'bold 49px serif';
  g.fillText('ANYBODY WHO CAN GET HERE', 480, 79, 880);
  function chair(x: number, name: string, tilt: number, tall: boolean) {
    g.save();
    g.translate(x, 285); g.rotate(tilt);
    const back = tall ? -131 : -110;
    g.fillStyle = '#bb695025';
    g.fill(new Path2D('M-105 22 L94 20 L125 78 L-121 84 Z'));
    stroke(g, 'M-108 145 L-100 ' + back + ' Q-32 ' + (back - 13) + ' 98 ' + back + ' L105 146', 13);
    stroke(g, 'M-99 -75 Q16 -85 97 -73 M-59 -77 L-53 14 M4 -78 L-1 14 M53 -73 L59 19', 8);
    stroke(g, 'M-102 20 L97 16 L127 75 L-128 83 Z M-128 84 L-134 177 M125 79 L134 175', 14);
    stroke(g, 'M-133 137 L-106 110 M130 134 L106 111 M-119 99 L124 93', 6);
    g.fillStyle = '#382632';
    g.font = 'italic bold 62px serif';
    g.fillText(name, 0, 254, 342);
    g.restore();
  }
  chair(292, pair[0], -0.042, true);
  chair(673, pair[1], 0.037, false);
  g.fillStyle = '#361324';
  for (const [x, y] of [[366, 206], [420, 234], [365, 259], [597, 212], [541, 238], [592, 268]] as const) {
    g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill();
  }
  const thread = new Path2D('M366 206 L420 234 M365 259 Q459 245 597 212 M592 268 Q461 246 366 206 M597 212 L541 238 L592 268 M450 297 Q481 271 482 236 C403 183 479 161 482 236 C515 164 560 211 482 236 Q497 284 526 292');
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#7d1321'; g.lineWidth = 14; g.stroke(thread);
  g.translate(0, -2);
  g.strokeStyle = '#e9233e'; g.lineWidth = 10; g.stroke(thread);
  g.strokeStyle = '#ffada1'; g.setLineDash([6, 8]); g.lineWidth = 3; g.stroke(thread);
  return paper;
}
