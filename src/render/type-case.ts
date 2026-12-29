import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { bellSignature } from './permission';
import { swatch } from './wardrobe';

const brass = '#e29942', edge = '#ffe492', iron = '#242235';

export function typeCase(lifting: boolean) {
  const rack = swatch('class-rack');
  rack.panel('#301929', 3.76, 1.94, 0.25, 0, 0, -0.2);
  for (const x of [-1.81, 0, 1.81]) rack.panel('#89422c', 0.12, 1.9, 0.39, x, 0, 0);
  for (const y of [-0.95, 0.95]) {
    rack.panel('#6d332a', 3.76, 0.15, 0.44, 0, y, 0);
    for (const x of [-1.78, 1.78]) rack.round(brass, 0.04, 0.055, 0.03, x, y, 0.23).rotation.x = Math.PI / 2;
  }
  for (const x of [-0.9, 0.9]) {
    for (let i = 0; i < 15; i++) {
      if (!lifting && x < 0 && i === 13) continue;
      const y = 0.784 - i * 0.112, z = (i * 7 % 5) * 0.012;
      rack.panel(i % 3 ? '#ab5926' : '#c47131', 1.63, 0.094, 0.26, x, y, z);
      rack.panel(brass, 1.63, 0.024, 0.018, x, y + 0.032, z + 0.13);
      rack.panel(iron, 0.054, 0.071, 0.04, x - 0.63, y, z + 0.136);
    }
  }
  const tray = rack.finish();
  tray.rotation.set(-0.31, 0.09, 0.036);
  if (lifting) return closeup(tray, true, (_, lift) => { tray.position.y = -1.3 * (1 - lift); });
  tray.position.y = 0.42;
  const plate = swatch('adas-plate');
  plate.panel('#954521', 3.38, 0.81, 0.12, 0, 0, 0);
  const strip = plate.finish();
  const type = printedFace('ada-type', new THREE.PlaneGeometry(3.32, 0.76), 996, 228, g => {
    const metal = g.createLinearGradient(0, 0, 990, 228);
    for (const [stop, color] of [[0, '#c47b39'], [0.32, '#ffdf89'], [0.67, '#dd8a39'], [0.91, '#ffe69f'], [1, '#c67c31']] as const) metal.addColorStop(stop, color);
    g.fillStyle = metal; g.fillRect(0, 0, 996, 228);
    g.strokeStyle = '#8c4b23'; g.lineWidth = 5; g.strokeRect(17, 16, 962, 196);
    g.translate(996, 0); g.scale(-1, 1);
    g.textAlign = 'center'; g.font = 'bold 163px Alegreya, serif';
    g.fillStyle = '#fff3b6'; g.fillText('ADA BELL', 498, 175);
    g.fillStyle = '#3c2326'; g.fillText('ADA BELL', 498, 168);
    for (const x of [60, 936]) g.fillRect(x - 10, 105, 20, 20);
  });
  type.position.z = 0.065;
  strip.add(type);
  const group = new THREE.Group();
  group.add(tray, strip);
  return closeup(group, true, (_, lift) => {
    strip.position.set(-0.85 * (1 - lift), -0.31 - 0.79 * lift, 0.32 + 0.28 * lift);
    strip.rotation.set(-1.5 + 1.46 * lift, 0, -0.04);
    strip.scale.setScalar(0.47 + 0.53 * lift);
  });
}

export function plateAddress() {
  const clay = new THREE.Group();
  const stamp = printedFace('plate-address', new THREE.PlaneGeometry(3.83, 1.82), 1000, 475, g => {
    const rim = new Path2D('M21 66 Q23 9 91 21 Q388 4 599 20 L934 14 Q989 8 980 91 L990 399 Q994 453 921 454 L627 448 Q439 463 79 450 Q8 453 16 394 Z');
    g.fillStyle = '#a65636'; g.fill(rim); g.clip(rim);
    g.strokeStyle = '#eb995e'; g.lineWidth = 28; g.stroke(rim);
    g.fillStyle = '#e59b61'; g.fillRect(57, 55, 885, 352);
    g.strokeStyle = '#783427'; g.lineWidth = 9; g.strokeRect(57, 55, 885, 352);
    g.lineCap = g.lineJoin = 'round';
    g.save(); g.translate(46, 5); g.scale(0.94, 1); bellSignature(g); g.restore();
    g.font = 'bold 64px Overpass, sans-serif'; g.textAlign = 'center';
    g.fillStyle = '#49212a'; g.fillText('FILE ROOM  ·  147', 500, 365);
    g.fillStyle = '#ffcf924d';
    for (let i = 0; i < 1540; i++) g.fillRect(i * 79.31 % 1000, i * 41.77 % 475, 4, 3);
  });
  stamp.material.alphaTest = 0.5;
  clay.add(stamp);
  return closeup(clay, true, (_, lift) => {
    clay.position.y = -0.64 * (1 - lift);
    clay.rotation.set(0.7 * (1 - lift), 0, 0.04);
  });
}

export function lunchTray() {
  const tray = new THREE.Group();
  const menu = printedFace('lunch-menu', new THREE.PlaneGeometry(3.5, 2.16), 875, 540, g => {
    g.fillStyle = '#ffedc5'; g.fillRect(0, 0, 875, 540);
    g.fillStyle = g.strokeStyle = '#9d3930';
    g.lineWidth = 4; g.strokeRect(18, 18, 839, 504);
    g.font = 'bold 65px Alegreya, serif'; g.fillText('Lunch', 54, 90);
    g.font = 'bold 47px Overpass, sans-serif'; g.fillText('THURSDAY', 551, 88);
    g.fillRect(54, 115, 763, 5);
    g.font = 'bold 56px Alegreya, serif'; g.fillText('Soup & rolls', 54, 200);
  });
  const list = printedFace('allergy-list', new THREE.PlaneGeometry(3.54, 2.24), 885, 560, g => {
    g.fillStyle = '#b3dbee'; g.fillRect(0, 0, 885, 560);
    g.fillStyle = '#172e53'; g.font = 'bold 68px Alegreya, serif'; g.fillText('Allergies', 65, 88);
    g.font = 'bold 44px Overpass, sans-serif'; g.fillText('ROOM NINE', 572, 86);
    g.fillRect(62, 109, 760, 6);
    for (const [i, name] of ['Sylvie Bell', 'Nico Park'].entries()) {
      const y = 200 + i * 196;
      g.fillStyle = '#172e53'; g.font = 'bold 57px Overpass, sans-serif'; g.fillText(name, 67, y);
      g.fillText('—', 705, y);
      g.fillStyle = '#3f6c99'; g.fillRect(68, y + 99, 747, 3);
    }
    g.fillStyle = '#343752'; g.font = 'italic bold 68px Alegreya, serif'; g.fillText('Fresh pears', 145, 283);
    g.translate(205, 0);
    g.lineWidth = 9; g.strokeStyle = '#343752'; g.lineJoin = 'round'; g.lineCap = 'round';
    g.stroke(new Path2D('M158 386 Q119 441 190 423 Q226 412 302 422 L320 389 Q331 369 371 379 L393 411 L438 413 Q438 447 376 438 L353 469 L367 482 L333 482 L325 454 Q285 467 229 455 L221 471 L233 482 L198 482 L191 423 M336 383 Q288 361 298 411 Q324 434 336 383'));
    g.beginPath(); g.arc(367, 400, 7, 0, Math.PI * 2); g.fill();
    g.fillRect(426, 408, 15, 13);
    g.strokeStyle = '#a33138'; g.stroke(new Path2D('M305 421 L362 445'));
  });
  tray.add(menu, list);
  return closeup(tray, true, (_, lift) => {
    menu.position.y = 0.64 * lift; menu.rotation.z = 0.06;
    list.position.set(0.035, -0.43 * lift, 0.025); list.rotation.z = -0.046 * lift;
    tray.rotation.x = -0.53 * (1 - lift);
  });
}

export function pressLocks(action: 'press-locks' | 'unlock-lid' | 'press-brake') {
  const body = swatch('press-locks'), grip = swatch('brake-grip'), key = swatch('brake-key');
  body.panel(iron, 3.74, 2.91, 0.3, 0, 0, -0.18);
  body.panel('#256363', 3.62, 2.78, 0.16, 0, 0, 0);
  for (const x of [-1, 1]) {
    for (const y of [-1.24, 1.24]) body.round(brass, 0.069, 0.08, 0.068, 1.64 * x, y, 0.11).rotation.x = Math.PI / 2;
    body.round('#653528', 0.45, 0.48, 0.15, x, 0.42, 0.16).rotation.x = Math.PI / 2;
    body.round('#bd692d', 0.39, 0.42, 0.1, x, 0.42, 0.26).rotation.x = Math.PI / 2;
    body.round(iron, 0.11, 0.11, 0.042, x, 0.46, 0.32).rotation.x = Math.PI / 2;
    body.panel(iron, 0.12, 0.22, 0.04, x, 0.33, 0.32);
    body.panel(iron, 0.18, 0.85, 0.04, x * 1.39, -0.78, 0.09);
    grip.panel(brass, 0.18, 0.16, 0.32, x * 1.39, 0, 0.22);
    grip.panel(edge, 0.068, 0.24, 0.25, x * 1.14, 0, 0.4);
  }
  grip.panel('#c82f20', 2.98, 0.22, 0.22, 0, 0, 0.39);
  grip.panel('#ff7755', 2.96, 0.036, 0.03, 0, 0.056, 0.49);
  // The same round bow that the party will see reflected in the school window.
  key.round('#ffbd48', 0.069, 0.069, 0.47, 0, 0, 0.21).rotation.x = Math.PI / 2;
  key.round(edge, 0.096, 0.096, 0.08, 0, 0, 0.32).rotation.x = Math.PI / 2;
  key.cord(edge, 0.052, [[0, 0, 0.4], [-0.3, 0, 0.72], [0, 0, 1.04], [0.3, 0, 0.72], [0, 0, 0.4]]);
  const sign = printedFace('brake-warning', new THREE.PlaneGeometry(3.05, 0.33), 915, 99, g => {
    g.fillStyle = '#ffdb83'; g.fillRect(0, 0, 915, 99);
    g.textAlign = 'center'; g.font = 'bold 56px Overpass, sans-serif'; g.fillStyle = '#372128';
    g.fillText('KEEP BOTH HANDS ON THE BRAKE', 457, 71, 867);
  });
  sign.position.set(0, -0.23, 0.13);
  const controls = body.finish(), handle = grip.finish(), turn = key.finish();
  controls.add(handle, turn, sign);
  for (const x of [-1, 1]) {
    const label = printedFace(x < 0 ? 'lid-label' : 'wheel-label', new THREE.PlaneGeometry(1, 0.3), 300, 90, g => {
      g.fillStyle = '#ffe9b3'; g.textAlign = 'center'; g.font = 'bold 77px Overpass, sans-serif';
      g.fillText(x < 0 ? 'LID' : 'WHEEL', 150, 76);
    });
    label.material.alphaTest = 0.5;
    label.position.set(x, 1.13, 0.1); controls.add(label);
  }
  const brake = action === 'press-brake';
  turn.visible = action !== 'press-locks';
  return closeup(controls, true, (seconds, lift) => {
    controls.rotation.set(-0.11 - 0.15 * (1 - lift), turn.visible ? 0.48 : 0.11, -0.02);
    turn.position.set(brake ? 1 : -1, 0.46, 0.33 + 0.65 * (1 - lift));
    turn.rotation.z = THREE.MathUtils.smoothstep(seconds, 0.29, 0.68) * Math.PI / 2;
    handle.position.y = -0.59 - (brake ? 0.54 * lift : 0);
  });
}
