import { type Build, abilityMods, toCreature } from '../rules/character';
import { ABILITIES, ABILITY_NAMES, SAVE_NAMES, SKILL_IDS } from '../rules/core';
import { ANCESTRIES, BACKGROUNDS, CLASSES } from '../rules/data/options';
import type { CasterState } from '../rules/creature';
import { SPELLS, spellText } from '../rules/data/spells';
import { trainingFor } from '../rules/data/training';
import { wardrobeOf } from '../render/actor';
import { castingCost, spellArt, spellRange } from './spellArt';
import { pairedCopy } from './words';
import { face, h, signed } from './dom';

export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const tagline = (b: Build) => `${ANCESTRIES[b.ancestry]!.name} ${CLASSES[b.cls]!.name.toLowerCase()}`;
export const portraitOf = (b: Build, shot: 'bust' | 'full' = 'bust') => face(b.look, shot === 'full' ? wardrobeOf(toCreature(b)) : {}, shot, b.name);

/** Prepared copies belong to one spell. A bard spends from a single pool. */
function spellList(c: CasterState, level: number) {
  const group = (label: string, spells: string[], count?: string) => {
    if (!spells.length) return null;
    const copies = new Map<string, number>();
    for (const id of spells) copies.set(id, (copies.get(id) ?? 0) + 1);
    return h('div', {}, h('b', {}, label), count && h('small', {}, count),
      h('ul', {}, [...copies].map(([id, n]) => {
        const spell = SPELLS[id]!;
        const ranges = [...new Set(spell.forms.map(f => spellRange(f.target)))];
        const entry = h('details', {},
          h('summary', {}, spellArt(spell), h('span', {}, spell.name, n > 1 && ` ×${n}`), h('small', {}, castingCost(spell))),
          h('p', { class: 'casting-range' }, ranges.join(' · ')),
          h('p', {}, spellText(spell, level)));
        entry.addEventListener('toggle', () => {
          if (entry.open) entry.scrollIntoView({ block: 'nearest' });
        });
        return h('li', {}, entry);
      })));
  };
  return h('div', { class: 'spell-list' }, h('h3', {}, 'Spells'),
    h('p', {}, 'Open a spell for its range and base effect. Gear and training can change the roll.'),
    c.classSpells && group('Class spells', c.classSpells, 'Once per fight'),
    c.kind === 'prepared' ? group('Prepared', c.spells) : group('Repertoire', c.spells, c.slots + ' shared slots'),
    c.font && group('Divine font', Array<string>(c.font.left).fill(c.font.spell)),
    group('Focus', c.focusSpells, c.focusMax + (c.focusMax === 1 ? ' point' : ' points')),
    group('Cantrips', c.cantrips, 'No slots needed'));
}

interface Profile { picture: HTMLElement; status?: HTMLElement; move: HTMLElement | null }

export function trainingCard(b: Pick<Build, 'level' | 'cls' | 'learned'>, learned = false) {
  const move = trainingFor(b);
  if (!move) return null;
  const cost = move.cost === 0 ? 'Free' : move.cost === 1 ? '1 action' : move.cost + ' actions';
  return h('div', { class: 'class-training' },
    h('b', {}, learned && 'Unlocked · ', move.name),
    h('small', {}, move.tab + ' · ' + cost + ' · Once a fight'),
    h('span', {}, move.tab === 'Magic' ? spellText(SPELLS[move.id]!, b.level ?? 1) : move.text));
}

/** The numbers a build produces, in the order a player looks for them. */
export function sheet(b: Build, c = toCreature(b), profile?: Profile): HTMLElement {
  const mods = abilityMods(b), sub = CLASSES[b.cls]!.subclasses.find((x) => x.id === b.subclass)!;
  const row = (label: string, value: string | number) => h('div', {}, h('dt', {}, label), h('dd', {}, value));
  const attacks = c.attacks.filter(a => (a.hand !== 'body' || c.attacks.length === 1) && !pairedCopy(a, c.attacks));
  const trained = SKILL_IDS.filter(s => c.trained.includes(s)).sort((a, b) => c.skills[b] - c.skills[a]);
  return h('div', { class: 'sheet' },
    profile?.picture ?? portraitOf(b, 'full'),
    h('h2', {}, b.name || 'Unnamed'), h('p', { class: 'sub' }, `${tagline(b)}, ${sub.name}. ${BACKGROUNDS[b.background]!.name}.`),
    profile?.status,
    profile && b.bio && h('p', { class: 'rider-bio' }, b.bio),
    h('dl', { class: 'vitals' }, row('HP', c.maxHp), row('AC', c.ac), row('Speed', c.speed), row('To hit', signed(Math.max(...c.attacks.map((a) => a.bonus), c.caster?.attack ?? -Infinity)))),
    h('dl', { class: 'abilities' }, ABILITIES.map((a) => h('div', { title: ABILITY_NAMES[a] }, h('dt', {}, a), h('dd', {}, signed(mods[a]))))),
    profile?.move,
    trainingCard(b),
    h('dl', { class: 'rows' },
      row('Initiative', signed(c.initiative)), row('Perception', signed(c.perception)),
      ...(['fort', 'ref', 'will'] as const).map(s => row(SAVE_NAMES[s], signed(c.saves[s]))),
      ...attacks.map(a => row(a.name, `${signed(a.bonus)} to hit · ${a.dice}`)),
      c.caster && row('Spell attack', signed(c.caster.attack)), c.caster && row('Spell DC', c.caster.dc)),
    h('div', { class: 'trained' }, h('h3', {}, 'Trained skills'), h('dl', {}, trained.map(s => row(titleCase(s), signed(c.skills[s]))))),
    c.caster && spellList(c.caster, c.level));
}
