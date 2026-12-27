import type { Look } from '../rules/look';

export type Keepsake = 'paw' | 'portrait' | 'signed';
export type Sitter = { name: string; look: Look };
type Ink = CanvasRenderingContext2D;

function line(g: Ink, path: string, ink: string, width: number, fill?: string) {
  const p = new Path2D(path);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  g.strokeStyle = ink;
  g.lineWidth = width;
  g.stroke(p);
}

function oval(g: Ink, x: number, y: number, w: number, h: number, ink: string, turn = 0) {
  g.fillStyle = ink;
  g.beginPath();
  g.ellipse(x, y, w, h, turn, 0, Math.PI * 2);
  g.fill();
}

/** Same stamp on the receipt and on the stone. Coordinates span roughly 240 × 210. */
export function paw(g: Ink) {
  const ink = '#602579';
  line(g, 'M-89 71 Q-89 44 -58 29 C-39 11 -37 -10 -8 -12 Q25 -16 43 15 C53 29 104 51 82 85 C65 112 23 85 -5 89 Q-92 113 -89 71Z', ink, 3, ink);
  for (const [x, y, r] of [[-92, -13, -0.51], [-40, -64, -0.12], [29, -70, 0.2], [90, -20, 0.53]] as const) {
    oval(g, x, y, 24, 37, ink, r);
    oval(g, x + 5, y - 3, 20, 33, '#42195066', r);
  }
  // Stipple the dry edges of the pads with flecks of uninked paper.
  g.fillStyle = '#ffefce66';
  for (let i = 0; i < 600; i++) {
    const x = Math.sin(i * 31.31) * 111, y = Math.sin(i * 8.713) * 98;
    g.fillRect(x, y, 1 + i % 4, 1 + i % 3);
  }
}

function signature(g: Ink, x: number, y: number) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.08);
  line(g, 'M0 48 L7 4 L23 34 L41 0 L47 47 M61 20 L63 47 M80 5 L78 46 L100 43 M122 17 C101 17 101 51 123 47 C142 47 142 13 122 17 M6 61 Q63 55 151 59', '#32477e', 7);
  oval(g, 61, 6, 5, 5, '#32477e');
  g.restore();
}

function receipt(g: Ink) {
  g.fillStyle = '#a12430';
  g.fillRect(0, 0, 720, 78);
  g.fillRect(0, 403, 720, 12);
  oval(g, 61, 40, 23, 23, '#fff5db');
  oval(g, 61, 40, 11, 11, '#a12430');
  g.font = 'bold 43px sans-serif';
  g.fillStyle = '#fff5db';
  g.fillText('FARRAGUT NORTH', 105, 56, 427);
  g.fillText('8:47', 588, 56, 108);
  g.font = 'bold 26px monospace';
  g.fillStyle = '#743535';
  g.fillText('STATION RECEIPT', 55, 131);
  g.fillText('WITNESS', 176, 293);
  g.save();
  g.setLineDash([6, 10]);
  line(g, 'M359 87 V397 M60 376 H330', '#995349', 3);
  g.restore();
  signature(g, 175, 306);
  g.save();
  g.translate(509, 237);
  g.rotate(-0.21);
  g.scale(1.22, 1.22);
  paw(g);
  g.restore();
  // Milo has written the dog's name in the space for the fare.
  g.save();
  g.translate(51, 175);
  g.rotate(-0.065);
  line(g, 'M3 0 L4 71 C64 65 28 25 4 34 C47 35 52 -7 3 0 M53 8 L51 66 M100 9 C74 -9 53 25 85 33 C122 44 83 85 68 61 M146 12 C95 -24 103 96 145 61 M159 6 Q149 121 198 55 L201 8 M216 9 L219 70 M235 9 L278 4 M257 9 L253 73', '#32477e', 8);
  g.restore();
}

function drawing(g: Ink, { look, name }: Sitter) {
  const edge = '#4b3029', brown = '#95512d', ochre = '#e8a43d', sky = '#5087a2';
  const sketch = (path: string, fill?: string) => line(g, path, edge, 7, fill);
  // Bleed-through from the other side of the folded train schedule.
  g.fillStyle = '#74594b19';
  for (let i = 0; i < 10; i++) g.fillRect(27, 39 + i * 39, 668, 2);
  for (let i = 0; i < 7; i++) g.fillRect(27 + i * 109, 27, 2, 377);
  line(g, 'M36 372 L250 360 L127 384 L536 364 L378 386 L654 369 M101 346 L93 330 M102 351 L114 324 M570 350 L561 329 M577 351 L590 322', '#72934a', 9);
  // A small adventurer in the player's colours, proudly holding the lead.
  if (look.cape) sketch('M164 204 Q140 280 59 318 L148 330 L189 222Z', look.accent);
  sketch('M163 277 L156 351 L116 359 L119 368 L185 365 L194 297 L216 362 L271 361 Q266 348 241 344 L230 276Z', brown);
  sketch('M157 192 L118 226 L83 192 L62 206 L115 264 L160 241 L139 290 L245 288 L228 228 L270 261 L317 230 L303 206 L275 224 L233 190Z', look.cloth);
  line(g, 'M156 264 L233 259 M172 212 L196 236 L217 209', look.accent, 13);
  for (const [x, y] of [[65, 192], [314, 215]] as const) {
    oval(g, x, y, 22, 22, edge); oval(g, x, y, 15, 15, look.skin);
  }
  const pointy = look.features.includes('ears') || look.features.includes('goblin-ears');
  if (pointy) sketch('M124 135 L69 111 L124 177 M259 140 L320 107 L264 179', look.skin);
  sketch('M111 126 Q111 47 189 53 Q268 43 274 132 Q269 218 188 211 Q104 213 111 126Z', look.skin);
  sketch('M112 144 Q75 78 157 51 L136 38 L199 42 L229 26 L227 47 Q301 57 269 151 L244 104 L196 118 L210 96 L134 125 L140 108Z', look.hair);
  if (look.features.includes('beard')) sketch('M112 148 Q191 216 272 146 L246 205 L197 235 L139 212Z', look.hair);
  if (look.headgear && look.body === 'Mage') sketch('M77 106 L133 78 L160 13 L219 23 L255 73 L302 89Z', look.cloth);
  for (const x of [161, 231]) {
    oval(g, x, 146, 12, 15, '#fff5cc');
    oval(g, x + 3, 146, 9, 12, '#2c1c22');
  }
  line(g, 'M178 171 Q196 195 219 168', '#f7d9a4', 10);
  line(g, 'M178 171 Q196 195 219 168', '#381d23', 6);
  if (look.features.includes('tusks')) sketch('M177 186 L162 156 L159 189Z M214 185 L230 155 L232 187Z', '#fff5d8');
  g.font = 'bold 36px sans-serif';
  g.fillStyle = sky;
  g.fillText(name.trim().split(/\s+/)[0]!.toUpperCase(), 25, 55, 106);
  line(g, 'M61 70 Q74 86 98 83 L88 74 M98 83 L85 93', sky, 5);
  line(g, 'M316 207 Q363 294 431 219', '#ab242f', 6);
  // Biscuit takes up rather more than half the page.
  sketch('M571 242 Q659 245 655 156 Q712 165 662 253 Q639 279 597 280Z', ochre);
  sketch('M416 224 Q452 180 553 208 Q653 202 620 352 L570 355 L557 303 L489 305 L478 361 L412 360Z', ochre);
  line(g, 'M442 357 L450 319 M596 353 L596 320', brown, 6);
  sketch('M422 201 L536 197 L539 234 L425 240Z', '#cf3430');
  sketch('M381 139 Q383 60 477 59 Q575 46 575 141 Q563 230 472 223 Q377 227 381 139Z', ochre);
  sketch('M414 86 Q381 56 343 130 Q331 188 380 167Z M532 73 Q581 50 618 129 Q627 186 571 166Z', brown);
  oval(g, 468, 175, 62, 43, '#fff1ca');
  for (const x of [429, 516]) { oval(g, x, 135, 12, 15, '#301f23'); oval(g, x + 4, 129, 4, 5, '#ffefce'); }
  sketch('M452 181 C438 244 509 235 483 177Z', '#ee7378');
  line(g, 'M429 179 Q448 193 464 169 Q482 194 504 173', edge, 6);
  oval(g, 465, 158, 21, 14, '#301f23');
  for (const [x, y] of [[427, 254], [476, 274], [527, 251]] as const) {
    line(g, `M${x - 10} 231 L${x} ${y} L${x + 12} 229`, sky, 10);
    oval(g, x, y, 23, 24, brown); oval(g, x, y, 17, 18, '#ffd539');
    line(g, `M${x - 9} ${y + 4} l14 -14`, '#fff7bc', 5);
  }
  line(g, 'M333 74 C292 52 299 6 333 33 C371 -4 381 50 333 74Z', '#bb3534', 6, '#f25547');
  g.save(); g.translate(554, 387); g.scale(0.65, 0.65); signature(g, 0, 0); g.restore();
}

/** The slip the player picks up and the one in their pack use the same artwork. */
export function miloPaper(kind: Keepsake, hero: Sitter) {
  const canvas = document.createElement('canvas');
  canvas.width = 720; canvas.height = 432;
  const g = canvas.getContext('2d')!;
  g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#ffedc7';
  g.fillRect(0, 0, canvas.width, canvas.height);
  if (kind === 'paw') receipt(g);
  else drawing(g, hero);
  if (kind === 'signed') {
    g.save();
    g.translate(648, 74);
    g.rotate(0.24);
    g.scale(0.49, 0.49);
    paw(g);
    g.restore();
  }
  const fold = g.createLinearGradient(333, 0, 392, 0);
  fold.addColorStop(0, '#8e593000'); fold.addColorStop(0.45, '#8e59302e');
  fold.addColorStop(0.52, '#fff8e280'); fold.addColorStop(1, '#fff8e200');
  g.fillStyle = fold; g.fillRect(330, 0, 64, 432);
  // Broken wax and paper tooth remain in the same places on every viewing.
  g.fillStyle = '#fff5d842';
  for (let i = 0; i < 5800; i++) {
    g.fillRect(i * 353 % 719, (i * 103 + i * i * 5) % 431, 1 + i % 4, 1 + i % 2);
  }
  return canvas;
}
