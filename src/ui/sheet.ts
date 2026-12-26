import { type Build, abilityMods, toCreature } from '../rules/character';
import { ABILITIES, ABILITY_NAMES, SAVE_NAMES, SKILL_IDS } from '../rules/core';
import { ANCESTRIES, BACKGROUNDS, CLASSES } from '../rules/data/options';
import { SPELLS } from '../rules/data/spells';
import { wardrobeOf } from '../render/actor';
import { pairedCopy } from './words';
import { face, h, signed } from './dom';

export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const tagline = (b: Build) => `${ANCESTRIES[b.ancestry]!.name} ${CLASSES[b.cls]!.name.toLowerCase()}`;
export const portraitOf = (b: Build, shot: 'bust' | 'full' = 'bust') => face(b.look, shot === 'full' ? wardrobeOf(toCreature(b)) : {}, shot, b.name);

/** The numbers a build produces, in the order a player looks for them. */
export function sheet(b: Build, c = toCreature(b), picture: HTMLElement = portraitOf(b, 'full')): HTMLElement {
  const mods = abilityMods(b), sub = CLASSES[b.cls]!.subclasses.find((x) => x.id === b.subclass)!;
  const row = (label: string, value: string | number) => h('div', {}, h('dt', {}, label), h('dd', {}, value));
  return h('div', { class: 'sheet' },
    picture,
    h('h2', {}, b.name || 'Unnamed'), h('p', { class: 'sub' }, `${tagline(b)}, ${sub.name}. ${BACKGROUNDS[b.background]!.name}.`),
    h('dl', { class: 'vitals' }, row('HP', c.maxHp), row('AC', c.ac), row('Speed', c.speed), row('To hit', signed(Math.max(...c.attacks.map((a) => a.bonus), c.caster?.attack ?? -Infinity)))),
    h('dl', { class: 'abilities' }, ABILITIES.map((a) => h('div', { title: ABILITY_NAMES[a] }, h('dt', {}, a), h('dd', {}, signed(mods[a]))))),
    h('dl', { class: 'rows' }, row('Perception', signed(c.perception)), ...(['fort', 'ref', 'will'] as const).map((s) => row(SAVE_NAMES[s], signed(c.saves[s]))), ...c.attacks.filter(a => (a.hand !== 'body' || c.attacks.length === 1) && !pairedCopy(a, c.attacks)).map((a) => row(a.name, `${signed(a.bonus)}, ${a.dice}`)), c.caster ? row('Spell DC', c.caster.dc) : null),
    h('p', { class: 'small' }, h('b', {}, 'Skills '), SKILL_IDS.filter((s) => c.trained.includes(s)).map((s) => `${titleCase(s)} ${signed(c.skills[s])}`).join(', ')),
    c.caster ? h('p', { class: 'small' }, h('b', {}, 'Spells '), [...new Set([...c.caster.spells, ...(c.caster.font ? [c.caster.font.spell] : []), ...c.caster.focusSpells, ...c.caster.cantrips])].map((s) => SPELLS[s]!.name).join(', ')) : null);
}
