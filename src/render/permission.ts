import type { Permission } from '../story/permission';

type Pen = CanvasRenderingContext2D;
const blue = '#193e64', red = '#ae2d28', black = '#38293c';

function spectacles(g: Pen, x: number, y: number, scale: number, nines = false) {
  g.save();
  g.translate(x, y); g.rotate(nines ? 0.06 : -0.08); g.scale(scale, scale);
  g.strokeStyle = g.fillStyle = nines ? red : blue;
  g.lineWidth = 8;
  g.stroke(new Path2D('M-18 -4 Q0 -19 19 -4 M-100 -13 L-126 -32 Q-152 -39 -148 -12 M101 -10 L129 -29 Q151 -37 148 -10'));
  for (const side of [-1, 1]) {
    g.beginPath(); g.ellipse(side * 60, 0, 42, 40, 0.13 * side, 0, Math.PI * 2); g.stroke();
    if (nines) {
      g.font = 'italic bold 71px Alegreya, serif';
      g.fillText('9', side * 60 - 16, 20);
    }
  }
  g.restore();
}

function cancel(g: Pen, p: Permission) {
  g.fillStyle = blue; g.font = 'bold 36px Overpass, sans-serif';
  g.fillText('COLLECT ON NINTH BIRTHDAY', 76, 171);
  g.font = 'bold 100px Alegreya, serif'; g.fillText('10:10', 76, 268);
  g.font = 'italic 60px Alegreya, serif'; g.fillText(p.signed, 89, 338, 430);
  g.save(); g.translate(685, 235); g.rotate(-0.19);
  g.fillStyle = g.strokeStyle = red; g.lineWidth = 9;
  g.strokeRect(-242, -72, 484, 133); g.lineWidth = 3; g.strokeRect(-230, -60, 460, 109);
  g.font = 'bold 74px Overpass, sans-serif'; g.fillText('CANCELLED', -211, 23, 425);
  for (let i = 0; i < 680; i++) {
    g.fillStyle = '#dde9db8f'; g.fillRect((i * 97) % 480 - 240, (i * i * 1.37) % 132 - 71, 3, 3);
  }
  g.restore();
  g.font = 'bold 31px Overpass, sans-serif'; g.fillText('INSTRUCTIONS FOR THE DRIVER', 77, 406);
  if (!p.answered) return;
  g.fillStyle = red; g.font = 'italic bold 79px Alegreya, serif'; g.fillText('STAY FOR CAKE', 100, 504, 712);
  g.strokeStyle = red; g.lineWidth = 6; g.stroke(new Path2D('M108 519 Q469 497 735 511'));
}

function lunch(g: Pen, answer: boolean) {
  g.fillStyle = blue; g.font = 'italic bold 67px Alegreya, serif';
  g.fillText('I got off the train.', 83, 184);
  g.fillText('You don’t have to get on.', 83, 265, 823);
  g.fillText('Nico Park', 592, 337);
  if (!answer) return;
  g.fillStyle = g.strokeStyle = red; g.lineWidth = 7; g.font = 'italic 58px Alegreya, serif';
  g.fillText('I’ll save you a piece.', 82, 425); g.fillText('Which end do you like?', 82, 498, 525);
  g.stroke(new Path2D('M712 446 l-1 58 197 1 -27 -91 -167 32 165 -31 M713 476 l179 -4 M625 491 Q621 409 691 433 l-24 -21 M691 433 l-34 11'));
  g.lineWidth = 12; g.strokeStyle = '#b85c3a';
  g.stroke(new Path2D('M710 440 q12 -29 27 -6 q15 -33 30 -6 q15 -30 27 -6 q16 -29 27 -7 q18 -30 29 -5 q18 -26 33 0'));
}

export function bellSurname(g: Pen) {
  g.fillStyle = black; g.font = 'italic 75px Alegreya, serif';
  g.fillText('ell', 556, 204);
  g.lineWidth = 8; g.strokeStyle = black;
  g.stroke(new Path2D('M472 214 Q479 148 492 133 C560 107 579 151 480 168 C411 182 516 250 546 203 Q562 160 478 167'));
  g.beginPath(); g.arc(486, 167, 11, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(477, 151, 4, 0, Math.PI * 2); g.fill();
}

export function bellSignature(g: Pen) {
  bellSurname(g);
  g.fillText('Niles', 270, 204, 168);
  spectacles(g, 161, 168, 0.67); spectacles(g, 786, 168, 0.85);
}

function original(g: Pen, answer: boolean) {
  bellSignature(g);
  g.fillStyle = blue; g.font = 'italic bold 57px Alegreya, serif';
  g.fillText('Dad signed for my trip.', 81, 296);
  g.fillText('He never signed for yours.', 81, 361);
  g.fillText('Birdie Bell', 92, 476);
  if (answer) spectacles(g, 697, 467, 1.42, true);
}

export function permissionSlip(p: Permission) {
  const paper = document.createElement('canvas');
  paper.width = 1000; paper.height = 574;
  const g = paper.getContext('2d')!;
  const wash = g.createLinearGradient(0, 0, 1000, 0);
  const color = p.kind === 'nico' ? '#ffefc7' : '#d8e9eb';
  wash.addColorStop(0, color); wash.addColorStop(0.49, color);
  wash.addColorStop(0.5, p.kind === 'nico' ? '#e8d1a8' : '#bcd2d7'); wash.addColorStop(0.513, color);
  g.fillStyle = wash; g.fillRect(0, 0, 1000, 574);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = blue; g.lineWidth = 4; g.strokeRect(42, 24, 920, 525);
  g.fillStyle = blue; g.fillRect(42, 24, 920, 73);
  g.fillStyle = '#fff9de'; g.font = 'bold 44px Overpass, sans-serif';
  g.fillText('ROOM NINE', 76, 79); g.fillText('ADA BELL', 720, 79);
  for (let i = 0; i < 13; i++) {
    g.fillStyle = '#70604680'; g.beginPath(); g.arc(17, 32 + i * 42, 9, 0, 7); g.fill();
  }
  g.fillStyle = '#60719b5e';
  for (let y = 110; y < 535; y += 68) g.fillRect(59, y, 885, 2);
  if (p.kind === 'cancel') cancel(g, p);
  else if (p.kind === 'nico') lunch(g, p.answered);
  else original(g, p.answered);
  return paper;
}
