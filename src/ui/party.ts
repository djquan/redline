import { save } from '../game/store';
import { type Build, toCreature } from '../rules/character';
import { PREMADES, randomBuild } from '../rules/premades';
import { h, signed } from './dom';
import { portraitOf, tagline } from './sheet';

interface PartyActions { back: () => void; edit: (slot: number, b: Build | null) => void; changed: () => void }

export function party(a: PartyActions): HTMLElement {
  const root = h('section', { class: 'screen party-screen' });
  let picking: number | null = null;
  const put = (slot: number, b: Build) => { save.party[slot] = structuredClone(b); picking = null; a.changed(); draw(); };

  const slot = (b: Build | undefined, i: number) => {
    if (!b) return h('article', { class: 'member empty' }, h('p', {}, 'An empty place'), h('button', { onclick: () => { picking = i; draw(); } }, 'Choose a hero'), h('button', { onclick: () => a.edit(i, null) }, 'Create a hero'));
    const c = toCreature(b);
    return h('article', { class: `member${picking === i ? ' picking' : ''}`, 'data-hero': b.id }, portraitOf(b, 'full'), h('h2', {}, b.name), h('p', { class: 'sub' }, tagline(b)), h('p', { class: 'bio' }, b.bio),
      h('dl', { class: 'vitals' }, ([['HP', c.maxHp], ['AC', c.ac], ['Speed', c.speed], [c.caster ? 'Spell DC' : 'To hit', c.caster ? c.caster.dc : signed(c.attacks[0]!.bonus)]] as const).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
      h('div', { class: 'row' }, h('button', { onclick: () => a.edit(i, b) }, 'Edit'), h('button', { onclick: () => { picking = picking === i ? null : i; draw(); } }, 'Swap'), h('button', { onclick: () => a.edit(i, null) }, 'New'), save.party.length > 1 && h('button', { class: 'quiet', onclick: () => { save.party.splice(i, 1); picking = null; a.changed(); draw(); } }, 'Dismiss')));
  };

  const bench = () => {
    const inParty = new Set(save.party.map((b) => b.id)), custom = new Set(save.roster.map((b) => b.id));
    const pool = [...save.roster, ...PREMADES.filter((b) => !custom.has(b.id))].filter((b) => !inParty.has(b.id));
    return h('div', { class: 'bench' }, h('h3', {}, 'Waiting at the bar'), pool.length ? h('div', { class: 'bench-row' }, pool.map((b) => h('div', { class: 'benched' }, h('button', { 'data-pick': b.id, onclick: () => put(Math.min(picking!, save.party.length), b) }, portraitOf(b), h('b', {}, b.name), h('span', {}, tagline(b))),
      custom.has(b.id) && h('button', { class: 'quiet', onclick: () => { save.roster = save.roster.filter((x) => x.id !== b.id); a.changed(); draw(); } }, 'Forget')))) : h('p', { class: 'note' }, 'Nobody left. Create someone new.'));
  };

  const draw = () => root.replaceChildren(
    h('header', { class: 'head' }, h('h1', {}, 'The party'), h('div', { class: 'row' }, h('button', { onclick: () => { save.party = [0, 1, 2, 3].map(() => randomBuild(crypto.randomUUID())); a.changed(); draw(); } }, 'Four strangers'), h('button', { onclick: () => { save.party = structuredClone(PREMADES.slice(0, 4)); a.changed(); draw(); } }, 'Original four'), h('button', { class: 'primary', onclick: a.back }, 'Done'))),
    h('div', { class: 'members' }, [0, 1, 2, 3].map((i) => (i <= save.party.length ? slot(save.party[i], i) : null))), ...(picking === null ? [] : [bench()]));
  draw();
  return root;
}
