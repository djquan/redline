import { BOONS } from '../rules/boons';
import type { Build } from '../rules/character';
import type { Creature } from '../rules/creature';
import { impression } from '../render/ink';
import { STAMPS, type Stamp } from '../rules/stamps';
import { type Find, gear, replacements, supplies } from '../story/pack';
import type { Tale } from '../story/world';
import { h } from './dom';
import { findArt } from './findArt';

const stats = (t: Tale, c: Creature): Record<string, number> => ({
  HP: c.maxHp, AC: c.ac, Speed: c.speed, Initiative: c.initiative,
  Fortitude: c.saves.fort, Reflex: c.saves.ref, Will: c.saves.will,
  'To hit': Math.max(...c.attacks.map(a => a.bonus), c.caster?.attack ?? -Infinity),
  'Spell DC': c.caster?.dc ?? 0, Stealth: c.skills.stealth,
  'Healing potions': supplies(t, c)['healing-potion'] ?? 0, 'Alchemist’s Fire': c.items['alchemists-fire'] ?? 0,
});

export function changes(t: Tale, hero: Build, equipped: Record<string, string>) {
  const from = gear(t, hero), to = gear({ ...t, equipped }, hero);
  const before = stats(t, from.c), after = stats(t, to.c);
  const diff = (good: boolean, text: string) => h('span', { class: good ? 'gain' : 'loss' }, text);
  const parts = [
    ...from.sets.filter(set => !to.sets.includes(set)).map(set => diff(false, 'Lose ' + set.name + ' · ' + set.text)),
    ...to.sets.filter(set => !from.sets.includes(set)).map(set => diff(true, 'Gain ' + set.name + ' · ' + set.text)),
    ...Object.keys(before).filter(k => before[k] !== after[k]).map(k =>
      diff(after[k]! > before[k]!, `${k} ${before[k]} → ${after[k]}`)),
  ];
  return parts.length ? h('div', { class: 'gear-changes' }, parts) : null;
}

export function stampLine(stamp: Stamp) {
  const { name, text } = STAMPS[stamp];
  return h('p', { class: 'pack-stamp' }, h('b', {}, impression(stamp), name), ' · ', text);
}

export function piece(item: Find) {
  const { name, text } = BOONS[item.id]!;
  return h('div', { class: 'souvenir' }, findArt(item.id), h('div', {}, h('h3', {}, name), h('p', {}, text),
    item.stamp && stampLine(item.stamp)));
}

export const alternatives = new Intl.ListFormat('en', { type: 'disjunction' });
export function replaceText(ids: string[]) {
  return 'Replace ' + alternatives.format(ids.map(id => BOONS[id]!.name));
}

export function compare(t: Tale, hero: Build, item: Find, holder: Build | undefined, commit: (wear: Record<string, string>, stowed: string) => void, cancel: () => void) {
  const name = BOONS[item.id]!.name;
  const choices = replacements(t, hero, item.id, holder);
  const back = h('button', { onclick: cancel }, 'Keep current gear');
  const mode = h('div', { class: 'swap-mode' });
  const plans = h('div', { 'aria-live': 'polite' });
  const panel = h('section', { class: 'compare', 'aria-label': 'Compare gear' },
    h('div', { class: 'head' }, h('h3', {}, 'Equip on ', hero.name), back), piece(item), mode, plans);
  const stow = h('button', { onclick: () => show(false) }, 'Return to pack');
  const trade = h('button', { onclick: () => show(true) }, 'Trade with ', holder?.name.split(' ')[0]);
  if (choices.some(c => c.trade)) mode.append(stow, trade);
  function show(swap: boolean) {
    stow.setAttribute('aria-pressed', String(!swap));
    trade.setAttribute('aria-pressed', String(swap));
    plans.replaceChildren();
    if (!swap && holder) plans.append(h('div', { class: 'from-holder' }, h('b', {}, holder.name, ' gives up ', name),
      choices[0] && changes(t, holder, choices[0].equipped)));
    plans.append(h('p', {}, swap && holder ? 'Choose what to give ' + holder.name + ' in exchange.' : 'Choose one item to put back in the pack.'));
    for (const choice of choices) {
      const { out } = choice;
      const equipped = swap ? choice.trade?.equipped : choice.equipped;
      if (!equipped) continue;
      plans.append(h('article', { 'data-stow': out.id },
        piece(out), swap && h('b', {}, hero.name), changes(t, hero, equipped),
        swap && holder && h('div', { class: 'trade-partner' }, h('b', {}, holder.name), changes(t, holder, equipped)),
        h('button', { onclick: () => commit(equipped, out.id) }, swap ? 'Trade ' + BOONS[out.id]!.name + ' for ' + name : 'Replace ' + BOONS[out.id]!.name)));
    }
  }
  show(choices.some(c => c.trade?.both));
  return { panel, back };
}
