import { type Rider, type Run, STATIONS, type Stop, over, rider, stops } from '../game/run';
import { BOONS } from '../rules/boons';
import { MONSTERS } from '../rules/data/monsters';
import { GOALS } from '../rules/goals';
import { spawnMonster } from '../rules/monster';
import { SCENES } from '../world/scenes';
import { face, h } from './dom';
import { titleCase } from './sheet';

interface LineActions { back: () => void; quit: (() => void) | null; ride: (stop: number) => void; give: (rider: number) => void }

const REWARDS = { rest: ['A quiet platform', 'Everyone back to full health, spells included.'], supplies: ['A vending machine', 'A healing potion and a Hero Point each.'], end: ['End of the line', 'There’s nothing past this one.'] } as const;

const rewardOf = ({ reward }: Stop) => (reward.kind === 'boon' ? [BOONS[reward.id]!.name, BOONS[reward.id]!.text] : REWARDS[reward.kind]);

function ticket(s: Stop, ride: () => void) {
  const tally = new Map<string, number>(), [prize, about] = rewardOf(s);
  for (const id of s.foes) tally.set(id, (tally.get(id) ?? 0) + 1);
  return h('button', { class: 'ticket', onclick: ride }, h('img', { src: `scenes/${s.scene}.webp`, alt: '' }), h('b', {}, SCENES[s.scene]!.name), h('span', { class: 'terms', 'data-threat': s.threat }, h('strong', {}, titleCase(s.threat)), ` ${GOALS[s.goal].name}`),
    h('span', { class: 'crowd' }, [...tally].map(([id, n]) => h('span', { title: MONSTERS[id]!.name }, face(spawnMonster(id, 0).look), n > 1 && `×${n}`))), h('span', { class: 'prize' }, h('b', {}, prize), about));
}

function seatOf(r: Rider, offer?: { id: string; best: boolean; go: () => void }) {
  const c = rider(r), can = !offer || BOONS[offer.id]!.fits(c), slots = c.caster && (c.caster.spells.length || c.caster.slots) ? (c.caster.kind === 'prepared' ? c.caster.spells.length - c.caster.spent.length : c.caster.slots) : null;
  return h('article', { class: 'seat' }, face(c.look), h('div', {}, h('b', {}, c.name), h('div', { class: 'hp', style: `--hp:${c.hp / c.maxHp}` }, `${c.hp} / ${c.maxHp}`),
    h('small', {}, [`${c.heroPoints} Hero Point${c.heroPoints === 1 ? '' : 's'}`, slots !== null && `${slots} spell${slots === 1 ? '' : 's'} left`, c.wounded > 0 && `wounded ${c.wounded}`].filter(Boolean).join(', ')),
    r.boons.length > 0 && h('small', { class: 'found' }, r.boons.map((b) => BOONS[b]!.name).join(', ')), offer?.best && h('small', { class: 'found' }, 'Gets the most from it'), offer && h('button', { class: offer.best ? 'primary' : '', disabled: !can, onclick: offer.go }, can ? 'Take it' : 'No use to them')));
}

/** The map between fights: where the party is, what shape they're in, and the ways on. */
export function line(run: Run, a: LineActions): HTMLElement {
  const here = STATIONS[run.cleared], found = run.found && BOONS[run.found]!;
  const best = found ? run.riders.map((r, i) => ({ i, c: rider(r) })).filter(({ c }) => found.fits(c)).sort((x, y) => found.suits(y.c) - found.suits(x.c))[0]?.i : undefined;
  return h('section', { class: 'screen line-screen' },
    h('header', { class: 'head' }, h('h1', {}, 'Last Train'), h('div', { class: 'row' }, a.quit && h('button', { onclick: a.quit }, 'Give up'), h('button', { onclick: a.back }, 'Menu'))),
    h('ol', { class: 'map' }, STATIONS.map((s, i) => h('li', { class: i < run.cleared ? 'past' : i === run.cleared ? 'here' : '', ...(i === run.cleared ? { 'aria-current': 'step' } : {}) }, s))),
    found ? h('div', { class: 'find' }, h('h2', {}, found.name), h('p', {}, found.text, ' Who carries it?')) : h('p', { class: 'lede' }, over(run) ? '' : `Stop ${run.cleared + 1} of ${STATIONS.length}, ${here}. Wounds and spent spells ride along, and each win gives back half the health you’re missing.`),
    found ? null : h('div', { class: 'tickets' }, stops(run).map((s, i) => ticket(s, () => a.ride(i)))),
    h('div', { class: 'seats' }, run.riders.map((r, i) => seatOf(r, run.found ? { id: run.found, best: i === best, go: () => a.give(i) } : undefined))));
}
