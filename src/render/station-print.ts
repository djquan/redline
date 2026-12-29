import * as THREE from 'three';
import type { StationPrint } from '../story/director';
import { closeup, printedFace } from './closeup';

function sheet(kind: StationPrint) {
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
    note.position.set(0, -0.49, 0.03); note.rotation.z = bike ? 0.034 : -0.028;
    stack.add(note);
  }
  return closeup(stack, true, (_, lift) => {
    stack.rotation.set(0.52 * (1 - lift), 0, fee ? -0.043 : 0.018);
    stack.position.y = lift - 1;
  });
}
