import { findPortrait } from '../render/portrait';
import { BOONS } from '../rules/boons';
import { setOf } from '../rules/sets';
import { pairings } from '../story/outfit';
import { gear, lostSet, quality, returnValue, type Find } from '../story/pack';
import { TRACES } from '../story/receipts';
import { buildOf, type World } from '../story/world';
import { SCENES } from '../world/scenes';
import { h } from './dom';
import { stampLine } from './replacements';

/** Handle a shared find without taking it off its wearer. */
export function inspectFind(w: World, find: Find, done: (showHero?: string) => void) {
  const { id, stamp, scene, source } = find;
  const { name, text } = BOONS[id]!, set = setOf(id)!;
  const photo = h('img', { alt: name, src: findPortrait(id, stamp, false) });
  const holder = h('b', { class: 'find-holder' });
  const matching = h('div', { class: 'find-match' });
  const details = h('div', { class: 'find-details' },
    h('p', {}, text), stamp && stampLine(stamp),
    h('p', {}, h('b', {}, set.name), ' · ', set.text), matching);
  const reverse = h('div', { class: 'find-trace', hidden: true }, h('p', {}, TRACES[id]),
    w.has('taxi') && h('small', {}, 'Lost property · ' + returnValue(find) + ' silver'));
  let back = false;
  const turn = h('button', { onclick: () => {
    back = !back;
    photo.src = findPortrait(id, stamp, back)!;
    photo.alt = back ? name + ' · reverse' : name;
    turn.textContent = back ? 'Turn back' : 'Turn over';
    details.hidden = back;
    reverse.hidden = !back;
    reading.scrollTop = 0;
  } }, 'Turn over');
  const reading = h('div', { class: 'find-reading', 'aria-live': 'polite' }, details, reverse);
  const card = h('section', { class: 'inspect-find', 'aria-label': name },
    h('header', {}, h('small', {}, quality(id) + ' · ' + (scene ? SCENES[scene]!.name : source)), h('h2', {}, name), holder),
    h('div', { class: 'find-studio' }, photo), reading,
    h('footer', {}, turn, h('button', { 'data-back': true, onclick: () => done() }, 'Put back')));
  function refresh() {
    const { tale } = w;
    const party = [w.you, ...w.mates.map(buildOf)].map(b => w.grown(b));
    const hero = party.find(b => b.id === tale.equipped?.[id]);
    holder.textContent = hero ? 'Equipped · ' + hero.name : 'In the pack';
    const other = set.pieces.filter(key => key !== id && tale.pack?.some(item => item.id === key));
    const outfit = hero && gear(tale, hero);
    const active = hero && outfit?.worn.includes(id) && outfit.sets.includes(set);
    const pairs = pairings(tale, party, id);
    const loss = outfit && lostSet(outfit, id);
    const focused = matching.contains(document.activeElement);
    matching.replaceChildren();
    if (active) matching.append(h('p', {}, 'Set active on ' + hero.name));
    if (pairs.length) {
      if (loss && hero) matching.append(h('p', { class: 'set-loss' }, hero.name, ' loses ', loss.name, ' on transfer.'));
      matching.append(h('p', {}, 'Complete the set with'));
      for (const { hero: wearer, partner } of pairs) {
        const away = wearer.id !== w.you.id && !w.beside.some(m => m === wearer.id);
        matching.append(h('button', {
          'aria-label': 'View gear for ' + wearer.name, onclick: () => done(wearer.id),
        }, h('span', {}, wearer.name, away && ' · In camp', h('small', {}, BOONS[partner]!.name)), 'View'));
      }
    } else if (!active) {
      matching.textContent = other.length ? 'Pairs with ' + new Intl.ListFormat('en', { type: 'disjunction' }).format(other.map(key => BOONS[key]!.name)) : 'Wear two different pieces together.';
    }
    if (focused) turn.focus({ preventScroll: true });
  }
  refresh();
  return { card, turn, refresh };
}
