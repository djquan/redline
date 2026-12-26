import { SIGNATURES } from '../rules/signatures';
import { firstName, type Mate, type World } from '../story/world';
import { h } from './dom';
import { enamel, type Drawing } from './findArt';

/** How a companion feels about you, in words. */
export function feeling(w: World, m: Mate): string {
  const { regard, heart, standing } = w.bond(m);
  if (standing === 'dead') return 'Dead';
  if (standing === 'gone') return 'Gone';
  if (heart === 'together') return 'Yours';
  const plain = w.devoted(m) ? 'Would hold a door for you' : w.trusts(m) ? 'Trusts you' : regard > 0 ? 'Warming to you' : w.fedUp(m) ? 'Has had enough' : regard < 0 ? 'Doubts you' : 'Making up their mind';
  return heart === 'spark' ? `${plain}, and maybe more` : heart === 'over' ? `Once yours. ${plain}` : plain;
}

// The same pin follows a move from the Siding to the sheet and into combat.
const pins: Record<Mate, Drawing> = {
  maren: ['#c65358', 'M4 7H12V13H20V7H28V13H36V7H44V23L40 26V42H29V31A5 5 0 0 0 19 31V42H8V26L4 23Z', 'M4 18H44V23H4ZM12 29H15V37H12ZM33 29H36V37H33Z', 'M8 23H40M21 17L24 20L27 17'],
  brannoch: ['#58b2a6', 'M3 14L20 10L23 26L19 31L16 32L18 38L22 37L23 41L9 44L8 40L12 39L10 33L6 31ZM28 10L45 14L42 31L38 33L36 39L40 40L39 44L25 41L26 37L30 38L32 32L29 31L25 26Z', 'M3 14L20 10L21 15L4 19ZM28 10L45 14L44 19L27 15ZM20 5L24 2L28 5L24 9Z', 'M10 23L12 28M38 23L36 28M10 33L16 32M32 32L38 33'],
  grukka: ['#83bc78', 'M4 24A20 20 0 1 0 44 24A20 20 0 1 0 4 24M10 24A14 14 0 1 0 38 24A14 14 0 1 0 10 24', 'M16 29Q24 16 32 29Q34 35 24 32Q14 35 16 29ZM14 22a2 3 -25 1 0 4 -2a2 3 -25 1 0 -4 2M21 17a3 4 0 1 0 6 0a3 4 0 1 0 -6 0M30 20a2 3 25 1 0 4 2a2 3 25 1 0 -4 -2', 'M24 3V10M24 38V45M3 24H10M38 24H45'],
  pip: ['#61bad8','M4 20Q6 8 28 10V4L44 16L28 26V20Q11 18 4 26ZM44 28Q42 40 20 38V44L4 32L20 22V28Q37 30 44 22Z','M28 4L44 16L28 26L32 16ZM20 44L4 32L20 22L16 32Z','M13 16L19 14M29 34L35 32'],
  fizzwick: ['#ee7363', 'M12 10L40 4V32C40 42 21 42 25 32Q28 26 35 27V16L17 20V36C16 46 0 46 3 37Q6 31 12 32Z', 'M12 10L40 4V11L12 17ZM24 24L26 28L30 29L26 31L24 35L22 31L18 29L22 28Z', 'M8 37L11 36M30 33L33 32M6 21V29M2 25H10'],
  ilyrene: ['#ab86dc', 'M3 12Q16 9 24 15Q32 9 45 12V39Q32 36 24 42Q16 36 3 39Z', 'M6 24Q24 6 42 24Q24 42 6 24ZM18 24A6 6 0 1 0 30 24A6 6 0 1 0 18 24M24 3L26 7L30 8L24 12L18 8L22 7Z', 'M24 21V27M8 33L14 34M34 34L40 33M24 35V41'],
};

export function moveArt(id: string) {
  if (!Object.hasOwn(pins, id)) return null;
  const icon = enamel(pins[id as Mate]);
  icon.setAttribute('data-move', id);
  return icon;
}

export function riderNotes(w: World, id: string) {
  const mate = w.mates.find(m => m === id);
  const status = mate && h('p', { class: 'rider-status' },
    w.along(mate) ? 'Traveling with you' : 'At camp', ' · ', feeling(w, mate));
  const owner = mate ?? w.teacher;
  if (!owner) return { status, move: null };
  const name = firstName(owner), move = SIGNATURES[owner]!;
  const lesson = w.teacher === owner;
  let note: string;
  if (!mate) note = `${name} taught you this while at camp. Look under Attack.`;
  else if (!w.trusts(mate)) note = `Once ${name} trusts you, this move unlocks.`;
  else if (lesson) note = `You can use it while ${name} stays at camp.`;
  else if (!w.along(mate)) note = `${name} can teach you this move when you choose your party. It costs you one action.`;
  else note = `Look under Attack on ${name}’s turn.`;
  const cost = lesson ? '1 action for you' : w.devoted(owner) ? 'Free for ' + name : '1 action';
  return { status, move: h('div', { class: 'signature-note' },
    moveArt(owner), h('div', {}, h('b', {}, move.name),
      h('small', {}, !w.trusts(owner) ? 'Needs trust' : `${cost} · Once a fight`)),
    h('p', {}, move.text), h('p', { class: 'availability' }, note)) };
}
