import type { Build } from '../rules/character';

/** A pair of coat cuffs, with a gold stitch through each knot after the favor. */
export function twoCuffs(healer: Build, patient: Build, kept: boolean) {
  const card = document.createElement('canvas');
  card.width = 840; card.height = 372;
  card.setAttribute('aria-hidden', 'true');
  const g = card.getContext('2d')!;
  g.fillStyle = '#30211e';
  g.fillRect(0, 0, card.width, card.height);
  g.lineCap = 'round';
  function cord(path: string) {
    const twist = new Path2D(path);
    for (const [ink, width, offset] of [['#330e1c', 22, 4], ['#990e29', 19, 0], ['#ef344b', 13, -2], ['#ff9282', 4, -5]] as const) {
      g.save();
      g.translate(0, offset);
      g.lineWidth = width;
      g.strokeStyle = ink;
      if (width === 4) g.setLineDash([7, 5]);
      g.stroke(twist);
      g.restore();
    }
  }
  function cuff(who: Build, x: number, y: number, angle: number) {
    g.save();
    g.translate(x, y); g.rotate(angle);
    g.shadowColor = '#120815ac'; g.shadowBlur = 16; g.shadowOffsetX = 9;
    g.fillStyle = who.look.cloth;
    g.fillRect(-200, -300, 400, 630);
    g.shadowColor = 'transparent';
    for (let i = -198; i < 200; i += 6) {
      g.fillStyle = '#160b2428'; g.fillRect(i, -300, 3, 630);
      g.fillStyle = '#fff5ab17'; g.fillRect(-200, i, 400, 2);
    }
    g.fillStyle = who.look.accent;
    g.fillRect(-200, 101, 400, 42);
    g.strokeStyle = '#f4cb85'; g.lineWidth = 4; g.setLineDash([10, 10]);
    g.strokeRect(-203, 109, 406, 25);
    g.setLineDash([]);
    g.fillStyle = '#f3dfb6'; g.fillRect(-140, -127, 280, 65);
    g.strokeStyle = '#865846'; g.lineWidth = 2; g.setLineDash([6, 6]);
    g.strokeRect(-134, -121, 268, 53);
    g.setLineDash([]);
    g.fillStyle = '#381e29'; g.textAlign = 'center';
    g.font = 'bold 41px serif';
    g.fillText(who.name.split(' ')[0]!, 0, -81, 247);
    cord('M-195 27 Q-84 12 0 28 T195 16');
    cord('M-196 7 Q-120 52 0 19 T195 41');
    cord('M-123 88 C-81 91 7 -64 30 15 S-33 63 -22 14 Q-5 -40 40 34 T110 77');
    cord('M-14 48 Q9 30 21 1');
    if (kept) {
      g.strokeStyle = '#ffda70'; g.lineWidth = 6;
      g.stroke(new Path2D('M-22 8 L12 45 M-9 2 L23 34'));
    }
    g.restore();
  }
  cuff(healer, 205, 188, -0.14);
  cuff(patient, 637, 184, 0.12);
  return card;
}
