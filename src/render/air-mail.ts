import * as THREE from 'three';
import { firstName, type Mate } from '../story/companions';
import { MAIL_SIGNALS } from '../world/yard';
import { closeup, printedFace } from './closeup';
import { sixpence } from './sixpence';
import { signalCap } from './signals';
import { swatch } from './wardrobe';

export function returnAddress(to: string, from?: Mate) {
  const sheet = new THREE.Group();
  sheet.add(printedFace('pigeon-post', new THREE.PlaneGeometry(3.8, 2.47), 1200, 780, g => {
    g.fillStyle = '#ffefc8'; g.fillRect(0, 0, 1200, 780);
    g.save();
    g.translate(-10, 0); g.transform(1, 0, -0.58, 1, 0, 0);
    for (let i = 0; i < 34; i++) {
      g.fillStyle = i % 2 ? '#b33743' : '#204360';
      g.fillRect(59 * i, 0, 39, 780);
    }
    g.restore();
    g.fillStyle = '#fff4d3'; g.fillRect(30, 30, 1140, 720);
    g.fillStyle = '#a63d35';
    g.font = 'bold 62px sans-serif'; g.fillText('PIGEON POST', 89, 135);
    g.font = 'bold 39px sans-serif'; g.fillText('ECKINGTON   /   8:47', 92, 194);
    // A barred wing over a pair of curling cancellations.
    g.save(); g.translate(991, 169); g.rotate(0.081);
    g.fillStyle = '#235070'; g.fillRect(-112, -106, 224, 212);
    g.setLineDash([10, 9]); g.strokeStyle = '#fff4d3'; g.lineWidth = 7;
    g.strokeRect(-104, -98, 208, 196);
    g.fillStyle = '#f4ca79'; g.beginPath(); g.arc(5, -2, 70, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#235070'; g.beginPath();
    g.moveTo(-87, -45); g.lineTo(-12, -14); g.lineTo(11, -71); g.lineTo(23, -33);
    g.lineTo(76, -44); g.lineTo(3, 41); g.lineTo(-82, 57); g.lineTo(-47, 18);
    g.fill(); g.restore();
    g.strokeStyle = '#482d426e'; g.lineWidth = 7;
    for (const y of [145, 177, 209]) {
      g.beginPath(); g.moveTo(666, y);
      g.bezierCurveTo(751, y - 73, 851, y + 75, 940, y); g.stroke();
    }
    g.fillStyle = '#254565'; g.font = 'bold 98px Georgia, serif'; g.fillText(to, 88, 373, 1010);
    g.strokeStyle = '#ab8a67'; g.lineWidth = 3; g.beginPath(); g.moveTo(89, 399); g.lineTo(1100, 399); g.stroke();
    g.font = 'italic bold 72px Georgia, serif';
    g.fillText(from === 'ilyrene' ? 'Tell me     small thing' : from === 'fizzwick' ? 'Tell me one           thing' : 'Tell me one small thing', 88, 505);
    g.fillText('that happened after I left.', 88, 593);
    if (!from) return;
    g.textAlign = 'right';
    g.fillText(firstName(from), 1021, 682);
    g.strokeStyle = '#254565'; g.lineWidth = 7; g.lineCap = 'round';
    // The clues in the handwriting are the ones the living companions recognize.
    if (from === 'ilyrene') {
      g.beginPath(); g.moveTo(343, 468); g.lineTo(367, 446); g.lineTo(367, 502); g.stroke();
    } else if (from === 'fizzwick') {
      g.beginPath(); g.moveTo(458, 510); g.lineTo(620, 510); g.stroke();
      g.font = 'italic bold 52px Georgia, serif'; g.fillText('small', 595, 466);
    } else if (from === 'brannoch') {
      g.strokeStyle = '#97502862'; g.lineWidth = 14;
      g.beginPath(); g.ellipse(980, 575, 156, 142, -0.49, 0.5, 6.4); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.ellipse(980, 574, 146, 132, -0.47, 1.1, 5.55); g.stroke();
    } else if (from === 'maren') {
      g.beginPath(); g.moveTo(1054, 640); g.lineTo(1090, 679);
      g.moveTo(1093, 638); g.lineTo(1051, 681); g.stroke();
    } else if (from === 'grukka') {
      g.setLineDash([7, 14]);
      g.beginPath(); g.moveTo(785, 702); g.bezierCurveTo(829, 656, 930, 762, 1061, 684); g.stroke();
      g.setLineDash([]); g.beginPath(); g.moveTo(1063, 680); g.lineTo(1090, 651); g.lineTo(1117, 680); g.stroke();
      g.strokeRect(1071, 678, 39, 33);
    }
  }));
  return closeup(sheet, true, (_, lift) => {
    sheet.position.y = -1.9 * (1 - lift);
    sheet.rotation.set(0.62 * (1 - lift), 0, 0.037);
  });
}

function wing(side: number) {
  const { oval, finish } = swatch('flight-feathers');
  oval('#8594ad', 0.328, 0.074, 0.254, 0.22 * side, 0, -0.02);
  for (let i = 0; i < 7; i++) {
    const angle = i * 0.136;
    const x = (0.65 - 0.034 * i) * side;
    oval(i < 2 ? '#414c68' : '#64728e', 0.36 - i * 0.018, 0.032, 0.076, x, i * 0.006, 0.145 - 0.087 * i).rotation.y = side * angle;
  }
  for (const x of [0.34, 0.46]) oval('#37405e', 0.031, 0.029, 0.206, side * x, 0.05, -0.006);
  const part = finish();
  part.position.set(0.14 * side, 0.49, 0.03);
  return part;
}

export function yardPigeon() {
  const bird = sixpence(), head = bird.getObjectByName('sixpence-head')!;
  const wings = [wing(-1), wing(1)];
  bird.add(...wings);
  bird.scale.setScalar(1.17);
  const perches = [new THREE.Vector3(15.63, 1.598, 6.94), ...MAIL_SIGNALS.map(signalCap)];
  let end = 0, t = 0;
  function tick(dt: number, still: boolean) {
    if (!bird.visible) return;
    t += dt;
    const duration = end === 1 ? 0.86 : 1.45;
    const flight = end && !still ? Math.min(1, t / duration) : 1;
    const arc = Math.sin(Math.PI * flight);
    const start = perches[Math.max(0, end - 1)]!, target = perches[end]!;
    bird.position.lerpVectors(start, target, THREE.MathUtils.smoothstep(flight, 0, 1));
    bird.position.y += arc * (end === 1 ? 1.65 : 3.08);
    bird.rotation.set(arc * 0.54, 1.18 + arc * (end === 1 ? -1.03 : -0.4), -arc * 0.19);
    head.rotation.y = still ? -0.35 : -0.31 + Math.sin(t * 2.2) * 0.53;
    head.rotation.x = still ? 0.15 : 0.17 + Math.max(0, Math.sin(t * 3.7)) ** 6 * 0.44;
    for (let i = 0; i < wings.length; i++) {
      const part = wings[i]!;
      part.visible = flight < 1;
      part.rotation.z = (i ? 1 : -1) * (0.24 + 0.96 * Math.sin(t * 31));
      part.scale.x = Math.min(1, arc * 4);
    }
  }
  return {
    bird, tick,
    land(perch: 0 | 1 | 2, animate: boolean) {
      end = perch;
      t = animate ? 0 : 2;
      bird.visible = true;
      tick(0, !animate);
    },
  };
}
