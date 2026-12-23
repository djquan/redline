import { type Mate, ALONG, MATES, type World, buildOf } from '../story/world';
import { toCreature } from '../rules/character';
import { PREMADES, randomBuild, newId } from '../rules/premades';
import type { Build } from '../rules/character';
import { BOONS } from '../rules/boons';
import { SIGNATURES } from '../rules/signatures';
import { talent } from '../rules/talents';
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
export function muster(w: World, done: (who: Mate[]) => void): HTMLElement {
  const root = h('div', { class: 'modal bench', role: 'dialog', 'aria-label': 'Who’s coming with you?' }), chosen = new Set<Mate>(w.beside);
  const draw = () => redraw(root, 'data-mate', h('div', { class: 'panel' }, h('h2', {}, 'Who’s coming with you?'), h('p', {}, w.mates.length ? `Up to ${ALONG}. Whoever stays keeps the fire going, and hears about it later.` : 'There’s nobody left to ask.'),
    h('div', { class: 'bench-row' }, w.mates.map((m) => h('div', { class: 'benched' }, h('button', { 'data-mate': m, 'aria-pressed': String(chosen.has(m)), disabled: !chosen.has(m) && chosen.size >= ALONG, onclick: () => { if (!chosen.delete(m)) chosen.add(m); draw(); } }, ...card(w, m))))),
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => { root.remove(); done([...chosen]); } }, chosen.size ? `Go with ${chosen.size}` : 'Go alone'))));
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
export function reckoning(w: World, back: () => void): HTMLElement {
  const known = MATES.filter((m) => w.bond(m).standing !== 'unmet'), { tale } = w;
  const learned = [w.you, ...w.mates.map(buildOf)].flatMap((b) => w.grown(b).learned!.map((id) => ({ who: b.name, ...talent(id) })));
  const signed = w.mates.filter((m) => w.trusts(m)).map((m) => ({ who: buildOf(m).name, ...SIGNATURES[m]! }));
  const kept = Object.entries(tale.finds).flatMap(([who, ids]) => ids.map((id) => ({ who: who === tale.you.id ? tale.you.name : PREMADES.find((b) => b.id === who)?.name ?? '', ...BOONS[id]! })));
  return h('div', { class: 'modal bench', role: 'dialog', 'aria-label': 'The story so far' }, h('div', { class: 'panel story-so-far' }, h('header', { class: 'head' }, h('h2', {}, 'The story so far'), h('button', { 'data-back': true, onclick: back }, 'Close')),
    h('p', { class: 'note' }, [`Level ${tale.level}`, `${tale.silver} silver`, ...(w.has('seats') ? [w.full ? 'every seat taken' : `${w.seats} empty seats`] : [])].join(', ')),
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

/** Choosing who you are. The six companions aren't on offer, because you'll meet them. */
export function protagonist(roster: Build[], a: { back: () => void; make: () => void; begin: (b: Build) => void }): HTMLElement {
  const root = h('section', { class: 'screen party-screen' }), own = roster.filter((b) => !MATES.includes(b.id as Mate));
  const offered = strangers ??= three();
  const one = (b: Build) => { const c = toCreature(b); return h('article', { class: 'member', 'data-hero': b.id }, portraitOf(b, 'full'), h('h2', {}, b.name), h('p', { class: 'sub' }, tagline(b)), h('p', { class: 'bio' }, b.bio || `${c.maxHp} HP, AC ${c.ac}`), h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => { strangers = null; a.begin(b); } }, `Be ${b.name.split(' ')[0]}`))); };
  const draw = () => root.replaceChildren(h('header', { class: 'head' }, h('h1', {}, 'Who are you?'), h('div', { class: 'row' }, h('button', { onclick: () => { offered.splice(0, 3, ...three()); draw(); } }, 'Other strangers'), h('button', { 'data-back': true, onclick: a.back }, 'Back'))),
    h('p', { class: 'note' }, 'You make one person. The rest you’ll meet on the way, and they’ll have opinions.'),
    h('div', { class: 'members' }, h('article', { class: 'member empty' }, h('p', {}, 'Somebody of your own'), h('button', { class: 'primary', onclick: a.make }, 'Create a hero')), own.map(one), offered.map(one)));
  draw();
  return root;
}
