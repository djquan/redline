import { radioNotes } from '../story/radio';
import type { ChapterLog, Exchange } from '../story/history';
import { transcript } from './recap';
import type { Muster } from '../story/director';
import { type Mate, ALONG, MATES, type World, buildOf, firstName } from '../story/world';
import { doorNotes } from '../story/doors';
import { toCreature } from '../rules/character';
import { PREMADES, randomBuild, newId } from '../rules/premades';
import type { Build } from '../rules/character';
import { BOONS } from '../rules/boons';
import type { Creature } from '../rules/creature';
import { SPELLS } from '../rules/data/spells';
import { SIGNATURES } from '../rules/signatures';
import { talent, TOP_LEVEL } from '../rules/talents';
import { h } from './dom';
import { portraitOf, tagline } from './sheet';

/** How a companion feels about you, in words. */
export function feeling(w: World, m: Mate): string {
  const { regard, heart, standing } = w.bond(m);
  if (standing === 'dead') return 'Dead';
  if (standing === 'gone') return 'Gone';
  if (heart === 'together') return 'Yours';
  const plain = w.devoted(m) ? 'Would hold a door for you' : w.trusts(m) ? 'Trusts you' : regard > 0 ? 'Warming to you' : w.fedUp(m) ? 'Has had enough' : regard < 0 ? 'Doubts you' : 'Making up their mind';
  return heart === 'spark' ? `${plain}, and maybe more` : heart === 'over' ? `Once yours. ${plain}` : plain;
}

const card = (w: World, m: Mate, ...more: (HTMLElement | null)[]) => [portraitOf(buildOf(m)), h('b', {}, buildOf(m).name), h('span', {}, tagline(buildOf(m))), h('span', { class: 'feeling' }, feeling(w, m)), w.ours(m) && h('span', { class: 'signature' }, `${SIGNATURES[m]!.name}${w.trusts(m) ? '' : ', once they trust you'}`), ...more];

/** Draws a screen again without losing the reader's place in it. `mark` is the attribute that tells its buttons apart. */
function redraw(root: HTMLElement, mark: string, ...content: HTMLElement[]) {
  const at = (document.activeElement as HTMLElement | null)?.closest(`[${mark}]`), path = at && root.contains(at) ? [at.closest('[data-grow]')?.getAttribute('data-grow'), at.getAttribute(mark)] : null, top = root.firstElementChild?.scrollTop ?? 0;
  root.replaceChildren(...content);
  root.firstElementChild!.scrollTop = top;
  if (path) root.querySelector<HTMLElement>(`${path[0] ? `[data-grow="${path[0]}"] ` : ''}[${mark}="${path[1]}"]`)?.focus({ preventScroll: true });
}

/** Who comes along and who waits. */
export function muster(w: World, done: (choice: Muster) => void): HTMLElement {
  const root = h('div', { class: 'modal bench', role: 'dialog', 'aria-label': 'Who’s coming with you?' });
  const chosen = new Set<Mate>(w.beside);
  let teacher = w.teacher;
  const draw = () => {
    const waiting = w.mates.filter(m => !chosen.has(m) && w.trusts(m));
    const lastCall = w.tale.level === TOP_LEVEL && w.ours('fizzwick') && w.has('song') && !w.full;
    const lessons = waiting.length > 0 && h('section', { class: 'lessons', 'aria-label': 'Learn from a friend' },
      h('h3', {}, 'One thing before you go'),
      h('p', {}, 'Borrow one move while its owner stays at camp. Look under Attack. One action, once a fight.'),
      waiting.map(m => {
        const move = SIGNATURES[m]!;
        const needsFriend = !chosen.size && (m === 'brannoch' || m === 'fizzwick');
        return h('button', {
          'data-slot': 'lesson-' + m, 'aria-pressed': m === teacher,
          onclick: () => { teacher = m === teacher ? undefined : m; draw(); },
        }, h('b', {}, `${move.name} · ${firstName(m)}`), h('span', {}, move.text),
        needsFriend && h('small', {}, 'Needs a friend in the fight.'));
      }));
    redraw(root, 'data-slot', h('div', { class: 'panel' },
      h('h2', {}, 'Who’s coming with you?'),
      h('p', {}, w.mates.length ? `Choose up to ${ALONG}. Tap again to leave a friend at camp. Someone who trusts you can teach you a move.` : 'There’s nobody left to ask.'),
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
      teacher && h('span', { class: 'learned', role: 'status' }, 'Learning ', SIGNATURES[teacher]!.name))));
  };
  draw();
  return root;
}

/** What everyone learned on the way here. Each of them has a first choice already, so one tap is enough. */
export function growth(w: World, done: (picks: Record<string, string>) => void): HTMLElement {
  const root = h('div', { class: 'modal bench', role: 'dialog', 'aria-label': 'Next level' }), level = w.tale.level + 1;
  const people = [w.you, ...w.mates.map(buildOf)].map((b) => ({ b, offers: w.offers(b) })).filter((x) => x.offers.length), picks: Record<string, string> = Object.fromEntries(people.map(({ b, offers }) => [b.id, offers[0]!.id]));
  const caster = people.some(({ b }) => toCreature(b).caster?.spells.length);
  const draw = () => redraw(root, 'data-talent', h('div', { class: 'panel growth' }, h('h2', {}, `Level ${level}`),
    h('p', {}, `Everyone is tougher and a point better at everything they do well.${caster ? ' Casters can cast one more spell.' : ''}${level === 3 ? ' Spells roll one more die, and everyone’s best skill goes up by 2 more.' : ''} Each of you has picked something up.`),
    people.map(({ b, offers }) => h('section', { 'data-grow': b.id }, h('header', {}, portraitOf(b), h('h3', {}, b.name), h('span', {}, tagline(b))),
      h('div', { class: 'talents', role: 'radiogroup', 'aria-label': `What ${b.name} learned` }, offers.map((t) => h('button', { role: 'radio', 'aria-checked': String(picks[b.id] === t.id), 'data-talent': t.id, onclick: () => { picks[b.id] = t.id; draw(); } }, h('b', {}, t.name), h('span', {}, t.text)))))),
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => { root.remove(); done(picks); } }, 'That’s everyone'))));
  draw();
  return root;
}

/** The story so far: who is with you, and what you'll be remembered for. */
export function reckoning(w: World, back: () => void, recent: { choice?: string; reply: string; lead?: string; chapter?: string; past: ChapterLog[]; history: Exchange[] }): HTMLElement {
  const notes = doorNotes(w), radio = radioNotes(w);
  const known = MATES.filter((m) => w.bond(m).standing !== 'unmet'), { tale } = w;
  const learned = [w.you, ...w.mates.map(buildOf)].flatMap((b) => w.grown(b).learned!.map((id) => ({ who: b.name, ...talent(id) })));
  const signed = w.mates.filter((m) => w.trusts(m)).map((m) => ({ who: buildOf(m).name, ...SIGNATURES[m]! }));
  const kept = Object.entries(tale.finds).flatMap(([who, ids]) => ids.map((id) => ({ who: who === tale.you.id ? tale.you.name : PREMADES.find((b) => b.id === who)?.name ?? '', ...BOONS[id]! })));
  return h('div', { class: 'modal bench', role: 'dialog', 'aria-label': 'The story so far' }, h('div', { class: 'panel story-so-far' }, h('header', { class: 'head' }, h('h2', {}, 'The story so far'), h('button', { 'data-back': true, onclick: back }, 'Close')),
    h('p', { class: 'note' }, [`Level ${tale.level}`, `${tale.silver} silver`, ...(w.has('seats') ? [w.full ? 'every seat taken' : `${w.seats} empty seats`] : [])].join(', ')),
    w.teacher && h('p', { class: 'learned' }, `${firstName(w.teacher)} taught you ${SIGNATURES[w.teacher]!.name}. Under Attack while they stay at camp.`),
    recent.chapter && h('h3', {}, recent.chapter),
    recent.lead && h('p', {}, h('b', {}, recent.lead)),
    recent.choice && h('p', {}, `You chose “${recent.choice}”`),
    recent.reply && h('p', {}, recent.reply),
    w.recent.length > 0 && h('p', { class: 'note' }, w.recent.join(' ')),
    transcript(recent.past, recent.history),
    radio.length > 0 && h('section', { class: 'door-notes', 'aria-label': 'Below the Dial' },
      h('h3', {}, 'Below the Dial'), radio.map(line => h('p', {}, line))),
    notes.length > 0 && h('section', { class: 'door-notes', 'aria-label': 'At the doors' },
      h('h3', {}, 'At the doors'), notes.map(line => h('p', {}, line))),
    known.length > 0 && h('div', { class: 'bench-row' }, known.map((m) => h('div', { class: 'benched' }, h('div', { class: 'mate', 'data-mate': m }, ...card(w, m))))),
    signed.length > 0 && h('ul', { class: 'deeds' }, signed.map((x) => h('li', {}, h('b', {}, `${x.name}, ${x.who}. `), x.text, ' Once a fight.'))),
    learned.length > 0 && h('ul', { class: 'deeds' }, learned.map((x) => h('li', {}, h('b', {}, `${x.name}, ${x.who}. `), x.text))),
    kept.length > 0 && h('ul', { class: 'deeds' }, kept.map((x) => h('li', {}, h('b', {}, `${x.name}, ${x.who}. `), x.text))),
    tale.deeds.length > 0 && h('ol', { class: 'deeds' }, tale.deeds.map((x) => h('li', {}, x)))));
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
