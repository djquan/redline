import type { WindowSign } from '../story/window-sign';

type Pen = CanvasRenderingContext2D;

// Two hands, one picture. Keep the same strokes on the hearth, paper and glass.
const sketches: Record<WindowSign, [string, string]> = {
  hound: [
    'M174 192 Q180 145 240 158 Q350 184 402 146 L424 90 Q444 23 514 53 L539 96 L602 93 Q604 168 517 163 L467 217 L484 278 Q529 277 518 303 L445 306 L416 233 Q340 258 265 233 L234 280 Q274 276 265 303 L175 302 L191 232 Q167 218 174 192 M456 65 Q348 106 397 143 Q443 151 456 65 M507 91 l1 7 M588 99 l4 5 M527 132 q19 14 47 6 M408 135 l82 42 M437 160 l-4 16 M474 176 q22 7 30 26',
    'M183 166 Q142 42 66 33 Q57 73 161 166 M155 181 Q77 105 28 127 Q31 164 151 196 M157 209 Q53 190 35 242 Q81 263 161 223 M101 63 q-28 7 -43 27 M52 49 Q20 71 19 94 M67 211 l-20 -4',
  ],
  engine: [
    'M80 186 L82 57 L53 54 L50 30 L261 29 L257 54 L230 55 L231 91 L482 88 Q519 99 511 187 M115 66 L191 65 L193 127 L115 128 Z M367 88 L354 56 L339 48 L339 21 L440 21 L439 47 L423 52 L414 88 M287 87 Q302 40 333 87 M52 188 L538 184 L551 210 L53 213 Z M499 114 L539 114 L538 149 L514 147 M559 116 l33 -17 M559 136 l45 1 M561 155 l29 17 M267 114 l99 -1 M269 137 l58 -1',
    'M138 218 L103 298 L193 323 L263 319 Q297 289 188 273 L213 218 M107 282 Q164 306 270 304 M157 226 l46 24 M146 249 l49 -24 M361 215 L377 317 L536 285 Q546 250 492 251 L453 260 L435 214 M376 298 l151 -27 M399 227 l48 14 M401 250 l39 -29 M56 249 l37 6 M33 274 l42 6',
  ],
  moon: [
    'M45 301 L171 183 L291 300 L167 276 Z M93 301 l1 21 M242 301 l1 21 M198 201 L199 152 L258 150 L248 243 M188 151 l81 -3 M474 23 A77 77 0 1 0 598 111 Q489 156 474 23 Z M320 16 l-3 43 M296 38 l45 2 M531 231 l-2 49 M506 258 l47 -2 M80 119 l31 0 M97 103 l-2 34',
    'M202 150 L453 48 M249 150 L452 100 M245 134 l12 14 M275 122 l14 18 M304 108 l16 24 M337 95 l17 30 M368 82 l20 34 M397 72 l20 36',
  ],
};

export function drawSign(g: Pen, mark: WindowSign, x: number, y: number, width: number, complete = true) {
  const [start, finish] = sketches[mark];
  const weight = width < 300 ? 19 : 12;
  function line(path: string, thickness: number) {
    g.save();
    g.translate(x, y);
    g.scale(width / 640, width / 640);
    g.lineJoin = g.lineCap = 'round';
    g.lineWidth = thickness;
    g.stroke(new Path2D(path));
    g.restore();
  }
  line(start, weight);
  if (complete) line(finish, weight * 0.84);
  else {
    // A new stroke starts each time Em lifts the charcoal.
    const strokes = finish.split(/(?=M)/);
    let next = 0;
    return (progress: number) => {
      const before = next;
      while (next < Math.floor(progress * strokes.length)) line(strokes[next++]!, weight * 0.84);
      return next !== before;
    };
  }
}
