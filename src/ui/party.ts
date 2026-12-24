import { save } from '../game/store';
import { type Build, toCreature } from '../rules/character';
import { PREMADES, randomParty } from '../rules/premades';
import { h, signed } from './dom';
import { portraitOf, tagline } from './sheet';

interface PartyActions { back: () => void; edit: (slot: number, b: Build | null) => void; changed: () => void }

export function party(a: PartyActions): HTMLElement {
  const root = h('section', { class: 'screen party-screen' });
  let picking: number | null = null, before: Build[] | null = null;
  const forgotten: { build: Build; index: number }[] = [];
  const forget = (build: Build) => {
    const index = save.roster.indexOf(build);
    forgotten.push({ build, index });
    save.roster.splice(index, 1);
    a.changed(); draw();
  };
  const undo = () => {
    const last = forgotten.pop();
    if (!last) return;
    save.roster.splice(last.index, 0, last.build);
    a.changed(); draw();
  };
  const muster = (next: Build[], keep: Build[] | null) => { before = keep; save.party = next; picking = null; a.changed(); draw(); };
  const put = (slot: number, b: Build) => { save.party[slot] = structuredClone(b); picking = null; a.changed(); draw(); };

  const slot = (b: Build | undefined, i: number) => {
    if (!b) return h('article', { class: 'member empty' }, h('p', {}, 'An empty place'), h('button', { onclick: () => { picking = i; draw(); } }, 'Choose a hero'), h('button', { onclick: () => a.edit(i, null) }, 'Create a hero'));
    const c = toCreature(b);
    return h('article', { class: 'member', 'data-hero': b.id }, portraitOf(b, 'full'), h('h2', {}, b.name), h('p', { class: 'sub' }, tagline(b)), h('p', { class: 'bio' }, b.bio),
      h('dl', { class: 'vitals' }, ([['HP', c.maxHp], ['AC', c.ac], ['Speed', c.speed], [c.caster ? 'Spell DC' : 'To hit', c.caster ? c.caster.dc : signed(c.attacks[0]!.bonus)]] as const).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
      h('div', { class: 'row' }, h('button', { onclick: () => a.edit(i, b) }, 'Edit'), h('button', { onclick: () => { picking = i; draw(); } }, 'Swap'), h('button', { onclick: () => a.edit(i, null) }, 'New'), save.party.length > 1 && h('button', { class: 'quiet', onclick: () => { save.party.splice(i, 1); picking = null; a.changed(); draw(); } }, 'Dismiss')));
  };

  const bench = () => {
    const inParty = new Set(save.party.map((b) => b.id)), custom = new Set(save.roster.map((b) => b.id));
    const pool = [...save.roster, ...PREMADES.filter((b) => !custom.has(b.id))].filter((b) => !inParty.has(b.id));
    const leaving = save.party[picking!], last = forgotten.at(-1);
    return h('div', { class: 'modal bench', role: 'dialog', 'aria-label': 'Waiting at the bar', onclick: (ev: Event) => { if (ev.target === ev.currentTarget) { picking = null; draw(); } } }, h('div', { class: 'panel' }, h('header', { class: 'head' }, h('h2', {}, leaving ? `Swap ${leaving.name} for` : 'Waiting at the bar'), h('button', { 'data-back': true, onclick: () => { picking = null; draw(); } }, 'Cancel')),
      last && h('button', { onclick: undo }, `Undo forgetting ${last.build.name}`),
      pool.length ? h('div', { class: 'bench-row' }, pool.map((b) => h('div', { class: 'benched' }, h('button', { 'data-pick': b.id, onclick: () => put(Math.min(picking!, save.party.length), b) }, portraitOf(b), h('b', {}, b.name), h('span', {}, tagline(b))),
      custom.has(b.id) && h('button', { class: 'quiet', onclick: () => forget(b) }, 'Forget')))) : h('p', { class: 'note' }, 'Nobody left. Create someone new.')));
  };

  const draw = () => root.replaceChildren(
    h('header', { class: 'head' }, h('h1', {}, 'The party'), h('div', { class: 'row' }, h('button', { onclick: () => muster(randomParty(), before ?? save.party) }, 'Four strangers'), before ? h('button', { onclick: () => muster(before!, null) }, 'Put them back') : h('button', { onclick: () => muster(structuredClone(PREMADES.slice(0, 4)), save.party) }, 'Original four'), h('button', { class: 'primary', 'data-back': true, onclick: a.back }, 'Done'))),
    h('p', { class: 'note' }, 'This party plays Sandbox and boards Last Train. In the story, you meet your companions along the way.'),
    h('div', { class: 'members' }, [0, 1, 2, 3].map((i) => (i <= save.party.length ? slot(save.party[i], i) : null))), ...(picking === null ? [] : [bench()]));
  draw();
  return root;
}
