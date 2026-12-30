import * as THREE from 'three';
import type { StationPrint } from '../story/director';
import { closeup, printedFace } from './closeup';

/** Sela has sketched the gate and the twelve paddles just as they were.
 * This time there's a way out if the water comes up to the rafters. */
function millPlan() {
  return printedFace('selas-mill', new THREE.PlaneGeometry(3.9, 2.6), 975, 650, g => {
    g.fillStyle = '#fdf1cb'; g.fillRect(0, 0, 975, 650);
    g.fillStyle = '#dee1cd';
    for (let y = 49; y < 650; y += 52) g.fillRect(0, y, 975, 3);
    g.fillStyle = '#ebc3a8'; g.fillRect(62, 0, 4, 650);
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 9;
    const ink = '#4a3330', red = '#b33425', blue = '#32658b';
    const draw = (path: string, fill?: string, pen = ink) => {
      const outline = new Path2D(path);
      if (fill) { g.fillStyle = fill; g.fill(outline); }
      g.strokeStyle = pen; g.stroke(outline);
    };
    draw('M158 556 L151 307 731 301 724 556 Z', '#e9b774');
    draw('M619 219 L615 75 701 72 697 213 Z M601 79 L716 69', '#b38875');
    draw('M108 327 L197 181 670 175 776 311 Z', '#667595');
    draw('M176 288 L717 278 M192 239 L689 232 M450 320 L459 553');
    draw('M207 554 L203 372 390 366 395 551 Z', '#c17743');
    draw('M256 374 L260 545 M340 372 L345 549 M192 404 L401 398 M197 518 L405 511');
    g.beginPath(); g.arc(624, 456, 122, 0, 2 * Math.PI);
    g.fillStyle = '#fae2a1'; g.fill(); g.stroke();
    g.save(); g.translate(624, 456);
    for (let i = 0; i < 12; i++) {
      draw('M0 0 L125 2 M126 -20 L135 22');
      g.rotate(Math.PI / 6);
    }
    g.restore();
    draw('M84 551 q53 -21 112 0 t112 0 t112 0 t112 0 t112 0 t112 0 t112 0', undefined, blue);
    draw('M138 592 q47 -23 104 0 t104 0 t104 0 t104 0 t104 0', undefined, blue);
    draw('M143 78 Q297 113 499 78 L450 168 218 177 Z', '#e25234');
    draw('M153 103 Q322 137 484 106', undefined, '#fff4cb');
    draw('M493 84 Q551 157 617 115 L698 105 M617 115 l-23 -26 M617 115 l-31 5', undefined, red);
    g.fillStyle = blue; g.font = 'italic bold 72px Georgia, serif';
    g.fillText('Sela', 758, 621);
  });
}

function invitation(lecturer: string) {
  return printedFace('guest-lecture', new THREE.PlaneGeometry(3.9, 2.6), 975, 650, g => {
    g.fillStyle = '#fff0cc'; g.fillRect(0, 0, 975, 650);
    g.strokeStyle = g.fillStyle = '#27433b'; g.lineWidth = 9; g.strokeRect(27, 27, 921, 596);
    g.lineWidth = 3; g.strokeRect(43, 43, 889, 564);
    g.textAlign = 'center'; g.font = 'bold 78px Georgia, serif';
    g.fillText('GUEST LECTURE', 487, 172, 810);
    g.font = '54px Georgia, serif'; g.fillText('Farragut North   ·   8:47', 487, 248);
    g.fillStyle = '#922e2a'; g.font = 'italic bold 81px Georgia, serif';
    g.fillText(lecturer, 487, 374, 807);
    g.fillStyle = '#283963'; g.font = 'italic 55px Georgia, serif';
    g.fillText('Front row, please.', 575, 479);
    g.fillText('O. Vell', 705, 553);
    // A second pressed leaf, from the same vine as the one in his letter.
    g.fillStyle = '#63713a'; g.lineWidth = 5;
    const leaf = new Path2D('M194 554 Q133 610 90 551 L119 512 63 453 154 468 190 398 240 461 315 432 268 513 292 550 Q239 605 194 554');
    g.fill(leaf); g.stroke(leaf);
    g.stroke(new Path2D('M194 554 Q195 580 238 623'));
    g.strokeStyle = '#bac36c';
    g.stroke(new Path2D('M194 549 L191 432 M194 541 L98 470 M194 541 L282 460 M194 541 L123 554 M194 541 L267 546'));
  });
}

function sheet(kind: StationPrint) {
  if (typeof kind === 'object') return invitation(kind.lecturer);
  if (kind === 'selas-mill') return millPlan();
  const fee = kind === 'fee', bike = kind === 'bike' || kind === 'reply-bike';
  return printedFace(fee ? 'fee-stub' : 'notice-' + kind, new THREE.PlaneGeometry(3.9, 2.6), 975, 650, g => {
    const paper = g.createLinearGradient(0, 0, 975, 0);
    paper.addColorStop(0, '#f3d799');
    paper.addColorStop(0.495, '#fff2cb');
    paper.addColorStop(0.5, '#ddbe91');
    paper.addColorStop(0.512, '#f7e4bd');
    paper.addColorStop(1, '#ffefc7');
    g.fillStyle = paper; g.fillRect(0, 0, 975, 650);
    const ink = bike ? '#284e6f' : '#962e23';
    g.lineWidth = 9; g.strokeStyle = ink; g.strokeRect(24, 24, 927, 602);
    g.fillStyle = ink; g.fillRect(36, 36, 903, 119);
    g.textAlign = 'center'; g.font = 'bold 83px Georgia, serif'; g.fillStyle = '#fff4ce';
    g.fillText(fee ? 'PRINTING OFFICE' : bike ? 'WANTED' : 'CORRECTION', 487, 124, 860);
    g.fillStyle = '#302628'; g.font = 'bold 56px Georgia, serif';
    const lines = fee ? ['School rules   ·   1 line out', 'Paid in full   ·   6 silver']
      : bike ? ['Someone to teach me to ride', 'a bicycle. Must be able to run', 'the length of our street.']
      : ['The driver of Car Thirty rang', 'for help. I had her bell', 'disconnected.'];
    lines.forEach((line, i) => g.fillText(line, 487, 245 + i * 75, 840));
    g.fillStyle = ink; g.font = 'italic 58px Georgia, serif';
    if (fee) {
      g.fillText('Enoch Salt', 710, 397);
      g.setLineDash([12, 10]); g.lineWidth = 4;
      g.beginPath(); g.moveTo(46, 428); g.lineTo(929, 428); g.stroke();
      g.translate(479, 517); g.rotate(-0.035); g.fillStyle = '#545263';
      g.fillText('One short. S. Doolan', 0, 0);
      g.fillText('to make it up.', 0, 62);
    } else {
      g.fillRect(95, 452, 785, 5);
      g.fillText(bike ? 'Mila, Room Nine' : 'Enoch Salt, Superintendent', 487, 554, 822);
      for (const x of [67, 908]) {
        g.beginPath(); g.arc(x, 580, 14, 0, Math.PI * 2); g.fill();
      }
      if (kind === 'reply-bike') {
        // The corners of the earlier replies stick out from behind the last.
        ['#edb381', '#9bc3a4', '#edb2b0'].forEach((paper, i) => {
          g.save(); g.translate(187 + i * 300, 307 - i * 10); g.rotate((i - 1) * 0.09);
          g.fillStyle = paper; g.fillRect(-154, -26, 308, 292);
          g.fillStyle = '#9c4639'; g.beginPath(); g.arc(0, 0, 15, 0, Math.PI * 2); g.fill();
          g.restore();
        });
      }
    }
  });
}

export function kioskNotice(kind: 'bike' | 'bell') {
  const poster = sheet(kind);
  poster.name = 'posted-' + kind;
  poster.scale.setScalar(0.405);
  poster.position.set(-0.52, 0.6, 0.86);
  poster.rotation.z = -0.023;
  poster.visible = false;
  return poster;
}

export function stationPrint(kind: StationPrint) {
  const stack = new THREE.Group();
  const fee = kind === 'fee';
  stack.add(sheet(kind));
  if (kind === 'reply-bike' || kind === 'reply-bell') {
    const bike = kind === 'reply-bike';
    const note = printedFace(kind, new THREE.PlaneGeometry(3.54, 1.42), 885, 355, g => {
      g.fillStyle = bike ? '#cce7f3' : '#e9edce'; g.fillRect(0, 0, 885, 355);
      g.textAlign = 'center'; g.fillStyle = bike ? '#1d467c' : '#265641';
      g.font = bike ? 'italic bold 61px Georgia, serif' : 'bold 61px Overpass, sans-serif';
      const lines = bike ? ['I can run backwards,', 'so you can see', 'I’m still there.'] : ['BEFORE BOARDING', 'One bell at the back.', 'Two in reply up front.'];
      lines.forEach((line, i) => g.fillText(line, 442, 116 + i * 88, 805));
      g.fillStyle = '#982525'; g.beginPath(); g.arc(442, 32, 22, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffa78f'; g.beginPath(); g.arc(435, 24, 6, 0, Math.PI * 2); g.fill();
    });
    note.position.set(0, bike ? -0.73 : -0.49, 0.03); note.rotation.z = bike ? 0.034 : -0.028;
    stack.add(note);
  }
  return closeup(stack, true, (_, lift) => {
    stack.rotation.set(0.52 * (1 - lift), 0, fee ? -0.043 : 0.018);
    stack.position.y = lift - 1;
  });
}
