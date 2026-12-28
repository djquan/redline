import * as THREE from 'three';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { crayons, swatch } from './wardrobe';

type Crayon = CanvasRenderingContext2D;

function fox(g: Crayon) {
  g.fillStyle = '#d34820';
  g.strokeStyle = '#672d29';
  g.lineWidth = 7;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-148, -139); g.lineTo(-43, -76); g.lineTo(43, -76); g.lineTo(148, -139);
  g.lineTo(121, 31); g.lineTo(0, 134); g.lineTo(-121, 31);
  g.closePath(); g.fill(); g.stroke();
  for (const side of [-1, 1]) {
    g.save(); g.scale(side, 1);
    g.fillStyle = '#ffbe76'; g.beginPath();
    g.moveTo(126, -103); g.lineTo(115, -38); g.lineTo(77, -71); g.fill();
    g.fillStyle = '#fff2c2'; g.beginPath();
    g.moveTo(117, 29); g.quadraticCurveTo(22, 16, -2, 116); g.lineTo(0, 128); g.fill();
    g.fillStyle = '#332339'; g.beginPath(); g.ellipse(60, 8, 12, 17, -0.11, 0, 2 * Math.PI); g.fill();
    g.restore();
  }
  g.fillStyle = '#332339'; g.beginPath(); g.ellipse(0, 110, 26, 20, 0, 0, 2 * Math.PI); g.fill();
}

function drawing(g: Crayon, friend: string) {
  g.fillStyle = '#fff0ce'; g.fillRect(0, 0, 1140, 858);
  g.fillStyle = '#acbfc5';
  for (let y = 76; y < 858; y += 67) g.fillRect(0, y, 1140, 2);
  g.fillStyle = '#d58072'; g.fillRect(57, 0, 4, 858);
  g.save(); g.translate(243, 260); g.rotate(-0.09); fox(g); g.restore();
  g.textAlign = 'center';
  g.font = 'bold 105px sans-serif';
  g.fillStyle = '#a92a29'; g.fillText('FOX', 242, 518);
  g.fillStyle = '#224267'; g.font = 'italic bold 74px Georgia, serif'; g.fillText('by Dot', 231, 621);
  // The left palm. The last white bend distinguishes it from the watch and the bandage.
  g.beginPath(); g.moveTo(547, 697); g.lineTo(477, 514); g.lineTo(428, 300);
  g.bezierCurveTo(422, 235, 495, 234, 510, 283); g.lineTo(555, 411); g.lineTo(534, 175);
  g.bezierCurveTo(531, 97, 621, 104, 626, 159); g.lineTo(660, 374); g.lineTo(662, 96);
  g.bezierCurveTo(661, 24, 759, 28, 758, 99); g.lineTo(759, 362); g.lineTo(802, 166);
  g.bezierCurveTo(815, 88, 905, 118, 895, 186); g.lineTo(864, 455); g.lineTo(977, 352);
  g.bezierCurveTo(1039, 303, 1101, 391, 1043, 432); g.lineTo(859, 676); g.lineTo(849, 758);
  g.lineTo(553, 763); g.closePath();
  g.lineWidth = 13; g.strokeStyle = '#743420'; g.fillStyle = '#de8656'; g.fill(); g.stroke();
  g.lineCap = 'round'; g.beginPath(); g.moveTo(524, 428);
  g.bezierCurveTo(604, 487, 642, 408, 727, 517); g.bezierCurveTo(811, 635, 615, 664, 646, 564);
  g.strokeStyle = '#8b4538'; g.lineWidth = 35; g.stroke();
  g.strokeStyle = '#fffdde'; g.lineWidth = 20; g.stroke();
  g.translate(725, 731); g.rotate(-0.049);
  g.fillStyle = '#982435'; g.fillRect(-328, -66, 656, 139);
  g.lineWidth = 5; g.setLineDash([13, 14]); g.strokeStyle = '#ffbc79'; g.strokeRect(-317, -55, 634, 118);
  g.font = 'bold 87px Georgia, serif'; g.fillStyle = '#ffffdd'; g.fillText(friend, 0, 34, 601);
  g.resetTransform();
  for (let i = 0; i < 9300; i++) {
    g.fillStyle = i % 3 ? '#fff8dd42' : '#993f271a';
    g.fillRect(i * 157 % 1140, (i * 379 + Math.floor(i / 7)) % 858, 2 + i % 8, 2);
  }
}

export function openDrawing(friend: string) {
  const paper = new THREE.Group();
  paper.add(printedFace('fox-palm', new THREE.PlaneGeometry(3.86, 2.91), 1140, 858, g => drawing(g, friend)));
  return closeup(paper, true, (_, lift) => {
    paper.rotation.set(0.42 * (1 - lift), 0, -0.042);
    paper.position.y = -1.78 * (1 - lift);
  });
}

export function foxDrawer() {
  const { panel, finish } = swatch('fox-drawer');
  panel('#98532f', 1.06, 0.76, 0.88, 0, 0, 0);
  panel('#e8a04e', 1.12, 0.79, 0.07, 0, 0, 0.45);
  panel('#784732', 0.6, 0.15, 0.18, 0, -0.27, 0.55);
  const drawer = finish();
  const label = printedFace('fox-label', new THREE.PlaneGeometry(0.75, 0.7), 340, 320, g => {
    g.fillStyle = '#fff2bb'; g.fillRect(0, 0, 340, 320); g.translate(170, 165); fox(g);
  });
  label.position.set(0, 0.12, 0.5); label.rotation.z = 0.07;
  drawer.add(label); drawer.position.set(31.54, 1.33, 2.07);
  return drawer;
}

export function yellowStar() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? 0.071 : 0.16;
    const x = Math.sin(i * Math.PI / 5) * radius, y = Math.cos(i * Math.PI / 5) * radius;
    if (!i) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  const star = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: '#fff367', side: THREE.DoubleSide, toneMapped: false }));
  star.name = 'dot-star';
  return star;
}

/** The lost glove is too big for Dot. A finger can still reach back. */
function lostGlove() {
  const { oval, panel, round, finish } = swatch('fox-glove');
  const blue = '#39608b', red = '#ca2d21';
  oval(blue, 0.255, 0.28, 0.132, 0, 0, 0);
  round(red, 0.235, 0.221, 0.17, 0, -0.226, 0);
  for (let i = -2; i <= 2; i++) panel('#ffe09c', 0.026, 0.102, 0.025, i * 0.071, -0.22, 0.228 - i * i * 0.011, 0.38);
  for (let i = 0; i < 3; i++) oval(blue, 0.071, 0.144 + i * 0.047, 0.092, i * 0.118 - 0.181, 0.264, 0);
  oval(blue, 0.102, 0.172, 0.102, 0.281, 0.014, 0).rotation.z = -0.63;
  const glove = finish();
  const finger = swatch('fox-finger');
  finger.oval(blue, 0.074, 0.198, 0.091, 0, 0.121, 0);
  const tip = finger.finish();
  tip.position.set(0.173, 0.164, 0);
  glove.add(tip);
  return { glove, tip };
}

export function foundFriend(beat: 'fox-glove' | 'tap-reply' | 'star-reply', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const child = cast.get('extra-dot')?.actor;
  if (!child) return;
  const reset = child.takeMark(30.43, 4.14, 1.39, {});
  const { glove, tip } = lostGlove();
  child.root.add(glove);
  const pocket = crayons();
  child.root.getObjectByName('chest')!.add(pocket);
  const star = yellowStar();
  star.visible = beat === 'star-reply';
  star.position.set(0.335, 0.124, 0.116); glove.add(star);
  const hold = turn(child, 'upperarml', e(2.39, 0, -0.6), e(1.61, 0, -0.74));
  const glance = turn(child, 'head', e(-0.22, -0.34, 0.06), e(-0.32, -0.55, 0.12));
  const hand = child.root.getObjectByName('handl')!;
  at.set(30.73, 0.96, 4);
  let seconds = 0;
  return closeUp(cast, [child], {
    nameSide: 'above', framing: frame(3.15, 2.65),
    tick(dt, still) {
      seconds = still ? 2 : seconds + dt;
      const lift = THREE.MathUtils.smoothstep(seconds, 0, 0.51);
      hold(lift);
      glance(beat === 'fox-glove' ? 0 : THREE.MathUtils.smoothstep(seconds, 0.85, 1.48));
      child.root.worldToLocal(hand.getWorldPosition(glove.position));
      glove.position.y += 0.28;
      glove.rotation.set(-0.17, 0.8, -0.39 + lift * 0.24, 'YXZ');
      star.scale.setScalar(1.28 * THREE.MathUtils.smoothstep(seconds, 0.32, 0.87));
      const beatTime = (seconds - 0.41) / 0.48;
      tip.rotation.x = beat === 'tap-reply' ? 0.27 + (beatTime > 0 && beatTime < 2 ? 1.62 * Math.sin(Math.PI * beatTime) ** 2 : 0) : 0;
    },
    dispose() { for (const part of [glove, pocket]) { part.removeFromParent(); release(part); } reset(); },
  });
}
