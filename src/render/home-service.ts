import type { WindowSign } from '../story/window-sign';
import { drawSign } from './window-sign';
import * as THREE from 'three';
import { closeup, printedFace, showPrint } from './closeup';
import { box, mat } from './solids';

const W = 1024, H = 678;

function skyline(g: CanvasRenderingContext2D) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#132749'); sky.addColorStop(0.52, '#9f6c92'); sky.addColorStop(0.77, '#ffb879'); sky.addColorStop(1, '#ae4c4d');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffefc0'; g.beginPath(); g.arc(814, 126, 57, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 34; i++) g.fillRect((i * 617 + 13) % W, (i * 37 + 24) % 302, 3, 3);
  for (let i = 0; i < 27; i++) {
    const x = i * 39;
    const top = 351 + (i * 53) % 164;
    g.fillStyle = i % 2 ? '#392f46' : '#433856'; g.fillRect(x, top, 42, H - top);
    g.fillStyle = '#ffc881';
    for (let j = 0; j < 6; j++) if ((i + j) % 3) g.fillRect(x + 6, top + 12 + j * 31, 15, 17);
  }
  g.fillStyle = '#101f30'; g.fillRect(0, 622, W, 56);
  g.fillStyle = '#6b4d62'; g.fillRect(0, 630, W, 8);
  g.strokeStyle = '#101f30'; g.lineWidth = 14;
  for (let i = 0; i < 3; i++) {
    g.beginPath(); g.moveTo(-10, 184 + i * 24); g.quadraticCurveTo(169, 280 + i * 24, 367, 254 + i * 24); g.stroke();
  }
  const mist = g.createRadialGradient(510, 320, 173, 510, 320, 502);
  mist.addColorStop(0, '#c5e7edfa'); mist.addColorStop(0.48, '#b4e1eaea'); mist.addColorStop(1, '#80c3df04');
  g.fillStyle = mist; g.fillRect(0, 0, W, H);
  for (let i = 1; i < 760; i++) {
    const x = (i * 457) % W, y = (i * 181) % H;
    const r = 0.9 + (i % 8) * 0.41;
    g.fillStyle = '#dbfaff69';
    g.beginPath(); g.ellipse(x, y, r, r * 1.49, 0, 0, 7); g.fill();
  }
}

function sign(g: CanvasRenderingContext2D, clock: boolean) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#2a4160'; g.lineWidth = 25;
  // Each mark is drawn on a damp surface, including the little run below the H.
  g.stroke(new Path2D('M211 221 L202 401 M206 315 L318 306 M321 211 L317 400 M569 394 L577 202 L642 334 L701 213 L712 399 M852 222 L763 216 L755 394 L856 398 M758 304 L827 311'));
  g.lineWidth = 5;
  g.stroke(new Path2D('M203 400 Q199 431 203 469 M703 390 L709 431 M762 399 L761 411'));
  g.lineWidth = 24;
  g.beginPath(); g.ellipse(439, 311, 75, 93, 0.13, 0, Math.PI * 2); g.stroke();
  if (clock) {
    g.fillStyle = '#ffda8e'; g.fill();
    g.lineWidth = 10; g.stroke();
    g.stroke(new Path2D('M438 220 L438 404 M365 316 L512 316'));
    g.lineWidth = 7;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      g.beginPath(); g.moveTo(439 + Math.sin(a) * 70, 311 + Math.cos(a) * 88);
      g.lineTo(439 + Math.sin(a) * 60, 311 + Math.cos(a) * 75); g.stroke();
    }
  }
}

export function homeGlass(answer: 'ink' | 'clock', mark?: WindowSign) {
  const pane = new THREE.Group(), frame = mat('#49384b'), brass = mat('#e5ae67');
  box(pane, 3.92, 2.69, 0.16, 0, -1.345, 0, frame);
  for (const y of [-1.28, 1.23]) box(pane, 3.8, 0.05, 0.056, 0, y, 0.081, brass);
  const face = printedFace('home-window', new THREE.PlaneGeometry(3.68, 2.42), W, H, g => {
    skyline(g);
    g.save(); g.translate(W, 0); g.scale(-1, 1); sign(g, false); g.restore();
  });
  face.position.z = 0.093;
  pane.add(face);
  const ink = new THREE.MeshBasicMaterial({ color: '#203b57', toneMapped: false });
  const reply = new THREE.Group();
  reply.name = 'em-signature';
  reply.position.set(-0.35, -0.4, 0.119);
  const strokes = [
    [[0.26, 0], [0, 0], [0.01, -0.34], [0.32, -0.35]],
    [[0, -0.16], [0.21, -0.15]],
    [[0.39, -0.12], [0.38, -0.34], [0.42, -0.2], [0.5, -0.13], [0.53, -0.33], [0.63, -0.15], [0.71, -0.33]],
  ];
  for (const path of strokes) {
    const points = path.map(([x, y]) => new THREE.Vector3(x!, y!, 0));
    reply.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.19), 36, 0.024, 6), ink));
  }
  reply.visible = false;
  pane.add(reply);
  let sinceReply = 0, opened = false;
  return {
    page(line: number) {
      if (line < 2 || opened) return;
      opened = true;
      const map = face.material.map!;
      const g = (map.image as HTMLCanvasElement).getContext('2d')!;
      skyline(g); sign(g, answer === 'clock');
      if (mark) drawSign(g, mark, 231, 31, 275);
      map.needsUpdate = true;
      face.name = 'home-' + answer;
      reply.visible = answer === 'ink';
    },
    view: closeup(pane, true, (_, lift, dt, still) => {
      pane.position.y = -1.4 * (1 - lift);
      pane.rotation.set(-0.25 * (1 - lift), 0.05, 0.019);
      if (!reply.visible) return;
      sinceReply = still ? 1 : Math.min(1, sinceReply + dt);
      reply.children.forEach((stroke, i) => {
        if (stroke instanceof THREE.Mesh) stroke.geometry.setDrawRange(0, Math.floor(36 * THREE.MathUtils.clamp(sinceReply * 3 - i, 0, 1)) * 36);
      });
    }),
  };
}

export function cakeNote(from: string, message: string, mark?: WindowSign) {
  const note = document.createElement('canvas');
  note.width = 1024; note.height = 690;
  const g = note.getContext('2d')!;
  g.fillStyle = '#ffe7b8'; g.fillRect(0, 0, 1024, 690);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = '#768ca562'; g.fillRect(0, 90 + i * 79, 1024, 2);
  }
  g.fillStyle = '#bd534566'; g.fillRect(62, 0, 3, 690);
  g.fillStyle = '#a14536'; g.font = 'bold 35px Overpass, sans-serif';
  g.fillText('UNION MARKET    /    NIGHT DESK', 97, 66);
  g.strokeStyle = '#ae651333'; g.lineWidth = 13;
  g.beginPath(); g.arc(955, 93, 151, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#352531'; g.font = 'italic 61px Alegreya, serif';
  let y = 163, line = '';
  for (const word of message.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (g.measureText(next).width <= 866) line = next;
    else { g.fillText(line, 94, y, 864); y += 79; line = word; }
  }
  g.fillText(line, 94, y, 864);
  g.fillText('— ' + from, 651, 547, 314);
  for (let i = 0; i < 57; i++) {
    g.fillStyle = i % 3 ? '#b0702a9c' : '#792b1d66';
    g.beginPath(); g.arc(64 + (i * 73) % 910, 606 + i * 47 % 71, i % 5 + 1, 0, Math.PI * 2); g.fill();
  }
  if (mark) { g.strokeStyle = '#483036'; drawSign(g, mark, 117, 439, 270); }
  return showPrint(note, 'birthday-post', 3.77);
}
