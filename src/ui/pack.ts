import { STAMPS, stampText } from '../rules/stamps';
import { activeSets, setOf } from '../rules/sets';
import { BOONS } from '../rules/boons';
import type { Hands } from '../rules/character';
import { ARMORS, CONSUMABLES, SHIELDS, WEAPONS } from '../rules/data/gear';
import { talent } from '../rules/talents';
import { equip, gear, quality, SLOTS, storyItems, supplies } from '../story/pack';
import { buildOf, type World } from '../story/world';
import { SCENES } from '../world/scenes';
import { face, h, signed } from './dom';
import { wardrobeOf } from '../render/actor';
import { portraitOf, sheet } from './sheet';
import { outfit } from './outfit';
import { compare } from './replacements';
import { miloPaper } from '../render/milo';
import { findArt } from './findArt';

function held(hands: Hands) {
  const off = hands.off && (SHIELDS[hands.off] ?? WEAPONS[hands.off]);
  return [WEAPONS[hands.main]!.name, off && off.name].filter(Boolean).join(' + ');
}

export function pack(w: World, close: () => void, save: (() => void) | null) {
  const { tale } = w, builds = [w.you, ...w.mates.map(buildOf)].map(b => w.grown(b));
  const root = h('div', { class: 'modal pack', role: 'dialog', 'aria-label': 'Party inventory' });
  const body = h('div', { class: 'pack-body' });
  const roster = h('div', { class: 'pack-roster' });
  const tabs = h('div', { class: 'pack-tabs' });
  const status = h('p', { class: 'pack-status', role: 'status' });
  const views = ['All', 'Equipped', 'Story', 'Gear'] as const;
  let view: typeof views[number] = 'All';
  const info = (title: string, text: string) => h('div', { class: 'pack-info' }, h('b', {}, title), h('p', {}, text));
  const papers = new Map<string, HTMLCanvasElement>();
  function souvenir(item: ReturnType<typeof storyItems>[number]) {
    const entry = info(item.name, item.text);
    if (item.icon === 'paw' || item.icon === 'portrait') {
      const paper = papers.get(item.icon) ?? miloPaper(item.icon, w.you);
      paper.setAttribute('aria-hidden', 'true');
      papers.set(item.icon, paper);
      entry.append(paper);
    }
    return h('div', { class: 'souvenir', 'data-icon': item.icon }, findArt(item.icon), entry);
  }
  let selected = builds[0]!, inventory = true, back = false;
  function draw(keepPosition = false) {
    const prior = keepPosition && body.querySelector('.pack-items');
    const scroll = prior ? prior.scrollTop : 0;
    const outerScroll = keepPosition ? body.scrollTop : 0;
    const loadouts = builds.map(hero => ({ hero, ...gear(tale, hero) }));
    const b = selected, { c, worn, fixed, sets, stamps } = loadouts.find(x => x.hero === b)!;
    const assigned = (tale.pack ?? []).filter(item => tale.equipped?.[item.id] === b.id).length;
    const short = b.name.split(' ')[0]!;
    roster.replaceChildren(...builds.map(hero => h('button', {
      'aria-pressed': hero === b, 'aria-label': hero.name, onclick: () => {
        selected = hero; status.textContent = ''; draw(); body.scrollTop = 0;
        roster.querySelector<HTMLElement>('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      },
    }, portraitOf(hero), h('span', {}, hero.name.split(' ')[0]))));
    tabs.replaceChildren(...['Inventory', 'Character sheet'].map((text, i) => h('button', {
      'aria-pressed': inventory === !i, onclick: () => { inventory = i === 0; draw(); body.scrollTop = 0; },
    }, text)));
    const pieces = [...(tale.pack ?? [])].reverse()
      .filter(({ id }) => view === 'All' || (view === 'Equipped' && tale.equipped?.[id] === b.id))
      .map(find => {
        const { id, source, scene, stamp } = find;
        const set = setOf(id), partner = set && [...worn, ...fixed].find(key => key !== id && set.pieces.includes(key));
        const item = BOONS[id]!, owner = tale.equipped?.[id], mine = owner === b.id;
        const giver = loadouts.find(x => x.hero.id === owner);
        const holder = giver?.hero;
        const reason = mine ? '' : fixed.includes(id) || !item.fits(c) ? 'Can’t use' : assigned >= SLOTS ? 'Slots full' : '';
        const eligible = reason === 'Can’t use' ? loadouts.filter(x => !x.fixed.includes(id) && item.fits(x.c)).map(x => x.hero.name.split(' ')[0]) : [];
        const full = reason === 'Slots full';
        const breaksSet = !reason && giver && set && giver.worn.includes(id) && giver.sets.includes(set)
          && !activeSets([...giver.fixed, ...giver.worn.filter(key => key !== id)]).includes(set);
        const action = mine ? 'Stow' : full ? 'Compare' : reason || (holder ? 'Transfer' : 'Equip');
        return h('article', { class: 'pack-item', 'data-find': id, 'data-tier': quality(id) }, findArt(id),
          h('div', {}, h('small', {}, `${quality(id)} · ${scene ? SCENES[scene]!.name : source}`), h('h3', {}, item.name), h('p', {}, item.text),
            stamp && h('p', { class: 'pack-stamp' }, h('b', {}, STAMPS[stamp].name), ' ', STAMPS[stamp].text),
            set && h('p', { class: partner && !reason ? 'set-effect' : 'set-name' },
              set.name, partner && !reason && (mine ? worn.includes(id) : !sets.includes(set)) ? ' + ' + BOONS[partner]!.name : ' · 2 pieces', ' · ', set.text),
            breaksSet && h('p', { class: 'set-loss' }, giver.hero.name, ' loses ', set.name, mine ? ' if stowed.' : ' on transfer.'),
            reason === 'Can’t use' && h('p', { class: 'note' }, eligible.length ? `Can use this · ${eligible.join(', ')}` : 'Nobody in the party can use this yet.'),
            h('b', {}, mine && !worn.includes(id) ? 'Inactive · already learned' : holder ? `Equipped · ${holder.name}` : 'In the pack')),
          save && h('button', { disabled: reason === 'Can’t use', 'aria-label': action + ' ' + item.name, onclick: () => {
            if (full) {
              const itemScroll = items.scrollTop, screenScroll = body.scrollTop;
              const restore = () => {
                draw();
                body.querySelector<HTMLElement>('.pack-items')!.scrollTop = itemScroll;
                body.scrollTop = screenScroll;
                body.querySelector<HTMLElement>(`[data-find="${id}"] button`)?.focus({ preventScroll: true });
              };
              const { panel, back } = compare(tale, b, find, holder, (wear, stowed) => {
                tale.equipped = wear;
                save();
                status.textContent = `${short} equipped ${item.name}. ${BOONS[stowed]!.name} returned to the pack.`;
                restore();
              }, restore);
              status.textContent = '';
              items.replaceChildren(panel);
              items.scrollTop = body.scrollTop = 0;
              back.focus({ preventScroll: true });
              return;
            }
            if (!equip(tale, b, id)) return;
            save();
            status.textContent = mine ? `${item.name} returned to the pack.` : `${short} equipped ${item.name}.`;
            draw(true);
            const focus = body.querySelector<HTMLElement>(`[data-find="${id}"] button:not(:disabled)`) ?? body.querySelector<HTMLElement>('.pack-views [aria-pressed=true]');
            focus?.focus({ preventScroll: true });
          } }, action));
      });
    const kit = Object.entries(supplies(tale, c)).filter(([, n]) => n > 0).map(([id, n]) => info(`${CONSUMABLES[id]!.name} ×${n}`, CONSUMABLES[id]!.desc));
    const equipped = [...fixed, ...worn].map(id => {
      const stamp = stamps[id];
      const { name, text } = BOONS[id]!;
      return souvenir({ icon: id, name, text: text + (stamp ? ' ' + stampText(stamp) : '') });
    });
    const bonuses = () => sets.map(set => h('p', { class: 'set-effect' }, h('b', {}, set.name, ' active'), ' · ', set.text));
    const turn = h('button', { class: 'turn-outfit', onclick: () => { back = !back; pose(); } });
    function pose() {
      const label = back ? 'Face forward' : 'Turn around';
      turn.setAttribute('aria-label', label + ' · ' + b.name);
      turn.replaceChildren(face(b.look, wardrobeOf(c), { finds: [...fixed, ...worn], back }, b.name),
        h('span', {}, label));
    }
    pose();
    const profile = h('section', { class: 'pack-profile' }, sheet(b, c, turn),
      ...bonuses(),
      info('Initiative', signed(c.initiative)), ...(b.learned ?? []).map(id => info(talent(id).name, talent(id).text)),
      ...equipped, b.bio && h('p', {}, b.bio));
    const clues = storyItems(tale);
    const keepsakes = fixed.map(id => souvenir({
      icon: id, text: BOONS[id]!.text,
      name: BOONS[id]!.name + (b.id === w.you.id && w.has('bought-' + id) ? ' · Taxi' : '') + ' · ' + setOf(id)!.name,
    }));
    const viewsBar = h('div', { class: 'pack-views', role: 'group', 'aria-label': 'Show inventory' },
      views.map(v => h('button', { 'aria-pressed': v === view, onclick: () => {
        view = v; status.textContent = ''; draw();
        body.querySelector<HTMLElement>('.pack-views [aria-pressed=true]')?.focus({ preventScroll: true });
      } }, v)));
    const items = h('section', { class: 'pack-items' }, viewsBar);
    if (view === 'All' || view === 'Equipped') {
      items.append(h('h3', {}, `${short} · ${assigned}/${SLOTS} shared slots used`));
      const travelling = new Set<string>([w.you.id, ...w.beside]);
      const assignedTo = Object.values(tale.equipped ?? {});
      const ready = loadouts.filter(x => travelling.has(x.hero.id) && assignedTo.filter(id => id === x.hero.id).length < SLOTS);
      if (save && view === 'All' && tale.pack?.some(f => !tale.equipped?.[f.id] &&
          ready.some(x => !x.fixed.includes(f.id) && BOONS[f.id]!.fits(x.c)))) {
        const review = h('button', { class: 'share-finds', onclick: () => {
          const closeReview = () => {
            list.remove();
            panel.hidden = false;
            review.focus({ preventScroll: true });
          };
          const { list, back } = outfit(w, closeReview, (wear, n) => {
            closeReview();
            tale.equipped = wear;
            save();
            status.textContent = n === 1 ? 'Equipped 1 find.' : `Equipped ${n} finds.`;
            draw(true);
            body.querySelector<HTMLElement>('.pack-views [aria-pressed=true]')?.focus({ preventScroll: true });
          });
          panel.hidden = true;
          root.append(list);
          back.focus({ preventScroll: true });
        } }, 'Share out finds', h('small', {}, 'Review empty slots'));
        items.append(review);
      }
      if (sets.length) items.append(...bonuses());
      else if (pieces.length) items.append(h('p', { class: 'note' }, 'Wear two pieces from a set on one hero to earn its bonus. Keepsakes count.'));
      if (!save) items.append(h('p', { class: 'note' }, 'The host assigns party finds.'));
      else if (assigned >= SLOTS && view === 'All') items.append(h('p', { class: 'note' }, 'Choose Compare to see what changes before you replace a find.'));
      if (pieces.length) items.append(...pieces);
      else if (!fixed.length) items.append(h('p', {}, view === 'Equipped' ? `${short} has no finds equipped. Choose All to see the party’s finds.` : 'Finds go here automatically after a victory or when you open a chest.'));
    }
    if (view !== 'Story' && keepsakes.length) {
      items.append(h('h3', {}, 'Keepsakes'), h('p', { class: 'note' }, 'Always active · No shared slots needed'), ...keepsakes);
    }
    if (view === 'Story' || (view === 'All' && clues.length)) {
      items.append(h('section', { class: 'story-items' }, h('h3', {}, 'Story items'),
        clues.length ? clues.map(souvenir) : h('p', {}, 'Letters, clues and other mementos will appear here.')));
    }
    if (view === 'All' || view === 'Gear') {
      items.append(h('h3', {}, 'Carried gear'), info(ARMORS[b.armor]!.name, held(b.hands)));
      if (b.altHands) items.append(info('Second set', held(b.altHands)));
      items.append(h('h3', {}, 'Supplies for each fight'), ...(kit.length ? kit : [h('p', {}, 'No consumables.')]));
    }
    body.classList.toggle('show-sheet', !inventory);
    body.replaceChildren(items, profile);
    items.scrollTop = scroll;
    body.scrollTop = outerScroll;
  }
  const panel = h('div', { class: 'panel' },
    h('header', { class: 'head' }, h('h2', {}, 'Party pack'), h('b', {}, `Level ${tale.level} · ${tale.silver} silver`),
      h('button', { 'data-back': true, onclick: close }, 'Close')),
    roster, tabs, body, status);
  root.append(panel);
  draw();
  return { root, refresh() {
    const tab = body.querySelector('.pack-views :focus');
    const portrait = roster.contains(document.activeElement);
    const turning = body.querySelector('.turn-outfit:focus');
    const sheetScroll = body.querySelector('.pack-profile')?.scrollTop ?? 0;
    draw(true);
    body.querySelector<HTMLElement>('.pack-profile')!.scrollTop = sheetScroll;
    if (tab) body.querySelector<HTMLElement>('.pack-views [aria-pressed=true]')?.focus({ preventScroll: true });
    if (turning) body.querySelector<HTMLElement>('.turn-outfit')?.focus({ preventScroll: true });
    if (portrait) roster.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
    status.textContent = 'The host updated the party’s gear.';
  } };
}
