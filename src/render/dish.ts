import type { Recipe } from '../story/recipes';

type Dish = Recipe['id'];
const cream = '#ffedc1', toast = '#b85926', honey = '#ffb644', crust = '#71382a', herb = '#80b84b';

/** A little enamel plate, drawn at print resolution so it can also go on the recipe. */
export function dishArt(id: Dish) {
  const plate = document.createElement('canvas');
  plate.width = plate.height = 336;
  plate.dataset.dish = id;
  plate.setAttribute('aria-hidden', 'true');
  const c = plate.getContext('2d')!;
  c.scale(3, 3);
  c.lineCap = c.lineJoin = 'round';
  function oval(color: string, x: number, y: number, rx: number, ry: number, angle = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    c.fill();
  }
  function shape(color: string, path: string) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  function line(color: string, width: number, path: string) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(new Path2D(path));
  }
  function at(x: number, y: number, angle: number, draw: () => void) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    draw();
    c.restore();
  }
  function sprig() {
    line('#32734c', 3, 'M-11 5L9 -4');
    oval(herb, -4, -3, 9, 4, .7);
    oval('#b3d956', 9, -4, 9, 4, -.6);
    oval('#4f9f4d', 6, 3, 8, 4, .4);
  }
  function pastry() {
    oval(crust, 0, 4, 20, 15);
    oval(toast, 0, 2, 20, 15);
    oval(honey, 0, -2, 19, 14);
    line(cream, 2, 'M-16 -5Q-12 -14 -2 -13');
  }
  function trio(draw: () => void) {
    at(50, 32, -.25, draw);
    at(34, 54, .15, draw);
    at(72, 57, -.12, draw);
  }
  const broth: Partial<Record<Dish, string>> = {
    stew: '#a73c1d', dumplings: '#b76b23', beans: '#743121', rice: '#dd9d58', cress: '#478442',
  };
  const soup = broth[id];
  oval('#0908126b', 57, 85, 41, 13);
  if (soup) {
    shape('#215069', 'M4 48H108Q99 95 56 95T4 48');
    shape('#398385', 'M5 48H62L45 92Q12 86 5 48');
    line('#eeb366', 4, 'M22 79Q54 101 90 79');
  } else oval('#276270', 56, 59, 52, 33);
  const y = soup ? 47 : 54;
  oval('#ffdda0', 56, y, 52, 33);
  oval('#268182', 56, y, 49, 30);
  oval(cream, 56, y - 1, 46, 28);
  oval(soup ?? '#dca577', 56, y, 42, 25);
  if (!soup) oval('#f7cf98', 56, y + 3, 40, 23);
  switch (id) {
    case 'pies':
      trio(() => {
        pastry();
        oval(toast, 0, -2, 13, 11);
        line(cream, 3, 'M6 -8C-7 -13 -10 -3 0 -2S8 10 -6 5');
      });
      break;
    case 'tarts':
      trio(() => {
        pastry();
        for (const side of [-1, 1]) {
          oval('#a11437', side * 7, -2, 6, 10, side * .5);
          oval('#ef3054', side * 7, -4, 5, 7, side * .5);
          oval('#ffbabb', side * 7 - 1, -7, 3, 2);
        }
      });
      break;
    case 'apples':
      trio(() => {
        oval('#b62237', 0, 2, 22, 17);
        oval('#fc5b3c', 0, -1, 22, 16);
        oval('#ffe991', 0, -1, 19, 14);
        shape(crust, 'M0 -12L3 -5L13 -5L5 0L8 8L0 3L-8 8L-5 0L-13 -5L-3 -5Z');
      });
      at(78, 25, -.5, sprig);
      break;
    case 'dumplings':
      trio(() => {
        oval('#81401e', 0, 2, 18, 11);
        shape('#ecaa55', 'M-19 2Q-14 -19 1 -19Q15 -17 19 3Q3 18 -19 2');
        shape(cream, 'M-18 0Q-12 -20 1 -19L13 -7Q-2 6 -18 0');
        line('#c87a39', 2, 'M-10 -9L-5 -5M-4 -15L2 -8M3 -16L9 -10');
      });
      at(57, 47, .2, sprig);
      break;
    case 'bread':
      at(56, 47, -.35, () => {
        oval(crust, 0, 5, 42, 26);
        oval(toast, 0, 1, 42, 26);
        oval('#ea8833', -1, -6, 41, 24);
        oval(honey, -4, -11, 36, 18);
        for (const x of [-19, 0, 19]) at(x, Math.abs(x) / 5, 0, () => {
          shape(toast, 'M-7 -28Q8 -25 8 -1Q0 -15 -7 -28');
          line(cream, 4, 'M-7 -27Q-1 -22 4 -8');
        });
      });
      break;
    case 'trout':
      at(56, 47, -.34, () => {
        shape('#c64930', 'M25 0L48 -18L44 0L48 17Z');
        oval('#3b4e5b', -6, 1, 39, 20);
        shape('#81a9a1', 'M-45 0Q-20 -39 34 0Q-13 22 -45 0');
        shape('#ffae68', 'M-43 4Q-11 12 33 0Q-9 33 -43 4');
        oval(cream, -32, -4, 5, 5);
        oval('#282039', -33, -4, 3, 3);
        line('#442a32', 3, 'M-22 -13Q-13 -4 -21 8M-6 -12L-14 1M6 -11L-2 3M17 -8L10 2');
      });
      oval('#f69629', 72, 63, 14, 10);
      oval('#ffea62', 72, 60, 13, 10);
      line(cream, 2, 'M61 60H83M66 53L78 67M66 67L78 53');
      at(48, 70, .3, sprig);
      break;
    case 'eggs':
      for (const offset of [-1, 1]) at(54 + offset * 4, 43 + 10 * offset, -.22, () => {
        shape(toast, 'M-38 7Q0 -42 37 -3Q18 32 -38 7');
        shape('#ffca32', 'M-38 3Q0 -46 37 -7Q15 25 -38 3');
        shape('#fff097', 'M-38 3Q0 -46 37 -7Q4 -15 -38 3');
        line('#fff7bf', 3, 'M-28 -6Q-3 -28 20 -17');
      });
      at(52, 45, .2, sprig);
      break;
    case 'pears':
      for (const side of [-1, 1]) at(55 + side * 19, 53, side * .3, () => {
        line(crust, 5, 'M0 -21Q1 -34 8 -39');
        shape('#c65d2f', 'M-11 -19Q-1 -36 10 -20C13 -9 24 -8 20 8C15 27 -17 26 -20 9Q-22 -2 -11 -19');
        oval('#ffaf39', -3, 1, 16, 17);
        oval('#ffaf39', -2, -12, 10, 12);
        line('#fff2a3', 4, 'M-12 2L-6 -11');
        line(crust, 3, 'M3 2L12 9M11 2L4 10');
      });
      break;
    case 'potatoes':
      trio(() => {
        oval('#392536', 0, 2, 20, 15);
        oval('#855143', -1, -3, 19, 14);
        shape('#fff1be', 'M-17 -3L-6 -13L1 -10L11 -12L17 -6L6 1L-4 3Z');
        shape('#ffb331', 'M-6 -9L4 -12L8 -6L-3 -3Z');
      });
      break;
    case 'cakes':
      for (let i = 0; i < 3; i++) {
        oval('#8c401f', 57, 62 - i * 13, 35, 17);
        oval('#e4872d', 56, 58 - i * 13, 35, 17);
        oval('#ffcd73', 55, 53 - i * 13, 34, 16);
      }
      shape('#c15a20', 'M37 28C28 19 69 12 76 24Q66 32 72 48Q70 58 65 48T56 35Z');
      shape('#fff3a2', 'M42 24L58 17L70 23L55 30Z');
      break;
    case 'twists':
      for (const x of [36, 59, 82]) at(x, 46, .53, () => {
        const braid = 'M-6 -27C12 -20 6 -12 0 -6S-11 9 1 14L6 21Q9 27 0 32';
        line(crust, 16, braid);
        line('#db752b', 12, braid);
        line('#ffd382', 5, braid);
        for (const y of [-22, -5, 12, 26]) oval(cream, -3, y, 2, 2);
      });
      break;
    case 'cress':
      line('#b6d95e', 5, 'M26 54C9 28 78 16 89 42S38 71 32 48S71 30 71 45');
      line(cream, 3, 'M67 27C103 33 94 69 49 65M36 54Q20 36 57 36');
      at(55, 46, 0, sprig);
      break;
    case 'rice':
      for (let i = 0; i < 48; i++) {
        const angle = i * 2.4, radius = Math.sqrt(i) * 5;
        oval(i % 3 ? cream : '#ffdb99', 56 + radius * Math.cos(angle), 43 + .6 * radius * Math.sin(angle), 8, 5, angle / 5);
      }
      line(crust, 6, 'M36 46L71 27M47 55L79 36');
      line('#dd7b40', 2, 'M36 44L71 25M47 53L79 34');
      break;
    case 'beans':
      for (let i = 0; i < 40; i++) {
        const angle = i * 2.4, radius = Math.sqrt(i) * 5.6;
        at(56 + radius * Math.cos(angle), 44 + radius * .6 * Math.sin(angle), angle, () => {
          oval('#5d2222', 0, 2, 8, 6);
          oval(i % 3 ? '#dc5c31' : '#ffa044', 0, 0, 8, 5);
          line('#ffc484', 2, 'M-4 -2L1 -3');
        });
      }
      break;
    case 'stew':
      for (const [x, y] of [[40, 34], [67, 40], [43, 56]] as const) at(x, y, x / 10, () => {
        shape('#6e261a', 'M-12 -7L1 -12L13 -5L12 9L-9 10Z');
        shape('#c5753d', 'M-12 -7L1 -12L13 -5L1 1Z');
        shape('#934423', 'M-12 -7L1 1L1 9L-9 10Z');
      });
      for (const [x, y] of [[26, 45], [60, 30], [74, 56]] as const) {
        oval('#c44512', x, y + 3, 10, 7);
        oval('#ff9020', x, y, 10, 7);
        oval('#ffd143', x, y, 5, 3);
      }
      at(50, 44, .3, sprig);
      break;
  }
  return plate;
}
