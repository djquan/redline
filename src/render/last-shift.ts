import * as THREE from 'three';
import type { Actor } from './actor';
import { closeup } from './closeup';
import { e, frame, turn, type Performance, type Performer } from './performance';
import { swatch } from './wardrobe';

export type Shift = 'tickets' | 'retire' | 'relief';

/** The same strip of platform serves as his mark before and after the fight.
 * A random spawn or a player standing at the pillar mustn't hide his face. */
export function driverShot(shift: Shift, at: THREE.Vector3, driver: Actor, cast: ReadonlyMap<string, Performer>): Performance {
  const x = 18.1, z = 8.6, checking = shift === 'tickets';
  // The final strike may still have an idle transition queued. Cancel it
  // before taking the mark so the watch stays in his raised hand.
  driver.rest();
  const reset = driver.takeMark(x, z, 0.48, {
    'upperarmr.quaternion': checking ? e(1.58, 0, 0.48) : e(2.53, 0, 0.47),
    'lowerarmr.quaternion': checking ? e(0.18, 0, -0.24) : e(0.25, 0, -0.29),
  });
  const others = [...cast.values()].map(u => u.actor.root)
    .filter(o => o !== driver.root && o.visible && o.position.distanceTo(driver.root.position) < 4);
  for (const other of others) other.visible = false;
  if (checking) driver.showWatch(true);
  else for (const hand of ['main', 'off'] as const) {
    for (const prop of driver.grip(hand)?.children ?? []) if (prop.userData.gear) prop.visible = false;
  }
  const glance = turn(driver, 'head', e(0.21, -0.18), e(-0.43, 0.1, shift === 'retire' ? -0.14 : 0.04));
  const original = at.clone();
  at.set(x + 0.14, 1.55, z - 0.14);
  const portrait = frame(4.75, 5.05), landscape = frame(4.75, 3.94);
  let t = 0, line = 1;
  return {
    nameSide: 'right',
    framing(w, h) { return w > 1.9 * h ? landscape(w, h) : portrait(w, h); },
    page(n) { line = n; t = 0; },
    tick(dt, still) {
      t = still ? 1 : t + dt;
      const lift = THREE.MathUtils.smoothstep(t, 0.22, 0.83);
      glance(checking && line === 1 ? 0.58 : shift === 'relief' ? 1 - 0.8 * lift : lift);
    },
    dispose() {
      if (checking) driver.showWatch(false);
      reset();
      for (const other of others) other.visible = true;
      at.copy(original);
    },
  };
}

/** Frame the driver, the train and the entire name of the final station. */
export function departure(at: THREE.Vector3, driver?: Actor): Performance {
  at.set(12, 1.9, 3.8);
  const feet = driver?.root.position;
  const reset = driver && feet && driver.takeMark(feet.x, feet.z, -1.96, {
    'lowerarmr.quaternion': e(-0.13, 0, 0.07),
  });
  const wave = driver && turn(driver, 'upperarmr', e(2.7, 0, 0.39), e(0.18, 0, 1.11));
  const follow = driver && turn(driver, 'head', e(-0.04, -0.86), e(-0.26, 0.43));
  let time = 0;
  return {
    framing: frame(17.6, 16),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      follow?.(THREE.MathUtils.smoothstep(time, 0, 1.41));
      wave?.(THREE.MathUtils.smoothstep(time, 0.36, 1.25));
    },
    dispose() { reset?.(); },
  };
}

type Pen = CanvasRenderingContext2D;

/** Two inky fingerprints with the ears Sol draws on the receipt. */
function cats(g: Pen) {
  for (const x of [142, 268]) {
    g.save();
    g.translate(x, 422); g.rotate(x === 142 ? -0.15 : 0.18);
    g.fillStyle = '#3e3449';
    g.beginPath(); g.ellipse(0, 0, 43, 55, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-42, -10); g.lineTo(-41, -72); g.lineTo(0, -45);
    g.lineTo(40, -70); g.lineTo(41, -10); g.fill();
    g.strokeStyle = '#837276'; g.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      g.beginPath(); g.ellipse(0, 0, 9 + i * 5, 14 + i * 6, 0.2, 0, 7); g.stroke();
    }
    for (const side of [-1, 1]) {
      g.fillStyle = '#fceaba';
      g.beginPath(); g.ellipse(side * 16, -13, 8, 5, 0, 0, 7); g.fill();
      g.strokeStyle = '#463445'; g.lineWidth = 4;
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(side * 31, 4); g.lineTo(side * 64, 6 + 13 * i); g.stroke(); }
    }
    g.restore();
  }
}

function cover(g: Pen) {
  g.fillStyle = '#182945'; g.fillRect(0, 0, 448, 624);
  g.fillStyle = '#edb958'; g.beginPath(); g.arc(224, 256, 144, 0, 7); g.fill();
  g.fillStyle = '#cf3747'; g.fillRect(0, 345, 448, 13);
  g.fillStyle = '#fcefcc'; g.beginPath(); g.roundRect(102, 171, 244, 182, 30); g.fill();
  g.fillStyle = '#25314c'; g.fillRect(113, 190, 222, 108);
  g.fillStyle = '#eb8c61';
  for (const x of [124, 231]) g.fillRect(x, 227, 93, 59);
  for (const x of [135, 313]) {
    g.fillStyle = '#ca3243'; g.beginPath(); g.arc(x, 324, 14, 0, 7); g.fill();
    g.fillStyle = '#e7a243'; g.fillRect(x - 8, 354, 16, 25);
  }
  g.fillStyle = '#ffdb7c'; g.textAlign = 'center'; g.font = 'bold 27px Overpass, sans-serif';
  g.fillText('FORT TOTTEN', 224, 218);
  g.font = 'italic 44px Alegreya, serif'; g.fillText('Happy retirement', 224, 452, 355);
  g.fillStyle = '#fff2cd'; g.font = 'bold 67px "Alegreya SC", serif'; g.fillText('Motorman', 221, 518, 318);
}

const marks = [
  (g: Pen) => {
    g.fillStyle = '#283b76'; g.font = 'italic bold 103px Alegreya, serif';
    g.fillText('Lou', 118, 208); g.fillRect(85, 220, 226, 6);
    for (const x of [84, 124, 171]) {
      g.save(); g.translate(x, x === 124 ? 111 : 91); g.rotate(x / 50);
      g.fillStyle = '#453d4c'; g.beginPath(); g.ellipse(0, 0, 10, 23, 0, 0, 7); g.fill();
      g.fillStyle = '#fff0c7'; g.fillRect(-2, -19, 4, 38); g.restore();
    }
  },
  (g: Pen) => {
    cats(g);
    g.fillStyle = '#44374b'; g.font = 'italic bold 57px Alegreya, serif'; g.fillText('Sol', 241, 539);
  },
  (g: Pen) => {
    g.fillStyle = '#a12f33'; g.font = 'bold 49px Overpass, sans-serif';
    g.fillText('The Orioles', 61, 132, 309); g.fillText('won.', 61, 186);
    g.font = 'italic bold 61px Alegreya, serif'; g.fillText('Ruth', 211, 248);
  },
  (g: Pen) => {
    g.fillStyle = '#246754'; g.font = 'italic bold 48px Alegreya, serif';
    g.fillText('Brookland', 67, 392, 310); g.fillText('Choir', 114, 442);
    for (let n = 0; n < 9; n++) {
      g.beginPath(); g.ellipse(42 + n * 32, 513 + 8 * Math.sin(n * 2), 13, 6, -0.4, 0, 7); g.fill();
      g.fillRect(51 + n * 32, 476 + 8 * Math.sin(n * 2), 4, 37);
    }
  },
];

function leaf(side: 'left' | 'right' | 'cover', signatures: readonly number[]) {
  const canvas = document.createElement('canvas');
  canvas.width = 448; canvas.height = 624;
  const g = canvas.getContext('2d')!;
  if (side === 'cover') cover(g);
  else {
    const paper = g.createLinearGradient(0, 0, 448, 0);
    paper.addColorStop(0, side === 'left' ? '#fff4d7' : '#cba477');
    paper.addColorStop(0.12, '#f5e0b5'); paper.addColorStop(0.87, '#fff2cf');
    paper.addColorStop(1, side === 'left' ? '#cba477' : '#fff3d3');
    g.fillStyle = paper; g.fillRect(0, 0, 448, 624);
    for (const id of signatures) {
      if ((id <= 2) !== (side === 'left')) continue;
      g.save(); g.translate(12, 0); g.rotate(id % 2 ? -0.03 : 0.02);
      marks[id - 1]?.(g);
      g.restore();
    }
  }
  g.strokeStyle = '#c49242'; g.lineWidth = 5; g.strokeRect(18, 18, 412, 588);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.83, 2.55), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  paper.name = 'card-' + side;
  paper.position.x = side === 'right' ? 0.915 : -0.915;
  if (side === 'cover') paper.rotation.y = Math.PI;
  return paper;
}

/** The player's actual signatures stay on the inside as the left leaf closes. */
export function retirementCard(signatures: readonly number[]) {
  const hand = swatch('drivers-cuff');
  hand.round('#1f2944', 0.47, 0.79, 5, 1.72, -3.79, -0.41).rotation.z = 0.12;
  for (const y of [-1.38, -1.55]) hand.round('#ce9838', 0.491, 0.493, 0.06, 1.42, y, -0.41);
  hand.oval('#52404a', 0.57, 0.66, 0.24, 1.48, -0.94, -0.27);
  for (let i = 0; i < 3; i++) hand.oval('#493946', 0.15, 0.25, 0.17, 1.1 + i * 0.29, -0.39, -0.23);
  hand.oval('#674d48', 0.163, 0.34, 0.157, 1.786, -1.015, 0.087).rotation.z = 0.52;
  const card = hand.finish(), hinge = new THREE.Group();
  card.name = 'retirement-card';
  hinge.name = 'card-fold';
  hinge.add(leaf('left', signatures), leaf('cover', signatures));
  card.add(leaf('right', signatures), hinge);
  let closing = false, progress = 0;
  const view = closeup(card, true, (_, lift, dt, still) => {
    if (closing) progress = still ? 1 : Math.min(1, progress + dt / 0.69);
    const t = THREE.MathUtils.smoothstep(progress, 0, 1);
    hinge.rotation.y = 0.09 + t * (Math.PI - 0.115);
    card.position.set(-0.9 * t, 0.08 - 1.4 * (1 - lift), 0);
    card.rotation.set(-0.08 + 0.6 * (1 - lift), -0.09 + t * 0.19, 0.027 - 0.123 * t);
  });
  return { ...view, fold() { closing = true; } };
}
