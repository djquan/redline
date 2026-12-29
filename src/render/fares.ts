import * as THREE from 'three';
import { TRANSFERS } from '../story/plover';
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
  const tickets = TRANSFERS.map(({ id, line, stop }, i) => {
    const y = 0.54 - i * 0.36;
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
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.arc(700, cy, 100, 0, Math.PI * 2); g.fill();
    });
    fare.material.alphaTest = 0.5;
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
    g.save();
    g.translate(469, 304); g.rotate(-0.18);
    for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) {
      g.fillStyle = (x * x + y * y) % 5 === 0 ? '#9ca68c' : '#d3b789';
      g.fillRect(x * 104 + 13, y * 75 + 11, 82, 51);
    }
    g.strokeStyle = '#659da5'; g.lineWidth = 43;
    g.beginPath(); g.moveTo(109, -410); g.bezierCurveTo(-162, 108, 408, -190, 457, 600); g.stroke();
    g.strokeStyle = '#194a89'; g.lineWidth = 11;
    g.beginPath(); g.moveTo(-521, 0); g.lineTo(50, 0); g.stroke();
    g.fillStyle = '#194a89'; g.font = 'bold 49px Georgia, serif'; g.fillText('PLOVER ST', -385, -19);
    g.restore();
    g.fillStyle = '#a1342b'; g.beginPath(); g.arc(404, 315, 48, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff7d7'; g.font = 'bold 72px Georgia, serif'; g.fillText('6', 385, 338);
    g.fillStyle = '#39283b'; g.fillRect(35, 598, 905, 73);
    g.fillStyle = '#fff7d7'; g.font = 'bold 50px Georgia, serif'; g.fillText('THE UNFINISHED CITY', 63, 652);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = inks[i]!; g.fillRect(0, i * 175, 29, 175);
      g.fillStyle = '#51312b70'; g.fillRect(29, i * 175, 946, 3);
    }
  });
  page.add(plan);
  return closeup(page, true, (_, lift) => {
    page.rotation.set((1 - lift) * 1.4, 0, 0.02);
    page.position.y = lift - 1;
  });
}
