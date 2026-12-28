import { companionFavors } from '../story/network-notes';
import { recipeFor } from '../story/recipes';
import { radioNotes } from '../story/radio';
import { currentPage, type Recap, transcript } from './recap';
import { findArt } from './findArt';
import type { Muster } from '../story/director';
import { type Mate, ALONG, MATES, type World, buildOf, firstName, namesOf } from '../story/world';
import { doorNotes } from '../story/doors';
import { toCreature } from '../rules/character';
import { PREMADES, randomBuild, newId } from '../rules/premades';
import type { Build } from '../rules/character';
import { BOONS } from '../rules/boons';
import type { Creature } from '../rules/creature';
import { SPELLS } from '../rules/data/spells';
import { SIGNATURES } from '../rules/signatures';
import { LAST_TRAIN_LEVEL, spellRank, weaponDice } from '../rules/progression';
import { talent } from '../rules/talents';
import { h } from './dom';
import { feeling, moveArt } from './bond';
import { portraitOf, tagline, trainingCard } from './sheet';
import { TRAINING_LEVEL, trainingFor } from '../rules/data/training';

function card(w: World, m: Mate, where?: string) {
  const hero = buildOf(m);
  return [
    portraitOf(hero), h('b', {}, hero.name), h('span', {}, tagline(hero), where && h('small', {}, ' · ', where)),
    h('span', { class: 'feeling' }, feeling(w, m)),
    w.ours(m) && h('span', { class: 'signature' }, SIGNATURES[m]!.name, !w.trusts(m) && ', once they trust you'),
  ];
}

/** Draws a screen again without losing the reader's place in it. `mark` is the attribute that tells its buttons apart. */
function redraw(root: HTMLElement, mark: string, ...content: HTMLElement[]) {
  const at = (document.activeElement as HTMLElement | null)?.closest(`[${mark}]`), path = at && root.contains(at) ? [at.closest('[data-grow]')?.getAttribute('data-grow'), at.getAttribute(mark)] : null, top = root.firstElementChild?.scrollTop ?? 0;
  root.replaceChildren(...content);
  root.firstElementChild!.scrollTop = top;
  if (path) root.querySelector<HTMLElement>(`${path[0] ? `[data-grow="${path[0]}"] ` : ''}[${mark}="${path[1]}"]`)?.focus({ preventScroll: true });
}

function cookPair(w: World, chosen: Set<Mate>) {
  const cooks = recipeFor(w.tale)?.cooks;
  if (!cooks?.every(m => w.ours(m))) return;
  const names = namesOf(cooks);
  return h('p', { class: 'cook-pair', role: 'status' }, cooks.every(m => chosen.has(m))
    ? `${names} have Make Room under Move. Swap places once a fight. The other cook gets +1 AC.`
    : `Bring ${names} together to use Make Room.`);
}

function guardPair(w: World, chosen: Set<Mate>) {
  const a = w.tale.aid;
  if (!a || !w.has('two-knots') || !w.ours(a.patient) || !w.ours(a.healer)) return;
  return h('p', { class: 'guard-pair', role: 'status' }, chosen.has(a.patient) && chosen.has(a.healer)
    ? `Two Knots · ${firstName(a.patient)} can shield ${firstName(a.healer)} within 10 feet.`
    : `Bring ${namesOf([a.healer, a.patient])} together for Two Knots.`);
}

/** Who comes along and who waits. */
export function muster(w: World, done: (choice: Muster) => void): HTMLElement {
  const root = h('div', { class: 'modal bench', role: 'dialog', 'aria-label': 'Who’s coming with you?' });
  const chosen = new Set<Mate>(w.beside);
  let teacher = w.teacher;
  const draw = () => {
    const pair = cookPair(w, chosen);
    const guard = guardPair(w, chosen);
    const waiting = w.mates.filter(m => !chosen.has(m) && w.trusts(m));
    const lastCall = w.tale.level === LAST_TRAIN_LEVEL && !w.tale.ending && w.ours('fizzwick') && w.has('song') && !w.full;
    const lessons = waiting.length > 0 && h('section', { class: 'lessons', 'aria-label': 'Learn from a friend' },
      h('h3', {}, 'One thing before you go'),
      h('p', {}, 'Borrow one move while its owner stays at camp. Look under Attack. One action, once a fight.'),
      waiting.map(m => {
        const move = SIGNATURES[m]!;
        const needsFriend = !chosen.size && (m === 'brannoch' || m === 'fizzwick');
        return h('button', {
          'data-slot': 'lesson-' + m, 'aria-pressed': m === teacher,
          onclick: () => { teacher = m === teacher ? undefined : m; draw(); },
        }, moveArt(m), h('b', {}, `${move.name} · ${firstName(m)}`), h('span', {}, move.text),
        needsFriend && h('small', {}, 'Needs a friend in the fight.'));
      }));
    redraw(root, 'data-slot', h('div', { class: 'panel muster' },
      h('h2', {}, 'Who’s coming with you?'),
      h('p', {}, pair || guard ? `Choose up to ${ALONG}. Tap again to leave someone at camp.` : w.mates.length ? `Choose up to ${ALONG}. Tap again to leave a friend at camp. Someone who trusts you can teach you a move.` : 'There’s nobody left to ask.'),
      (pair || guard) && h('div', { class: 'promises' }, pair, guard),
      h('div', { class: 'bench-row' }, w.mates.map(m => h('div', { class: 'benched' },
        h('button', {
          'data-mate': m, 'data-slot': m, 'aria-pressed': chosen.has(m), disabled: !chosen.has(m) && chosen.size >= ALONG,
          onclick: () => {
            if (!chosen.delete(m)) chosen.add(m);
            if (teacher === m) teacher = undefined;
            draw();
          },
        }, ...card(w, m))))),
      lastCall && h('p', { class: 'last-call', role: 'status' }, chosen.has('fizzwick')
        ? 'Fizzwick’s coming. You can ask him to finish the tune on the train.'
        : 'Fizzwick knows how the tune ends. Bring him along if you want him to play it on the train.'),
      lessons,
      h('div', { class: 'row' }, h('button', {
        class: 'primary', onclick: () => { root.remove(); done({ who: [...chosen], ...(teacher && { teacher }) }); },
      }, chosen.size ? `Go with ${chosen.size}` : 'Go alone'),
      h('div', { class: 'departing', role: 'status' },
        chosen.size > 0 && h('span', { class: 'lineup' }, namesOf([...chosen])),
        teacher && h('span', { class: 'learned' }, 'Borrowed · ', SIGNATURES[teacher]!.name)))));
  };
  draw();
  return root;
}

/** What everyone learned on the way here. Each of them has a first choice already, so one tap is enough. */
export function growth(w: World, done: (picks: Record<string, string>) => void): HTMLElement {
  const root = h('div', { class: 'modal bench', role: 'dialog', 'aria-label': 'Next level' }), level = w.tale.level + 1;
  const people = [w.you, ...w.mates.map(buildOf)].map((b) => ({ b, offers: w.offers(b) })).filter((x) => x.offers.length), picks: Record<string, string> = Object.fromEntries(people.map(({ b, offers }) => [b.id, offers[0]!.id]));
  const caster = people.some(({ b }) => toCreature(b).caster?.spells.length);
  const many = people.length > 1;
  const gains = [
    weaponDice(level) > weaponDice(level - 1) && 'Weapons roll one more damage die.',
    caster && spellRank(level) > spellRank(level - 1) && 'Damage and healing spells gain a die.',
    level === 3 && 'Everyone’s best skill goes up by 2 more.',
  ].filter(Boolean).join(' ');
  const benefits = `Everyone is tougher and a point better at everything they do well.${caster ? ' Casters can cast one more spell.' : ''} ${gains}`;
  const draw = (review = false) => {
    const jump = (i: number) => {
      draw();
      const section = root.querySelectorAll<HTMLElement>('[data-grow]')[i]!;
      section.querySelector<HTMLElement>('[aria-checked=true]')!.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start' });
    };
    const toggle = () => {
      draw(!review);
      const panel = root.querySelector<HTMLElement>('.growth')!;
      panel.scrollTop = 0;
      panel.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
    };
    redraw(root, 'data-talent', h('div', { class: 'panel growth' }, h('h2', { tabIndex: -1 }, review ? `Level ${level} · Party talents` : `Level ${level}`),
      review ? h('p', {}, 'Choose a name to change a talent before you set out.')
        : h('p', {}, many ? 'One new talent each. Keep the suggested picks or change them. ' : 'Choose a new talent. ', benefits),
      people.map(({ b, offers }, i) => {
        if (review) {
          const chosen = offers.find(t => t.id === picks[b.id])!;
          return h('button', { 'data-review': b.id, onclick: () => jump(i) }, portraitOf(b), h('b', {}, b.name), h('strong', {}, chosen.name), h('span', {}, chosen.use && h('small', {}, chosen.use), chosen.text));
        }
        return h('section', { 'data-grow': b.id }, h('header', {}, portraitOf(b), h('h3', {}, b.name), h('span', {}, tagline(b))),
          level === TRAINING_LEVEL && trainingCard({ cls: b.cls, level }, true),
          h('div', { class: 'talents', role: 'radiogroup', 'aria-label': `What ${b.name} learned` }, offers.map((t) => h('button', { role: 'radio', 'aria-checked': String(picks[b.id] === t.id), 'data-talent': t.id, onclick: () => { picks[b.id] = t.id; draw(); } }, h('b', {}, t.name), h('span', {}, t.use && h('small', {}, t.use), t.text)))));
      }),
      h('div', { class: 'row' },
        many && h('button', { onclick: toggle }, review ? 'All talents' : `Review all ${people.length}`),
        h('button', { class: 'primary', onclick: () => { root.remove(); done(picks); } }, 'That’s everyone'))));
  };
  draw();
  return root;
}

/** The story so far: who is with you, and what you'll be remembered for. */
export function reckoning(w: World, back: () => void, recent: Recap, note: HTMLButtonElement): HTMLElement {
  const dialogue = transcript(recent.past, recent.history, recent.reply);
  const notes = w.tale.ending ? [] : doorNotes(w), radio = w.tale.ending ? [] : radioNotes(w);
  const known = MATES.filter((m) => w.bond(m).standing !== 'unmet'), { tale } = w;
  const learned = [w.you, ...w.mates.map(buildOf)].flatMap(b => {
    const grown = w.grown(b), move = trainingFor(grown);
    return [...(move ? [{ ...move, text: move.text + ' Once a fight.' }] : []), ...grown.learned!.map(talent)]
      .map(t => ({ who: b.name, ...t }));
  });
  const signed = w.mates.filter(m => w.trusts(m)).map(m => ({
    who: buildOf(m).name, icon: moveArt(m), name: SIGNATURES[m]!.name, text: SIGNATURES[m]!.text + ' Once a fight.',
  }));
  const kept = Object.entries(tale.finds).flatMap(([who, ids]) => {
    const owner = who === tale.you.id ? tale.you : PREMADES.find(b => b.id === who);
    return ids.map(id => ({ icon: findArt(id), who: owner?.name ?? '', ...BOONS[id]! }));
  });
  const group = (title: string, entries: { who: string; name: string; text: string; use?: string; icon?: SVGElement | null }[]) =>
    entries.length > 0 && h('section', { class: 'journal-group' }, h('h3', {}, title),
      h('ul', { class: 'deeds' }, entries.map(x => h('li', {}, x.icon,
        h('span', {}, h('b', {}, `${x.name}, ${x.who}. `), x.use && x.use + '. ', x.text)))));
  return h('div', { class: 'modal bench', role: 'dialog', 'aria-label': 'The story so far' }, h('div', { class: 'panel story-so-far' }, h('header', { class: 'head' }, h('h2', {}, 'The story so far'), note, h('button', { 'data-back': true, onclick: back }, 'Close')),
    currentPage(w, recent, dialogue?.recall),
    group('Promises to keep', companionFavors(tale).filter(f => f.open).map(f => ({ ...f, icon: findArt(f.icon) }))),
    dialogue?.log,
    radio.length > 0 && h('section', { class: 'door-notes', 'aria-label': 'Below the Dial' },
      h('h3', {}, 'Below the Dial'), radio.map(line => h('p', {}, line))),
    notes.length > 0 && h('section', { class: 'door-notes', 'aria-label': 'At the doors' },
      h('h3', {}, 'At the doors'), notes.map(line => h('p', {}, line))),
    known.length > 0 && h('section', { class: 'journal-group' }, h('h3', {}, 'Companions'),
      h('div', { class: 'bench-row' }, known.map(m => h('div', { class: 'benched' },
        h('div', { class: 'mate', 'data-mate': m }, ...card(w, m, w.ours(m) ? w.along(m) ? 'With you' : 'At camp' : undefined))))),
      cookPair(w, new Set(w.beside)), guardPair(w, new Set(w.beside)),
      w.teacher && h('p', { class: 'learned' }, `${firstName(w.teacher)} taught you ${SIGNATURES[w.teacher]!.name}. Under Attack while they stay at camp.`)),
    group('Signature moves', signed), group('Training', learned), group('Personal gear', kept),
    tale.deeds.length > 0 && h('section', { class: 'journal-group' }, h('h3', {}, 'Along the way'),
      h('ol', { class: 'deeds' }, tale.deeds.map(x => h('li', {}, x))))));
}

/** Three people who have nothing in common. */
function three(): Build[] {
  const out: Build[] = [];
  while (out.length < 3) { const b = randomBuild(newId()); if (!out.some((x) => x.cls === b.cls || x.ancestry === b.ancestry || x.name === b.name)) out.push(b); }
  return out;
}

/** The strangers on offer stay the same until you ask for others, so looking at the builder doesn't lose the one you liked. */
let strangers: Build[] | null = null;

/** An opening move using this hero’s starting equipment or spells. */
function opening(c: Creature): string {
  const weapon = c.attacks.find((a) => a.hand === 'main') ?? c.attacks[0]!;
  if (c.feats.has('running-start')) return `Run ${c.feats.has('back-streets') ? 'two' : 'three'} squares. Strike with ${weapon.name} or Relay the bonus to a friend.`;
  if (c.feats.has('hunt-prey')) return `Use Hunt Prey, then strike your quarry with ${weapon.name}.`;
  if (c.caster?.cantrips.includes('courageous-anthem')) return 'Sing Courageous Anthem to help the party hit, then cast a cantrip.';
  if (c.caster?.font?.spell === 'heal') return 'Use two actions to Heal a friend at range, then step out of danger.';
  if (c.caster) {
    const attack = c.caster.cantrips.map((id) => SPELLS[id]).find((s) => s?.damage);
    if (attack) return `Move into range, then cast ${attack.name} without spending a spell slot.`;
    return `Move into position and cast ${SPELLS[c.caster.cantrips[0]!]!.name} without spending a spell slot.`;
  }
  if (c.feats.has('sneak-attack') && weapon.melee && (weapon.traits.includes('agile') || weapon.traits.includes('finesse'))) return `Flank a foe with a friend, then strike with ${weapon.name} for Sneak Attack.`;
  if (c.feats.has('sudden-charge') && weapon.melee && weapon.hand === 'main') return 'Use Sudden Charge to close the gap and strike for two actions.';
  return c.shield ? `Strike with ${weapon.name}, then Raise Shield before the enemy acts.` : `Demoralize a nearby foe, then strike with ${weapon.name}.`;
}

/** Choosing who you are. The six companions aren't on offer, because you'll meet them. */
export function protagonist(roster: Build[], a: { back: () => void; make: () => void; begin: (b: Build) => void }): HTMLElement {
  const root = h('section', { class: 'screen party-screen' }), own = roster.filter((b) => !MATES.includes(b.id as Mate));
  const offered = strangers ??= three();
  const one = (b: Build) => { const c = toCreature(b); return h('article', { class: 'member', 'data-hero': b.id }, portraitOf(b, 'full'), h('h2', {}, b.name), h('p', { class: 'sub' }, tagline(b)), h('p', { class: 'bio' }, b.bio || `${c.maxHp} HP, AC ${c.ac}`, h('br', {}), h('span', { class: 'opening' }, opening(c))), h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => { strangers = null; a.begin(b); } }, `Be ${b.name.split(' ')[0]}`))); };
  const draw = () => root.replaceChildren(h('header', { class: 'head' }, h('h1', {}, 'Who are you?'), h('div', { class: 'row' }, h('button', { onclick: () => { offered.splice(0, 3, ...three()); draw(); } }, 'Other strangers'), h('button', { 'data-back': true, onclick: a.back }, 'Back'))),
    h('p', { class: 'note' }, 'You make one person. The rest you’ll meet on the way, and they’ll have opinions.'),
    h('div', { class: 'members' }, h('article', { class: 'member empty' }, h('p', {}, 'Somebody of your own'), h('button', { class: 'primary', onclick: a.make }, 'Create a hero')), own.map(one), offered.map(one)));
  draw();
  return root;
}
