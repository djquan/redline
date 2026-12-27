import type { BedStory } from '../story/blue-house';

/** Ruth gets the other side of the slate. The pack keeps a copy of her drawing. */
export function ruthsDrawing(story: BedStory) {
  const sheet = document.createElement('canvas');
  sheet.width = 512; sheet.height = 384;
  const g = sheet.getContext('2d')!;
  const chalk = '#e7efe3', sky = '#66cafa', yellow = '#ffd765', red = '#ff7364';
  g.fillStyle = '#142537'; g.fillRect(0, 0, 512, 384);
  g.lineCap = g.lineJoin = 'round';
  const draw = (d: string, color = chalk, width = 5, fill?: string) => {
    const path = new Path2D(d);
    if (fill) { g.fillStyle = fill; g.fill(path); }
    g.strokeStyle = color; g.lineWidth = width; g.stroke(path);
  };
  const dot = (x: number, y: number, radius: number, color: string) => {
    g.fillStyle = color; g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.fill();
  };
  const letters = (text: string, x: number, y: number, size: number, shade: string) => {
    g.fillStyle = shade; g.font = 'bold ' + size + 'px sans-serif';
    for (const [i, ch] of [...text].entries()) {
      g.fillText(ch, x, y + (i % 3 - 1) * 1.7);
      x += g.measureText(ch).width + 1;
    }
  };
  const wolf = story === 'bed-wolf';
  draw('M18 63L20 18L249 14L252 60Z');
  letters(wolf ? 'FOREST GLEN' : 'SHADY GROVE', 32, 50, 26, chalk);
  draw('M21 315Q155 307 306 315L492 311M23 341L488 337', sky);
  for (let x = 30; x < 490; x += 33) draw('M' + x + ' 309l-6 35', sky, 3);
  for (const [x, y] of [[278, 38], [354, 68], [421, 26], [457, 122], [44, 110], [112, 84]] as const) {
    draw(`M${x - 9} ${y}l19 -1m-9 -9v20`, yellow, 3);
  }
  draw('M475 36Q427 63 479 90C424 110 412 30 475 36Z', yellow, 3, yellow);
  if (wolf) {
    // The train is already leaving. The little sound has a long way to go.
    draw('M494 220L393 217Q355 218 350 250L346 291L491 288Z', chalk, 5, '#283951');
    draw('M374 236H396V255H370ZM410 235H440V254H410ZM458 235H482V254H458Z', yellow, 3, yellow);
    draw('M358 272L490 270', red, 10);
    for (const x of [372, 457]) dot(x, 299, 10, chalk);
    draw('M331 283L267 281M330 258L304 259M328 238L290 239', sky, 4);
    draw('M140 271C104 290 79 271 41 224Q27 295 91 298L179 301L167 234L209 162L236 139L215 140L238 108L173 136L144 116L140 159L104 168L124 178C86 210 93 255 140 271Z', sky, 6, '#24658b');
    draw('M227 124L196 152L223 145L169 221L141 199M45 234L61 270L46 265', chalk, 5, chalk);
    draw('M134 242Q167 274 126 285L154 295M184 239L201 301H217', sky, 6);
    draw('M162 158Q170 165 177 155', '#132332', 5);
    dot(238, 109, 7, chalk);
    for (const [i, size] of [35, 30, 25, 21, 15].entries()) letters(i ? 'o' : 'a', 258 + i * 26, 113 - i * 5, size, chalk);
  } else {
    draw('M30 295L35 195Q39 144 109 139L475 142L486 292Z', chalk, 6, '#273d57');
    draw('M49 218L68 166L123 163L121 217ZM148 163L249 165L250 218L147 219ZM375 162H456L459 215L374 217Z', yellow, 4, '#63473b');
    draw('M40 250L474 247', red, 14);
    for (const x of [76, 129, 381, 439]) dot(x, 300, 11, chalk);
    draw('M274 292L276 161L349 160L355 292Z', chalk, 5, '#182731');
    draw('M308 276L312 160M312 277L292 290M312 273L334 291M311 232L345 216', '#e2a85a', 9);
    draw('M282 176C244 165 241 124 268 113C247 69 302 58 316 83C341 57 376 96 355 123C390 158 341 190 320 178Q298 190 282 176Z', yellow, 5, '#b65e34');
    dot(291, 137, 6, chalk); dot(329, 137, 6, chalk);
    draw('M299 152Q310 167 321 151', chalk, 4);
    dot(189, 192, 22, '#a26a50');
    draw('M169 193Q171 166 197 174L211 184L192 180L172 196M172 216Q189 206 205 216', yellow, 5);
    dot(187, 192, 3, chalk); dot(203, 190, 3, chalk);
    draw('M189 201Q197 207 204 199', chalk, 3);
    draw('M217 216L238 127M216 118L258 128M216 116l-3 12M229 120l-3 12M242 121l-3 12M258 126l-3 12', red, 5);
    for (let i = 0; i < 11; i++) {
      const x = 38 + i * 41, y = 359 + (i * 7 % 16);
      draw(`M${x} ${y}q4 -12 18 -5q-5 13 -18 5`, i % 2 ? red : yellow, 3);
    }
  }
  // Little breaks in the chalk where it skips over a worn surface.
  g.globalAlpha = 0.33;
  for (let i = 0; i < 3900; i++) dot((i * 127.39) % 512, (i * i * 0.813) % 384, 1, '#101d2f');
  return sheet;
}
