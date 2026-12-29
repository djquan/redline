import * as THREE from 'three';
import { closeup, printedFace } from './closeup';

const blue = '#254775', red = '#9a3320';

function beds(g: CanvasRenderingContext2D) {
  g.fillStyle = blue;
  g.fillRect(32, 28, 936, 108);
  g.fillStyle = '#fff2cb'; g.textAlign = 'center'; g.font = 'bold 74px Georgia, serif';
  g.fillText('UNION  ·  NIGHT DESK', 500, 108);
  g.textAlign = 'left';
  const rows = [
    [1, 'Baker', '10 pm – 6 am'], [1, 'Kit', '9 am – 5 pm'], [2, 'Dot', '6 am – 2 pm'], [3, 'Jan', '4 pm – 12 am'],
  ] as const;
  for (const [index, [i, name, hours]] of rows.entries()) {
    const y = 214 + index * 107;
    const ink = name === 'Kit' ? red : blue;
    g.strokeStyle = '#a48b6c'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(32, y + 22); g.lineTo(968, y + 22); g.stroke();
    g.fillStyle = ink; g.font = 'bold 58px Overpass, sans-serif'; g.fillText('Bed ' + i, 50, y);
    g.font = 'italic bold 78px Georgia, serif'; g.fillText(name, 259, y);
    g.font = 'bold 66px Georgia, serif'; g.fillText(hours, 495, y, 450);
  }
  g.fillStyle = '#9a332076'; g.fillRect(224, 136, 4, 444);
}

function taps(g: CanvasRenderingContext2D) {
  g.fillStyle = blue; g.textAlign = 'center'; g.font = 'italic bold 82px Georgia, serif';
  g.fillText('Eight taps per car', 500, 109);
  g.lineWidth = 9; g.strokeStyle = blue;
  g.beginPath(); g.roundRect(43, 158, 914, 282, 78); g.stroke();
  for (const x of [214, 786]) g.fillRect(x - 4, 158, 8, 282);
  for (const x of [290, 430, 570, 710]) for (const y of [229, 369]) {
    g.beginPath(); g.arc(x, y, 41, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = red; g.setLineDash([21, 12]);
  for (const x of [128, 872]) {
    g.beginPath(); g.arc(x, 299, 55, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = red; g.font = 'italic bold 77px Georgia, serif';
  g.fillText('Two gaps   ×   12 cars', 500, 553);
}

/** The same twelve quarter-inch ticks line up with Linnet’s drawing and the rule she returns. */
function lecture(g: CanvasRenderingContext2D) {
  g.fillStyle = '#314871'; g.fillRect(0, 0, 1000, 775);
  g.fillStyle = '#faeccd'; g.fillRect(36, 16, 948, 742);
  g.fillStyle = '#a7a69e';
  for (let y = 134; y < 740; y += 65) g.fillRect(40, y, 938, 2);
  g.fillStyle = blue; g.font = 'italic bold 68px Georgia, serif'; g.textAlign = 'center';
  g.fillText('Lecture Hall B', 500, 118);
  g.strokeStyle = blue; g.lineWidth = 6;
  for (const x of [396, 600]) {
    const side = x < 500 ? -1 : 1;
    g.strokeRect(x, 182, side * 260, 250);
    g.strokeRect(x + side * 18, 199, side * 224, 216);
    g.beginPath(); g.moveTo(x, 442); g.lineTo(x, 592); g.stroke();
  }
  g.strokeStyle = red; g.lineWidth = 5;
  g.beginPath();
  g.moveTo(405, 522); g.lineTo(591, 522);
  for (const x of [405, 591]) {
    const dx = x < 500 ? 21 : -21;
    g.moveTo(x + dx, 506); g.lineTo(x, 522); g.lineTo(x + dx, 538);
  }
  g.stroke();
  g.fillStyle = red; g.font = 'italic bold 60px Georgia, serif'; g.fillText('3 in.', 498, 491);
  g.fillStyle = blue; g.font = 'italic 52px Georgia, serif';
  g.fillText('“Is this', 498, 286); g.fillText('my stop?”', 498, 354, 181);
}

function ruler(marked: boolean, borrowed: boolean) {
  const stick = new THREE.Group();
  const edge = new THREE.Mesh(new THREE.BoxGeometry(3.68, 0.52, 0.08), new THREE.MeshBasicMaterial({ color: '#774125' }));
  const face = printedFace('wooden-rule', new THREE.PlaneGeometry(3.68, 0.52), 920, 130, g => {
    const wood = g.createLinearGradient(0, 0, 0, 130);
    wood.addColorStop(0, '#ffdfa0'); wood.addColorStop(0.93, '#db943f'); wood.addColorStop(1, '#a76127');
    g.fillStyle = wood; g.fillRect(0, 0, 920, 130);
    g.strokeStyle = '#a35e253c'; g.lineWidth = 2;
    for (let y = 0; y < 130; y += 6) {
      g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(460, y + 10 * Math.cos(y), 920, y - 3); g.stroke();
    }
    g.fillStyle = '#452b19';
    for (let i = 0; i <= 48; i++) g.fillRect(50 + i * 17, 0, i % 4 ? 3 : 6, i % 4 ? 21 : 47);
    g.beginPath(); g.arc(54, 87, 18, 0, Math.PI * 2); g.fill();
    g.font = 'bold 48px Georgia, serif'; g.textAlign = 'right';
    g.fillText(borrowed ? 'I.V.' : 'L.', 899, 107);
    if (marked) for (let i = 0; i < 12; i++) {
      g.fillStyle = red;
      g.fillRect(113 + 57 * i, 62, 10, 45); g.fillRect(131 + 57 * i, 62, 10, 45);
    }
  });
  face.position.z = 0.041;
  stick.add(edge, face);
  return stick;
}

export function nightRegister(kind: 'lecture' | 'beds' | 'taps', borrowed: boolean) {
  const group = new THREE.Group(), marked = kind === 'taps';
  const page = printedFace(kind === 'lecture' ? 'linnet-sketch' : marked ? 'tap-chart' : 'bunk-roll', new THREE.PlaneGeometry(4, 3.1), 1000, 775, g => {
    g.fillStyle = '#faeac6'; g.fillRect(0, 0, 1000, 775);
    if (kind === 'lecture') lecture(g);
    else if (marked) taps(g);
    else beds(g);
  });
  const rule = ruler(marked, borrowed);
  group.add(page, rule);
  return closeup(group, true, (_, lift) => {
    group.rotation.set(0.47 * (1 - lift), 0, -0.021);
    group.position.y = lift - 1;
    rule.position.set(0, -0.5 - 0.64 * lift, 0.07);
    rule.rotation.z = 0.16 * (1 - lift) + (kind === 'lecture' ? 0 : 0.038);
  });
}
