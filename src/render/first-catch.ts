import * as THREE from 'three';
import { closeup } from './closeup';
import { swatch } from './wardrobe';

const width = 960, height = 640;
const ink = '#173d87';

// Each line is a single movement of the copying pen, including the corrections.
const strokes = [
  'M102 152L107 78C174 40 187 149 103 152',
  'M178 149L213 70L234 147M188 121L226 115',
  'M259 144L256 68C321 52 334 132 257 145',
  'M333 49L328 92M328 111L328 115',
  'M73 356C153 199 384 119 638 286C751 362 809 286 808 207',
  'M808 207C707 155 729 86 650 67Q776 64 826 125Q844 67 901 48C863 135 932 179 848 220',
  'M848 220C853 413 704 454 582 434C388 500 183 461 76 382L144 365Q100 364 73 356',
  'M241 227Q309 143 378 98Q356 137 389 165Q400 117 449 108Q436 157 506 220',
  'M279 205Q303 177 324 163M305 196L343 174M416 198L427 173M445 203L448 188',
  'M190 295C181 238 248 249 239 288C235 323 194 318 190 295Z',
  'M207 277Q188 297 213 299Q229 290 207 277L207 290',
  'M282 245Q351 330 269 423M310 251Q369 316 319 391',
  'M343 359Q427 326 484 397L431 395L446 418Q369 404 343 359',
  'M327 257Q462 210 636 332Q733 391 787 325',
  'M450 459Q492 511 582 510L557 490L597 491L558 446',
  'M373 281Q403 301 376 317M429 277Q461 295 431 319M482 286Q509 304 488 324M529 301Q555 318 527 339',
  'M502 356Q521 377 499 392M560 346Q583 360 562 387M603 354Q631 378 600 404M648 369Q676 386 650 410',
  'M793 130L817 187M847 143L835 194M161 400Q175 392 196 394',
  'M85 283C36 257 101 219 103 262Q108 286 85 283ZM129 219C112 203 138 191 140 206Q142 219 129 219',
  'M117 537Q147 501 157 531Q164 544 115 579L164 576',
  'M92 572L184 523',
  'M217 518Q278 496 235 543Q275 522 262 563Q255 583 210 574',
  'M196 578L282 514',
  'M361 512L312 518L309 548C366 512 372 594 301 579',
  'M390 506L385 580L417 576M433 505L432 577Q492 565 452 539Q486 504 433 505',
  'M627 527L616 588M679 518L658 586M617 561L678 548',
  'M731 554C697 524 671 581 693 580Q710 579 730 550Q717 598 759 546L750 579Q763 543 784 545L795 578Q800 544 822 543L832 568Q846 579 871 534C864 629 808 618 851 586L895 559',
];

export function stationery(number = '01') {
  const paper = document.createElement('canvas');
  paper.width = width; paper.height = height;
  const g = paper.getContext('2d')!;
  g.fillStyle = '#fff1c6';
  g.fillRect(0, 0, width, height);
  g.fillStyle = '#95b9b9';
  for (let y = 37; y < height; y += 42) g.fillRect(0, y, width, 1.7);
  g.fillStyle = '#dc8276';
  g.fillRect(65, 0, 2, height);
  g.fillStyle = '#714231';
  g.font = 'bold 22px monospace';
  g.fillText(number + ' / UNION MARKET', 377, 34);
  for (const x of [22, width - 22]) for (let y = 20; y < height; y += 40) {
    g.fillStyle = '#866350';
    g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = ink;
  g.lineWidth = 8;
  g.lineCap = g.lineJoin = 'round';
  return { paper, g };
}

export function firstCatch() {
  const { paper, g } = stationery();
  for (const d of strokes) g.stroke(new Path2D(d));
  return paper;
}

export function pinnedFish() {
  const map = new THREE.CanvasTexture(firstCatch());
  map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.49, 1.66), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  face.name = 'stall-fish';
  face.position.set(13.86, 2.27, 4.55);
  face.rotation.z = 0.05;
  const pins = swatch('thumbtacks');
  for (const x of [-1, 1]) pins.oval('#c83531', 0.073, 0.073, 0.062, x * 1.077, 0.714, 0.04);
  face.add(pins.finish());
  return face;
}

export function copyingPen(complete: boolean) {
  return penDrawing('first-catch', stationery(), strokes, complete);
}

export function penDrawing(name: string, { paper, g }: ReturnType<typeof stationery>, lines: string[], complete: boolean, fill?: string) {
  const subject = new THREE.Group();
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.6), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  face.name = name;
  const { round, finish } = swatch('copying-pen');
  round('#efbe58', 0.059, 0.009, 0.232, 0, 0.122, 0);
  round('#ae203c', 0.071, 0.056, 0.748, 0, 0.613, 0);
  round('#ffd578', 0.074, 0.074, 0.062, 0, 0.905, 0);
  const pen = finish();
  pen.rotation.set(0.85, 0, -0.53);
  subject.add(face, pen);
  const paths = lines.map(d => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', d);
    return { line, draw: new Path2D(d), length: line.getTotalLength(), closed: d.endsWith('Z') };
  });
  const total = paths.reduce((n, p) => n + p.length, 0);
  const blank = g.getImageData(0, 0, width, height);
  let time = 0, last = -1;
  return closeup(subject, !complete, (_, lift, dt, still) => {
    subject.position.y = (lift - 1) * 0.8;
    subject.rotation.z = -0.035;
    time += dt;
    const frame = complete || still ? 48 : Math.min(48, Math.floor(time * 20));
    if (last === frame) return;
    last = frame;
    pen.visible = frame < 48;
    g.putImageData(blank, 0, 0);
    let remaining = frame * total / 48;
    for (const { line, length, draw, closed } of paths) {
      if (remaining < length && pen.visible) {
        const tip = line.getPointAtLength(remaining);
        pen.position.set(3.9 * (tip.x / width - 0.5), 2.6 * (0.5 - tip.y / height), 0.04);
        g.setLineDash([remaining, length]);
        g.stroke(draw);
        g.setLineDash([]);
        break;
      }
      if (fill && closed) {
        g.fillStyle = fill;
        g.fill(draw);
      }
      g.stroke(draw);
      remaining -= length;
    }
    map.needsUpdate = true;
  });
}
