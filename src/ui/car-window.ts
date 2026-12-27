import type { Aboard, Passage } from '../game/aboard';
import type { Creature } from '../rules/creature';
import { portrait } from '../render/portrait';
import { face, h } from './dom';
import { drawFind } from './findArt';

/** Small illustrations in the margin of Last Train. The portraits come
 * from the same studio as the seats below, including the player's double. */
type Ink = CanvasRenderingContext2D;
type Color = string | CanvasGradient;

function tools(g: Ink) {
  function box(c: Color, x: number, y: number, w: number, h: number, r = 0) {
    g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  }
  function fade(top: string, bottom: string, start = 0, end = 320) {
    const grad = g.createLinearGradient(0, start, 0, end);
    grad.addColorStop(0, top); grad.addColorStop(1, bottom);
    return grad;
  }
  function path(c: Color, d: string, width = 0) {
    if (!width) { g.fillStyle = c; g.fill(new Path2D(d)); return; }
    g.lineWidth = width; g.strokeStyle = c; g.stroke(new Path2D(d));
  }
  function light(c: string, x: number, y: number, r: number) {
    const halo = g.createRadialGradient(x, y, 0, x, y, r);
    halo.addColorStop(0, c); halo.addColorStop(1, c.slice(0, 7) + '00');
    box(halo, x - r, y - r, r * 2, r * 2);
  }
  function label(t: string, x: number, y: number, size: number, c = '#fff3cd') {
    g.fillStyle = c; g.font = 'bold ' + size + 'px sans-serif'; g.textAlign = 'center';
    g.fillText(t, x, y);
  }
  return { box, fade, path, light, label };
}

const black = '#171827', steel = '#acb6c6', cream = '#fff1d3', gold = '#ffc16a';

function car(g: Ink) {
  const { box, fade, light, path } = tools(g);
  box(fade('#555968', '#272333'), 0, 0, 320, 320);
  box('#17151c', 17, 23, 286, 218, 23);
  box(fade('#192038', '#060924', 24, 198), 24, 29, 272, 201, 16);
  for (let i = 0; i < 5; i++) {
    const x = 48 + i * 48;
    light('#ffa64352', x, 114, 29);
    box('#ffdf9c', x - 3, 111, 7, 4, 2);
  }
  path('#c1ddff12', 'M73 29H145L67 230H34L24 218V153ZM161 29H179L101 230H83Z');
  box('#592239', 0, 235, 320, 85);
  for (const x of [-100, 109, 318]) {
    box(fade('#c1554e', '#822635', 202, 296), x, 202, 203, 126, 22);
    box('#ffb18d7d', x + 13, 206, 177, 4, 2);
  }
  box('#f5deb5', 0, 0, 320, 7);
  box('#ffecca', 61, 0, 198, 11, 4);
  light('#fbc4894d', 170, 0, 155);
}

function cabinet(g: Ink, way: string, won: boolean) {
  const { box, fade, label, path, light } = tools(g);
  const open = won && ['pick', 'force', 'use-umbrella', 'use-coil', 'use-green-laces'].includes(way);
  box(fade('#746760', '#303242'), 0, 0, 320, 320);
  box('#262232', 17, 23, 224, 282, 10);
  box(fade('#ff7251', '#951e34'), 12, 16, 218, 276, 8);
  box('#6c1729', 24, 64, 193, 215, 6);
  label('EMERGENCY', 121, 51, 27);
  if (open) {
    box(fade('#1c1321', '#694142'), 30, 72, 181, 199);
    box('#b47460', 30, 247, 181, 7);
    if (way === 'pick') path('#f1b961', 'M73 244H183L143 218L90 227Z');
    if (way === 'use-green-laces' || way === 'pick' || way === 'force') {
      for (const x of way === 'pick' ? [87, 156] : [118]) {
        box('#eab479', x - 13, 133, 26, 28, 3);
        box('#fedec2', x - 17, 149, 34, 11, 3);
        box(fade('#fca996', '#cb2548', 171, 228), x - 29, 164, 58, 65, 21);
        box('#fff3da', x - 21, 176, 7, 27, 4);
      }
    }
    if (way === 'use-green-laces') {
      drawFind(g, 'green-laces', 83, 116, 74);
      for (let i = 0; i < 5; i++) {
        const y = 87 + i * 36;
        light('#4cffa9bf', 195, y, 30); box('#c2ffd9', 189, y - 6, 12, 12, 6);
      }
    }
    if (way === 'use-coil') drawFind(g, 'receipt', 47, 98, 145);
    if (way === 'use-umbrella') drawFind(g, 'ring', 48, 102, 136);
    path('#a92835', 'M22 67L-26 29V318L22 279Z');
  } else {
    box(fade('#df3437', '#912338'), 29, 69, 183, 204, 5);
    label('EQUIPMENT', 121, 96, 19);
    path(cream, 'M97 116H132V143H160V178H132V205H97V178H69V143H97Z');
    for (let y = 225; y < 264; y += 13) box('#5d172c', 57, y, 112, 6, 2);
    box('#f4c470', 182, 180, 22, 33, 9); box(black, 190, 188, 6, 16, 3);
    for (const y of [100, 212]) box(steel, 16, y, 20, 30, 3);
  }
  g.save(); g.translate(260, 135); g.rotate(0.134);
  box('#130e224d', -43, -40, 100, 123);
  box('#ffde94', -48, -46, 96, 120);
  box('#e8dfbfbc', -27, -61, 59, 26);
  for (const w of [63, 67, 38, 58]) { g.translate(0, 14); box('#7c5241', -35, -28, w, 4, 2); }
  label('Good luck', 1, 3, 15, '#702b25'); g.restore();
}

function speaker(g: Ink, way: string, won: boolean) {
  const { box, fade, path, light, label } = tools(g);
  const live = way === 'use-mail-tube' || way === 'use-overhead' || (way === 'answer' && won) || way === 'use-deadman';
  box(fade('#595d69', '#262737'), 0, 0, 320, 320);
  for (const x of [-12, 163]) {
    box(black, x, 224, 169, 118, 5); box(steel, x + 7, 231, 155, 110, 4);
    box('#171929', x + 20, 246, 129, 98, 14);
    path('#30405c', 'M' + (x + 45) + ' 255h51l-30 72h-32v-47Z');
  }
  box(black, 27, 31, 266, 178, 17);
  box(fade('#d2cfb5', '#766859', 25, 195), 28, 25, 264, 169, 15);
  box('#1d202b', 44, 40, 232, 138, 10);
  if (way === 'mend' || way === 'use-overhead') {
    path('#e34f4a', 'M65 41C67 136 200 89 204 180', 12);
    path('#58a6d4', 'M219 41C207 108 85 104 87 176', 12);
    for (const y of [48, 153]) box(steel, 60, y, 178, 18, 6);
    light(won ? '#81ffdb94' : '#ff8f49de', 155, 110, 76);
  } else {
    for (let y = 53; y < 167; y += 16) box('#8e8c86', 55, y, 153, 6, 3);
    for (const y of [62, 109, 154]) box('#6c6a62', 224, y - 10, 20, 20, 10);
    const lamp = live ? '#88ffce' : '#ff903a';
    box(lamp, 224, 52, 20, 20, 10); light(lamp + '99', 234, 62, 42);
  }
  box(black, 75, 191, 170, 42, 4);
  label('704', 160, 223, 32, live ? '#9cffe5' : gold);
  if (way === 'use-mail-tube') drawFind(g, 'mail-tube', 170, 141, 161);
  if (way !== 'ignore') {
    const signal = live ? '#a2ffed' : '#ffdbac';
    for (const x of [18, 302]) {
      g.save(); g.translate(x, 110); g.scale(x < 100 ? 1 : -1, 1);
      path(signal, 'M7 -35Q-13 0 7 35', 7); g.restore();
    }
  }
}

function circle(g: Ink, way: string, won: boolean) {
  const { box, fade, path, light } = tools(g);
  box(fade('#a84747', '#5e2237', 0, 103), 0, 0, 320, 105);
  box('#fdbb82', 0, 94, 320, 4);
  box('#1f1c2d', 0, 106, 320, 30);
  box(fade('#28283b', '#494663', 136, 320), 0, 136, 320, 184);
  path('#17142073', 'M92 135L18 320M237 135L307 320M0 206H320', 3);
  box('#242140', 46, 42, 225, 56, 18);
  box('#51518b', 39, 32, 224, 40, 13);
  path('#d69854', 'M67 71L100 32H112L78 71ZM207 32L239 72H225L195 32Z');
  g.save(); g.translate(160, 51); g.rotate(-0.13);
  box('#292434', -53, -32, 109, 70, 4);
  box('#fee9ac', -55, -33, 108, 63, 5);
  if (way === 'use-green-laces') drawFind(g, 'green-laces', -25, -29, 57);
  else {
    box('#2c8692', -56, -38, 110, 59, 4);
    path(gold, 'M0 -32L6 -15L23 -10L6 -5L0 12L-6 -5L-23 -10L-6 -15Z');
  }
  g.restore();
  if (way === 'scuff') return;
  const tint = way === 'bless' && won ? '#ffc07a' : '#82ffed';
  light(tint + '78', 160, 210, 160);
  g.save(); g.translate(160, 218); g.scale(1, 0.55);
  g.shadowColor = tint; g.shadowBlur = 13;
  for (const r of [103, 130]) {
    g.beginPath(); g.arc(0, 0, r, 1.96, way === 'finish' ? 1.96 + Math.PI * 2 : 7.45);
    g.lineWidth = 6; g.strokeStyle = tint; g.stroke();
  }
  for (let i = 0; i < 11; i++) { g.rotate(Math.PI / 6); path(cream, 'M-8 -115H8M0 -122V-108', 4); }
  g.restore();
  path(cream, 'M160 171L187 207L253 218L187 229L160 265L133 229L67 218L133 207ZM160 191L178 218L160 245L142 218Z', 4);
  if (way === 'use-token') drawFind(g, 'token', 124, 248, 70);
  if (way === 'use-green-laces') path('#76f487', 'M108 266Q154 307 215 268', 11);
  if (way === 'use-spark') path('#ffdd68', 'M163 127L117 221H152L135 288L204 189H165L198 127Z');
}

function mirror(g: Ink, image: HTMLImageElement, way: string) {
  const { box, path, light, label } = tools(g);
  car(g);
  if (way === 'away') return;
  const joined = way === 'use-half-ticket';
  // The extra rider is behind glass. The near face interrupts the glare.
  g.save(); g.beginPath(); g.roundRect(24, 29, 272, 201, 16); g.clip();
  g.globalAlpha = 0.83;
  g.translate(298, 35); g.scale(-1, 1); g.drawImage(image, 0, 0, 186, 186);
  g.restore();
  box('#425dae45', 24, 29, 272, 201, 16);
  path('#ccedff30', 'M203 29H223L155 229H135ZM232 29H242L174 229H164Z');
  g.drawImage(image, -51, joined ? 67 : 95, 243, 243);
  if (joined) {
    light('#ffd9889c', 165, 228, 155);
    g.save(); g.translate(199, 251); g.rotate(-0.14); g.scale(0.92, 0.92);
    box(black, -113, -56, 226, 115, 7);
    box('#8763bc', -110, -53, 220, 108, 5);
    box('#ffe5a8', -100, -44, 200, 25);
    label('RED  LINE', 0, -24, 21, '#422864');
    for (const y of [-5, 12, 29]) box('#392955', -92, y, y === 29 ? 74 : 161, 6, 1);
    for (let y = -9; y < 44; y += 16) box('#ffe0a1', 85, y, 10, 10, 4);
    const tear = 'M4 -54L4 -24L-3 -14L9 1L-7 19L6 37L0 54';
    path('#352442', tear, 8); path(cream, tear, 4); g.restore();
  } else if (way === 'use-lantern') {
    label('GET HOME', 164, 116, 33);
  } else if (way === 'use-green-laces') {
    drawFind(g, 'green-laces', 94, 156, 70);
    drawFind(g, 'green-laces', 140, 219, 98);
  }
}

function residents(g: Ink, image: HTMLImageElement, way: string, won: boolean) {
  const { box, path, fade } = tools(g);
  box(fade('#342b39', '#766057'), 0, 0, 320, 320);
  for (let i = 0; i < 4; i++) box('#201b2c66', 0, 50 + i * 84, 320, 3);
  box('#271d25', 0, 0, 320, 60); box('#efb148', 0, 35, 320, 9);
  if (way === 'door') { g.drawImage(image, 78, -17, 171, 171); return; }
  const towed = way === 'use-green-laces';
  const strap = towed ? '#6effbb' : '#d99347';
  const more = !won && way === 'lift';
  if (more) {
    g.drawImage(image, -26, -36, 150, 150);
    g.drawImage(image, 145, -20, 136, 136);
  }
  path(strap, 'M87 214L103 143L237 168L192 241', 10);
  g.drawImage(image, 8, 42, 150, 150);
  g.drawImage(image, 139, 67, 150, 150);
  g.save(); g.translate(320, 0); g.scale(-1, 1);
  g.drawImage(image, 49, -24, 135, 135); g.restore();
  if (!won || (way !== 'lift' && way !== 'trade')) {
    g.save(); g.translate(141, 232); g.rotate(0.16);
    box('#321e2a', -92, -55, 184, 125, 14);
    box('#a94a2e', -86, -50, 172, 108, 10);
    box('#ec9641', -86, -53, 172, 58, 10);
    for (const x of [-54, 42]) {
      box('#693c2d', x, -53, 16, 91, 4);
      box(cream, x - 4, -6, 24, 22, 3); box('#684631', x + 1, -1, 14, 11, 1);
    }
    if (towed) drawFind(g, 'green-laces', -38, -78, 76);
    g.restore();
  }
}

const asleep = (id: string, way: string) => id === 'nurse' && !['wake', 'use-thermos'].includes(way);

function seat(g: Ink, image: HTMLImageElement, id: string, way: string, won: boolean) {
  const { box, path, label, light } = tools(g);
  car(g);
  const quilt = way === 'use-quilt';
  if (quilt && id === 'child') {
    path('#ab414c', 'M-7 123L156 22L329 116V333L-7 330Z');
    path('#541b34', 'M30 320L147 87L269 320Z');
    for (const x of [12, 260]) for (let y = 145; y < 320; y += 57) box('#edb378', x, y, 44, 44);
  }
  g.save();
  if (id !== 'child') g.translate(0, -54);
  if (asleep(id, way)) {
    g.translate(-47, 78); g.rotate(-0.34);
  }
  const size = id === 'child' ? 226 : 338;
  g.drawImage(image, (320 - size) / 2, id === 'child' ? 94 : 20, size, size);
  g.restore();
  if (id !== 'child') {
    // The coat runs out of frame just behind the front seat.
    box('#732b40', 0, 303, 320, 17);
    box('#c86055', 0, 303, 320, 5);
  }
  switch (id) {
    case 'inspector':
      if (way === 'use-punch') drawFind(g, 'punch', 118, 191, 145);
      else if (way === 'use-badge') drawFind(g, 'half-ticket', 178, 215, 123);
      else {
        g.save(); g.translate(252, 270); g.rotate(0.21);
        box('#804832', -61, -71, 124, 176, 6); box(cream, -53, -61, 107, 149);
        box(steel, -32, -78, 64, 32, 5);
        for (const y of [-27, -6, 15, 36]) box('#5c5667', -39, y, 79, 6);
        g.restore();
        if (way === 'use-mail-tube') drawFind(g, 'mail-tube', 3, 171, 150);
      }
      break;
    case 'nurse': case 'knight':
      if (quilt) {
        for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) {
          box(['#4e8176', '#ce5855', '#e6b66e'][(i + j) % 3]!, 54 * i, 235 + 51 * j, 54, 51);
          box('#ffedcd', 54 * i + 23, 235 + 51 * j + 21, 9, 9, 4);
        }
      } else if (id === 'nurse') drawFind(g, 'kit', 6, 203, 132);
      else drawFind(g, 'badge', 8, 201, 117);
      if (way === 'use-mail-tube') drawFind(g, 'mail-tube', 169, 195, 144);
      break;
    case 'tourist':
      g.save(); g.translate(155, 270); g.rotate(-0.11);
      box(cream, -131, -44, 262, 124);
      for (let i = -90; i < 132; i += 53) box('#cdbea6', i, -44, 5, 124);
      path('#59868d', 'M-121 48H-61L-5 -9H118', 8);
      if (way === 'use-mail-tube') {
        path('#cf2f3a', 'M-117 -18H-54L14 45H88', 9); box('#cb133e', 80, 34, 20, 20, 10);
      }
      g.restore(); break;
    case 'monte':
      box(cream, 0, 208, 320, 112); label('METRO OPENS TODAY', 160, 235, 22, black);
      for (let i = 0; i < 3; i++) {
        const x = i * 94 + 31, show = won && (way === 'palm' || (way && i === 1));
        box(show ? black : '#80233d', x, 242, 71, 87, 6);
        box(show ? cream : '#ad3455', x + 5, 247, 61, 79, 3);
        label(show ? way === 'palm' ? '10' : 'Q' : '♦', x + 35, 301, 43, show ? black : cream);
      }
      if (quilt) path(gold, 'M0 242Q161 148 162 321', 5);
      break;
    case 'mechanic':
      if (way === 'use-lantern') {
        light('#ffc64a9e', 95, 199, 162);
        path('#7ac7a6', 'M0 140L119 254L29 262L39 225L0 235Z');
        path('#d8f5c8', 'M11 171L90 247L43 252L55 215L11 221Z');
        path('#7ac7a6', 'M55 174L108 220L119 162L136 215Q210 238 183 265L135 275L119 319H72L89 256Z');
        box(black, 119, 228, 16, 19, 8); box(cream, 122, 230, 6, 6, 3);
      }
      if (quilt) {
        box('#a33950', 0, 258, 320, 88);
        for (const x of [20, 109, 198, 287]) box('#dc8752', x, 263, 54, 54);
        path(cream, 'M91 281Q-3 270 6 157L72 205L82 170Q115 217 91 281Z');
        box('#ead5b0', 58, 203, 110, 85, 38); box(black, 121, 219, 15, 18, 9);
        path(gold, 'M152 230Q218 228 187 273Q181 253 151 252Z');
      }
      break;
    case 'child':
      path('#375982', 'M99 265Q127 268 139 323M210 260Q222 268 228 319', 13);
      path(gold, 'M125 294L140 291M215 287L229 285', 6);
      if (way === 'use-punch') {
        for (const [x, y] of [[50, 77], [219, 67], [261, 141], [74, 158], [150, 34]] as const) {
          light('#ffd75da8', x, y, 64); label('✦', x, y + 14, 44);
        }
      }
      break;
  }
}

const captions: Record<string, string> = {
  inspector: 'A clipboard in a skeleton’s hands',
  cabinet: 'The red emergency cabinet with a note taped beside it',
  nurse: 'A nurse in green scrubs by the window',
  tourist: 'A visitor unfolding a map of the city',
  circle: 'The paperback and the chalk circle',
  rats: 'The courier rats negotiating the step',
  speaker: 'The speaker above the doors of car 704',
  monte: 'Three cards on the morning paper',
  child: 'A girl on a red seat by the window',
  mechanic: 'The track worker in her safety vest',
  knight: 'An old knight with the badge of the watch',
};

export function carWindow(p: Passage, { way = '', passed = true, by }: Aboard, party: Creature[]) {
  const { id } = p;
  let title = captions[id], look = p.look;
  if (id === 'mirror') {
    // Before a decision, foreshadow the matching stub. Then reflect whoever actually answered.
    const owner = by ?? p.ways.find(w => w.tool?.item === 'half-ticket')?.tool?.holder;
    const echo = party.find(c => c.id === owner) ?? party[0]!;
    look = echo.look;
    title = echo.name + (way === 'use-half-ticket' ? ' fits the torn edges together' : ' at the window');
  }
  if (!title) return look && face(look);
  const caption = title;
  const canvas = h('canvas', { width: 320, height: 320, class: 'car-window', role: 'img' });
  const g = canvas.getContext('2d')!;
  g.lineJoin = g.lineCap = 'round';
  function finish() {
    const shade = g.createRadialGradient(160, 148, 93, 160, 148, 225);
    shade.addColorStop(0, '#07071200'); shade.addColorStop(1, '#0707128a');
    g.fillStyle = shade; g.fillRect(0, 0, 320, 320);
    canvas.setAttribute('aria-label', caption);
  }
  if (look) {
    const image = new Image();
    image.onload = () => {
      if (id === 'mirror') mirror(g, image, way);
      else if (id === 'rats') residents(g, image, way, passed);
      else seat(g, image, id, way, passed);
      finish();
    };
    void portrait(look, {}, asleep(id, way) ? 'sleeping' : 'bust').then(url => { image.src = url; });
  } else {
    if (id === 'cabinet') cabinet(g, way, passed);
    if (id === 'speaker') speaker(g, way, passed);
    if (id === 'circle') circle(g, way, passed);
    finish();
  }
  return canvas;
}
