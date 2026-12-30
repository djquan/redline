import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { release } from './assets';
import { closeUp, e, frame, reachWith, type Performer } from './performance';

/** The family copy and the carbon made by the same hand, forty years apart. */
function impression(g: CanvasRenderingContext2D, closed: boolean) {
  const paper = closed ? '#aed7ec' : '#fff7dc', ink = closed ? '#18436b' : '#653742';
  g.fillStyle = paper;
  g.fillRect(0, 0, 480, 670);
  g.lineWidth = 4; g.strokeStyle = g.fillStyle = ink;
  g.strokeRect(21, 21, 438, 628);
  g.fillRect(21, 21, 438, 83);
  g.font = 'bold 49px Overpass, sans-serif'; g.textAlign = 'center'; g.fillStyle = paper;
  g.fillText(closed ? 'SCHOOL' : 'FAMILY', 240, 80);
  g.lineWidth = 2;
  g.strokeStyle = ink + '4a';
  for (let i = 0; i < 7; i++) g.strokeRect(41, 140 + 65 * i, 398, 0);
  g.fillStyle = ink;
  g.font = 'italic bold 52px Alegreya, serif'; g.fillText('Sylvie Bell', 240, 620);
  g.save();
  g.translate(240, closed ? 341 : 376);
  g.rotate(closed ? 0.11 : -0.12);
  g.fill(new Path2D('M-110 -55 Q-114 -84 -74 -81 L70 -84 Q116 -82 103 -4 L126 66 Q124 114 72 144 L46 155 L-54 155 Q-112 127 -110 -55'));
  const pad = (x: number, y: number, w: number, h: number, angle: number) => {
    g.beginPath(); g.ellipse(x, y, w, h, angle, 0, Math.PI * 2); g.fill();
  };
  if (closed) {
    for (let i = 0; i < 4; i++) {
      const x = -85 + i * 56, y = -96 - 9 * Math.sin(i);
      pad(x, y, 26, 54, -0.06);
      pad(x, y + 69, 23, 20, -0.06);
    }
    pad(92, 15, 45, 84, 0.37);
    g.strokeStyle = paper; g.lineWidth = 8; g.lineCap = 'round';
    g.stroke(new Path2D('M101 -36 Q56 -29 8 -36 C-33 -42 -23 -1 6 9 L55 26 Q34 45 32 80'));
  } else {
    pad(-115, -112, 20, 65, -0.37);
    pad(-62, -151, 22, 89, -0.16);
    pad(0, -156, 23, 100, 0.02);
    pad(63, -135, 24, 89, 0.15);
    pad(131, 12, 30, 86, 0.83);
    g.strokeStyle = paper; g.lineWidth = 11;
    g.stroke(new Path2D('M131 -46 L169 3 M-78 -35 Q-31 -14 3 -29 M-44 100 Q-37 56 39 33'));
  }
  // Flecks of dry ink, fixed between frames and on a restored page.
  g.fillStyle = paper + '9e';
  for (let i = 0; i < 1800; i++) {
    g.fillRect(312 * Math.sin(76 * i) - 2, 263 * Math.sin(i * 4.82), 2 + i % 7, 1 + i % 4);
  }
  g.restore();
}

/** Keene fans the same slip between the two Miss Bells before we get
 * close enough to see what happened to the hand on the carbon. */
export function showCarbon(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, beat: 'press' | 'white' | 'blue') {
  const mother = cast.get('extra-sylvie')?.actor, child = cast.get('extra-driver')?.actor, teacher = cast.get('extra-keene')?.actor;
  if (!mother || !child || !teacher) return;
  const x = 19.15, z = 6.38;
  const left = mother.takeMark(x - 0.72, z + 1.28, 2.12, { 'head.quaternion': e(0.21, -0.27) });
  const center = teacher.takeMark(x - 0.54, z - 0.54, Math.PI / 4, { 'head.quaternion': e(-0.06, 0) });
  const right = child.takeMark(x + 1.12, z - 0.61, -0.52, { 'head.quaternion': e(-0.07, -0.22) });
  const sheets = new THREE.Group();
  sheets.name = 'permission-slip';
  sheets.position.set(x + 0.21, 0.93, z + 0.21);
  sheets.rotation.set(-1.1, Math.PI / 4, 0, 'YXZ');
  for (const school of [false, true]) {
    const page = printedFace(school ? 'blue-copy' : 'white-copy', new THREE.PlaneGeometry(0.8, 1.12), 144, 201, g => {
      g.scale(0.3, 0.3);
      impression(g, school);
    });
    page.position.set(school ? 0.31 : -0.31, 0, school ? 0 : 0.025);
    page.rotation.z = school ? -0.13 : 0.13;
    sheets.add(page);
  }
  set.add(sheets);
  const holdWhite = reachWith(teacher, 'r', new THREE.Vector3(-1, -1, 1));
  const holdBlue = reachWith(teacher, 'l', new THREE.Vector3(1, -1, -1));
  const point = beat === 'white' ? reachWith(mother, 'l', new THREE.Vector3(0, -1, 1))
    : beat === 'blue' ? reachWith(child, 'r', new THREE.Vector3(1, -1, 0)) : undefined;
  const hand = new THREE.Vector3();
  let elapsed = 0;
  at.set(x, 1.27, z);
  return closeUp(cast, [mother, teacher, child], {
    nameSide: 'above', framing: frame(5.18, 4.04),
    tick(dt, still) {
      elapsed += dt;
      const t = still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.04, 0.62);
      sheets.rotation.x = -1.1 + (beat === 'press' ? 0.28 * (1 - t) : 0);
      holdWhite(sheets.localToWorld(hand.set(-0.59, 0.23, 0)));
      holdBlue(sheets.localToWorld(hand.set(0.59, 0.23, 0)));
      point?.(sheets.localToWorld(hand.set((beat === 'white' ? -1 : 1) * (1.06 - 0.52 * t), -0.46 + 0.37 * t, 0.08)));
    },
    dispose() { left(); center(); right(); sheets.removeFromParent(); release(sheets); },
  });
}

export function separateCopies() {
  const group = new THREE.Group();
  const pages = ['family-print', 'school-print'].map((id, i) => {
    const sheet = printedFace(id, new THREE.PlaneGeometry(1.91, 2.67), 480, 670, g => impression(g, i === 1));
    group.add(sheet);
    return sheet;
  });
  return closeup(group, true, (seconds, lift) => {
    const spread = THREE.MathUtils.smoothstep(seconds, 0.12, 0.81);
    for (const [i, sheet] of pages.entries()) {
      const side = i ? 1 : -1;
      sheet.position.set(side * spread, 0.48 * (lift - 1), i ? 0 : 0.06);
      sheet.rotation.z = -0.027 * side;
    }
  });
}
