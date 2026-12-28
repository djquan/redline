import type { Spell, Target } from '../rules/data/spells';

// A silhouette in the color of the actual effect, with a pale second impression.
// Keep both shapes readable on the smallest action buttons.
type Mark = [silhouette: string, light: string];
const star = 'M16 2L20 12L30 16L20 20L16 30L12 20L2 16L12 12Z';
const heart = 'M16 29C-10 11 9 -3 16 9C23 -3 42 11 16 29Z';
const moon = 'M21 3C9 13 18 26 29 20C21 38 0 27 4 13Q7 2 21 3Z';
const flame = 'M16 2Q25 11 23 16L27 11C34 22 24 30 16 30Q1 29 6 11L10 17Q16 11 16 2Z';
const sword = 'M12 4L16 2L20 4V19H26V23H19V30H13V23H6V19H12Z';
const note = 'M9 8L27 3V21C27 30 13 29 17 22Q18 19 23 19V11L13 14V25C13 32 0 31 3 25Q4 22 9 22Z';
const eye = 'M2 16Q16 -2 30 16Q16 34 2 16Z';
const marks: Record<string, Mark> = {
  'fold-the-map': ['M2 7L11 3L21 7L30 3V25L21 29L11 25L2 29Z', 'M10 5H12V24H10ZM20 8H22V27H20ZM3 17L8 10V14H24V10L29 17L24 22V18H8V22Z'],
  'promised-return': ['M2 5H30V12Q23 16 30 20V27H2V20Q9 16 2 12Z', 'M14 9H18V14H23V18H18V23H14V18H9V14H14Z'],
  'whistle-stop': ['M1 7H22A10 10 0 1 1 12 17H1ZM7 7V11H12V7Z', 'M17 17A5 5 0 1 1 27 17A5 5 0 1 1 17 17Z'],
  'gravity-well': ['M6 21C-8 10 13 1 21 5C34 9 33 22 21 27C11 31 1 25 5 16Q6 25 17 23C34 18 21 2 9 12Q3 15 6 21Z', 'M10 16A6 6 0 1 1 22 16A6 6 0 1 1 10 16M22 7A3 3 0 1 1 28 7A3 3 0 1 1 22 7'],
  'dawn-bell': ['M4 23Q8 21 8 14Q8 5 14 5V2H18V5Q24 5 24 14Q24 21 28 23V25H4ZM12 26A4 4 0 0 0 20 26Z', 'M16 8L18 13L22 15L18 17L16 22L14 17L10 15L14 13Z'],
  'miss-a-beat': [note, 'M1 14H8L11 8L16 20L20 12H31V16H23L16 27L11 16L10 18H1Z'],
  'caustic-blast': ['M16 2Q25 13 25 20A9 9 0 1 1 7 20Q7 13 16 2ZM4 4L8 9L3 11ZM27 5L30 11L25 10Z','M16 11L14 19L21 22L13 24L11 19Z'],
  daze: ['M16 2L19 10L27 5L24 14L30 18L21 20L23 29L15 24L7 30L9 21L2 16L10 13L6 5L14 9Z','M12 15Q18 9 21 16Q22 22 14 21Q20 18 16 16Z'],
  'divine-lance': ['M29 3L24 17L21 14L7 29L3 25L18 11L15 8ZM8 3L10 7L14 8L10 10L8 14L6 10L2 8L6 7Z','M10 24L27 5L22 14Z'],
  'electric-arc': ['M2 17L12 2L11 12L22 4L20 15L30 10L18 30L19 19L9 27L10 17Z','M6 15L11 9L10 15L20 8L13 17L11 22L12 14Z'],
  frostbite: ['M16 2L20 6L18 9V13L23 10L24 6L29 8L28 13L24 14L20 16L25 19L29 19L29 25L24 26L22 22L18 19V23L20 26L16 30L12 26L14 23V19L10 22L8 26L3 25L3 19H7L12 16L8 14L4 13L3 8L8 6L9 10L14 13V9L12 6Z','M16 10L21 16L16 22L11 16Z'],
  guidance: [star,'M16 5L17 16L11 21L14 14Z'],
  'haunting-hymn': [note,'M3 8L5 3L7 8L5 14ZM14 24Q17 17 15 12Q20 20 14 24Z'],
  ignition: [flame,'M16 13Q15 19 11 21Q9 27 16 28Q22 26 21 20L18 23Z'],
  light: ['M16 2L21 7L28 5L26 12L30 16L26 20L28 27L21 25L16 30L11 25L4 27L6 20L2 16L6 12L4 5L11 7Z','M9 16A7 7 0 1 0 23 16A7 7 0 1 0 9 16'],
  shield: ['M3 7L16 2L29 7L26 21L16 30L6 21Z','M16 6V25L9 19L7 10ZM22 10L24 9L23 17L20 20Z'],
  'telekinetic-projectile': ['M12 4L24 3L30 13L25 22L15 21L8 13ZM2 22L12 16L8 24ZM10 30L17 23L21 25Z','M12 6L22 5L20 11L11 13ZM22 12L26 8L27 13L24 18Z'],
  'vitality-lash': ['M3 29C2 12 24 24 23 11Q20 2 12 10L16 14L3 13L6 2L9 6C24 -6 39 13 22 22Q17 25 10 24Z','M11 21L21 18L26 12Q27 22 11 21Z'],
  'void-warp': ['M15 2C3 13 18 14 20 9L20 3Q31 8 27 19L30 17Q29 28 17 29C26 18 12 18 11 24L11 29Q2 24 5 13L2 15Q3 4 15 2Z','M21 6Q30 16 16 17L9 19Q9 15 17 14Q23 13 21 6Z'],
  'acidic-burst': ['M3 25L9 21L3 9L14 16L17 3L21 17L30 12L25 22L30 26L18 29Z','M14 25L11 17L17 21L22 19L20 25ZM5 5L9 3L10 7L6 8Z'],
  bane: [star,'M9 14H23V18H9ZM6 6L11 7L7 12ZM26 26L21 25L25 20Z'],
  bless: [star,'M14 9H18V14H23V18H18V23H14V18H9V14H14Z'],
  'breathe-fire': ['M2 17L13 12L10 7L19 9L18 3Q32 9 28 20L25 17Q25 26 17 29L18 23L10 25L13 21Z','M7 17L23 12L20 16L25 19L18 20Z'],
  'chilling-spray': ['M2 17L19 4L18 11L28 7L24 15L30 20L19 20L21 28Z','M7 17L23 12L17 16L22 18ZM26 23L30 27L26 30L24 26Z'],
  command: ['M3 6H29V23H18L10 30V23H3Z','M13 9H19L17 16H15ZM14 18H18V21H14Z'],
  'concordant-choir': ['M2 14L7 10L10 14V25L6 28L2 25ZM11 7L16 2L21 7V22L16 27L11 22ZM22 14L26 10L30 14V25L26 28L22 25Z','M14 10H18V19H14ZM4 16H8V21H4ZM24 16H28V21H24Z'],
  'dizzying-colors': ['M3 21L16 3L29 21L16 29Z','M6 20L16 9L14 23ZM17 10L25 20L18 24Z'],
  enfeeble: ['M6 3H15L11 14L3 12ZM17 3H26L29 12L21 14ZM6 16L14 18L12 29H5ZM18 18L26 16L27 29H20Z','M16 5L21 13L17 12L18 23L12 14L16 15Z'],
  fear: ['M4 29L5 12Q7 2 16 2Q27 2 28 12V29L21 25L16 30L10 25ZM10 22Q16 10 22 22L16 19Z','M8 10L14 13L10 16ZM24 10L18 13L22 16Z'],
  'force-barrage': ['M4 4L16 2L12 12L2 17ZM19 8L30 3L25 14L9 23ZM22 19L30 18L26 26L12 30Z','M8 7L13 5L9 11ZM20 10L27 6L21 13ZM22 22L27 20L24 25Z'],
  grease: ['M3 24Q6 20 12 21L17 25L21 21Q30 21 30 26Q19 32 4 28ZM10 15L18 2L26 13Q28 22 18 23Q10 23 10 15Z','M17 9L15 15L19 19Q12 20 13 14Z'],
  harm: [heart,'M18 4L10 17L16 16L13 27L22 12L16 14Z'],
  heal: [heart,'M14 10H18V14H23V18H18V23H14V18H9V14H14Z'],
  'infuse-vitality': [sword,'M14 6H18V10H22V14H18V18H14V14H10V10H14Z'],
  'mystic-armor': ['M3 7L11 3L16 8L21 3L29 7L24 16L26 27L16 30L6 27L8 16Z','M16 11L21 16L16 23L11 16ZM5 8L11 6L9 12ZM27 8L21 6L23 12Z'],
  'phantom-pain': [eye,'M18 4L10 17H15L13 28L22 13H17Z'],
  'runic-weapon': [sword,'M16 4L20 10L16 17L12 10ZM8 18L4 12L8 9L10 13ZM24 18L22 13L24 9L28 12Z'],
  sleep: [moon,'M18 7H29L22 14H28V17H17L24 10H18Z'],
  soothe: ['M16 30Q1 25 2 12Q11 12 16 20Q21 12 30 12Q31 25 16 30Z','M16 3Q7 15 16 23Q25 15 16 3Z'],
  'sure-strike': ['M3 16A13 13 0 1 0 29 16A13 13 0 1 0 3 16M8 16A8 8 0 1 0 24 16A8 8 0 1 0 8 16','M14 3H18V14H29V18H18V29H14V18H3V14H14Z'],
  thunderstrike: ['M13 3H25L18 13H26L8 30L13 19H5Z','M15 5H20L11 16ZM26 18L30 24L23 22ZM6 10L3 5L10 7Z'],
  'courageous-anthem': ['M3 14H10L24 5V27L10 19H3ZM8 19H14L15 28H10Z','M20 11L23 9V23L20 21ZM26 11Q29 16 26 21Q33 16 26 11Z'],
  'lingering-composition': [note,'M2 6L6 2L10 6L6 10ZM16 14L20 16L16 19L12 16Z'],
  'force-bolt': ['M19 6L30 2L26 15L3 29Z','M6 26L21 9L27 6L22 14Z'],
  'charming-push': [heart,'M7 14H17V10L25 16L17 22V18H7Z'],
  'hand-of-the-apprentice': ['M6 20V10Q8 7 11 10V15V5Q14 2 16 5V14V4Q19 1 21 4V14V7Q24 4 26 7V22L21 29H12L2 19Q3 14 6 17Z','M16 11L19 17L24 19L19 21L16 26L14 21L9 19L14 17Z'],
  'healers-blessing': ['M12 3H20V12H29V20H20V29H12V20H3V12H12Z','M16 8L19 14L24 16L19 18L16 24L13 18L8 16L13 14Z'],
  'fire-ray': [flame,'M3 28L14 16L13 10L28 3L23 18L18 17Z'],
  'weapon-surge': [sword,'M20 4L4 16H13L10 25L27 11H18Z'],
  moonbeam: [moon,'M18 6L30 2L28 12L16 21L21 12L9 16Z'],
};

export function spellArt(spell: Spell) {
  const mark = marks[spell.id];
  if (!mark) return null;
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('viewBox', '0 0 32 32');
  icon.setAttribute('class', 'spell-art');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('data-spell', spell.id);
  for (const [i, d] of mark.entries()) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', i ? '#fff9db' : spell.fx.color);
    path.setAttribute('stroke', i ? '#392b49' : '#111321');
    path.setAttribute('stroke-width', i ? '1' : '1.5');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('fill-rule', 'evenodd');
    icon.append(path);
  }
  return icon;
}

export function castingCost(spell: Spell) {
  const costs = [...new Set(spell.forms.map(f => f.actions))];
  if (costs.length > 1) return `${costs[0]}–${costs.at(-1)} actions`;
  return costs[0] === 0 ? 'Free' : costs[0] === 1 ? '1 action' : costs[0] + ' actions';
}

export function spellRange(target: Target) {
  switch (target.kind) {
    case 'self': return 'Self';
    case 'cone': return target.length + '-foot cone';
    case 'emanation': return 'Within ' + target.radius + ' ft of you';
    case 'fold': return 'Teleport ' + target.range + ' ft';
    case 'burst': return target.radius + '-foot burst within ' + target.range + ' ft';
    case 'creature': return target.range === 5 ? 'Touch' : target.range + ' ft';
  }
}
