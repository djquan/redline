import * as THREE from 'three';
import type { Hem } from '../story/director';
import { closeup, printedFace } from './closeup';
import { swatch } from './wardrobe';

const brass = '#f4b958', copper = '#a35431', shadow = '#113448';
function coupling() {
  const part = swatch('plover-pipe');
  for (const [r, z, color] of [[0.84, 0, copper], [0.8, 0.1, brass], [0.61, 0.18, copper], [0.53, 0.23, shadow]] as const) {
    part.round(color, r, r, 0.13, 0, 0, z).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    part.round('#805033', 0.063, 0.063, 0.08, 0.69 * Math.cos(a), 0.69 * Math.sin(a), 0.19).rotation.x = Math.PI / 2;
  }
  return part.finish();
}

function answer() {
  const pipe = coupling(), wheel = swatch('plover-tap');
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2, x = Math.cos(angle), y = Math.sin(angle);
    wheel.panel('#c93e29', 0.99, 0.2, 0.16, x * 0.52, y * 0.52, 0.57, angle);
    wheel.oval(i === 1 ? '#ffdf83' : '#e25031', 0.2, 0.2, 0.14, x, y, 0.57);
  }
  wheel.round(brass, 0.28, 0.3, 0.41, 0, 0, 0.51).rotation.x = Math.PI / 2;
  wheel.round('#673e25', 0.14, 0.14, 0.065, 0, 0, 0.74).rotation.x = Math.PI / 2;
  const main = swatch('plover-main');
  main.round('#167578', 0.47, 0.47, 3.84, 0, 0, -0.48).rotation.z = Math.PI / 2;
  for (const sign of [-1, 1]) {
    for (const d of [0.94, 1.07, 1.74]) {
      main.round(d === 1.07 ? copper : brass, 0.54, 0.54, 0.12, sign * d, 0, -0.48).rotation.z = Math.PI / 2;
    }
  }
  pipe.add(main.finish());
  const handle = wheel.finish();
  pipe.add(handle);
  pipe.rotation.set(-0.15, 0.28, 0);
  return closeup(pipe, true, t => {
    handle.rotation.z = Math.PI / 2 * THREE.MathUtils.smoothstep(t, 0.32, 0.91);
  });
}

function drawHem(g: CanvasRenderingContext2D, side: Hem | 'hem-left', sewn: boolean) {
  const front = side === 'hem-left';
  g.fillStyle = '#0c574f';
  g.fillRect(0, 0, 966, 360);
  for (let i = 0; i < 966; i += 5) {
    g.fillStyle = i % 3 ? '#ffffff09' : '#062b3620'; g.fillRect(i, 0, 2, 360);
  }
  for (const y of [20, 340]) {
    g.fillStyle = '#ca8e39'; g.fillRect(0, y - 10, 966, 20);
    g.lineWidth = 8; g.strokeStyle = '#ffdf85';
    g.beginPath();
    for (let i = 0; i < 980; i += 16) g.lineTo(i, y + (i % 32 ? 9 : -9));
    g.stroke();
  }
  g.fillStyle = '#fff2c0'; g.textAlign = 'center';
  g.font = 'bold italic 135px Alegreya, serif';
  if (front) {
    g.fillText('LEFT', 642, 228);
    g.beginPath();
    for (const [x, y] of [[90, 180], [215, 93], [215, 156], [385, 156], [385, 201], [215, 201], [215, 267]] as const) g.lineTo(x, y);
    g.fill();
  } else if (side === 'hem-safe') g.fillText('Ada is safe', 483, 227, 831);
  else {
    g.font = 'bold italic 113px Alegreya, serif';
    g.fillText('Two knocks', 483, 159);
    g.fillText('for water', 483, 271);
  }
  if (sewn) {
    g.strokeStyle = '#ffdcc3'; g.lineWidth = 7; g.setLineDash([24, 20]);
    g.strokeRect(30, 47, 906, 266);
  }
}

export function silk(side: Hem | 'hem-left', sewn: boolean) {
  const sheet = document.createElement('canvas');
  sheet.width = 966;
  sheet.height = 360;
  drawHem(sheet.getContext('2d')!, side, sewn);
  return sheet;
}

export function queensHem(side: Hem | 'hem-left' | 'tap', sewn = false) {
  if (side === 'tap') return answer();
  const body = new THREE.Group();
  const front = side === 'hem-left';
  const strip = printedFace(side, new THREE.PlaneGeometry(3.54, 1.32), 966, 360, g => {
    drawHem(g, side, sewn);
  });
  body.add(strip);
  if (sewn) {
    const apron = swatch('sylvie-apron');
    apron.panel('#ffeaca', 3.98, 2.82, 0.12, 0, 0, -0.12);
    for (const y of [-1.18, -1.06, 1.13]) apron.panel('#ac4c37', 3.98, 0.065, 0.08, 0, y, -0.05);
    body.add(apron.finish());
  } else {
    const pipe = coupling();
    pipe.position.set(1.05, 0.58, -0.61);
    pipe.rotation.y = -0.22;
    body.add(pipe);
  }
  return closeup(body, true, (_, lift) => {
    strip.rotation.set(sewn ? 0 : (front ? -0.24 : 1.38) * (1 - lift), 0, sewn ? -0.025 : 0.09);
    strip.position.set(0, sewn ? 0 : -0.43, 0);
    body.rotation.z = -0.06 * (1 - lift);
  });
}
