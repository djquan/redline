import * as THREE from 'three';
import { BOONS } from '../rules/boons';
import type { ReceiptShot } from '../story/director';
import { closeup, printedFace } from './closeup';
import { impression } from './ink';
import { token } from './keepsakes';

/** Print the reward on taxi stock. The owners use whatever space is left. */
export function returnedFind({ receipt, silver, note, stamp }: ReceiptShot) {
  const slip = new THREE.Group();
  const face = printedFace('cab-receipt', new THREE.PlaneGeometry(3.9, 2.65), 1170, 795, g => {
    const paper = g.createLinearGradient(0, 0, 36, 795);
    paper.addColorStop(0, '#ffe4ae');
    paper.addColorStop(0.51, '#fff2cc');
    paper.addColorStop(0.52, '#efdaad');
    paper.addColorStop(1, '#fff2d0');
    g.fillStyle = paper; g.fillRect(0, 0, 1170, 795);
    g.fillStyle = '#ffc02e'; g.fillRect(0, 0, 1170, 78);
    g.fillStyle = '#30252b';
    for (let i = 0; i < 30; i++) g.fillRect(i * 39, (i % 2) * 39, 39, 39);
    g.font = 'bold 52px monospace';
    g.fillText('LOST PROPERTY', 58, 154);
    g.textAlign = 'right'; g.fillText(silver + ' SILVER', 1110, 154);
    g.textAlign = 'left'; g.font = 'bold 72px serif';
    g.fillText(BOONS[receipt]!.name, 56, 244, stamp ? 914 : 1052);
    if (stamp) g.drawImage(impression(stamp), 992, 166, 106, 106);
    g.fillStyle = '#a06743';
    for (let x = 58; x < 1110; x += 37) g.fillRect(x, 284, 21, 5);
    g.translate(58, 303); g.rotate(-0.018);
    g.fillStyle = '#253764';
    const lines: string[] = [];
    for (let size = 76; size >= 46; size -= 2) {
      g.font = 'italic ' + size + 'px serif';
      lines.length = 0;
      let line = '';
      for (const word of note.split(' ')) {
        const next = line ? line + ' ' + word : word;
        if (g.measureText(next).width > 1040) { lines.push(line); line = word; }
        else line = next;
      }
      lines.push(line);
      if (lines.length * size * 1.14 <= 446) break;
    }
    const step = Math.min(90, 446 / lines.length);
    lines.forEach((line, i) => g.fillText(line, 0, 238 + (i - (lines.length - 1) / 2) * step));
    g.resetTransform();
    g.globalCompositeOperation = 'destination-out';
    for (let x = 0; x <= 1170; x += 30) {
      g.beginPath(); g.arc(x, 795, 10, 0, Math.PI * 2); g.fill();
    }
  });
  face.material.alphaTest = 0.5;
  slip.add(face);
  const view = closeup(slip, true, (_, lift) => {
    slip.rotation.set(0.68 * (1 - lift), 0, -0.047);
    slip.position.y = -1.85 * (1 - lift);
  });
  return { view, page: undefined };
}

/** The same mould as the token in the boot, sitting in its peeled wrapper. */
export function chocolateCoin() {
  const parcel = new THREE.Group();
  const paper = printedFace('coin-note', new THREE.PlaneGeometry(3.8, 2.55), 1140, 765, g => {
    g.fillStyle = '#fff7dc'; g.fillRect(0, 0, 1140, 765);
    g.fillStyle = '#95bdd0';
    for (let i = 66; i < 765; i += 136) g.fillRect(0, i, 1140, 3);
    g.fillStyle = '#ed8c83'; g.fillRect(106, 0, 4, 765);
    g.fillStyle = '#ac793a';
    g.beginPath();
    for (let i = 0; i < 44; i++) {
      const a = i * Math.PI / 22, r = 225 + 23 * (i % 2) + 10 * Math.cos(7 * a);
      g.lineTo(259 + Math.cos(a) * r, 388 + Math.sin(a) * r);
    }
    g.closePath(); g.fill();
    const gold = g.createLinearGradient(85, 74, 415, 550);
    ['#fff7a1', '#ffa620', '#fffab3', '#ffbf19', '#e88520', '#fff39d'].forEach((c, i) => gold.addColorStop(i / 5, c));
    g.fillStyle = gold; g.translate(-4, -13); g.fill();
    g.resetTransform();
    // Unsteady capitals on a torn page from an exercise book.
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#254c91'; g.lineWidth = 13;
    g.stroke(new Path2D('M529 114l69 -6 M561 113l3 81 M626 107l-4 85 M680 116l5 83 M622 151l58 -6 M730 100l3 86 M705 101l48 -3 M709 189l49 -2 M831 106C750 80 756 145 796 145S857 211 777 189'));
    g.stroke(new Path2D('M558 249C508 249 514 335 552 331S607 249 558 249 M619 332l4 -82 59 75 -6 -82 M768 245l-53 4 4 81 55 -4 M719 286l39 -3 M853 241l-2 84 M825 243l55 -4 M833 325l42 3 M958 249C892 225 880 275 929 283S974 343 899 323'));
    g.strokeStyle = '#b0343d';
    g.stroke(new Path2D('M570 384C504 356 502 486 575 468 M597 380l3 95 M646 382l-2 90 M598 435l44 -6 M693 389C658 389 659 471 695 470S731 385 693 389 M787 394C732 374 729 476 785 466 M835 385C793 375 792 468 832 468S874 390 835 385 M885 385l4 77 37 -1 M937 465l25 -80 30 75 M950 436l33 1 M990 389l54 -5 M1016 390l1 77 M1108 382l-43 3 4 85 48 -4 M1068 419l36 -3'));
    g.strokeStyle = '#254c91';
    g.stroke(new Path2D('M534 528l5 77 M516 526l42 -4 M517 608l49 -5 M654 520C586 506 578 607 648 604 M680 518l-2 84 M726 520l3 86 M680 556l49 1 M798 516l-44 2 5 85 44 -1 M760 560l32 -3 M874 524C813 506 801 609 875 601 M899 523l-1 79 M949 522l-48 43 47 38 M1014 523l-45 1 4 77 45 1 M976 562l32 -4 M1041 520l1 79C1127 605 1110 512 1041 520'));
    g.strokeStyle = '#b0343d'; g.lineWidth = 9;
    g.stroke(new Path2D('M935 144C854 52 954 46 954 91C985 30 1050 103 935 144 M553 649Q848 624 1070 652'));
  });
  const coin = token(true);
  coin.scale.setScalar(1.78);
  coin.position.set(-1.05, 0.025, 0.23);
  parcel.add(paper, coin);
  const view = closeup(parcel, true, (_, lift) => {
    parcel.rotation.set(0.35 * (1 - lift), 0, 0.061);
    parcel.position.y = -1.83 * (1 - lift);
    coin.rotation.set(0.14, -0.124, -0.23 - (1 - lift) * 0.65);
  });
  return { view, page: undefined };
}

/** Two people share one signature line. A strand of wool caught in the punch. */
export function rescueTicket(names: [string, string]) {
  const slip = new THREE.Group();
  const face = printedFace('rescue-ticket', new THREE.PlaneGeometry(3.92, 2.36), 1176, 708, g => {
    const paper = g.createLinearGradient(0, 0, 1176, 250);
    paper.addColorStop(0, '#f2c284'); paper.addColorStop(0.5, '#fff3cf'); paper.addColorStop(1, '#f5d79f');
    g.fillStyle = paper; g.fillRect(0, 0, 1176, 708);
    g.strokeStyle = '#5e4033'; g.lineWidth = 6; g.strokeRect(44, 38, 1088, 632);
    g.fillStyle = '#213c46'; g.fillRect(43, 37, 1090, 131);
    g.fillStyle = '#fff1ca'; g.font = 'bold 65px monospace';
    g.fillText('POOL TOLL', 80, 125); g.textAlign = 'right'; g.fillText('50 SILVER', 1080, 125);
    g.textAlign = 'center';
    g.fillStyle = '#902137'; g.font = 'bold 112px serif';
    g.fillText('RESCUE CREW', 588, 293);
    g.fillStyle = '#372821'; g.font = 'bold 52px monospace'; g.fillText('ONE TICKET • ALL HANDS', 588, 369);
    g.fillRect(91, 566, 994, 4);
    g.fillStyle = '#29437d';
    for (const [i, name] of names.entries()) {
      g.save();
      g.translate(326 + i * 510, 539); g.rotate(i ? 0.044 : -0.054);
      g.font = i ? 'italic bold 107px serif' : 'italic 116px serif';
      g.fillText(name, 0, 0, 442); g.restore();
    }
    g.fillStyle = '#674636'; g.font = 'italic 63px serif'; g.fillText('D. Okafor', 585, 637);
    g.globalCompositeOperation = 'destination-out';
    for (const x of [0, 1176]) for (let y = 12; y < 708; y += 36) {
      g.beginPath(); g.arc(x, y, 11, 0, 2 * Math.PI); g.fill();
    }
    g.beginPath(); g.arc(590, 463, 26, 0, 2 * Math.PI); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.lineCap = 'round'; g.strokeStyle = '#cb213a'; g.lineWidth = 14;
    g.stroke(new Path2D('M590 461 Q568 492 613 506 C643 491 604 450 583 479 Q563 500 525 433 M598 483 Q623 473 653 419'));
  });
  face.material.alphaTest = 0.5;
  slip.add(face);
  const view = closeup(slip, true, (_, lift) => {
    slip.rotation.set(0.54 * (1 - lift), 0, 0.035);
    slip.position.y = -1.9 * (1 - lift);
  });
  return { view, page: undefined };
}

/** A school excuse written on transit stationery, still creased from the envelope. */
export function delaySlip(operator: string) {
  const slip = new THREE.Group();
  const face = printedFace('delay-slip', new THREE.PlaneGeometry(3.84, 2.48), 1152, 744, g => {
    const paper = g.createLinearGradient(0, 0, 1152, 20);
    paper.addColorStop(0, '#f4cd8d'); paper.addColorStop(0.47, '#ffedc0');
    paper.addColorStop(0.495, '#ebce98'); paper.addColorStop(0.501, '#fff1d2'); paper.addColorStop(1, '#ffdf9c');
    g.fillStyle = paper; g.fillRect(0, 0, 1152, 744);
    g.fillStyle = '#862238'; g.fillRect(0, 0, 1152, 116);
    g.font = 'bold 64px monospace'; g.fillStyle = '#fff1d0';
    g.fillText('RED LINE', 64, 81); g.fillText('DELAY SLIP', 705, 81);
    g.fillStyle = '#502832'; g.font = 'bold 46px monospace';
    g.fillText('DRIVER', 68, 187); g.fillText('LATE BY', 827, 187);
    g.fillStyle = '#233f69'; g.font = 'italic bold 87px serif';
    g.fillText(operator, 70, 279, 702); g.font = 'bold 75px monospace'; g.fillText('2 MIN', 827, 279);
    g.fillStyle = '#9a563e';
    for (const y of [300, 424, 542, 663]) g.fillRect(66, y, 1019, 3);
    g.save(); g.translate(75, 404); g.rotate(-0.017);
    g.fillStyle = '#244678'; g.font = 'italic bold 84px serif';
    g.fillText('Please excuse the driver.', 0, 0, 988);
    g.fillText('We were saying goodnight.', 0, 120, 991);
    g.fillText('Mouse', 647, 242);
    g.restore();
    for (const [x, y, size] of [[132, 611, 1], [256, 629, 0.81]] as const) {
      g.save(); g.translate(x, y); g.scale(size, size); g.rotate(x === 132 ? -0.28 : 0.28);
      g.fillStyle = '#ffbf15'; g.strokeStyle = '#94531a'; g.lineWidth = 5;
      const glove = new Path2D('M-34 39 L-40 -16 C-42 -79 42 -78 39 -9 Q78 -29 54 11 L36 39 Z');
      g.fill(glove); g.stroke(glove);
      g.fillStyle = '#bd5b1d'; g.fillRect(-36, 30, 74, 21);
      g.strokeStyle = '#fffde1'; g.lineWidth = 6;
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 24); g.stroke(); g.rotate(Math.PI / 4);
      }
      g.restore();
    }
    g.globalCompositeOperation = 'destination-out';
    for (let x = 14; x < 1152; x += 32) { g.beginPath(); g.arc(x, 744, 9, 0, Math.PI * 2); g.fill(); }
  });
  face.material.alphaTest = 0.5;
  slip.add(face);
  const view = closeup(slip, true, (_, lift) => {
    slip.rotation.set(0.41 * (1 - lift), -0.06 * (1 - lift), 0.033);
    slip.position.y = -1.67 * (1 - lift);
  });
  return { view, page: undefined };
}
