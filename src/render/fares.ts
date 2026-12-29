import * as THREE from 'three';
import { TRANSFERS } from '../story/plover';
import { closeup, printedFace } from './closeup';

const inks = ['#214f87', '#296e56', '#a94825', '#545564'];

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
