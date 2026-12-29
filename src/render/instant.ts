import { welcomeChalk } from './welcome';
import type { PhotoBack, SchoolBack } from '../story/photograph';
import type { Look } from '../rules/look';
import { groupPortrait } from './portrait';

/** The south bank at dusk, as seen from a child's height. */
function pool(g: CanvasRenderingContext2D, x: number) {
  const sky = g.createLinearGradient(0, 0, 0, 740);
  for (const [y, color] of [[0, '#393968'], [0.21, '#c97380'], [0.4, '#ffd584'], [0.47, '#ffa483'], [0.51, '#6b5575'], [0.73, '#434666'], [1, '#192b48']] as const) sky.addColorStop(y, color);
  g.fillStyle = sky; g.fillRect(0, 0, 1000, 780);
  const sun = g.createRadialGradient(260, 237, 27, 260, 237, 230);
  sun.addColorStop(0, '#fff8c2'); sun.addColorStop(0.03, '#ffcd73cc'); sun.addColorStop(1, '#ffb56300');
  g.fillStyle = sun; g.fillRect(0, 0, 1000, 440);
  const poly = (paint: string, ...xy: number[]) => {
    g.fillStyle = paint; g.beginPath();
    for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i]!, xy[i + 1]!);
    g.closePath(); g.fill();
  };
  for (let i = 1; i < 20; i++) {
    const u = (i * 437) % 1100 - 100, v = 30 + (i * 64) % 184;
    poly('#ffe4b42c', u, v, u + 90, v - 5, u + 184, v + 1, u + 30, v + 4);
  }
  for (let i = 0; i < 40; i++) {
    const y = 260 + i * 81 % 39;
    g.fillStyle = '#996478'; g.fillRect(i * 26, y, 28, 333 - y);
    g.fillStyle = '#ffc683'; g.fillRect(i * 26 + 10, y + 8, 4, 4);
  }
  g.save(); g.translate(x, 0);
  poly('#ffedca', -20, 310, -14, 62, 0, 25, 0, 310);
  poly('#ab7e7b', 0, 310, 0, 25, 14, 62, 20, 310);
  poly('#e9b085', -14, 62, 0, 25, 14, 62);
  g.fillStyle = '#54415b';
  for (const n of [-11, -6, 3, 8]) g.fillRect(n, 68, 3, 5);
  g.restore();
  for (let i = 0; i < 50; i++) {
    const u = i * 21, v = 282 + (i * 107 % 31) - Math.max(0, Math.abs(u - 500) - 270) * 0.33;
    poly(i % 3 ? '#4f4059' : '#68475b', u - 34, 329, u - 22, v + 7, u + 5, v - 12, u + 31, v + 4, u + 47, 332);
  }
  g.fillStyle = '#272b45'; g.fillRect(0, 324, 1000, 19);
  poly('#ffd49b6b', x - 18, 344, x + 18, 344, x + 11, 571, x, 605, x - 10, 571);
  for (let i = 0; i < 145; i++) {
    g.fillStyle = i % 4 ? '#e6a78d4b' : '#2934618a';
    g.fillRect(i * 789 % 1000, 348 + (i * 97 % 282), 10 + (i * 73 % 82), 3);
  }
  for (const side of [1, -1]) {
    g.save();
    if (side === -1) { g.translate(1000, 0); g.scale(-1, 1); }
    poly('#27253e', 0, 342, 450, 342, 0, 545);
    poly('#eca16f', 0, 503, 450, 342, 0, 519);
    g.restore();
  }
}

function field(g: CanvasRenderingContext2D) {
  const sky = g.createLinearGradient(0, 0, 0, 780);
  sky.addColorStop(0, '#6db9ca'); sky.addColorStop(0.46, '#ffeac9');
  sky.addColorStop(0.48, '#517b50'); sky.addColorStop(1, '#acb75a');
  g.fillStyle = sky; g.fillRect(0, 0, 1000, 780);
  const disc = (x: number, y: number, r: number, color: string) => {
    g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  for (let i = 0; i < 12; i++) disc(83 * i + 41, 362, 72 + (i * 37) % 46, i % 2 ? '#3e785f' : '#537c4d');
  for (let i = 0; i < 36; i++) {
    const x = 940 + Math.cos(i * 2) * (i * 19 % 238), y = 111 + Math.sin(i * 2) * (i * 7 % 178);
    disc(x, y, 72, ['#d1662f', '#ed993b', '#ecb44b'][i % 3]!);
  }
  g.strokeStyle = '#6f3c35'; g.lineWidth = 5;
  for (let i = 0; i < 15; i++) {
    const x = i * 69 - 17, y = 120 - 0.00052 * (x - 500) ** 2;
    g.save(); g.translate(x, y); g.rotate(0.00104 * (500 - x));
    g.fillStyle = ['#c83b52', '#f9b240', '#fff1cf', '#226874'][i % 4]!;
    g.beginPath(); g.moveTo(1, 0); g.lineTo(65, 0); g.lineTo(34, 79); g.fill();
    g.beginPath(); g.moveTo(-3, 0); g.lineTo(73, 0); g.stroke();
    g.restore();
  }
  g.strokeStyle = '#ffe9c4'; g.lineWidth = 13;
  g.beginPath(); g.moveTo(0, 590); g.lineTo(450, 410); g.lineTo(1000, 615); g.stroke();
}

// The birthday scene and the Pack share a single exposure of the whole class.
let classPrint: { key: string; image: HTMLCanvasElement } | undefined;

export async function instantPhoto(looks: readonly Look[], location: 'pool' | 'birthday' | 'school' | 'ada' = 'pool') {
  const sheet = document.createElement('canvas');
  sheet.width = 1072; sheet.height = 946;
  sheet.dataset.side = 'front';
  sheet.dataset.location = location;
  const g = sheet.getContext('2d')!;
  const key = location === 'school' ? JSON.stringify(looks) : undefined;
  if (key && classPrint?.key === key) {
    g.drawImage(classPrint.image, 0, 0);
    return sheet;
  }
  g.fillStyle = '#fff3da'; g.fillRect(0, 0, sheet.width, sheet.height);
  g.save(); g.translate(36, 36);
  g.beginPath(); g.rect(0, 0, 1000, 780); g.clip();
  if (location === 'ada') {
    const blue = g.createRadialGradient(460, 337, 80, 515, 433, 661);
    blue.addColorStop(0, '#afdbcf'); blue.addColorStop(1, '#306275');
    g.fillStyle = blue; g.fillRect(0, 0, 1000, 780);
  } else if (location === 'school') classroom(g);
  else if (location === 'birthday') field(g);
  else pool(g, looks.length < 3 ? 810 : looks.length === 3 ? 660 : 510);
  g.save();
  if (location === 'ada') { g.translate(-68, -184); g.scale(1.66, 1.66); }
  await groupPortrait(looks, g, location === 'school');
  g.restore();
  const lens = g.createRadialGradient(500, 380, 220, 500, 380, 680);
  lens.addColorStop(0, '#ff915014'); lens.addColorStop(1, '#3a173679');
  g.fillStyle = lens; g.fillRect(0, 0, 1000, 780);
  g.restore();
  g.fillStyle = '#35365e'; g.translate(73, 906); g.rotate(-0.019);
  g.font = 'italic bold 66px serif';
  if (location === 'ada') {
    g.fillText('Ada Bell', 0, 0);
    g.font = 'italic 58px serif'; g.fillText('Age 8', 767, -4);
    return sheet;
  }
  g.fillText(location === 'school' ? 'Friday. Everybody here.' : location === 'birthday' ? 'Saturday. Ada is nine.' : 'Washington, D.C.', 0, 0, 731);
  g.font = 'italic 59px serif'; g.fillText(location === 'school' ? '— Nico' : location === 'birthday' ? '— Niles' : '— June', 748, -3);
  if (key) classPrint = { key, image: sheet };
  return sheet;
}

/** Blue ink at the station, soft pencil on the train. */
export function reversePhoto(back: PhotoBack | SchoolBack) {
  const sheet = document.createElement('canvas');
  sheet.width = 1072; sheet.height = 946;
  sheet.dataset.side = 'back';
  const g = sheet.getContext('2d')!;
  const paper = g.createLinearGradient(0, 0, 1072, 946);
  paper.addColorStop(0, '#f9ead0'); paper.addColorStop(0.66, '#fff7e4'); paper.addColorStop(1, '#e3c6a5');
  g.fillStyle = paper; g.fillRect(0, 0, 1072, 946);
  g.fillStyle = '#392e39'; g.fillRect(0, 24, 1072, 29); g.fillRect(0, 870, 1072, 58);
  g.fillStyle = '#e7c5a5'; g.font = 'bold 34px monospace'; g.fillText('08   47', 846, 911);
  if ('lines' in back) {
    schoolNote(g, back);
    return sheet;
  }
  const { names, ink } = back;
  g.save(); g.translate(90, 157); g.rotate(-0.029);
  g.fillStyle = '#24406b'; g.font = 'bold 64px sans-serif'; g.fillText(names.length > 1 ? 'Left to right' : 'By the pool', 0, 0);
  for (const [i, name] of names.entries()) {
    g.font = 'italic bold 76px serif';
    g.fillText(name, 22 + i * 7, 110 + 92 * i, 820);
  }
  g.restore();
  g.save(); g.translate(80, 684); g.rotate(0.02);
  if (ink) {
    g.fillStyle = '#423842'; g.font = 'italic bold 82px serif';
    g.fillText(ink.message, 0, 0, 906);
    g.font = 'italic 67px serif'; g.textAlign = 'right'; g.fillText('— ' + ink.from, 860, 103);
  } else {
    g.fillStyle = '#24406b'; g.font = 'italic bold 72px serif';
    g.fillText('Behind the camera', 26, 1); g.fillText('June', 700, 82);
    g.lineWidth = 7; g.strokeStyle = '#24406b'; g.stroke(new Path2D('M688 106 Q760 88 883 98 M716 122 L829 109'));
  }
  g.restore();
  return sheet;
}

function classroom(g: CanvasRenderingContext2D) {
  g.save();
  g.fillStyle = '#e9c88e'; g.fillRect(0, 0, 1000, 780);
  for (const x of [-30, 869]) {
    g.fillStyle = '#96533e'; g.fillRect(x, 0, 161, 353);
    const light = g.createLinearGradient(0, 0, 0, 266);
    light.addColorStop(0, '#8cd1e3'); light.addColorStop(1, '#ffefb6');
    g.fillStyle = light;
    for (const u of [x + 8, x + 85]) for (const y of [0, 114, 228]) g.fillRect(u, y, 68, 104);
  }
  g.fillStyle = '#7c4433'; g.fillRect(158, 16, 684, 354);
  g.fillStyle = '#155153'; g.fillRect(170, 28, 660, 314);
  g.font = 'bold 78px Georgia, serif'; g.textAlign = 'center';
  g.fillStyle = '#fff7db'; g.fillText('ROOM NINE', 500, 115);
  for (const x of [213, 785]) {
    g.fillStyle = '#ffce68'; g.fillText('☆', x, 111);
  }
  for (const y of [378, 544, 710]) {
    g.fillStyle = '#bd7951'; g.fillRect(0, y, 1000, 166);
    g.fillStyle = '#e3a968'; g.fillRect(0, y + 53, 1000, 12);
    g.fillStyle = '#824132'; g.fillRect(0, y + 65, 1000, 101);
    g.fillStyle = '#a45539'; g.fillRect(0, y + 84, 1000, 66);
  }
  g.strokeStyle = '#ffdf91'; g.lineWidth = 7; g.lineCap = 'round';
  g.stroke(new Path2D('M478 728 L521 752 M522 729 L481 751'));
  g.restore();
}

function schoolNote(g: CanvasRenderingContext2D, { lines, symbol }: SchoolBack) {
  g.save(); g.translate(78, 183); g.rotate(-0.027);
  g.fillStyle = '#c34432'; g.font = 'bold 76px sans-serif';
  g.fillText('FOR MONDAY', 9, 0);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = '#6595ac70'; g.fillRect(0, 137 + i * 125, 908, 3);
  }
  g.font = 'italic bold 77px Georgia, serif'; g.fillStyle = '#234778';
  for (const [i, line] of lines.entries()) g.fillText(line, 12, 129 + i * 125, 899);
  g.fillText('Nico Park', 518, 618, 377);
  g.strokeStyle = '#234778'; g.lineWidth = 6; g.lineCap = 'round';
  g.stroke(new Path2D('M524 646 Q745 622 908 647 M614 665 L757 655'));
  if (symbol) {
    g.rotate(0.045);
    g.drawImage(welcomeChalk(symbol), 82, 307, 288, 288);
  } else {
    // The same small shoe Nico used to print the back of his note at recess.
    g.translate(159, 413); g.rotate(0.41);
    g.fillStyle = '#2347789c';
    g.fill(new Path2D('M-65 2 Q-76 -88 0 -90 Q80 -93 70 8 L55 65 L-56 65 Z M-50 91 L54 91 L54 148 Q48 219 -43 187 Z'));
    g.fillStyle = '#fff2d2';
    for (const y of [-28, 9, 130]) g.fillRect(-40, y, 80, 9);
  }
  g.restore();
}
