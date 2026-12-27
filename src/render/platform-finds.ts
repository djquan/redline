import * as THREE from 'three';
import { RHYME } from '../world/ferry';
import { closeup } from './closeup';
import { box, mat } from './solids';

/** The second line turns the find over. No timer can take the clue away. */
export function inspectFind(item: 'collar-tag' | 'timetable') {
  const subject = item === 'collar-tag' ? brassTag() : timetable();
  let back = false, t = 0;
  const view = closeup(subject, true, (_, lift, dt, still) => {
    if (back) t = still ? 1 : Math.min(1, t + dt / 0.43);
    const flip = THREE.MathUtils.smoothstep(t, 0, 1);
    subject.rotation.set((1 - lift) * 0.35, flip * Math.PI, -0.05, 'YXZ');
    subject.position.y = -1.5 * (1 - lift);
  });
  return { view, page(line: number) { back = line > 1; } };
}

function surface(name: string, geometry: THREE.BufferGeometry, width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement('canvas');
  sheet.width = width; sheet.height = height;
  draw(sheet.getContext('2d')!);
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  const side = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  side.name = name;
  return side;
}

function stamp(g: CanvasRenderingContext2D, reverse: boolean) {
  const metal = g.createLinearGradient(75, 5, 424, 505);
  for (const [i, color] of ['#bd742f', '#ffdf86', '#ffefb3', '#edb959', '#cc822c'].entries()) metal.addColorStop(i / 4, color);
  g.fillStyle = metal; g.fillRect(0, 0, 512, 512);
  g.lineWidth = 4;
  for (const [r, color] of [[244, '#fff7c6'], [238, '#ac652d'], [227, '#e4a857']] as const) {
    g.strokeStyle = color;
    g.beginPath(); g.arc(256, 256, r, 0, 2 * Math.PI); g.stroke();
  }
  g.fillStyle = '#502618';
  g.beginPath(); g.arc(256, 66, 18, 0, 2 * Math.PI); g.fill();
  g.textAlign = 'center';
  if (reverse) {
    // Uneven capitals cut into the brass with a compass point.
    g.font = 'bold 64px monospace';
    g.shadowOffsetY = 3; g.shadowColor = '#fff2bf';
    for (const [row, line] of ['IF LOST', 'FIND MILO', 'REWARD'].entries()) {
      for (const [i, glyph] of [...line].entries()) {
        g.save();
        g.translate(256 + (i - (line.length - 1) / 2) * 42, 191 + row * 88 + 5 * Math.sin(i * 4 + row));
        g.rotate(0.13 * Math.cos(i + row));
        g.fillText(glyph, 0, 0);
        g.restore();
      }
    }
    g.strokeStyle = '#713d1b'; g.lineWidth = 5;
    g.stroke(new Path2D('M150 395 L360 384 M184 402 L332 396'));
  } else {
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(190 + i * 44, i === 0 || i === 3 ? 168 : 142, 17, 24, (i - 1.5) * 0.32, 0, Math.PI * 2);
      g.fill();
    }
    g.fill(new Path2D('M256 183 C216 183 165 267 223 257 Q256 245 289 257 C347 267 296 183 256 183'));
    g.font = '900 86px Overpass, sans-serif';
    g.fillText('BISCUIT', 256, 356, 342);
  }
}

function brassTag() {
  const tag = new THREE.Group();
  const gold = mat('#ffa947', { metalness: 0.28, roughness: 0.45 });
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.089, 48), gold);
  edge.rotation.x = Math.PI / 2;
  tag.add(edge);
  for (const reverse of [false, true]) {
    const face = surface(reverse ? 'milo-reward' : 'biscuit-tag', new THREE.CircleGeometry(1.24, 48), 512, 512, g => stamp(g, reverse));
    face.position.z = reverse ? -0.046 : 0.046;
    if (reverse) face.rotation.y = Math.PI;
    tag.add(face);
  }
  const link = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.043, 8, 24), gold);
  link.position.y = 1.16; link.rotation.y = 1.32;
  tag.add(link);
  box(tag, 0.38, 0.6, 0.16, 0, 1.29, 0, mat('#c82037'));
  box(tag, 0.43, 0.1, 0.19, 0, 1.5, 0, gold);
  const hanger = new THREE.Group();
  tag.position.y = -0.28; hanger.add(tag);
  return hanger;
}

function sketch(g: CanvasRenderingContext2D, reverse: boolean) {
  const ink = '#253d4c', pencil = '#9d2925';
  g.fillStyle = '#ffeec6'; g.fillRect(0, 0, 880, 540);
  g.strokeStyle = '#b18a57'; g.lineWidth = 4; g.strokeRect(18, 18, 844, 504);
  g.fillStyle = ink; g.fillRect(32, 32, 816, 79);
  g.font = 'bold 43px Overpass, sans-serif'; g.fillStyle = '#fff3cf'; g.textAlign = 'center';
  g.fillText(reverse ? 'ON THE RETURN TRIP' : 'NIGHT FERRY', 440, 89);
  if (reverse) {
    g.fillStyle = pencil;
    g.font = 'italic bold 71px Alegreya, serif';
    g.translate(440, 328); g.rotate(-0.045);
    const words = RHYME.split(' ');
    for (const [i, start] of [0, 3, 7, 10].entries()) {
      const line = words.slice(start, [3, 7, 10, words.length][i]).join(' ');
      g.fillText(line, 0, -108 + i * 83, 767);
    }
  } else {
    // The same three lamps as the Mall, in geographic order.
    g.fillStyle = '#e9a055';
    g.beginPath(); g.arc(681, 244, 84, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink;
    g.fill(new Path2D('M78 278 L105 254 L116 269 L141 243 L170 267 L196 247 L219 270 L274 258 L305 272 L334 244 L378 271 L406 252 L456 267 L493 245 L529 269 L555 247 L590 267 L627 249 L666 271 L714 249 L760 265 L809 249 L809 307 L78 307Z'));
    g.fillStyle = '#fffef4'; g.strokeStyle = ink; g.lineWidth = 5;
    const needle = new Path2D('M421 289 L429 164 L444 132 L459 164 L467 289Z');
    g.fill(needle); g.stroke(needle);
    g.fillStyle = '#76a4aa'; g.fill(new Path2D('M284 312 L605 312 L781 464 L98 464Z'));
    g.fillStyle = '#dbe1ce'; g.fill(new Path2D('M421 312 L467 312 L444 449Z'));
    for (const x of [151, 443, 733]) {
      g.fillStyle = ink; g.fillRect(x - 5, 339, 10, 139); g.fillRect(x - 19, 472, 38, 9);
      g.fillStyle = '#ffca55'; g.beginPath(); g.arc(x, 334, 21, 0, 2 * Math.PI); g.fill(); g.stroke();
      g.strokeStyle = pencil; g.lineWidth = 6; g.beginPath(); g.ellipse(x, 334, 44, 39, -0.5, 0, 2 * Math.PI); g.stroke();
      g.strokeStyle = ink;
    }
  }
  g.resetTransform();
  for (const x of [220, 440, 660]) {
    const crease = g.createLinearGradient(x - 30, 0, x + 30, 0);
    crease.addColorStop(0, '#70492700'); crease.addColorStop(0.48, '#70492733');
    crease.addColorStop(0.5, '#ffffea66'); crease.addColorStop(1, '#ffffea00');
    g.fillStyle = crease; g.fillRect(x - 30, 0, 60, 540);
  }
}

function timetable() {
  const paper = new THREE.Group();
  for (const reverse of [false, true]) {
    const sheet = surface(reverse ? 'ferry-rhyme' : 'ferry-sketch', new THREE.PlaneGeometry(3.78, 2.32), 880, 540, g => sketch(g, reverse));
    if (reverse) sheet.rotation.y = Math.PI;
    paper.add(sheet);
  }
  return paper;
}
