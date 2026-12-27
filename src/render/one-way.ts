import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { ridersHand } from './handwriting';
import { closeup } from './closeup';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { tinRelief } from './uniform';

const red = '#a42538', paper = '#f7e6bc', ink = '#282337';

function fare(g: CanvasRenderingContext2D) {
  g.fillStyle = red;
  g.fillRect(0, 0, 768, 79);
  g.fillRect(0, 312, 768, 63);
  g.fillStyle = paper;
  g.font = '800 46px Overpass, sans-serif';
  g.fillText('RED  LINE', 43, 58);
  g.font = '800 33px Overpass, sans-serif';
  g.fillText('ONE  WAY', 410, 56);
  g.font = 'bold 29px monospace';
  g.fillText('Nº 000847', 42, 354);
  g.fillText('KEEP THIS TICKET', 299, 354);
  g.fillStyle = ink;
  g.font = '800 61px Overpass, sans-serif';
  g.fillText('Farragut North', 116, 172, 436);
  g.fillText('Thornwood', 116, 266);
  g.fillStyle = red;
  g.fillRect(65, 153, 15, 92);
  for (const y of [151, 244]) {
    g.fillStyle = ink; g.beginPath(); g.arc(72, y, 21, 0, Math.PI * 2); g.fill();
    g.fillStyle = paper; g.beginPath(); g.arc(72, y, 12, 0, Math.PI * 2); g.fill();
  }
  g.save();
  g.translate(688, 280); g.rotate(-Math.PI / 2);
  g.fillStyle = ink; g.font = '900 79px monospace';
  g.fillText('8:47', 0, 0);
  g.restore();
}

/** The last P doubles back under the word. The player notices it on the second page. */
function warning(g: CanvasRenderingContext2D) {
  g.fillStyle = '#87705438';
  for (const y of [156, 305]) g.fillRect(38, y, 688, 3);
  g.save();
  g.translate(101, 31); g.transform(1, -0.056, -0.12, 1, 0, 0);
  g.strokeStyle = '#273055'; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 11;
  g.translate(-36, 15);
  ridersHand(g, 'DON’T FALL');
  g.translate(105, 145);
  ridersHand(g, 'ASLEEP');
  g.restore();
}

function face(back: boolean) {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 374;
  const g = c.getContext('2d')!;
  g.fillStyle = paper; g.fillRect(0, 0, c.width, c.height);
  if (back) warning(g); else fare(g);
  const fold = g.createLinearGradient(351, 0, 401, 0);
  fold.addColorStop(0, '#65401f00'); fold.addColorStop(0.49, '#65401f33');
  fold.addColorStop(0.54, '#fff9da4d'); fold.addColorStop(1, '#fff9da00');
  g.fillStyle = fold; g.fillRect(351, 0, 50, 374);
  g.fillStyle = '#48342b66';
  for (let y = 17; y < 373; y += 18) g.fillRect(back ? 168 : 595, y, 4, 9);
  g.globalCompositeOperation = 'destination-out';
  for (const x of [0, 768]) {
    g.beginPath(); g.arc(x, 187, 26, 0, Math.PI * 2); g.fillStyle = '#000'; g.fill();
    for (let y = 0; y <= 374; y += 17) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const side = new THREE.Mesh(new THREE.PlaneGeometry(3.65, 1.777), new THREE.MeshBasicMaterial({ map, toneMapped: false, alphaTest: 0.5 }));
  if (back) side.rotation.y = Math.PI;
  return side;
}

export function readTicket() {
  const ticket = new THREE.Group();
  ticket.name = 'one-way-ticket';
  ticket.add(face(false), face(true));
  let reverse = false, progress = 0;
  const view = closeup(ticket, true, (_, lift, dt, still) => {
    if (reverse) progress = still ? 1 : Math.min(1, progress + dt * 2.45);
    ticket.rotation.set(0.14 * (1 - lift), Math.PI * THREE.MathUtils.smoothstep(progress, 0, 1), -0.054, 'YXZ');
    ticket.position.y = -1.53 * (1 - lift);
  });
  return { view, page(line: number) { reverse = line > 1; } };
}

export function coldPocket(badge: boolean, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, pip: Actor, player: Actor) {
  const { x, z } = pip.root.position;
  const left = pip.takeMark(x - 0.54, z + 0.54, 1.49, {});
  const right = player.takeMark(x + 0.54, z - 0.54, 0.04, {});
  const item = badge ? tinRelief() : face(false);
  if (item instanceof THREE.Mesh) {
    item.name = 'cold-pocket';
    item.scale.setScalar(0.236);
    item.material.side = THREE.DoubleSide;
  }
  pip.root.add(item);
  const hand = pip.root.getObjectByName('handl')!;
  const offer = turn(pip, 'upperarml', e(2.23, 0, -0.38), e(1.56, 0, -0.49));
  const bend = turn(pip, 'lowerarml', e(0.08, 0, 1.25), e(0.03, 0, 0.29));
  const eyes = turn(pip, 'head', e(0.18, 0.06), e(-0.23, 0.45));
  const glance = turn(player, 'head', e(-0.11, -0.46), e(0.21, -0.31));
  at.set(x, 1.08, z);
  let t = 0;
  return closeUp(cast, [pip, player], {
    nameSide: 'above', framing: frame(3.81, 3.34),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const beat = THREE.MathUtils.smoothstep(t, 0.14, 0.95);
      offer(beat); bend(beat); eyes(THREE.MathUtils.smoothstep(t, 0.78, 1.41)); glance(beat);
      hand.getWorldPosition(item.position).sub(pip.root.position);
      item.position.x += 0.16; item.position.y += 0.09; item.position.z += 0.16;
      item.rotation.set(-0.55, 0.84, -0.48 + 0.36 * beat, 'YXZ');
    },
    dispose() { item.removeFromParent(); release(item); left(); right(); },
  });
}
