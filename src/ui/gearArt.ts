// In the pack these sit on a swatch of dark cloth. In a fight the same
// bottle has to read at 22px, so give each one a different neck and seal.
type Layer = [paint: string, path: string, edge?: string, width?: number];
const ink = '#111321', steel = '#86a6c4', glint = '#d4eef3', shadow = '#4a5a7d';
const gilt = '#f6bf61', honey = '#ffebae', wood = '#a65937', wrap = '#6c3031';
const dark = '#372739', fire = '#f1643a', milk = '#fff5dc', jade = '#55cfb7';

const shaft: Layer = [wood, 'M-3 -21H3V31L0 34L-3 31Z'];
const binding: Layer = [gilt, 'M-4 10H4V15H-4ZM-4 26H4V31H-4Z', dark, 1.5];
const grip: Layer = [wrap, 'M-3 14H3V29H-3Z'];
const cross: Layer = [gilt, 'M-14 6L-5 9H5L14 6V12L4 14H-4L-14 12ZM-5 28L0 25L5 28V33L0 36L-5 33Z'];
const blade = (w: number, end: number): Layer[] => [
  [steel, `M0 ${end}L${w} ${end+12}V10H-${w}V${end+12}Z`],
  [glint, `M0 ${end+3}V9H-${w-1}V${end+12}Z`, 'none'],
  [shadow, `M1 ${end+12}L${w-1} 7H1Z`, 'none'],
];
const sword = (w: number, end: number): Layer[] => [...blade(w, end), grip, cross];
const hammer = (w: number, h: number): Layer[] => [shaft, binding,
  [steel, `M-${w} -${h}H${w}V-7H-${w}Z`],
  [glint, `M-${w-1} -${h-1}H${w-1}L${w-5} -${h-5}H-${w-1}Z`, 'none'],
  [gilt, `M-4 -${h+1}H4V-6H-4Z`],
];
const axe: Layer = [steel, 'M-4 -22Q-13 -22 -18 -30Q-28 -17 -22 -3Q-15 -10 -3 -12Z'];
const edge: Layer = [glint, 'M-18 -28Q-26 -17 -22 -5L-17 -9Q-20 -16 -15 -24Z','none'];
const spike: Layer = [steel, 'M-5 -18L0 -34L6 -18L0 -9Z'];
const bow = (size: number): Layer[] => [
  ['none', `M-9 -${size}V${size}`, milk, 1.8],
  [wood, `M-14 -${size}Q8 -${size-6} 10 0Q8 ${size-6} -14 ${size}L-9 ${size-7}Q2 ${size-10} 3 0Q2 -${size-10} -9 -${size-7}Z`],
  [gilt, 'M1 -7H12V7H1Z'],
  ['none', 'M-23 0H18', honey, 2.3],
  [steel, 'M14 -6L28 0L14 6Z'],
];
const mace = (r: number): Layer[] => [shaft, binding,
  [steel, `M0 -${16+r}L${r} -19L${r-2} -9L0 -${16-r}L-${r-2} -9L-${r} -19Z`],
  [glint, `M0 -${14+r}L-${r-1} -19L-4 -15H6Z`, 'none'],
  [gilt, `M-3 -${16+r}H3V-${15-r}H-3Z`],
];
const weapons: Record<string, Layer[]> = {
  dagger: sword(6, -22), shortsword: sword(6, -30), longsword: sword(6, -37),
  'bastard-sword': sword(8, -35), greatsword: sword(10, -38),
  rapier: [...blade(3, -38), grip, [gilt, 'M-12 9H11Q9 17 2 17H-2Q-10 16 -12 9ZM-4 27H4V33H-4Z'],
    ['none', 'M-9 11C-16 23 -9 28 0 28', gilt, 3]],
  scimitar: [[steel, 'M-5 11Q-15 -18 11 -34Q3 -16 5 11Z'],[glint,'M-5 9Q-14 -15 9 -31Q-6 -14 -2 9Z','none'], grip, cross],
  dogslicer: [[steel, 'M-7 10L-9 -19L4 -31L9 -11L5 11ZM-4 -14A3.5 3.5 0 1 0 3 -14A3.5 3.5 0 1 0 -4 -14ZM-3 -3H3V2H-3Z'], grip, cross],
  staff: [shaft, binding, [gilt, 'M-10 -24L0 -19L11 -25L6 -12H-6Z'], [jade, 'M-9 -26L0 -35L10 -27L3 -17L-6 -18Z'],[milk,'M-6 -26L0 -33V-24Z','none']],
  spear: [shaft, binding, spike, [glint,'M-4 -18L0 -31V-12Z','none']],
  glaive: [shaft, binding, [steel, 'M-4 -6Q-15 -26 4 -35L6 -10Z'],[glint,'M-5 -10Q-12 -23 3 -33L-4 -18Z','none']],
  halberd: [axe, edge, shaft, binding, spike],
  horsechopper: [shaft, binding, [steel, 'M-4 -8L-6 -29L6 -35L5 -24Q21 -26 13 -9L7 -17L5 -9Z']],
  hatchet: [axe, edge, [wood,'M-3 -25H3V20H-3Z'],[gilt,'M-4 13H4V20H-4Z']],
  'battle-axe': [axe, edge, shaft, binding, [steel,'M3 -23H10V-12H3Z']],
  greataxe: [axe, edge, [steel,'M3 -22Q13 -22 18 -30Q28 -17 22 -3Q15 -10 3 -12Z'],[glint,'M18 -28Q26 -17 22 -5L17 -9Q20 -16 15 -24Z','none'],shaft, binding],
  'light-hammer': hammer(13, 20), warhammer: hammer(17, 23), maul: hammer(19, 25),
  'light-mace': mace(10), mace: mace(14),
  club: [[wood, 'M-4 29L-11 -23L-5 -31H6L11 -23L4 29Z'],[gilt,'M-10 -22H10V-16H-10ZM-8 -9H8V-4H-8Z'],binding],
  shortbow: bow(26), longbow: bow(33),
  crossbow: [['none','M-23 -4L0 15L23 -4',milk,2],
    [wood, 'M-5 32L-6 14L-3 -26H4L6 12L3 32Z'],
    [steel,'M-25 -2Q-21 -21 0 -19Q21 -21 25 -2Q13 -14 0 -10Q-13 -14 -25 -2Z'],
    [gilt,'M-4 3H5V14H-4Z'], ['none','M0 -25V7',milk,2.6], [glint,'M-6 -23L0 -34L6 -23Z']],
  whip: [[wrap,'M-4 9H4V33H-4Z'], ['none','M0 9C-32 -4 -13 -35 9 -22C28 -10 2 11 -6 -5Q-10 -16 5 -13',wood,5],binding],
  fist: [['#db8656','M-16 10L-21 -11L-14 -17L-8 -16L-2 -21L6 -18L13 -18L19 -13L18 3L11 14L11 24H-12L-12 15Z'],
    ['none','M-9 -15L-8 -4M2 -17L2 -5M11 -16L11 -7M-18 -4L5 -6L7 1L-4 4',dark,2.5],
    [gilt,'M-14 14H13V23H-14Z']],
};

const neck: Layer = [gilt, 'M-12 -23L0 -16L12 -23L10 -14L0 -7L-10 -14Z'];
const belt: Layer = [wrap, 'M-16 10H16V18H-16Z'];
const clasp: Layer = [gilt, 'M-5 9H5V19H-5Z'];
const tunic = (color: string, ...trim: Layer[]): Layer[] => [
  [color, 'M-12 -23L-22 -19L-29 -5L-19 1L-15 -5L-19 24H19L15 -5L19 1L29 -5L22 -19L12 -23L0 -16Z'],
  [color,'M-16 -10L-19 0L-28 -5M16 -10L19 0L28 -5', dark, 2],
  ...trim, neck, belt, clasp,
];
const links: Layer = ['none', 'M-13 -5q3 6 6 0q3 6 6 0q3 6 6 0q3 6 6 0M-13 2q3 6 6 0q3 6 6 0q3 6 6 0q3 6 6 0',glint,2.3];
const boss: Layer = [gilt, 'M-8 0L-4 -7H4L8 0L4 7H-4Z'];
const clothing: Record<string, Layer[]> = {
  clothing: tunic('#5577b3',['none','M0 -8V8M-7 20L-9 24M7 20L9 24',honey,2]),
  padded: tunic('#bb774d',['none','M-12 -9L7 10M-14 -2L-2 10M12 -9L-7 10M14 -2L2 10',dark,1.8]),
  leather: tunic(wood, [wrap,'M-14 -17L12 7L10 12L-19 -13Z']),
  studded: tunic('#9a493a',['none','M-10 -6v.1M-10 4v.1M0 0v.1M10 -6v.1M10 4v.1',honey,4]),
  hide: tunic('#8d5140',['#e1c699','M-11 -24L-24 -19L-29 -7L-19 -11L-16 -4L-7 -10L0 -4L7 -10L16 -4L19 -11L29 -7L24 -19L11 -24L0 -15Z']),
  'chain-shirt': tunic(shadow, links),
  'chain-mail': tunic(shadow, links, [steel,'M-12 -21L-22 -21L-29 -10L-17 -7ZM12 -21L22 -21L29 -10L17 -7Z']),
  scale: tunic('#526588',[steel,'M-14 -7L0 -2L14 -7V1L0 6L-14 1Z'],[glint,'M-14 1L0 6L14 1V9L0 13L-14 9Z']),
  breastplate: tunic(shadow, [steel,'M-17 -16L0 -9L17 -16L13 8L0 12L-13 8Z'],[glint,'M-14 -13L0 -6V9L-11 6Z','none']),
  buckler: [[steel,'M-21 0a21 21 0 1 0 42 0a21 21 0 1 0 -42 0'],[shadow,'M-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0'],boss],
  'wooden-shield': [[wood,'M-25 0a25 25 0 1 0 50 0a25 25 0 1 0 -50 0',gilt,4],['none','M-12 -20V20M0 -22V22M12 -20V20',dark,2],boss],
  'steel-shield': [[glint,'M0 -27L24 -17L21 7L14 18L0 28L-14 18L-21 7L-24 -17Z'],['#c34845','M0 -21L18 -13L15 7L0 21L-15 7L-18 -13Z'],[gilt,'M-3 -20H3V17L0 21L-3 17ZM-16 -8H16V-2H-16Z','none']],
};

const cork: Layer = ['#bf7141', 'M-8 -26H8L6 -13H-6Z'];
const lip: Layer = [gilt,'M-11 -19H11V-12H-11Z'];
const shine: Layer = ['none','M-13 10L-11 5L-8 3',milk,3];
const flasks: Record<string, Layer[]> = {
  'healing-potion': [cork, ['#dc375b','M-7 -16H7V-5C29 3 22 26 9 26H-9C-22 26 -29 3 -7 -5Z'],lip,shine,
    [milk,'M-3 2H3V8H9V14H3V20H-3V14H-9V8H-3Z','none']],
  'elixir-of-life': [cork, [jade,'M-7 -14H7V-7L15 -1V18L10 25H-10L-15 18V-1L-7 -7Z'],lip,
    [honey,'M0 -2L8 9L0 20L-8 9Z'],['none','M-10 -1L-6 -4',milk,2]],
  'acid-flask': [cork, ['#9bcf45','M-6 -15H6L7 -6L21 15L17 24H-17L-21 15L-7 -6Z'],lip,
    [shadow,'M-20 14H20L18 20H-18Z'],['none','M-11 8L-6 0M3 6v.1',milk,3]],
  'alchemists-fire': [['none','M0 -11Q-1 -24 10 -20',honey,4], [fire,'M9 -15L4 -23L11 -29L12 -24L19 -26L17 -17Z'],
    [wrap,'M-8 -12H8V-6L18 2V19L12 25H-12L-18 19V2L-8 -6Z'],
    [gilt,'M-11 -12H11V-6H-11ZM-19 12H19V19H-19Z'],
    [fire,'M0 23Q-14 18 -6 5L-3 10L3 -2Q15 15 4 23Z'],[honey,'M0 22L-3 16L2 10L4 19Z','none']],
};

// Leave room for the head of an axe and both tips of a strung bow.
const hang: Record<string, string> = {
  scimitar: 'translate(-3 0) rotate(42)', maul: 'scale(.92) rotate(42)',
  hatchet: 'translate(-4 6) rotate(42)', 'battle-axe': 'translate(0 4) rotate(42)',
  greataxe: 'scale(.84) rotate(42)', halberd: 'translate(0 4) rotate(42)',
  shortbow: 'rotate(-42)', longbow: 'scale(.88) rotate(-42)',
};

const icons = new Map<string, SVGSVGElement>();

/** No measurements or GPU work when the actions redraw. The printed name
 * next to the engraving is always the accessible name. */
export function gearArt(id: string) {
  const cached = icons.get(id);
  if (cached) return cached.cloneNode(true);
  const layers = weapons[id] ?? clothing[id] ?? flasks[id];
  if (!layers) return null;
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('class', 'gear-art');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('data-gear', id);
  icon.setAttribute('viewBox', '-32 -32 64 64');
  icon.setAttribute('stroke-linejoin', 'round');
  icon.setAttribute('stroke-linecap', 'round');
  const drawing = document.createElementNS(ns, 'g');
  if (weapons[id] && id !== 'fist') drawing.setAttribute('transform', hang[id] ?? 'rotate(42)');
  for (const [color, d, edge = ink, width = 2.5] of layers) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', color);
    path.setAttribute('stroke', edge);
    path.setAttribute('stroke-width', String(width));
    path.setAttribute('d', d);
    drawing.append(path);
  }
  icon.append(drawing);
  icons.set(id, icon);
  return icon.cloneNode(true);
}
