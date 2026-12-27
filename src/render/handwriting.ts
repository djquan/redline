/** The red plea at the Kettle and the warning on the train ticket are
 * written by the same hand. The P curls back beneath the baseline. */
export function ridersHand(g: CanvasRenderingContext2D, line: 'PLEASE' | 'DON’T FALL' | 'ASLEEP') {
  const letters: Record<string, string> = {
    D: 'M5 3L4 98M1 4C81 -6 80 100 4 98', O: 'M30 4C-10 4 -5 105 28 98C73 91 62 -1 30 4',
    N: 'M5 99L6 3L56 99L55 0', '’': 'M27 0L19 25', T: 'M1 8L62 3M31 8L29 99',
    F: 'M5 100L3 6L56 4M6 48L46 44', A: 'M2 99L30 5L59 97M14 66L48 63',
    L: 'M4 4L7 99L55 94', S: 'M50 14C21 -21 -25 34 21 45C95 58 39 126 3 86',
    E: 'M55 4L4 6L6 98L57 94M5 51L47 47', P: 'M4 5C85 -19 68 66 6 52M5 4L7 108Q4 142 -43 136',
  };
  let x = 0;
  for (const [i, letter] of [...line].entries()) {
    if (letter !== ' ') {
      g.save();
      g.translate(x, i * 11 % 7);
      g.rotate(Math.sin(i * 5) * 0.042);
      g.stroke(new Path2D(letters[letter]!));
      g.restore();
    }
    x += letter === '’' || letter === ' ' ? 40 : 73;
  }
}
