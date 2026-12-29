import * as THREE from 'three';
import type { MailShot } from '../story/director';
import { closeup } from './closeup';
import { swatch } from './wardrobe';

const red = '#b82d27', ink = '#273453', green = '#275349', brass = '#e6a733';

export function envelope(state: MailShot['mail']) {
  const paper = document.createElement('canvas');
  paper.width = 1000; paper.height = 618;
  const g = paper.getContext('2d')!;
  if (state === 'torn') {
    g.clip(new Path2D('M0 0 H727 l-9 41 12 25 -9 60 11 25 -1 57 23 -6 64 11 26 -10 45 12 33 -7 78 8 V618 H0 Z'));
  }
  const stock = g.createLinearGradient(120, 0, 350, 620);
  stock.addColorStop(0, '#fff5cb'); stock.addColorStop(1, '#f1cf93');
  g.fillStyle = stock; g.fillRect(0, 0, 1000, 618);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const draw = (path: string, color = ink, weight = 8) => {
    g.strokeStyle = color; g.lineWidth = weight;
    g.stroke(new Path2D(path));
  };
  const write = (line: string, x: number, y: number, size: number, color: string) => {
    g.save(); g.translate(x, y);
    g.font = 'italic bold ' + size + 'px serif'; g.fillStyle = color;
    for (const [i, ch] of [...line].entries()) {
      g.save(); g.translate(0, 2 * Math.sin(i * 1.3)); g.rotate(0.047 * Math.cos(i * 2.2));
      g.fillText(ch, 0, 0); g.restore();
      g.translate(g.measureText(ch).width, 0);
    }
    g.restore();
  };
  if (state === 'open') {
    for (let i = 0; i < 7; i++) draw('M0 ' + (i * 86 + 45) + 'h1000', '#87a5a3', 2.4);
    draw('M65 0V618 M70 0V618', '#cf7971', 2);
    write('Mum,', 100, 122, 77, red);
    write('could you laugh into a jar', 100, 209, 67, ink);
    write('and send it?', 100, 292, 67, ink);
    write('I’m getting it wrong.', 100, 381, 67, ink);
    write('Love, Mila', 436, 546, 74, red);
    g.translate(863, 79); g.rotate(0.1);
    draw('M0 13H92V34H0Z M10 34Q-9 44 -8 62L-5 136 Q-5 150 11 150H82 Q98 150 98 134V54Q98 40 82 34', red, 6);
    draw('M22 78v6 M68 78v6 M16 102Q42 147 76 101', ink, 7);
    return paper;
  }
  g.save();
  g.lineWidth = 19; g.setLineDash([34, 61]);
  g.strokeStyle = red; g.strokeRect(17, 17, 966, 584);
  g.lineDashOffset = -48; g.strokeStyle = ink; g.strokeRect(17, 17, 966, 584);
  g.restore();
  // The bicycle stamp is all crayon, right down to the perforations.
  g.save(); g.translate(765, 50); g.rotate(0.07);
  g.fillStyle = '#fff7db'; g.fillRect(-12, -12, 202, 151);
  g.setLineDash([6, 10]); draw('M-6 -6H183V131H-6Z', '#97603a', 4); g.setLineDash([]);
  for (const x of [36, 142]) {
    g.beginPath(); g.arc(x, 85, 31, 0, Math.PI * 2); g.strokeStyle = ink; g.lineWidth = 6; g.stroke();
  }
  draw('M36 85L66 38L92 86H36L66 38L119 33L92 86M143 85L115 16H133', red, 8);
  draw('M49 28H76 M129 9H137', ink, 7);
  g.restore();
  g.save(); g.translate(137, 213); g.rotate(-0.063);
  draw('M0 133L13 0L78 90L133 1L160 133 M229 16Q221 161 298 142Q341 133 338 14 M407 139L420 7L490 87L552 7L572 146', ink, 21);
  draw('M-17 172Q247 168 597 184', red, 7);
  g.restore();
  write('From Mila, Room Nine', 189, 505, 61, red);
  return paper;
}

export function inHand(state: MailShot['mail']) {
  const g = new THREE.Group();
  const paper = envelope(state);
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  const page = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8 * paper.height / paper.width),
    new THREE.MeshBasicMaterial({ map, toneMapped: false, alphaTest: 0.5 }));
  page.name = { free: 'bike-envelope', pinned: 'postage-due', torn: 'torn-envelope', open: 'letter-to-mum' }[state];
  g.add(page);
  if (state === 'pinned') {
    const { panel, round, finish } = swatch('brass-foot');
    panel(brass, 0.66, 0.19, 0.12, 1.4, 0.45, 0.064);
    panel(green, 0.32, 1.06, 0.12, 1.4, 0.99, 0.13);
    panel(brass, 0.42, 0.12, 0.17, 1.4, 1.42, 0.14);
    round(brass, 0.108, 0.108, 0.08, 1.4, 0.61, 0.214).rotation.x = Math.PI / 2;
    g.add(finish());
  }
  return closeup(g, true, (_, lift) => {
    g.rotation.set((1 - lift) * 0.52, 0, -0.043 + 0.085 * (1 - lift));
    g.position.y = -1.26 * (1 - lift);
  });
}

/** Bolted to the granite bench at the Siding. */
export function postalScale() {
  const { panel, round, oval, finish } = swatch('postal-scale');
  panel(ink, 1.55, 0.17, 0.96, 0, 0.085, 0);
  panel(green, 1.48, 0.3, 0.87, 0, 0.26, 0);
  panel(brass, 1.55, 0.07, 0.95, 0, 0.438, 0);
  panel(green, 0.25, 1.19, 0.26, 0.53, 1.02, -0.26);
  for (const [radius, z, color] of [[0.51, -0.16, green], [0.458, -0.068, brass], [0.414, 0, '#fff5cb']] as const) {
    round(color, radius, radius, 0.13, 0.4, 1.45, z).rotation.x = Math.PI / 2;
  }
  for (let i = -4; i <= 4; i++) {
    const theta = i * 0.48;
    panel(ink, 0.034, 0.08, 0.021, 0.4 + 0.34 * Math.sin(theta), 1.45 + 0.34 * Math.cos(theta), 0.071, -theta);
  }
  oval(red, 0.07, 0.07, 0.04, 0.4, 1.45, 0.108);
  panel(red, 0.038, 0.35, 0.028, 0.52, 1.55, 0.1, -0.91);
  panel(brass, 0.22, 0.59, 0.2, 0.31, 0.802, 0.07);
  panel(brass, 0.46, 0.1, 0.3, 0.31, 0.56, 0.07);
  panel('#ffdd99', 1.15, 0.043, 0.73, -0.173, 0.5, 0.21).name = 'pinned-mail';
  const corner = panel('#ffdd99', 0.33, 0.043, 0.29, 0.23, 0.5, 0.086);
  corner.name = 'stamp-corner';
  corner.visible = false;
  const scale = finish();
  scale.position.set(32, 0.92, 25);
  return scale;
}
