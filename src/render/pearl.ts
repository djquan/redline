import * as THREE from 'three';
import type { WhalePage } from '../story/lending-library';
import { closeup, printedFace } from './closeup';

const ink = '#172a4b', paper = '#fff0c6', orange = '#e24b2c', yellow = '#ffbd41', sea = '#329eab';

/** The same illustration, first in printer's ink and then in Winnie's left hand. */
function drawing(g: CanvasRenderingContext2D, page: WhalePage) {
  const reply = page.startsWith('reply-'), route = page.replace('reply-', '');
  const line = (d: string, fill?: string, stroke = ink, weight = 8) => {
    const p = new Path2D(d);
    if (fill) { g.fillStyle = fill; g.fill(p); }
    g.strokeStyle = stroke; g.lineWidth = weight; g.stroke(p);
  };
  const dot = (x: number, y: number, r: number, color: string) => {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = color; g.fill();
  };
  const text = (str: string, size: number, y: number, color: string) => {
    g.font = 'bold ' + size + 'px Georgia, serif';
    g.fillStyle = color; g.textAlign = 'center'; g.fillText(str, 430, y);
  };
  g.fillStyle = ink; g.fillRect(0, 0, 860, 720);
  g.fillStyle = paper; g.fillRect(15, 14, 830, 692);
  g.fillStyle = reply ? '#ffcc96' : '#97ded8'; g.fillRect(38, 134, 784, 474);
  text(page === 'post' ? 'A Letter for Pearl' : reply ? 'Dear Winnie,' : 'Dear Pearl,', 82, 105, reply ? '#64375c' : ink);
  g.save(); g.beginPath(); g.rect(38, 134, 784, 474); g.clip();
  g.lineJoin = 'round'; g.lineCap = 'round';
  dot(175, 255, 77, reply ? orange : yellow);
  for (let i = 0; i < 4; i++) {
    const y = 357 + 80 * i;
    line('M14 ' + y + 'q60 -56 121 0' + 't121 0'.repeat(6) + 'v100H14Z', [sea, '#2582a4', '#256794', ink][i], paper, 5);
  }
  g.save();
  if (reply) { g.translate(860, 0); g.scale(-1, 1); }
  line('M108 285Q162 281 188 338Q200 266 290 254Q287 330 215 356C330 486 394 253 588 292C755 321 784 522 601 543Q269 584 176 366Q110 365 108 285Z', ink);
  line('M288 472Q432 554 688 437Q691 538 512 546Q370 551 288 472Z', '#6bbabb', ink, 6);
  line('M525 448Q511 516 406 502Q440 442 525 448', '#335481');
  dot(609, 389, 26, paper); dot(617, 393, 15, ink); dot(622, 386, 5, paper);
  line('M649 428Q671 448 716 426', undefined, paper, 6);
  for (let i = 0; i < 3; i++) line('M' + (315 + i * 39) + ' ' + (400 - 21 * i) + 'l19 -7', undefined, '#6490b4', 7);
  if (route === 'song') {
    for (const [x, y] of [[335, 284], [443, 243], [533, 211]] as const) {
      dot(x, y, 17, orange); line('M' + (x + 12) + ' ' + y + 'v-58l28 13', undefined, orange, 10);
    }
  } else if (route === 'tram') {
    line('M344 198h208v80H344Z', orange);
    line('M338 190h222', undefined, ink, 15);
    for (const x of [371, 421, 471, 521]) { g.fillStyle = paper; g.fillRect(x - 15, 213, 30, 32); }
    for (const x of [381, 512]) dot(x, 287, 16, ink);
  } else if (route === 'sub') {
    line('M440 233v-55h30', undefined, ink, 16);
    line('M375 209h133a40 40 0 0 1 0 80H375Q301 250 375 209Z', yellow);
    for (const x of [395, 449, 503]) { dot(x, 248, 16, ink); dot(x, 248, 9, paper); }
  } else if (route === 'gull') {
    line('M334 242Q346 208 414 224Q351 163 406 151L466 208Q512 164 532 201Q567 253 452 250Z', paper);
    dot(516, 200, 6, ink);
    line('M539 207l47 10 -48 12Z', yellow);
  } else if (route === 'boat') {
    line('M326 232L443 278L558 232L501 304H386Z', paper);
    line('M404 258L448 164L486 259L443 278Z', orange);
  } else {
    line('M351 182H512V288H351Z M351 182L430 242L512 182', paper);
    dot(431, 241, 15, orange);
  }
  g.restore();
  line('M22 561q52 -36 103 0' + 't103 0'.repeat(7) + 'v89H22Z', '#164975', paper, 7);
  g.restore();
  text(page === 'post' ? 'CHAPTER ONE' : reply ? '2   ·   FRIDAY' : '1   ·   THURSDAY', 47, 675, ink);
}

export function whalePage(page: WhalePage) {
  const book = new THREE.Group();
  book.add(printedFace('pearl-' + page, new THREE.PlaneGeometry(3.65, 3.06), 860, 720, g => drawing(g, page)));
  return closeup(book, true, (_, lift) => {
    book.position.y = lift - 1;
    book.rotation.set(0.24 * (1 - lift), (page === 'post' ? -1 : 1) * 0.78 * (1 - lift), -0.023);
  });
}
