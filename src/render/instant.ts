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

export async function instantPhoto(looks: readonly Look[]) {
  const sheet = document.createElement('canvas');
  sheet.width = 1072; sheet.height = 946;
  const g = sheet.getContext('2d')!;
  g.fillStyle = '#fff3da'; g.fillRect(0, 0, sheet.width, sheet.height);
  g.save(); g.translate(36, 36);
  g.beginPath(); g.rect(0, 0, 1000, 780); g.clip();
  pool(g, looks.length < 3 ? 810 : looks.length === 3 ? 660 : 510);
  await groupPortrait(looks, g);
  const lens = g.createRadialGradient(500, 380, 220, 500, 380, 680);
  lens.addColorStop(0, '#ff915014'); lens.addColorStop(1, '#3a173679');
  g.fillStyle = lens; g.fillRect(0, 0, 1000, 780);
  g.restore();
  g.fillStyle = '#35365e'; g.translate(73, 906); g.rotate(-0.019);
  g.font = 'italic bold 66px serif';
  g.fillText('Washington, D.C.', 0, 0);
  g.font = 'italic 59px serif'; g.fillText('— June', 748, -3);
  return sheet;
}
