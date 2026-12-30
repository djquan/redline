import * as THREE from 'three';
import { TRANSFERS, type Line } from '../story/plover';
import { closeup, printedFace } from './closeup';

const inks = ['#214f87', '#296e56', '#a94825', '#545564'];

/** The backs of the four fares before any of the holes have been punched. */
export function adasLunch() {
  const tin = new THREE.Group();
  const face = printedFace('adas-lunch', new THREE.PlaneGeometry(3.95, 2.91), 990, 730, g => {
    const rounded = (x: number, y: number, w: number, h: number, r: number, color: string) => {
      g.fillStyle = color;
      g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
    };
    rounded(10, 35, 970, 670, 83, '#183951');
    rounded(10, 20, 970, 666, 83, '#ffcb4c');
    rounded(26, 36, 938, 633, 68, '#34717b');
    rounded(42, 53, 906, 603, 56, '#18425b');
    rounded(51, 67, 889, 575, 51, '#ecd4a3');
    for (const x of [181, 702]) {
      rounded(x, 10, 107, 42, 9, '#755044');
      rounded(x, 15, 107, 21, 6, '#ffe598');
    }
    rounded(432, 661, 126, 54, 11, '#583c3a');
    rounded(444, 667, 102, 36, 8, '#e6b96e');
    // A checked napkin under the cut fruit.
    g.save(); g.beginPath(); g.roundRect(51, 67, 889, 575, 51); g.clip();
    g.fillStyle = '#ac433536';
    for (let n = 0; n < 15; n++) {
      g.fillRect(n * 70, 0, 32, 660); g.fillRect(0, n * 70, 985, 32);
    }
    g.restore();
    const fill = (color: string, d: string) => { g.fillStyle = color; g.fill(new Path2D(d)); };
    fill('#71462f', 'M218 247Q240 174 202 117L236 108Q257 175 237 245Z');
    fill('#406137', 'M237 185Q273 102 384 145Q324 234 237 185Z');
    fill('#8fa63d', 'M238 184Q282 106 384 145Q292 143 238 184Z');
    const pear = 'M244 204C343 204 302 282 367 358C483 494 374 596 250 596C116 596 48 469 139 358C201 287 152 201 244 204Z';
    g.save(); g.translate(-8, 19); fill('#855326', pear); g.restore();
    fill('#cf9b20', pear);
    g.save(); g.translate(244, 400); g.scale(0.9, 0.93); g.translate(-244, -400);
    fill('#fff3be', pear); g.restore();
    fill('#edcc81', 'M244 237Q275 351 297 421Q304 484 249 501Q181 477 195 420Q233 330 244 237Z');
    for (const x of [224, 262]) {
      g.beginPath(); g.ellipse(x, 435, 11, 25, x < 244 ? 0.34 : -0.34, 0, 2 * Math.PI);
      g.fillStyle = '#622e27'; g.fill();
    }
    const hands = ['bold italic 52px Georgia', 'bold 51px Overpass', 'bold 54px Georgia', 'bold 52px monospace'];
    TRANSFERS.forEach(({ line }, i) => {
      g.save(); g.translate(666, 161 + 133 * i); g.rotate([0.042, -0.045, 0.027, -0.034][i]!);
      rounded(-233, -56, 476, 130, 8, '#773b2777');
      rounded(-237, -64, 476, 128, 8, '#fff6d7');
      g.fillStyle = inks[i]!; g.fillRect(-237, -64, 476, 42);
      g.font = 'bold 34px Overpass, sans-serif'; g.fillStyle = 'white';
      g.fillText(line.toUpperCase(), -214, -32);
      g.fillStyle = inks[i]!; g.font = hands[i]!;
      g.fillText(['6 Plover Street', '6 PLOVER ST.', '6 Plover St.', '6 PLOVER ST'][i]!, -216, 37, 384);
      g.strokeStyle = inks[i]!; g.lineWidth = 3; g.setLineDash([8, 7]);
      g.beginPath(); g.moveTo(196, -20); g.lineTo(196, 62); g.stroke();
      g.restore();
    });
  });
  face.material.alphaTest = 0.5;
  tin.add(face);
  return closeup(tin, true, (_, lift) => {
    tin.rotation.set(0.45 * (1 - lift), -0.08, -0.04);
    tin.position.y = (lift - 1) * 0.72;
  });
}

// Offsetting the printed hole by the same amount as the paper makes the four windows line up.
const stackHeight = (i: number) => 0.54 - i * 0.36;

function ticket(i: number, detail: boolean) {
  const { id, line, stop } = TRANSFERS[i]!;
  const y = stackHeight(i);
  const fare = printedFace('fare-' + id, new THREE.PlaneGeometry(3.6, 2.12), 900, 530, g => {
    const ink = inks[i]!, cy = 265 + 250 * y;
    g.fillStyle = '#fff1cf'; g.fillRect(0, 0, 900, 530);
    g.fillStyle = ink; g.fillRect(0, 0, 900, 85);
    g.strokeStyle = ink; g.lineWidth = 7; g.strokeRect(5, 5, 890, 520);
    g.fillStyle = '#fff1cf'; g.font = 'bold 49px Overpass, sans-serif';
    g.fillText(line.toUpperCase(), 32, 61);
    g.font = 'italic 48px Georgia, serif'; g.fillText(stop, 290, 60);
    g.fillStyle = ink; g.font = 'bold 62px Georgia, serif';
    g.fillText('PLATFORM', 37, 230); g.font = 'bold 222px Georgia, serif'; g.fillText('0', 165, 438);
    g.beginPath(); g.arc(700, cy, 110, 0, Math.PI * 2); g.stroke();
    g.setLineDash([11, 10]); g.beginPath(); g.moveTo(512, 90); g.lineTo(512, 530); g.stroke();
    g.setLineDash([]);
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(700, cy, 100, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
    if (detail || id === 'silver') mark(g, id, cy);
  });
  fare.material.alphaTest = 0.5;
  return fare;
}

/** What the passenger carries away on the paper, before the tickets are stacked. */
function mark(g: CanvasRenderingContext2D, line: Line, cy: number) {
  const ellipse = (ink: string, x: number, y: number, w: number, h: number, angle = 0) => {
    g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, w, h, angle, 0, 2 * Math.PI); g.fill();
  };
  switch (line) {
    case 'blue':
      g.fillStyle = '#4682a85c'; g.fillRect(450, 3, 9, 521);
      for (const [x, y, r] of [[453, 170, 16], [453, 285, 12], [454, 366, 33]] as const) {
        ellipse('#356388', x, y + 6, r, r * 1.24);
        ellipse('#63c7e8', x, y, r, r * 1.18);
        ellipse('#e2fff7', x - r * 0.38, y - r * 0.38, r * 0.27, r * 0.4);
      }
      break;
    case 'green':
      g.lineWidth = 16; g.strokeStyle = '#6b3921';
      g.stroke(new Path2D('M705 355 Q668 211 464 175'));
      ellipse('#275b38', 555, 141, 105, 39, -0.72);
      ellipse('#7bad43', 550, 138, 94, 23, -0.69);
      ellipse('#427b4c', 534, 286, 98, 42, 0.51);
      ellipse('#91ae39', 517, 278, 75, 24, 0.55);
      break;
    case 'orange':
      for (let i = 0; i < 21; i++) {
        const x = 444 + i * 107 % 388, y = 407 + i * 79 % 84;
        ellipse('#8a4829', x, y + 4, i % 8 + 4, i % 6 + 3, i);
        ellipse('#ed9c36', x, y, i % 8 + 4, i % 6 + 3, i);
      }
      break;
    case 'silver':
      g.fillStyle = '#545564'; g.font = 'bold 44px monospace';
      g.fillText('A/C  006', 582, 406);
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        ellipse('#000', 700 + 102 * Math.cos(a), cy + 102 * Math.sin(a), 13, 11, a);
      }
      break;
  }
}

export function paidFare(line: Line) {
  const tray = new THREE.Group();
  const fare = ticket(TRANSFERS.findIndex(stop => stop.id === line), true);
  fare.rotation.z = -0.035;
  const coin = printedFace('plover-silver', new THREE.PlaneGeometry(0.59, 0.59), 160, 160, g => {
    const disc = (r: number, fill: string | CanvasGradient, y = 78) => {
      g.fillStyle = fill; g.beginPath(); g.arc(80, y, r, 0, Math.PI * 2); g.fill();
    };
    const shine = g.createLinearGradient(15, 15, 150, 141);
    shine.addColorStop(0, '#93b2cc'); shine.addColorStop(0.36, '#fff9dd'); shine.addColorStop(0.8, '#89a2be');
    disc(75, '#384a69', 84); disc(74, shine); disc(66, '#566579'); disc(62, shine);
    g.fillStyle = '#355681'; g.fillRect(54, 49, 52, 72);
    g.fillStyle = '#173656'; g.fillRect(50, 116, 60, 8);
    g.fillStyle = '#fff3c6'; g.textAlign = 'center';
    g.font = 'bold 46px Georgia'; g.fillText('6', 79, 98);
    g.fillStyle = '#243954';
    g.translate(80, 78); g.rotate(-1.1); g.font = 'bold 17px Overpass';
    for (const c of 'PLOVER ST') { g.fillText(c, 0, -41); g.rotate(0.28); }
  });
  coin.material.alphaTest = 0.5;
  const coins = Array.from({ length: 6 }, (_, i) => i ? coin.clone() : coin);
  tray.add(fare, ...coins);
  return closeup(tray, true, (t, lift) => {
    fare.position.y = 0.36 + (1 - lift) * 0.42;
    for (const [i, piece] of coins.entries()) {
      const fall = 1 - THREE.MathUtils.smoothstep(t, i * 0.095, 0.4 + i * 0.095);
      piece.position.set((i - 2.5) * 0.62, -1.13 + fall * 1.17, -0.18);
      piece.rotation.z = 0.19 * Math.sin(i * 11) + fall * 2;
    }
  });
}

/** Each window is cut through its own ticket. Only the stack reveals the door. */
export function fourFares() {
  const stack = new THREE.Group();
  const door = printedFace('number-six', new THREE.PlaneGeometry(1, 1), 256, 256, g => {
    g.fillStyle = '#4f2732'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#ffc974'; g.fillRect(54, 17, 148, 227);
    g.fillStyle = '#2857a2'; g.fillRect(62, 25, 132, 210);
    g.strokeStyle = '#86caee'; g.lineWidth = 5;
    for (const x of [74, 134]) for (const y of [36, 151]) g.strokeRect(x, y, 48, 68);
    g.fillStyle = '#ffefb5'; g.font = 'bold 42px serif'; g.fillText('6', 117, 141);
    g.beginPath(); g.arc(177, 128, 9, 0, 2 * Math.PI); g.fill();
  });
  door.position.set(1, 0, -0.03);
  stack.add(door);
  const tickets = TRANSFERS.map((_, i) => {
    const fare = ticket(i, false);
    const y = stackHeight(i);
    fare.position.set(0, y, i * 0.014);
    stack.add(fare);
    return fare;
  });
  return closeup(stack, true, (t, lift) => {
    stack.rotation.z = -0.03;
    stack.position.y = lift - 1;
    tickets.forEach((fare, i) => {
      const left = Math.max(0, 1 - (t - i * 0.11) * 2);
      fare.position.x = (i % 2 ? -1 : 1) * left * left * 0.64;
    });
  });
}

export function streetMap() {
  const page = new THREE.Group();
  const plan = printedFace('plover-street-map', new THREE.PlaneGeometry(3.9, 2.8), 975, 700, g => {
    g.fillStyle = '#faedcb'; g.fillRect(0, 0, 975, 700);
    // Four scraps of street plan from different towns, stitched across the fares.
    for (const [i, angle] of [0.27, -0.18, -0.18, 0.63].entries()) {
      g.save();
      g.beginPath(); g.rect(0, i * 175, 975, 175); g.clip();
      g.translate(469, 304); g.rotate(angle);
      const blocks = ['#adc0b5', '#dbb789', '#d4a97f', '#b2a7a0'];
      for (let x = -7; x <= 7; x++) for (let y = -9; y <= 9; y++) {
        const left = x * 104 + 10, top = y * 75 + 9;
        const park = (x * x + y * y) % 5 === 0;
        g.fillStyle = park ? '#96ae84' : blocks[i]!;
        g.fillRect(left, top, 84, 56);
        if (park) {
          g.fillStyle = '#638272';
          for (let j = 0; j < 3; j++) {
            g.beginPath(); g.arc(left + 22 + j * 20, top + (j === 1 ? 19 : 36), 9, 0, Math.PI * 2); g.fill();
          }
        } else {
          g.fillStyle = '#f9e5bf80';
          g.fillRect(left + 32, top, 4, 56);
          g.fillRect(left + 36, top + 21, 48, 4);
        }
      }
      g.restore();
    }
    g.save();
    g.translate(469, 304); g.rotate(-0.18);
    const river = new Path2D('M109 -410 C-162 108 408 -190 457 600');
    g.strokeStyle = '#faedcb'; g.lineWidth = 66; g.stroke(river);
    g.strokeStyle = '#578f9f'; g.lineWidth = 47; g.stroke(river);
    g.strokeStyle = '#add3ce'; g.lineWidth = 4; g.stroke(river);
    g.fillStyle = '#fff1ce'; g.fillRect(-455, -82, 379, 106);
    g.fillStyle = '#194a89'; g.fillRect(-521, -7, 455, 14);
    g.font = 'bold 55px Georgia, serif'; g.fillText('PLOVER ST', -399, -22, 264);
    g.restore();
    for (let i = 1; i < 4; i++) {
      const y = i * 175;
      g.fillStyle = '#61442866'; g.fillRect(29, y, 946, 3);
      for (let x = 48; x < 975; x += 37) {
        g.fillStyle = '#523424aa'; g.fillRect(x, y - 10, 7, 21);
        g.fillStyle = '#fff4d6'; g.fillRect(x, y - 8, 5, 16);
      }
    }
    g.fillStyle = '#fff1ce'; g.beginPath(); g.arc(404, 315, 55, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#a1342b'; g.beginPath(); g.arc(404, 315, 48, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff7d7'; g.font = 'bold 72px Georgia, serif'; g.fillText('6', 385, 338);
    g.fillStyle = '#39283b'; g.fillRect(35, 598, 905, 73);
    g.fillStyle = '#fff7d7'; g.font = 'bold 50px Georgia, serif'; g.fillText('THE UNFINISHED CITY', 63, 652);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = inks[i]!; g.fillRect(0, i * 175, 29, 175);
    }
  });
  page.add(plan);
  return closeup(page, true, (_, lift) => {
    page.rotation.set((1 - lift) * 1.4, 0, 0.02);
    page.position.y = lift - 1;
  });
}
