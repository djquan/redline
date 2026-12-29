import * as THREE from 'three';
import type { Load } from '../story/hill-map';
import { closeup, printedFace } from './closeup';

const marks = {
  flock: { label: 'High pasture', x: 202, y: 232, path: 'M445 439 Q336 422 339 340 T202 232' },
  seed: { label: 'Seed boxes', x: 787, y: 411, path: 'M445 439 Q498 370 588 428 T787 411' },
  plates: { label: 'Linn’s loft', x: 656, y: 197, path: 'M445 439 Q521 406 516 326 T656 197' },
};

/** A fold through the village clock. The work party carries the same sheet back. */
export function hillMap(load: Load) {
  const paper = new THREE.Group();
  const mark = marks[load], red = '#b12321', ink = '#423539', blue = '#4e8986';
  paper.add(printedFace('hill-map-' + load, new THREE.PlaneGeometry(3.9, 2.65), 975, 662, g => {
    const line = (path: string, color: string, width: number) => {
      g.strokeStyle = color; g.lineWidth = width; g.stroke(new Path2D(path));
    };
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#ffebbb'; g.fillRect(0, 0, 975, 662);
    // Contours above the flood line.
    for (let i = 0; i < 5; i++) {
      g.save(); g.translate(0, 23 * i);
      line('M-5 155 Q194 7 361 117 T677 100 T1002 111', '#dfbe83', 3);
      line('M-5 302 Q169 250 222 330 T541 337 T995 303', '#dfbe83', 3);
      g.restore();
    }
    const water = 'M0 438 Q172 418 308 500 T684 497 T975 455';
    g.fillStyle = '#88b9b1'; g.fill(new Path2D(water + 'V670H0Z'));
    line(water, blue, 7);
    for (const [x,y] of [[77,506],[121,562],[273,577],[497,562],[658,581],[795,513],[877,560]] as const) {
      g.save(); g.translate(x,y); line('M0 0 q14 14 28 0 q14 14 28 0', '#edf1d1', 6); g.restore();
    }
    for (const [x,y] of [[57,298],[95,343],[133,280],[263,225],[308,207],[414,160],[600,238],[844,190],[878,231],[912,170]] as const) {
      g.save(); g.translate(x,y); line('M0 0 V-40', ink, 7);
      g.fillStyle = '#52704e'; g.fill(new Path2D('M-25 -9 L-10 -32 L-19 -32 L0 -74 L19 -32 L10 -32 L25 -9Z'));
      g.restore();
    }
    // Bridge sleepers, the road up through the houses, and the clock at ten past.
    line('M356 661 L445 439', ink, 44);
    line('M356 661 L445 439', '#f7cd83', 32);
    g.setLineDash([5, 17]); line('M356 661 L445 439', '#906341', 32); g.setLineDash([]);
    for (const [x,y] of [[235,413],[383,277],[457,228],[590,351],[693,264],[762,251]] as const) {
      g.save(); g.translate(x,y);
      g.fillStyle = '#fffae3'; g.fillRect(-23,-43,46,43);
      line('M-23 -39 V0 H23 V-39 M0 -14 V0', ink, 5);
      g.fillStyle = '#9d4d38'; g.fill(new Path2D('M-35 -36 L0 -69 L35 -36Z')); g.restore();
    }
    line('M410 385 V319 H460 V385 Z',ink,6);
    g.fillStyle = '#fff3d1'; g.beginPath(); g.arc(435,308,39,0,Math.PI*2); g.fill(); g.stroke();
    line('M418 296 L435 309 L459 295', ink, 6);
    g.setLineDash([9, 19]); line(mark.path, red, 11); g.setLineDash([]);
    g.save(); g.translate(mark.x, mark.y);
    line('M-32 -34 L33 32 M34 -31 L-27 37', '#ffeccd', 28);
    line('M-32 -34 L33 32 M34 -31 L-27 37', red, 15);
    g.restore();
    g.textAlign = 'center'; g.font = 'bold 64px Georgia, serif';
    g.fillStyle = ink; g.fillText('Low Fell', 195, 95);
    const labelX = load === 'flock' ? 218 : 775, labelY = load === 'seed' ? 333 : load === 'flock' ? 167 : 123;
    g.font = 'bold italic 62px Georgia, serif';
    g.strokeStyle = '#ffebbb'; g.lineWidth = 23; g.strokeText(mark.label, labelX, labelY, 372);
    g.fillStyle = red; g.fillText(mark.label, labelX, labelY, 372);
    const fold = g.createLinearGradient(451, 0, 515, 0);
    fold.addColorStop(0,'#532f1600'); fold.addColorStop(0.54,'#532f1633'); fold.addColorStop(0.55,'#fffbd668'); fold.addColorStop(1,'#fffbd600');
    g.fillStyle = fold; g.fillRect(451,0,64,662);
    g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(19,19,937,624);
  }));
  return closeup(paper, true, (_, lift) => {
    paper.rotation.set(0.44 * (1 - lift), 0, -0.034);
    paper.position.y = lift - 1;
  });
}
