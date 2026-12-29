import { twoCuffs } from '../render/two-cuffs';
import { HEADINGS, SECTIONS } from '../story/kettle-book';
import { phoneNumbers } from '../render/two-lines';
import { cleaningBill, glovesLetter } from '../render/six-fingers';
import { firstCatch } from '../render/first-catch';
import { silk } from '../render/queens-hem';
import { floorPlan } from '../render/survey';
import { blueProof } from '../render/proof';
import { permissionSlip } from '../render/permission';
import { permission } from '../story/permission';
import { windowSign } from '../story/window-sign';
import { envelope } from '../render/postage';
import { drawerLabel } from '../render/pica';
import { supperPair } from '../story/guest-list';
import { hearthPrint, supperChairs } from '../render/charcoal';
import { charcoal } from '../story/charcoal';
import { snailTransfer } from '../render/snail-transfer';
import { flagmanPrint } from '../render/flagman';
import { ballPhotoBack, ballPlayers, classPhoto } from '../story/birthday-photo';
import { inPhoto, photoBack, schoolBack } from '../story/photograph';
import { instantPhoto, reversePhoto } from '../render/instant';
import type { Stamp } from '../rules/stamps';
import { setOf } from '../rules/sets';
import { BOONS } from '../rules/boons';
import { fieldKit } from './fieldKit';
import { talent } from '../rules/talents';
import { equip, gear, lostSet, quality, SLOTS, storyItems, supplies } from '../story/pack';
import { buildOf, type World } from '../story/world';
import { SCENES } from '../world/scenes';
import { riderNotes } from './bond';
import { face, h } from './dom';
import { wardrobeOf } from '../render/actor';
import { portraitOf, sheet } from './sheet';
import { outfit } from './outfit';
import { setMatch, type SetMatch } from '../story/outfit';
import { alternatives, compare, replaceText, stampLine } from './replacements';
import { requestedStop } from '../story/request-stop';
import { registerPaper } from '../render/street-register';
import { streetNames } from '../story/street-names';
import { bedStory } from '../story/blue-house';
import { ruthsDrawing } from '../render/bedtime';
import { moonTicket } from '../render/moon-ticket';
import { miloPaper } from '../render/milo';
import { inspectFind } from './inspectFind';
import { paintRules } from '../render/scorecard';
import { drawFind, findArt } from './findArt';
import { dishArt } from '../render/dish';

export function pack(w: World, close: () => void, save: (() => void) | null, note: HTMLButtonElement) {
  const { tale } = w, builds = [w.you, ...w.mates.map(buildOf)].map(b => w.grown(b));
  const root = h('div', { class: 'modal pack', role: 'dialog', 'aria-label': 'Party inventory' });
  const body = h('div', { class: 'pack-body' });
  const roster = h('div', { class: 'pack-roster' });
  const tabs = h('div', { class: 'pack-tabs' });
  const status = h('p', { class: 'pack-status', role: 'status' });
  const views = ['All', 'Equipped', 'Story', 'Gear'] as const;
  let view: typeof views[number] = 'All';
  let matchesOnly = false;
  const info = (title: string, text: string) => h('div', { class: 'pack-info' }, h('b', {}, title), h('p', {}, text));
  const papers = new Map<string, HTMLCanvasElement>();
  const photos = new Map<string, Promise<HTMLCanvasElement>>();
  function souvenir(item: ReturnType<typeof storyItems>[number] & { stamp?: Stamp }) {
    const book = item.ledger;
    if (book) {
      return h('article', { class: 'souvenir kettle-ledger', 'data-icon': item.icon },
        h('header', {}, h('b', {}, item.name), h('span', {}, item.text)),
        SECTIONS.filter(key => book[key].length).map(key => {
          const section = h('details', { 'data-section': key },
            h('summary', {}, HEADINGS[key], h('span', {}, book[key].length)),
            book[key].map(line => h('p', {}, line)));
          section.addEventListener('toggle', () => {
            if (section.open) section.scrollIntoView({ block: 'start' });
          });
          return section;
        }));
    }
    if (item.dish) {
      const { id, by, method, improvement, dedication } = item.dish;
      return h('div', { class: 'souvenir recipe', 'data-icon': item.icon },
        h('article', { class: 'recipe-bark' },
          h('header', {}, dishArt(id), h('div', {}, h('b', {}, item.name), h('p', {}, by))),
          h('p', {}, method),
          h('div', { class: 'amendment' }, h('span', {}, 'Improvements'), h('p', {}, improvement)),
          dedication && h('p', { class: 'dedication' }, dedication)),
        item.text && h('p', {}, item.text));
    }
    const entry = info(item.name, item.text);
    if (item.stamp) entry.append(stampLine(item.stamp));
    function twoSides(front: HTMLCanvasElement, back: HTMLCanvasElement, label: string) {
      back.setAttribute('aria-hidden', 'true');
      const turn = h('button', { class: 'turn-photo', onclick: () => {
        const faceUp = entry.contains(front);
        const shown = faceUp ? back : front;
        (faceUp ? front : back).replaceWith(shown);
        turn.textContent = faceUp ? label : 'Read the back';
        shown.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } }, 'Read the back');
      entry.append(turn);
    }
    const picture = item.icon === 'chalk' && bedStory(tale);
    if (item.game) {
      const { toy, title, rule } = item.game;
      let card = papers.get('game');
      if (!card) {
        card = document.createElement('canvas');
        card.width = 1200; card.height = 750;
        card.dataset.game = toy;
        card.setAttribute('aria-hidden', 'true');
        const g = card.getContext('2d')!;
        paintRules(g, title, rule);
        drawFind(g, toy, 759, 238, 383);
        papers.set('game', card);
      }
      entry.append(card);
    } else if (item.picture === 'thread' && tale.aid) {
      const print = papers.get(item.picture) ?? twoCuffs(buildOf(tale.aid.healer), buildOf(tale.aid.patient), w.has('knot-paid'));
      papers.set(item.picture, print);
      entry.append(print);
    } else if (item.picture === 'numbers') {
      const print = papers.get(item.picture) ?? phoneNumbers(w.you.name);
      papers.set(item.picture, print);
      print.setAttribute('aria-hidden', 'true');
      entry.append(print);
    } else if (item.picture === 'six-fingers') {
      const front = papers.get(item.picture) ?? glovesLetter();
      const back = papers.get('cleaning-bill') ?? cleaningBill(false);
      papers.set(item.picture, front);
      papers.set('cleaning-bill', back);
      front.setAttribute('aria-hidden', 'true');
      entry.append(front);
      twoSides(front, back, 'See the front');
    } else if (item.picture === 'hem') {
      const front = papers.get('hem') ?? silk('hem-left', w.has('ada-home'));
      const back = papers.get('hem-message') ?? silk(w.has('hem-safe') ? 'hem-safe' : 'hem-water', w.has('ada-home'));
      papers.set('hem', front);
      papers.set('hem-message', back);
      front.setAttribute('aria-hidden', 'true');
      entry.append(front);
      twoSides(front, back, 'See the front');
    } else if (item.picture === 'permission' || item.picture === 'proof' || item.picture === 'rubbing') {
      const slip = papers.get(item.picture) ?? (item.picture === 'permission'
        ? permissionSlip(permission(tale)!) : blueProof(item.picture === 'proof' ? 'front' : 'rubbing'));
      papers.set(item.picture, slip);
      slip.setAttribute('aria-hidden', 'true');
      entry.append(slip);
      if (item.picture === 'proof') {
        const back = papers.get('signature') ?? blueProof('back');
        papers.set('signature', back);
        twoSides(slip, back, 'See the front');
      }
    } else if (item.picture === 'chairs' || item.picture === 'charcoal') {
      const front = item.picture === 'chairs' ? papers.get('chairs') ?? supperChairs(supperPair(tale)!) : undefined;
      if (front) {
        papers.set('chairs', front);
        entry.append(front);
      }
      const sign = windowSign(tale)?.mark;
      if (sign || w.has('em-signed')) {
        const print = papers.get('charcoal') ?? hearthPrint(w.has('em-signed') ? charcoal(w, 'hearth') : null, sign);
        papers.set('charcoal', print);
        print.setAttribute('aria-hidden', 'true');
        if (front) twoSides(front, print, 'See the chairs');
        else entry.append(print);
      }
    } else if (item.picture === 'first-catch' || item.picture === 'postage' || item.picture === 'pica') {
      const print = papers.get(item.picture) ?? (item.picture === 'first-catch' ? firstCatch() : item.picture === 'postage'
        ? envelope(w.has('letter-mum') ? 'open' : w.has('post-tear') ? 'torn' : 'free')
        : drawerLabel(w.has('pica-apprentice')));
      papers.set(item.picture, print);
      print.setAttribute('aria-hidden', 'true');
      entry.append(print);
    } else if (item.picture === 'flagman' || item.picture === 'snails' || item.picture === 'survey') {
      const print = papers.get(item.picture) ?? (item.picture === 'survey' ? floorPlan() : item.picture === 'flagman'
        ? flagmanPrint(w.has('empty-print'))
        : snailTransfer(w.has('snail-red'), w.has('snail-express'), w.has('party-nico')));
      papers.set(item.picture, print);
      print.setAttribute('aria-hidden', 'true');
      entry.append(print);
    } else if (item.picture === 'pool' || item.picture === 'birthday' || item.picture === 'school') {
      const birthday = item.picture === 'birthday', school = item.picture === 'school';
      const photo = photos.get(item.picture) ?? instantPhoto(school ? classPhoto() : (birthday ? ballPlayers(w) : inPhoto(tale)).map(b => b.look), item.picture);
      photos.set(item.picture, photo);
      void photo.then(print => {
        print.setAttribute('aria-hidden', 'true');
        entry.append(print);
        const writing = school ? schoolBack(tale) : birthday ? ballPhotoBack(w) : photoBack(tale);
        if (!writing) return;
        twoSides(print, reversePhoto(writing), 'See the photograph');
      });
    } else if (picture || item.picture === 'street') {
      const key = picture || item.icon;
      const slate = papers.get(key) ?? (picture ? ruthsDrawing(picture) : registerPaper(streetNames(tale)));
      slate.setAttribute('aria-hidden', 'true');
      papers.set(key, slate);
      entry.append(slate);
    } else if (item.icon === 'paw' || item.icon === 'portrait' || item.icon === 'moon') {
      const kind = item.icon === 'portrait' && w.has('biscuit-signed') ? 'signed' : item.icon;
      const paper = papers.get(kind) ?? (kind === 'moon' ? moonTicket(requestedStop(tale)!) : miloPaper(kind, w.you));
      paper.setAttribute('aria-hidden', 'true');
      papers.set(kind, paper);
      entry.append(paper);
    }
    return h('div', { class: 'souvenir', 'data-icon': item.icon }, findArt(item.icon), entry);
  }
  let reading: ReturnType<typeof inspectFind> | undefined;
  let selected = builds[0]!, inventory = true, back = false;
  function showMatches() {
    draw();
    body.scrollTop = 0;
    body.querySelector<HTMLElement>('.match-filter')?.focus({ preventScroll: true });
  }
  function draw(keepPosition = false) {
    const prior = keepPosition && body.querySelector('.pack-items');
    const scroll = prior ? prior.scrollTop : 0;
    const outerScroll = keepPosition ? body.scrollTop : 0;
    const loadouts = builds.map(hero => ({ hero, ...gear(tale, hero) }));
    const b = selected, load = loadouts.find(x => x.hero === b)!;
    const { c, worn, fixed, sets, stamps } = load;
    const matches = new Map<string, SetMatch & { cost: number }>();
    if (view === 'All') for (const { id } of tale.pack ?? []) {
      const giver = loadouts.find(x => x.hero.id === tale.equipped?.[id]);
      const match = setMatch(tale, b, id, giver?.hero, load);
      if (!match) continue;
      const cost = match.trade ? -1 : Number(!!match.losses) + Number(!!giver && !!lostSet(giver, id));
      matches.set(id, { ...match, cost });
    }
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
    const visible = [...(tale.pack ?? [])].reverse()
      .filter(({ id }) => view === 'All' ? !matchesOnly || matches.has(id) : view === 'Equipped' && tale.equipped?.[id] === b.id);
    if (matchesOnly) visible.sort((a, b) => matches.get(a.id)!.cost - matches.get(b.id)!.cost);
    const pieces = visible
      .map(find => {
        const { id, source, scene, stamp } = find;
        const set = setOf(id), match = matches.get(id);
        const partner = match?.partner ?? (worn.includes(id) && set && [...fixed, ...worn].find(key => key !== id && set.pieces.includes(key)));
        const item = BOONS[id]!, owner = tale.equipped?.[id], mine = owner === b.id;
        const giver = loadouts.find(x => x.hero.id === owner);
        const holder = giver?.hero;
        const reason = mine ? '' : fixed.includes(id) || !item.fits(c) ? 'Can’t use' : assigned >= SLOTS ? 'Slots full' : '';
        const eligible = reason === 'Can’t use' ? loadouts.filter(x => !x.fixed.includes(id) && item.fits(x.c)).map(x => x.hero.name.split(' ')[0]) : [];
        const full = reason === 'Slots full';
        const breaksSet = (!reason || match) && giver && lostSet(giver, id);
        const action = mine ? 'Stow' : full ? 'Compare' : reason || (holder ? 'Transfer' : 'Equip');
        return h('article', { class: 'pack-item', 'data-find': id, 'data-tier': quality(id) },
          h('button', { 'data-inspect': id, 'aria-label': 'Inspect ' + item.name, title: 'Inspect ' + item.name, onclick: () => {
            reading = inspectFind(w, find, showHero => {
              reading?.card.remove();
              reading = undefined;
              panel.hidden = false;
              const wearer = builds.find(hero => hero.id === showHero);
              if (wearer) {
                selected = wearer;
                view = 'All'; matchesOnly = false;
                status.textContent = '';
                draw();
                roster.querySelector<HTMLElement>('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                const article = body.querySelector<HTMLElement>(`[data-find="${id}"]`)!;
                article.scrollIntoView({ block: 'start' });
                const action = article.querySelector<HTMLButtonElement>('button:not([data-inspect])') ?? article.querySelector('button');
                action?.focus();
                return;
              }
              const origin = body.querySelector<HTMLElement>(`[data-inspect="${id}"]`) ?? body.querySelector<HTMLElement>('.pack-views [aria-pressed=true]');
              origin?.focus({ preventScroll: true });
            });
            panel.hidden = true;
            root.append(reading.card);
            reading.turn.focus({ preventScroll: true });
          } }, findArt(id)),
          h('div', {}, h('small', {}, `${quality(id)} · ${scene ? SCENES[scene]!.name : source}`), h('h3', {}, item.name),
            breaksSet && h('p', { class: 'set-loss' }, giver.hero.name, ' loses ', breaksSet.name, mine ? ' if stowed.' : ' on transfer.'),
            match?.losses && h('p', { class: 'set-loss' }, short, ' loses ', alternatives.format(match.losses), ' with this set.'),
            h('p', {}, item.text),
            stamp && stampLine(stamp),
            set && h('p', { class: partner ? 'set-effect' : 'set-name' },
              set.name, partner ? ' + ' + BOONS[partner]!.name : ' · 2 pieces', ' · ', set.text),
            match?.replace && h('p', { class: 'match-plan' }, match.trade && holder
              ? 'Trade ' + BOONS[match.trade]!.name + ' with ' + holder.name + ' to complete two sets.'
              : replaceText(match.replace) + '.'),
            reason === 'Can’t use' && h('p', { class: 'note' }, eligible.length ? `Can use this · ${eligible.join(', ')}` : 'Nobody in the party can use this yet.'),
            h('b', {}, mine && !worn.includes(id) ? 'Inactive · already learned' : holder ? `Equipped · ${holder.name}` : 'In the pack')),
          save && h('button', { disabled: reason === 'Can’t use', 'aria-label': action + ' ' + item.name, onclick: () => {
            if (full) {
              const itemScroll = items.scrollTop, screenScroll = body.scrollTop;
              const restore = () => {
                draw();
                body.querySelector<HTMLElement>('.pack-items')!.scrollTop = itemScroll;
                body.scrollTop = screenScroll;
                body.querySelector<HTMLElement>(`[data-find="${id}"] button:not([data-inspect])`)?.focus({ preventScroll: true });
              };
              const { panel, back } = compare(tale, b, find, holder, (wear, stowed) => {
                tale.equipped = wear;
                save();
                const other = BOONS[stowed]!.name;
                const result = holder && wear[stowed] === holder.id
                  ? `${holder.name.split(' ')[0]} equipped ${other}.` : `${other} returned to the pack.`;
                status.textContent = `${short} equipped ${item.name}. ${result}`;
                if (matchesOnly) showMatches();
                else restore();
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
            if (matchesOnly) return showMatches();
            draw(true);
            const focus = body.querySelector<HTMLElement>(`[data-find="${id}"] button:not([data-inspect]):not(:disabled)`) ?? body.querySelector<HTMLElement>('.pack-views [aria-pressed=true]');
            focus?.focus({ preventScroll: true });
          } }, action));
      });
    const equipped = [...fixed, ...worn].map(id => {
      const stamp = stamps[id];
      const { name, text } = BOONS[id]!;
      return souvenir({ icon: id, name, text, stamp });
    });
    const bonuses = () => sets.map(set => h('p', { class: 'set-effect' }, h('b', {}, set.name, ' active'), ' · ', set.text));
    const turn = h('button', { class: 'turn-outfit', onclick: () => { back = !back; pose(); } });
    function pose() {
      const label = back ? 'Face forward' : 'Turn around';
      turn.setAttribute('aria-label', label + ' · ' + b.name);
      turn.replaceChildren(face(b.look, wardrobeOf(c), { finds: [...fixed, ...worn], stamps, back }, b.name),
        h('span', {}, label));
    }
    pose();
    const profile = h('section', { class: 'pack-profile' }, sheet(b, c, { picture: turn, ...riderNotes(w, b.id) }),
      ...bonuses(),
      !!b.learned?.length && h('h3', {}, 'Talents'),
      ...(b.learned ?? []).map(talent).map(t => info(t.name, t.use ? t.use + '. ' + t.text : t.text)),
      equipped.length > 0 && h('h3', {}, 'Equipped finds'), ...equipped);
    const clues = storyItems(tale);
    const keepsakes = fixed.map(id => souvenir({
      icon: id, text: BOONS[id]!.text,
      name: BOONS[id]!.name + (w.has(`gift-${b.id}-${id}`) ? ' · Gift' : b.id === w.you.id && w.has('bought-' + id) ? ' · Taxi' : '') + ' · ' + setOf(id)!.name,
    }));
    const viewsBar = h('div', { class: 'pack-views', role: 'group', 'aria-label': 'Show inventory' },
      views.map(v => h('button', { 'aria-pressed': v === view, onclick: () => {
        view = v; matchesOnly = false; status.textContent = ''; draw(); body.scrollTop = 0;
        body.querySelector<HTMLElement>('.pack-views [aria-pressed=true]')?.focus({ preventScroll: true });
      } }, v)));
    const items = h('section', { class: 'pack-items' }, viewsBar);
    if (view === 'All' || view === 'Equipped') {
      const slots = h('h3', {}, `${short} · ${assigned}/${SLOTS} `, matches.size || matchesOnly ? 'slots' : 'shared slots used');
      if (matches.size || matchesOnly) {
        const filter = h('button', { class: 'match-filter', 'aria-pressed': matchesOnly, onclick: () => {
          matchesOnly = !matchesOnly; status.textContent = ''; showMatches();
        } }, matchesOnly ? 'Show all finds' : 'Set matches · ' + matches.size);
        items.append(h('div', { class: 'pack-slots' }, slots, filter));
      } else items.append(slots);
      const travelling = new Set<string>([w.you.id, ...w.beside]);
      const assignedTo = Object.values(tale.equipped ?? {});
      const ready = loadouts.filter(x => travelling.has(x.hero.id) && assignedTo.filter(id => id === x.hero.id).length < SLOTS);
      if (save && view === 'All' && !matchesOnly && tale.pack?.some(f => !tale.equipped?.[f.id] &&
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
      else if (pieces.length && !matchesOnly && !matches.size) items.append(h('p', { class: 'note' }, 'Wear two pieces from a set on one hero to earn its bonus. Keepsakes count.'));
      if (!save) items.append(h('p', { class: 'note' }, 'The host assigns party finds.'));
      else if (assigned >= SLOTS && view === 'All' && !matchesOnly && !matches.size) items.append(h('p', { class: 'note' }, 'Compare to replace a find or trade with a friend.'));
      if (pieces.length) items.append(...pieces);
      else if (matchesOnly) items.append(h('p', {}, 'No set matches for ' + short + '. Choose another hero or show all finds.'));
      else if (!fixed.length) items.append(h('p', {}, view === 'Equipped' ? `${short} has no finds equipped. Choose All to see the party’s finds.` : 'Finds go here automatically after a victory or when you open a chest.'));
    }
    if (!matchesOnly && view !== 'Story' && keepsakes.length) {
      items.append(h('h3', {}, 'Keepsakes'), h('p', { class: 'note' }, 'Always active · No shared slots needed'), ...keepsakes);
    }
    if (view === 'Story' || (view === 'All' && !matchesOnly && clues.length)) {
      items.append(h('section', { class: 'story-items' }, h('h3', {}, 'Story items'),
        clues.length ? clues.map(souvenir) : h('p', {}, 'Letters, clues and other mementos will appear here.')));
    }
    if (!matchesOnly && (view === 'All' || view === 'Gear')) items.append(fieldKit(b, c, supplies(tale, c)));
    body.classList.toggle('show-sheet', !inventory);
    body.replaceChildren(items, profile);
    items.scrollTop = scroll;
    body.scrollTop = outerScroll;
  }
  const panel = h('div', { class: 'panel' },
    h('header', { class: 'head' }, h('h2', {}, 'Party pack'), h('b', {}, `Level ${tale.level} · ${tale.silver} silver`),
      note, h('button', { 'data-back': true, onclick: close }, 'Close')),
    roster, tabs, body, status);
  root.append(panel);
  draw();
  return { root, refresh() {
    reading?.refresh();
    const tab = body.querySelector('.pack-views :focus');
    const filter = body.querySelector('.match-filter:focus');
    const portrait = roster.contains(document.activeElement);
    const turning = body.querySelector('.turn-outfit:focus');
    const sheetScroll = body.querySelector('.pack-profile')?.scrollTop ?? 0;
    draw(true);
    body.querySelector<HTMLElement>('.pack-profile')!.scrollTop = sheetScroll;
    if (tab || filter) {
      const target = filter && body.querySelector<HTMLElement>('.match-filter');
      (target ?? body.querySelector<HTMLElement>('.pack-views [aria-pressed=true]'))?.focus({ preventScroll: true });
    }
    if (turning) body.querySelector<HTMLElement>('.turn-outfit')?.focus({ preventScroll: true });
    if (portrait) roster.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
    status.textContent = 'The host updated the party’s gear.';
  } };
}
