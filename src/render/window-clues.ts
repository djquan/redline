import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { box, mat } from './solids';

type Evidence = 'lunch-note' | 'phone-plate' | 'claim-form' | 'matched-claim' | 'dance-card' | 'orchard-envelope' | 'orchard-note';

const green = '#145c47', oxblood = '#7d2c2b';

/** The crypt stub slides against the tear in the file. Both halves are
 * printed from the same template, right down to the torn pencil marks. */
export function inspectEvidence(item: Evidence) {
  const subject = new THREE.Group();
  let stub: THREE.Mesh | undefined;
  if (item === 'lunch-note') lunchLid(subject);
  else if (item === 'phone-plate') telephone(subject);
  else if (item === 'dance-card') subject.add(ticket());
  else if (item === 'orchard-envelope' || item === 'orchard-note') subject.add(orchardPaper(item));
  else {
    subject.add(claim(false));
    if (item === 'matched-claim') {
      stub = claim(true);
      subject.add(stub);
    }
  }
  const view = closeup(subject, true, (seconds, lift, _, still) => {
    subject.rotation.set(0.44 * (1 - lift), -0.16 * (1 - lift), item === 'phone-plate' ? 0.025 : -0.055);
    subject.position.y = -1.55 * (1 - lift) - (item === 'claim-form' ? 0.27 : 0);
    if (stub) {
      const gap = still ? 0 : 1 - THREE.MathUtils.smoothstep(seconds, 0.22, 0.74);
      stub.position.set(gap * 0.21, -gap * 0.6, gap * 0.1);
      stub.rotation.z = gap * 0.16;
    }
  });
  return { view, page: undefined };
}

function lunchLid(group: THREE.Group) {
  const red = mat('#d22e1e'), rim = mat('#c7b39d', { metalness: 0.28 });
  box(group, 3.62, 2.48, 0.16, 0, -1.24, -0.16, red);
  for (const sign of [-1, 1]) {
    box(group, 0.07, 2.4, 0.11, 1.73 * sign, -1.2, -0.045, rim);
    box(group, 3.42, 0.07, 0.11, 0, 1.15 * sign - 0.035, -0.045, rim);
    box(group, 0.44, 0.13, 0.21, 0.94 * sign, -1.31, -0.12, rim);
    box(group, 0.1, 0.25, 0.12, 0.47 * sign, 1.17, -0.13, rim);
  }
  box(group, 1.06, 0.13, 0.16, 0, 1.36, -0.13, mat('#533931'));
  const note = printedFace('lunch-note', new THREE.PlaneGeometry(3.12, 1.92), 936, 576, g => {
    const paper = g.createLinearGradient(0, 0, 936, 576);
    paper.addColorStop(0, '#fde4a8'); paper.addColorStop(0.45, '#fff6d9'); paper.addColorStop(1, '#edce94');
    g.fillStyle = paper; g.fillRect(0, 0, 936, 576);
    g.fillStyle = '#62a1a559';
    for (let y = 119; y < 576; y += 93) g.fillRect(0, y, 936, 3);
    g.fillStyle = '#d7736470'; g.fillRect(58, 0, 3, 576);
    g.strokeStyle = '#b0672f46'; g.lineWidth = 9;
    g.beginPath(); g.arc(862, 506, 114, 2.55, 5.21); g.stroke();
    g.fillStyle = green;
    g.font = 'bold italic 59px Alegreya, serif';
    g.fillText('A. Whitlock    /    Night shift', 86, 108, 814);
    g.font = 'italic bold 72px Alegreya, serif';
    g.rotate(-0.017);
    g.fillText('Two rings when you', 89, 220, 790);
    g.fillText('get in, please.', 88, 313);
    g.fillText('I don’t care how late.', 86, 406, 798);
    g.fillText('C.', 657, 510);
    g.strokeStyle = green; g.lineWidth = 5; g.lineCap = 'round';
    g.stroke(new Path2D('M91 239 Q237 227 380 236 M612 534 Q678 518 775 523'));
  });
  note.position.z = 0.04;
  note.rotation.z = 0.038;
  group.add(note);
  const tape = mat('#f6d292', { transparent: true, opacity: 0.64 });
  for (const sign of [-1, 1]) box(group, 0.69, 0.19, 0.015, 1.32 * sign, 0.77, 0.07, tape).rotation.z = -sign * 0.51;
}

function telephone(group: THREE.Group) {
  box(group, 3.68, 2.36, 0.32, 0, -1.18, -0.2, mat('#2875bd'));
  const enamel = printedFace('phone-plate', new THREE.PlaneGeometry(3.54, 2.22), 956, 600, g => {
    g.fillStyle = '#194775'; g.fillRect(0, 0, 956, 600);
    g.fillStyle = '#f9f2d6'; g.fillRect(70, 47, 816, 244);
    g.fillStyle = '#183654'; g.fillRect(92, 67, 772, 204);
    g.textAlign = 'center';
    g.fillStyle = '#fff0c9';
    g.font = '900 80px Overpass, sans-serif';
    g.fillText('LOCAL', 300, 151); g.fillText('CALLS', 300, 237);
    g.font = 'bold 180px Overpass, sans-serif';
    g.fillText('10¢', 648, 233);
    g.font = 'bold 51px Overpass, sans-serif';
    g.fillText('LOST PROPERTY  ·  DIAL 0', 478, 360);
    // Scratches in the enamel catch the light on one edge.
    g.save(); g.translate(478, 466); g.rotate(-0.046);
    g.shadowColor = '#0c1d35'; g.shadowOffsetY = 4; g.fillStyle = '#f7d597';
    g.font = 'italic bold 61px Alegreya, serif';
    g.fillText('They can’t charge you', 0, -17, 815);
    g.fillText('if nobody picks up.', 0, 63, 805);
    g.strokeStyle = '#f7d597'; g.lineWidth = 4;
    g.stroke(new Path2D('M-267 81L-71 78L-40 81 M-240 86L-88 84'));
    g.restore();
    for (const x of [43, 913]) for (const y of [44, 556]) {
      g.fillStyle = '#a6bbc6'; g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.fill();
      g.save(); g.translate(x, y); g.rotate(Math.cos(x + y)); g.fillStyle = '#25354c'; g.fillRect(-14, -3, 28, 6); g.restore();
    }
  });
  group.add(enamel);
}

function claim(bottom: boolean) {
  const face = printedFace(bottom ? 'crypt-stub' : 'whitlock-file', new THREE.PlaneGeometry(3.6, 2.64), 900, 660, g => {
    const tear = new Path2D();
    tear.moveTo(0, 504);
    for (let x = 0; x <= 900; x += 6) tear.lineTo(x, 504 + 8 * Math.sin(x * 0.061) + 5 * Math.cos(x * 0.28) + 12 * Math.sin(x * 0.013));
    const clip = new Path2D(tear);
    clip.lineTo(900, bottom ? 660 : 0); clip.lineTo(0, bottom ? 660 : 0); clip.closePath();
    g.clip(clip);
    g.fillStyle = bottom ? '#eaa6a1' : '#ffd1bf'; g.fillRect(0, 0, 900, 660);
    g.strokeStyle = oxblood; g.lineWidth = 4; g.strokeRect(18, 18, 864, 624);
    g.fillStyle = oxblood; g.fillRect(36, 36, 828, 79);
    g.font = 'bold 48px Overpass, sans-serif'; g.fillStyle = '#ffe0c0';
    g.fillText('LOST PROPERTY', 61, 93); g.fillText('W · 846', 655, 93);
    g.fillStyle = '#642c32'; g.font = 'bold 31px monospace';
    g.fillText('NAME', 48, 194); g.fillText('DESCRIPTION', 48, 285); g.fillText('VALUE', 48, 379);
    g.fillStyle = '#ad645e';
    for (const y of [211, 301, 393]) g.fillRect(41, y, 818, 2);
    g.fillStyle = green; g.font = 'bold italic 62px Alegreya, serif';
    g.fillText('Carol Whitlock', 262, 194, 562); g.fillText('One minute.', 264, 283);
    g.strokeStyle = '#bb7e72'; g.lineWidth = 3;
    for (let i = 0; i < 15; i++) {
      g.beginPath(); g.ellipse(360 + 29 * Math.sin(i), 356, 92, 9 + i, Math.sin(2 * i) * 0.23, 0, Math.PI * 2); g.stroke();
    }
    g.clearRect(311, 347, 112, 13);
    g.textAlign = 'center';
    g.font = 'bold italic 91px Alegreya, serif'; g.fillText('LIFT THE TRAY', 450, 538, 785);
    g.strokeStyle = bottom ? '#ffdfc6' : '#a46155'; g.lineWidth = 5; g.stroke(tear);
    g.font = 'bold 41px monospace'; g.fillStyle = oxblood;
    g.fillText('8:46 PM    •    DRAWER W', 450, 616);
  });
  face.material.alphaTest = 0.5;
  return face;
}

function ticket() {
  const card = printedFace('admit-two', new THREE.PlaneGeometry(3.78, 1.98), 1008, 528, g => {
    const paper = g.createLinearGradient(0, 0, 1008, 528);
    paper.addColorStop(0, '#e98935'); paper.addColorStop(0.28, '#ffda7e'); paper.addColorStop(1, '#f7aa36');
    g.fillStyle = paper; g.fillRect(0, 0, 1008, 528);
    const ink = '#561831';
    g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(24, 22, 960, 484);
    g.lineWidth = 2; g.strokeRect(34, 32, 940, 464);
    g.fillStyle = ink; g.textAlign = 'center';
    g.font = 'bold 35px Overpass, sans-serif'; g.fillText('M   S T R E E T      •      T U E S D A Y', 411, 90);
    g.font = 'italic 900 105px Alegreya, serif'; g.fillText('The Yellow Room', 410, 206, 714);
    g.fillRect(65, 242, 699, 87);
    g.fillStyle = '#ffdb7e'; g.font = 'bold 62px Overpass, sans-serif'; g.fillText('A D M I T   T W O', 415, 309);
    g.fillStyle = green; g.font = 'italic bold 72px Alegreya, serif';
    g.translate(440, 437); g.rotate(-0.05); g.fillText('Carol leads.', 0, 0);
    for (const sign of [-1, 1]) {
      g.save(); g.translate(-265 + sign * 25, -28 + sign * 15); g.rotate(sign * 0.25);
      g.beginPath(); g.ellipse(0, -12, 16, 30, 0, 0, Math.PI * 2); g.fill(); g.fillRect(-11, 24, 22, 14); g.restore();
    }
    g.resetTransform();
    g.setLineDash([9, 12]); g.lineWidth = 4; g.beginPath(); g.moveTo(811, 0); g.lineTo(811, 528); g.stroke();
    g.globalCompositeOperation = 'destination-out';
    for (const x of [0, 811, 1008]) for (const y of x === 811 ? [0, 528] : [264]) {
      g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.translate(910, 264); g.rotate(-Math.PI / 2); g.fillStyle = ink;
    g.font = 'bold 45px monospace'; g.fillText('Nº 0538', 0, -10);
    g.font = 'bold 36px Overpass, sans-serif'; g.fillText('DANCE  •  9 PM', 0, 41);
  });
  card.material.alphaTest = 0.5;
  return card;
}

function orchardPaper(item: 'orchard-note' | 'orchard-envelope') {
  const face = printedFace(item, new THREE.PlaneGeometry(3.79, 2.6), 1020, 700, g => {
    const paper = g.createLinearGradient(0, 0, 1020, 700);
    paper.addColorStop(0, '#f5cc91'); paper.addColorStop(0.4, '#fff2ce'); paper.addColorStop(1, '#f7dbab');
    g.fillStyle = paper; g.fillRect(0, 0, 1020, 700);
    if (item === 'orchard-note') {
      g.fillStyle = '#7ba1b8a6';
      for (let y = 94; y < 700; y += 80) g.fillRect(0, y, 1020, 3);
      g.fillStyle = '#e87c686b'; g.fillRect(57, 0, 4, 700);
      g.fillStyle = '#233f72'; g.font = 'bold italic 65px Alegreya, serif';
      const lines = ['Dear Post Office,', 'our street moved again.', 'Gran’s still at work. Please', 'send her the key or mark the',
        'way from the station.', 'You can keep the spare bit.', 'Love, Kit'];
      lines.forEach((l, i) => g.fillText(l, i === 6 ? 586 : 79 + i % 3 * 6, 88 + i * 80, i === 6 ? 395 : 893));
      g.globalCompositeOperation = 'destination-out';
      for (const x of [176, 212, 245, 281, 345, 378, 411, 448]) {
        g.beginPath(); g.ellipse(x, 699, 12, x === 176 || x === 448 ? 32 : 15, 0.18, 0, 7); g.fill();
      }
      return;
    }
    g.lineWidth = 13; g.setLineDash([38, 38]); g.strokeStyle = '#a83e33'; g.strokeRect(13, 13, 994, 674);
    g.lineDashOffset = 38; g.strokeStyle = '#2b5d70'; g.strokeRect(13, 13, 994, 674); g.setLineDash([]);
    g.fillStyle = '#9d472b'; g.fill(new Path2D('M122 265 L148 94 L164 94 L185 265 Z'));
    for (const [x, y] of [[108, 159], [189, 151], [149, 113]] as const) {
      g.fillStyle = green; g.beginPath(); g.arc(x, y, 62, 0, 7); g.fill();
      g.fillStyle = '#f54b2e'; g.beginPath(); g.arc(x, y + 8, 15, 0, 7); g.fill();
    }
    g.save(); g.translate(638, 150); g.rotate(-0.106);
    g.strokeStyle = '#b42722'; g.lineWidth = 9; g.strokeRect(-281, -75, 562, 134);
    g.fillStyle = '#b42722'; g.textAlign = 'center'; g.font = 'bold 64px monospace'; g.fillText('NO SUCH STREET', 0, 14, 524);
    g.restore();
    g.textAlign = 'center'; g.fillStyle = '#262931'; g.font = 'bold 108px Alegreya, serif';
    g.fillText('14 Orchard Place', 510, 409, 900);
    g.strokeStyle = oxblood; g.lineWidth = 3; g.beginPath(); g.moveTo(70, 444); g.lineTo(952, 444); g.stroke();
    g.fillStyle = '#233f72'; g.font = 'bold italic 77px Alegreya, serif'; g.rotate(-0.025);
    g.fillText('There was on Monday.', 490, 587, 868);
  });
  face.material.alphaTest = 0.5;
  return face;
}
