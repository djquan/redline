import * as THREE from 'three';
import type { NewspaperShot } from '../story/director';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { closeUp, e, frame, turn, type Performer } from './performance';

const ink = '#202432', red = '#a13238', blue = '#2f556c';

/** All text on the page belongs to this edition. The rain runs through the ink at the fold. */
function newsprint(g: CanvasRenderingContext2D) {
  const paper = g.createLinearGradient(0, 0, 0, 900);
  for (const [at, color] of [[0, '#f6eed7'], [0.507, '#f1e8d0'], [0.511, '#cdbea5'], [0.525, '#fff6dc'], [1, '#dfceb0']] as const) paper.addColorStop(at, color);
  g.fillStyle = paper; g.fillRect(0, 0, 1140, 900);
  for (let i = 1; i < 5000; i++) {
    g.fillStyle = i % 2 ? '#885d4416' : '#ffffff52';
    g.fillRect((i * 4231) % 1140, (i * 239) % 900, 1 + i % 5, 1 + i % 3);
  }
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.font = 'bold 110px Georgia, serif';
  g.fillText('The Passenger', 570, 127);
  g.fillRect(52, 153, 1036, 9);
  g.fillRect(52, 169, 1036, 3);
  g.fillRect(52, 259, 1036, 4);
  g.fillRect(52, 748, 1036, 6);
  g.fillRect(52, 855, 1036, 4);
}

function umbrella(g: CanvasRenderingContext2D) {
  g.save();
  g.beginPath(); g.rect(721, 295, 366, 413); g.clip();
  g.fillStyle = blue; g.fillRect(721, 295, 366, 413);
  g.fillStyle = '#b2c5be';
  for (let x = 716; x < 1090; x += 44) {
    const h = 108 + Math.sin(x * 17) * 52;
    g.fillRect(x, 715 - h, 44, h);
    g.fillStyle = blue;
    for (let i = 0; i < 3; i++) g.fillRect(x + 5, 729 - h + i * 29, 23, 12);
    g.fillStyle = '#b2c5be';
  }
  g.strokeStyle = '#fcf1d3'; g.lineWidth = 4; g.beginPath();
  for (let x = 736; x < 1190; x += 21) for (let y = 257 + x % 57; y < 706; y += 75) {
    g.moveTo(x, y); g.lineTo(x - 18, y + 38);
  }
  g.stroke(); g.translate(913, 481); g.rotate(-0.19);
  g.lineWidth = 16; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -132); g.lineTo(0, 128); g.arc(-36, 128, 36, 0, Math.PI); g.stroke();
  g.fillStyle = red; g.lineWidth = 8;
  g.beginPath(); g.moveTo(-152, 0); g.bezierCurveTo(-122, -156, 121, -156, 152, 0);
  for (let i = 0; i < 4; i++) g.quadraticCurveTo(114 - 76 * i, -32, 76 - 76 * i, 0);
  g.closePath(); g.fill(); g.stroke();
  for (const side of [-1, 1]) {
    g.beginPath(); g.moveTo(0, -115); g.quadraticCurveTo(side * 69, -96, side * 76, -2); g.stroke();
  }
  g.restore();
}

function front(g: CanvasRenderingContext2D, bulletin: string, air: boolean) {
  newsprint(g);
  g.fillStyle = red;
  g.font = 'bold 56px monospace';
  g.fillText(air ? 'THURSDAY  •  SECOND EDITION' : 'THURSDAY  •  FIRST EDITION', 570, 233);
  umbrella(g);
  g.fillStyle = ink;
  g.font = 'bold 89px Georgia, serif';
  (air ? ['A STREET OF', 'UMBRELLAS', 'IN CAR SIX'] : ['RAIN IN', 'CAR SIX']).forEach((line, i) => {
    g.fillText(line, 368, (air ? 383 : 476) + 99 * i, 618);
  });
  if (!air) {
    g.font = 'bold 64px Georgia, serif'; g.fillText('POSSIBLE', 368, 373);
    g.strokeStyle = red; g.lineWidth = 10;
    g.beginPath(); g.moveTo(183, 364); g.lineTo(557, 327); g.lineTo(178, 346); g.stroke();
  }
  g.font = 'italic bold 62px Georgia, serif';
  g.fillText('By Len Reed', 368, 686);
  g.fillStyle = blue;
  g.font = 'bold 58px sans-serif';
  g.fillText(bulletin, 570, 826, 1010);
}

function note(g: CanvasRenderingContext2D) {
  newsprint(g);
  g.font = 'bold 54px monospace';
  g.fillText('THURSDAY  •  LETTERS', 570, 233);
  g.fillStyle = '#632f37';
  g.translate(554, 450); g.rotate(-0.067);
  g.font = 'italic bold 108px Georgia, serif';
  g.fillText('It’s raining, Len.', 0, 8, 986);
  g.fillText('Your turn.', 0, 156);
  g.font = 'italic 95px Georgia, serif';
  g.fillText('Vi', 328, 260);
  g.strokeStyle = '#803b44'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(239, 278); g.quadraticCurveTo(379, 257, 434, 277); g.stroke();
}

function extra(g: CanvasRenderingContext2D, headlines: [string, string]) {
  newsprint(g);
  g.font = 'bold 54px monospace'; g.fillStyle = red;
  g.fillText('★   LATE EDITION   ★', 570, 233);
  g.fillStyle = ink;
  g.font = 'bold 116px Georgia, serif';
  g.fillText(headlines[0], 570, 409, 1016);
  g.fillText(headlines[1], 570, 566, 1016);
  g.fillStyle = blue; g.font = 'italic bold 63px Georgia, serif';
  g.fillText('Weather by Len & Violet Reed', 570, 694, 1010);
  g.font = 'bold 53px monospace';
  g.fillText('RAIN ON BOTH SIDES', 570, 822);
}

export function thursdayPaper(shot: NewspaperShot) {
  const group = new THREE.Group();
  const name = shot === 'window-note' ? 'violet-note' : 'latePaper' in shot ? 'late-paper' : 'thursday-paper';
  const face = printedFace(name, new THREE.PlaneGeometry(3.84, 3.03), 1140, 900,
    shot === 'window-note' ? note : 'latePaper' in shot ? g => extra(g, shot.latePaper) : g => front(g, shot.thursday, shot.publicCall));
  group.add(face);
  return closeup(group, true, (_, lift) => {
    group.position.y = -1.7 * (1 - lift);
    group.rotation.set(0.42 * (1 - lift), 0, shot === 'window-note' ? 0.03 : -0.018);
  });
}

type Beat = 'violet-reads' | 'late-edition' | 'len-reads' | 'violet-replies' | 'whistle-home';

/** Violet stays on the platform. Len comes forward only as far as the sill. */
export function weatherDesk(beat: Beat, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const violet = cast.get('extra-violet')?.actor;
  if (!violet) return;
  const station = beat === 'violet-reads';
  const len = station ? undefined : cast.get('extra-len')?.actor;
  if (!station && !len) return;
  const holder = len ?? violet;
  const resetVi = violet.takeMark(station ? 20.6 : 7.36, station ? 16.35 : 6.61, station ? 0.78 : 1.24, {});
  const resetLen = len?.takeMark(9.12, 6.95, -0.45, {});
  const doors = len ? ['doors-left', 'doors-right'].map(name => set.getObjectByName(name)!).map((door, i) => {
    const old = door.position.x;
    door.position.x = (i === 0 ? -1 : 1) * 1.42;
    return () => { door.position.x = old; };
  }) : [];
  const print = printedFace('folded-passenger', new THREE.PlaneGeometry(0.94, 0.74), 456, 360, g => {
    g.scale(0.4, 0.4);
    if (len) note(g);
    else {
      newsprint(g); umbrella(g);
      g.font = 'bold 72px serif';
      g.fillText('THURSDAY', 570, 241);
      g.fillText('WEATHER', 359, 448);
      g.fillText('Len Reed', 359, 587);
    }
  });
  print.material.side = THREE.DoubleSide;
  holder.root.add(print);
  const read = turn(holder, 'head', e(0.38, 0, 0.04), e(-0.07, station ? -0.27 : -0.45, -0.08));
  const lift = len ? turn(holder, 'upperarml', e(2.01, 0, -0.45), e(1.6, 0, -0.44))
    : turn(holder, 'upperarmr', e(2.05, 0, 0.61), e(1.68, 0, 0.58));
  const join = beat === 'whistle-home' ? turn(violet, 'head', e(0.1, 0.13, 0), e(-0.18, 0.19, -0.13)) : undefined;
  const grip = holder.root.getObjectByName(len ? 'handl' : 'handr')!;
  const offset = len ? new THREE.Vector3(-0.12, -0.16, 0.34) : new THREE.Vector3(0.38, -0.13, 0.045);
  if (len) at.set(8.32, 1.22, 6.96);
  else at.set(20.48, 1.12, 16.4);
  let elapsed = 0;
  return closeUp(cast, len ? [violet, len] : [violet], {
    framing: len ? frame(4.6, 3.98) : frame(3.88, 3.48), nameSide: 'above',
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      const glance = beat === 'late-edition' ? 0 : beat === 'violet-replies' ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.49, 1.14);
      join?.(THREE.MathUtils.smoothstep(elapsed, 0.8, 1.45));
      read(join ? 1 - 0.38 * THREE.MathUtils.smoothstep(elapsed, 0.9, 1.36) : glance);
      lift(join ? 0.08 : 1 - glance * 0.63);
      holder.root.worldToLocal(grip.getWorldPosition(print.position));
      print.rotation.set(-0.44, len ? 0.56 : 0.75, (len ? 1 : -1) * (0.08 + 0.07 * glance), 'YXZ');
      print.position.add(offset);
    },
    dispose() { print.removeFromParent(); release(print); resetLen?.(); resetVi(); for (const restore of doors) restore(); },
  });
}
