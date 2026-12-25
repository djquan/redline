import { BOONS } from '../rules/boons';
import { suggest } from '../story/outfit';
import type { World } from '../story/world';
import { face, h } from './dom';
import { changes, piece } from './replacements';

/** Review as a single transaction. Leaving the review never changes the pack. */
export function outfit(w: World, cancel: () => void, commit: (wear: Record<string, string>, count: number) => void) {
  const { tale } = w, plan = suggest(tale, w.party());
  const wear = { ...tale.equipped };
  const count = () => Object.keys(wear).length - Object.keys(tale.equipped ?? {}).length;
  const apply = h('button', { class: 'primary', onclick: () => commit(wear, count()) });
  function update() {
    const n = count();
    apply.disabled = !n;
    apply.textContent = n === 1 ? 'Equip 1 find' : 'Equip ' + n + ' finds';
  }
  const back = h('button', { 'data-back': true, onclick: cancel }, 'Cancel');
  const rows = plan.map(({ hero, items }) => {
    const bonus = h('div', { 'aria-live': 'polite' });
    function preview() {
      const delta = changes(tale, hero, wear);
      bonus.replaceChildren(...(delta ? [delta] : []));
      update();
    }
    const choices = items.map(item => {
      wear[item.id] = hero.id;
      const toggle = h('input', { type: 'checkbox', checked: true,
        'aria-label': BOONS[item.id]!.name + ' for ' + hero.name, onchange: () => {
          if (toggle.checked) wear[item.id] = hero.id;
          else delete wear[item.id];
          preview();
        } });
      return h('label', {}, toggle, piece(item));
    });
    preview();
    return h('article', { 'data-owner': hero.id }, h('h3', {}, face(hero.look), hero.name), bonus, choices);
  });
  update();
  const list = h('section', { class: 'outfit', 'aria-label': 'Suggested equipment' },
    h('header', { class: 'head' }, h('h2', {}, 'Share out finds'), back),
    h('div', { class: 'outfit-list' },
      h('p', {}, 'Fill empty slots on the travelling party. Everyone keeps what they’re wearing. Uncheck a find to leave it in the pack.'),
      rows.length ? rows : h('p', {}, 'The travelling party can’t use any more finds right now.')),
    apply);
  return { list, back };
}
