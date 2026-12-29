/** The schoolyard railway issues a through ticket. Nico validates the other half on Saturday. */
export function snailTransfer(red: boolean, express: boolean, stamped: boolean) {
  const ticket = document.createElement('canvas');
  ticket.width = 940; ticket.height = 430;
  const g = ticket.getContext('2d')!;
  const ink = '#2b3440', paper = '#ffdfa1', scarlet = '#b02732', blue = '#20589a';
  const disc = (x: number, y: number, r: number, color: string) => {
    g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  const type = (text: string, x: number, y: number, size: number, color = ink) => {
    g.font = '900 ' + size + 'px sans-serif'; g.fillStyle = color;
    g.textAlign = 'center'; g.fillText(text, x, y);
  };
  g.fillStyle = paper; g.fillRect(0, 0, 940, 430);
  g.lineWidth = 7; g.strokeStyle = ink; g.strokeRect(27, 21, 886, 388);
  g.fillStyle = ink; g.fillRect(28, 22, 884, 88);
  type('CHALK RAILWAY', 365, 88, 63, paper);
  type('NO. 09', 817, 82, 43, paper);
  type(express ? 'EXPRESS' : 'LOCAL', 365, 231, 49);
  type('LEAF  ⇄  DAISY', 365, 366, 51);
  g.setLineDash([7, 12]); g.strokeStyle = ink; g.lineWidth = 4;
  g.beginPath(); g.moveTo(721, 110); g.lineTo(721, 407); g.stroke();
  g.setLineDash([]);
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s < 0 ? 133 : 594, 220);
    g.scale(-s * 0.91, 0.91);
    const paint = (s < 0) === red ? scarlet : blue;
    g.fillStyle = ink;
    g.fill(new Path2D('M-100 53 Q-85 40 -54 35 L40 31 Q59 30 56 3 Q70 -32 88 -5 Q100 38 71 54 Q24 81 -100 53'));
    for (const x of [58, 85]) {
      g.lineWidth = 6; g.beginPath(); g.moveTo(73, 5); g.lineTo(x, -31); g.stroke(); disc(x, -31, 9, ink);
    }
    disc(-9, -7, 63, paint);
    g.beginPath(); g.lineWidth = 10; g.lineCap = 'round'; g.strokeStyle = '#f7f2d8';
    for (let i = 0; i < 100; i++) g.lineTo(-9 + 0.54 * i * Math.sin(0.119 * i), -7 + 0.54 * i * Math.cos(0.119 * i));
    g.stroke(); g.restore();
  }
  g.save(); g.translate(817, 260); g.rotate(-Math.PI / 2);
  if (stamped) {
    g.rotate(-0.1); g.strokeStyle = scarlet; g.lineWidth = 8; g.strokeRect(-131, -45, 262, 90);
    type('RETURN', 0, 18, 49, scarlet);
  } else type('ONE WAY', 0, 18, 45);
  g.restore();
  g.globalCompositeOperation = 'destination-out';
  for (const edge of [0, 940]) for (let y = 12; y < 430; y += 29) disc(edge, y, 10, ink);
  for (const y of [0, 430]) disc(721, y, 29, ink);
  if (stamped) disc(883, 369, 19, ink);
  return ticket;
}
