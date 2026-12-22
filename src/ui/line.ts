import { affordable, flaskFor, outcomeOf, passageOf, tellOutcome } from '../game/aboard';
import { type Ride, type Rider, type Run, STATIONS, type Stop, type Train, lineup, over, rider, stops, trainOf } from '../game/run';
import { BOONS } from '../rules/boons';
import { MOST_HERO_POINTS } from '../rules/carry';
import { MONSTERS } from '../rules/data/monsters';
import { GOALS } from '../rules/goals';
import { TWISTS } from '../rules/twists';
import { CHALLENGES, spawnMonster } from '../rules/monster';
import { SCENES } from '../world/scenes';
import type { Look } from '../rules/look';
import { CONSUMABLES } from '../rules/data/gear';
import { choice, rolled } from './dialogue';
import { face, h } from './dom';
import { titleCase } from './sheet';

interface LineActions { /** Picks which train to board. Null once the party is on one. */ choose: ((train: Train) => void) | null; /** Whether the party has ever reached the end, which opens the express. */ finished: boolean; rides: Ride[]; back: () => void; quit: (() => void) | null; settle: (way: string) => void; carryOn: () => void; ride: (stop: number) => void; give: (rider: number) => void; drink: (rider: number) => void }

/** Each reward's name, what the ticket promises, and what the party is told on getting it. */
export const REWARDS = { rest: ['A quiet platform', 'Everyone back to full health, spells included.', 'It’s quiet enough to sleep. Everyone is back to full health, spells included.'], supplies: ['A vending machine', 'A healing potion and a Hero Point each.', 'The vending machine still works. A healing potion and a Hero Point each.'], end: ['The Motorman', 'Beat him and it’s over.', ''] } as const;

const rewardOf = ({ reward }: Stop) => (reward.kind === 'boon' ? [BOONS[reward.id]!.name, BOONS[reward.id]!.text] : REWARDS[reward.kind]);

function ticket(s: Stop, ride: () => void) {
  const tally = new Map<string, { n: number; look: Look; name: string }>(), [prize, about] = rewardOf(s);
  for (const f of lineup(s).foes) { const name = f.name ?? MONSTERS[f.id]!.name, seen = tally.get(name); if (seen) seen.n++; else tally.set(name, { n: 1, name, look: f.look ?? spawnMonster(f.id, 0).look }); }
  return h('button', { class: 'ticket', onclick: ride }, h('img', { src: `scenes/${s.scene}.webp`, alt: '' }), h('b', {}, s.reward.kind === 'end' ? STATIONS.at(-1)! : SCENES[s.scene]!.name), h('span', { class: 'terms', 'data-threat': s.threat }, h('strong', {}, titleCase(s.threat)), ` ${GOALS[s.goal].name}`), s.twist && h('span', { class: 'twist' }, h('b', {}, TWISTS[s.twist].name), TWISTS[s.twist].about),
    h('span', { class: 'crowd' }, [...tally.values()].map(({ n, name, look }) => h('span', {}, face(look), h('small', {}, n > 1 ? `${n} × ${name}` : name)))), h('span', { class: 'prize' }, h('b', {}, prize), about));
}

/** Sits where the choices were, so it lets the second half of a double tap go by. */
function carryOn(go: () => void) {
  const b = h('button', { class: 'primary', disabled: true, onclick: go }, 'Carry on');
  setTimeout(() => { b.disabled = false; }, 450);
  return b;
}

/** Somebody or something between stations, and then what came of it. */
function passage(run: Run, a: LineActions) {
  const p = passageOf(run), party = run.riders.map(rider), { way, by, die, passed } = run.aboard!, check = p.ways.find((w) => w.id === way)?.check, gains = way && tellOutcome(run);
  return h('div', { class: 'passage' }, p.look && face(p.look, {}, 'bust', ''), h('div', { class: 'words' }, h('h2', {}, p.title),
    ...(way ? [check && h('p', { class: 'roll' }, rolled(party.find((c) => c.id === by)!, check, die!, passed!)), h('p', { class: 'told' }, outcomeOf(run).text), gains && h('p', { class: 'gains' }, gains), carryOn(a.carryOn)]
      : [h('p', {}, p.lines), h('div', { class: 'choices' }, p.ways.map((w) => { const b = choice(w, party, () => a.settle(w.id), w.pays && 'Costs a healing potion'); b.disabled = !affordable(w, party); return b; }))])));
}

function seatOf(r: Rider, offer?: { id: string; best: boolean; go: () => void }, flask?: { of: string; drink: () => void }) {
  const c = rider(r), can = !offer || BOONS[offer.id]!.fits(c), k = c.caster, slots = k && (k.spells.length || k.slots || k.font) ? (k.kind === 'prepared' ? k.spells.length - k.spent.length : k.slots) + (k.font?.left ?? 0) : null, potions = c.items['healing-potion'] ?? 0;
  return h('article', { class: 'seat' }, face(c.look), h('div', {}, h('b', {}, c.name), h('div', { class: 'hp', style: `--hp:${c.hp / c.maxHp}` }, `${c.hp} / ${c.maxHp}`),
    h('small', {}, [`${c.heroPoints} of ${MOST_HERO_POINTS} Hero Points`, slots !== null && `${slots} spell${slots === 1 ? '' : 's'} left`, potions > 0 && `${potions} potion${potions === 1 ? '' : 's'}`, c.wounded > 0 && `wounded ${c.wounded}`].filter(Boolean).join(', ')),
    r.boons.length > 0 && h('small', { class: 'found' }, r.boons.map((b) => BOONS[b]!.name).join(', ')), offer?.best && h('small', { class: 'found' }, 'Gets the most from it'), offer && h('button', { class: offer.best ? 'primary' : '', disabled: !can, onclick: offer.go }, can ? 'Take it' : 'No use to them'), flask && h('button', { onclick: flask.drink }, `Drink ${flask.of === c.name ? 'a potion' : `${flask.of.split(' ')[0]}’s potion`}`, h('small', {}, `Heals ${CONSUMABLES['healing-potion']!.heal}`))));
}

const dated = (on: string) => new Date(`${on}T12:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const logbook = (rides: Ride[]) => h('div', { class: 'logbook' }, h('h2', {}, 'Logbook'), h('ol', {}, rides.map((r) => h('li', { class: r.cleared === STATIONS.length ? 'whole' : '' },
  h('b', {}, dated(r.on)), h('span', { class: 'dots', role: 'img', 'aria-label': `${r.cleared} of ${STATIONS.length} stops` }, STATIONS.map((_, i) => h('i', { class: i < r.cleared ? 'on' : '' }))),
  h('span', {}, r.cleared === STATIONS.length ? 'End of the line' : `Off at ${STATIONS[r.cleared]}`, r.daily && ', tonight’s train', r.express && ', by express', r.challenge !== 'normal' && `, ${CHALLENGES[r.challenge].name.toLowerCase()}`), h('small', {}, [r.star && `${r.star} hit hardest`, r.finds.length > 0 && `Found ${r.finds.map((f) => BOONS[f]?.name).filter(Boolean).join(', ')}`].filter(Boolean).join('. '))))));

/** The map between fights: where the party is, what shape they're in, and the ways on. */
export function line(run: Run, a: LineActions): HTMLElement {
  const train = trainOf(run), here = STATIONS[run.cleared], found = run.found && run.aboard?.way === undefined && BOONS[run.found]!, meeting = !!run.aboard && !found;
  const best = found ? run.riders.map((r, i) => ({ i, c: rider(r) })).filter(({ c }) => found.fits(c)).sort((x, y) => found.suits(y.c) - found.suits(x.c))[0]?.i : undefined;
  const party = run.riders.map(rider), flaskOf = (i: number) => { const from = found ? undefined : flaskFor(party, party[i]!); return from && { of: from.name, drink: () => a.drink(i) }; };
  const tries = a.rides.filter((r) => r.daily && r.on === run.day);
  return h('section', { class: 'screen line-screen' },
    h('header', { class: 'head' }, h('h1', {}, 'Last Train'), h('div', { class: 'row' }, a.quit && h('button', { onclick: a.quit }, 'Give up'), h('button', { 'data-back': true, onclick: a.back }, 'Menu'))),
    h('ol', { class: 'map' }, STATIONS.map((s, i) => h('li', { class: i < run.cleared ? 'past' : i === run.cleared ? 'here' : '', ...(i === run.cleared ? { 'aria-current': 'step' } : {}) }, s))),
    run.challenge === 'normal' || over(run) ? null : h('p', { class: 'grade' }, `Difficulty: ${CHALLENGES[run.challenge].name}`),
    found ? h('div', { class: 'find' }, h('h2', {}, found.name), h('p', {}, found.text, ' Who carries it?')) : meeting ? passage(run, a) : h('p', { class: 'lede' }, over(run) ? '' : `Stop ${run.cleared + 1} of ${STATIONS.length}, ${here}. ${run.cleared ? 'Each' : 'Wounds and spent spells ride along. Each'} win gives back half the health you’re missing, and a Hero Point each if nobody goes down.`),
    a.choose && h('div', { class: 'trains' }, h('div', { class: 'chips' }, ([['Any train', 'any'], ['Tonight’s train', 'tonight'], ['Express', 'express']] as const).map(([name, x]) => h('button', { class: train === x ? 'on' : '', 'aria-pressed': train === x, disabled: x === 'express' && !a.finished, onclick: () => a.choose!(x) }, name))),
      h('small', {}, train === 'express' ? 'Every stop is a step harder, and every stop has a find' : run.day === null ? `Different stops every time${a.finished ? '' : '. Reach the end once to ride the express'}` : `${dated(run.day)}. The same stops until midnight, then a new line${tries.length ? `. Your best tonight, ${Math.max(...tries.map((r) => r.cleared))} of ${STATIONS.length}` : ''}`)),
    found ? null : h('div', { class: 'shape' }, run.riders.map((r) => { const c = rider(r); return h('span', {}, face(c.look), h('span', { class: 'hp', style: `--hp:${c.hp / c.maxHp}` }, `${c.hp} / ${c.maxHp}`)); })),
    found || meeting ? null : h('div', { class: 'tickets' }, stops(run).map((s, i) => ticket(s, () => a.ride(i)))),
    h('div', { class: 'seats' }, run.riders.map((r, i) => seatOf(r, found ? { id: run.found!, best: i === best, go: () => a.give(i) } : undefined, flaskOf(i)))),
    a.choose && a.rides.length > 0 && logbook(a.rides));
}
