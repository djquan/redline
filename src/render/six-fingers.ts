import { penDrawing, stationery } from './first-catch';

const rubber = '#ffd23e';
const em = [
  'M139 484L126 357L94 190Q95 152 130 165L168 267L146 121Q152 79 189 100L218 240L212 94Q219 50 255 74L268 237L283 118Q300 73 329 109L318 255L346 163Q364 131 387 160L373 295C429 217 480 249 439 289Q401 332 384 386L347 433L356 489L139 484Z',
  'M141 429L343 437M150 453L339 462M260 347Q287 322 322 327M369 301Q335 344 377 363',
  'M185 524L147 525L139 577L177 578M144 552L173 551M208 575L218 521L238 567L270 522L263 575',
];
// The cleaner sends back the other hand, right down to the turn of the cuff.
const cleaner = [
  'M622 494L637 429Q606 404 593 353Q585 328 538 282C510 249 558 218 626 291L612 144C612 98 659 96 665 138L683 239L685 92C690 47 739 56 741 95L743 231L765 118C776 77 821 87 816 131L805 255L842 173C861 136 900 155 888 194L850 338Q853 389 829 437L835 483L622 494Z',
  'M642 434L825 426M638 458L815 451M628 296Q681 326 637 367M695 332Q733 326 765 353',
  'M692 551Q709 517 734 539C773 569 703 603 692 551M715 555L719 560M656 560L674 555M784 558L807 559',
];

function sheet() {
  const page = stationery('02');
  page.g.strokeStyle = '#493353';
  page.g.lineWidth = 9;
  return page;
}

export function gloveExchange(complete: boolean) {
  return penDrawing('six-fingers', sheet(), [...em, ...cleaner], complete, rubber);
}

export function glovesLetter() {
  const { paper, g } = sheet();
  for (const d of [...em, ...cleaner]) {
    const path = new Path2D(d);
    if (d.endsWith('Z')) {
      g.fillStyle = rubber;
      g.fill(path);
    }
    g.stroke(path);
  }
  return paper;
}

/** Hold the carbon against the light to read it from the other side of the window. */
export function cleaningBill(throughGlass: boolean) {
  const { paper, g } = stationery('02');
  g.save();
  g.translate(paper.width, 0);
  g.scale(-1, 1);
  g.globalAlpha = 0.13;
  g.drawImage(glovesLetter(), 0, 0);
  g.restore();
  if (throughGlass) {
    g.translate(paper.width, 0);
    g.scale(-1, 1);
  }
  g.translate(120, 199);
  g.rotate(-0.054);
  g.font = 'italic 108px Alegreya, serif';
  g.fillStyle = '#173d87';
  g.fillText('You owe me', 0, 0, 714);
  g.fillText('a week’s cleaning.', 12, 123, 778);
  g.strokeStyle = '#173d87';
  g.lineWidth = 5;
  g.stroke(new Path2D('M25 152Q354 132 705 165L570 167'));
  g.rotate(0.106);
  g.font = 'italic 86px Alegreya, serif';
  g.fillText('Missed you.', 362, 317, 390);
  g.stroke(new Path2D('M731 343Q753 363 775 368M772 339Q750 366 728 368'));
  return paper;
}
