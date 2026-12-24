import { PASSENGERS, type Guest, type Passenger, farewell, guests } from '../game/passengers';
import { affordable, flaskFor, outcomeOf, passageOf, tellOutcome } from '../game/aboard';
import { type Recovery, castings, type Ride, type Rider, type Run, STATIONS, type Stop, type Train, lineup, over, rider, departures, trainOf } from '../game/run';
import { STAFF, REQUIRED } from '../game/retirement';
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
import { marchingOrder } from './formation';
import { jot } from './notes';
import { titleCase } from './sheet';

interface LineActions { invite: (id: Guest) => void; rebook: (ride: Ride) => void; returning?: Ride; formation: () => void; note: () => void; /** Picks which train to board. Null once the party is on one. */ choose: ((train: Train) => void) | null; /** Whether the party has ever reached the end, which opens the express. */ finished: boolean; rides: Ride[]; back: () => void; quit: (() => void) | null; settle: (way: string) => void; carryOn: () => void; ride: (stop: number) => void; give: (rider: number | null) => void; drink: (rider: number) => void }

/** Each reward's name, what the ticket promises, and what the party is told on getting it. */
export const REWARDS = { rest: ['A quiet platform', 'Everyone back to full health, spells included.', 'It’s quiet enough to sleep. Everyone is back to full health, spells included.'], supplies: ['A vending machine', 'A healing potion and a Hero Point each.', 'The vending machine still works. A healing potion and a Hero Point each.'], end: ['The Motorman', 'Beat him and it’s over.', ''] } as const;

const rewardOf = ({ reward, cardReady }: Stop) => cardReady ? ['The Motorman', 'Beat him or give him the signed card when a train is due.'] : (reward.kind === 'boon' ? [BOONS[reward.id]!.name, BOONS[reward.id]!.text] : REWARDS[reward.kind]);

function ticket(s: Stop, ride: () => void) {
  if (s.doubles) return h('button', { class: 'mirror-ticket', onclick: ride },
    h('img', { src: 'scenes/glass.webp', alt: '' }),
    h('span', {}, h('b', {}, 'Platform Zero'), h('small', {}, 'Detour · No signature'),
      'Face your doubles. Defeat them or speak your name beside your own.',
      h('strong', {}, 'Half a Ticket · Trade places with a foe')));
  const tally = new Map<string, { n: number; look: Look; name: string }>(), [prize, about] = rewardOf(s);
  for (const f of lineup(s).foes) { const name = f.name ?? MONSTERS[f.id]!.name, seen = tally.get(name); if (seen) seen.n++; else tally.set(name, { n: 1, name, look: f.look ?? spawnMonster(f.id, 0).look }); }
  return h('button', { class: 'ticket', onclick: ride }, h('img', { src: `scenes/${s.scene}.webp`, alt: '' }), s.signer && h('span', { class: 'signer' }, 'Signature · ', s.signer.name), h('b', {}, s.reward.kind === 'end' ? STATIONS.at(-1)! : SCENES[s.scene]!.name), h('span', { class: 'terms', 'data-threat': s.threat }, h('strong', {}, titleCase(s.threat)), ` ${GOALS[s.goal].name}`), s.twist && h('span', { class: 'twist' }, h('b', {}, TWISTS[s.twist].name), TWISTS[s.twist].about),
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

function receipt(last: Recovery) {
  const { hp, left, healed, spells, restored, used, found, wounds, points, shield } = last;
  const amount = (n: number, unit: string) => n + ' ' + unit + (Math.abs(n) === 1 ? '' : 's');
  const sign = (n: number) => n > 0 ? '+' : '';
  const lines = [
    hp !== left && `${hp} → ${left} HP`, healed && `${healed} HP back`,
    wounds && sign(wounds) + amount(wounds, 'wound'),
    spells && amount(spells, 'spell') + ' spent', restored && amount(restored, 'spell') + ' back',
    used && amount(used, 'potion') + ' used', found && amount(found, 'potion') + ' found',
    shield && `${sign(shield)}${shield} shield HP`, points && sign(points) + amount(points, 'Hero Point'),
  ].filter(Boolean);
  return h('small', { class: 'recovery' }, h('b', {}, 'Last stop'), ' · ', lines.join(' · ') || 'No change');
}

function seatOf(r: Rider, last: Recovery | undefined, offer?: { id: string; best: boolean; go: () => void }, flask?: { of: string; drink: () => void }) {
  const c = rider(r), can = !offer || BOONS[offer.id]!.fits(c), k = c.caster, slots = k && (k.spells.length || k.slots || k.font) ? castings(c) : null, potions = c.items['healing-potion'] ?? 0;
  return h('article', { class: 'seat' }, face(c.look), h('div', {}, h('b', {}, c.name), h('div', { class: 'hp', style: `--hp:${c.hp / c.maxHp}` }, `${c.hp} / ${c.maxHp}`),
    h('small', {}, [`${c.heroPoints} of ${MOST_HERO_POINTS} Hero Points`, slots !== null && `${slots} spell${slots === 1 ? '' : 's'} left`, potions > 0 && `${potions} potion${potions === 1 ? '' : 's'}`, c.wounded > 0 && `wounded ${c.wounded}`].filter(Boolean).join(', ')),
    last && receipt(last),
    r.single && h('small', { class: 'fare' }, 'Single fare · You stay up until your first turn.', k && ' Recover one spent spell per win.'),
    r.boons.length > 0 && h('small', { class: 'found' }, r.boons.map((b) => BOONS[b]!.name).join(', ')), offer?.best && h('small', { class: 'found' }, 'Gets the most from it'), offer && h('button', { class: offer.best ? 'primary' : '', disabled: !can, onclick: offer.go }, can ? 'Take it' : 'No use to them'), flask && h('button', { onclick: flask.drink }, `Drink ${flask.of === c.name ? 'a potion' : `${flask.of.split(' ')[0]}’s potion`}`, h('small', {}, `Heals ${CONSUMABLES['healing-potion']!.heal}`))));
}

const dated = (on: string) => new Date(`${on}T12:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
function company(a: LineActions) {
  return h('details', { class: 'companions' },
    h('summary', {}, 'Or give up the find for a travelling companion'),
    h('p', {}, 'Share three conversations on the way to Fort Totten. At Union Station, choose who keeps their gift.'),
    h('div', {}, guests.map(id => {
      const p = PASSENGERS[id], gift = BOONS[p.gift]!;
      return h('button', { 'data-passenger': id, onclick: () => a.invite(id) },
        face(p.look), h('strong', {}, p.name), h('span', {}, p.pitch), h('small', {}, gift.name, '. ', gift.text));
    })));
}

function companyStatus(p: Passenger) {
  const guest = PASSENGERS[p.id], next = ['Gallery Place', 'Union Station', 'Brookland'][p.replies.length];
  return h('aside', { class: 'seatmate', 'aria-label': 'Travelling companion' }, face(guest.look),
    h('div', {}, h('b', {}, guest.name), h('p', {}, next ? `Talk after ${next}. ${p.replies.length} of 3 conversations.` : 'One more stop. See them home at Fort Totten.')));
}

function logbook(a: LineActions) {
  return h('div', { class: 'logbook' }, h('h2', {}, 'Logbook'), h('ol', {}, a.rides.map((r, i) => {
    const home = r.cleared === STATIONS.length;
    const notes = [r.retired && 'The Motorman retired', r.other && `${r.other} answered on Platform Zero`, r.star && `${r.star} hit hardest`,
      r.finds.length > 0 && `Found ${r.finds.map(f => BOONS[f]?.name).filter(Boolean).join(', ')}`];
    return h('li', { class: home ? 'whole' : '' },
      h('b', {}, dated(r.on)),
      h('span', { class: 'dots', role: 'img', 'aria-label': `${r.cleared} of ${STATIONS.length} stops` }, STATIONS.map((_, n) => h('i', { class: n < r.cleared ? 'on' : '' }))),
      h('span', {}, home ? 'End of the line' : `Off at ${STATIONS[r.cleared]}`, r.daily && ', tonight’s train', r.express && ', by express', r.challenge !== 'normal' && `, ${CHALLENGES[r.challenge].name.toLowerCase()}`),
      h('small', {}, notes.filter(Boolean).join('. ')),
      r.passenger && h('small', { class: 'souvenir' }, h('b', {}, PASSENGERS[r.passenger.id].name), ' · ', home ? farewell(r.passenger) : `${r.passenger.replies.length} of 3 conversations`),
      r.seed !== undefined && (!r.express || a.finished) && h('button', { 'data-rebook': i, onclick: () => a.rebook(r), 'aria-label': `Repeat route ${i + 1}, ${dated(r.on)}` }, 'Repeat route'));
  })));
}

function retirementCard(run: Run) {
  const ink = run.signatures;
  if (!ink || !run.cleared) return null;
  const ready = ink.length >= REQUIRED, left = STAFF.length + 1 - run.cleared;
  const line = ready ? 'When a train is due, stand next to the Motorman and give him the card under Gear. Two actions end the fight.'
    : ink.length + left < REQUIRED ? 'Too few names. You’ll have to fight him this time.'
    : 'Win marked tickets to collect three signatures. Then you can send the Motorman home alive.';
  return h('aside', { class: 'retirement', 'aria-label': 'Retirement card' },
    h('div', {}, h('b', {}, 'Happy retirement, Motorman'), h('p', {}, line)),
    h('div', { class: 'postmarks' }, STAFF.map(({ name }, i) => {
      const signed = ink.includes(i + 1), missed = run.cleared > i + 1;
      const status = signed ? name : missed ? 'Passed ' + name : 'Waiting for ' + name;
      return h('span', { class: signed ? 'signed' : '', role: 'img', 'aria-label': status, title: status }, signed ? ['L', 'S', 'R', '♪'][i] : missed ? '–' : '');
    }), h('b', {}, ready ? 'Ready to give' : `${ink.length} of ${REQUIRED} signed`)));
}

/** The map between fights: where the party is, what shape they're in, and the ways on. */
export function line(run: Run, a: LineActions): HTMLElement {
  const train = trainOf(run), here = STATIONS[run.cleared], found = run.found && run.aboard?.way === undefined && BOONS[run.found]!, meeting = !!run.aboard && !found;
  const best = found ? run.riders.map((r, i) => ({ i, c: rider(r) })).filter(({ c }) => found.fits(c)).sort((x, y) => found.suits(y.c) - found.suits(x.c))[0]?.i : undefined;
  const party = run.riders.map(rider), flaskOf = (i: number) => { const from = found ? undefined : flaskFor(party, party[i]!); return from && { of: from.name, drink: () => a.drink(i) }; };
  const tries = a.rides.filter((r) => r.daily && r.on === run.day);
  return h('section', { class: 'screen line-screen' },
    h('header', { class: 'head' }, h('h1', {}, 'Last Train'), h('div', { class: 'row' }, jot(a.note), a.quit && h('button', { onclick: a.quit }, 'Give up'), h('button', { 'data-back': true, onclick: a.back }, 'Menu'))),
    h('ol', { class: 'map' }, STATIONS.map((s, i) => h('li', { class: i < run.cleared ? 'past' : i === run.cleared ? 'here' : '', ...(i === run.cleared ? { 'aria-current': 'step' } : {}) }, s))),
    run.challenge === 'normal' || over(run) ? null : h('p', { class: 'grade' }, `Difficulty: ${CHALLENGES[run.challenge].name}`),
    a.returning && h('p', { class: 'returning', role: 'status' }, `Return ticket · ${dated(a.returning.on)} · ${CHALLENGES[run.challenge].name}. Same route with your current party. Choices and combat rolls can change.`),
    found ? h('div', { class: 'find' }, h('h2', {}, found.name), h('p', {}, found.text, best === undefined ? ' Nobody aboard can use it.' : ' Who carries it?'),
      best === undefined && h('button', { onclick: () => a.give(null) }, 'Leave it')) : meeting ? passage(run, a) : h('p', { class: 'lede' }, over(run) ? '' : `Stop ${run.cleared + 1} of ${STATIONS.length}, ${here}. ${run.cleared ? 'Each' : 'Wounds and spent spells ride along. Each'} win gives back half the health you’re missing, and a Hero Point each if nobody goes down.`),
    meeting && !run.cleared && company(a),
    !meeting && run.passenger && companyStatus(run.passenger),
    a.choose && h('div', { class: 'trains' }, h('div', { class: 'chips' }, ([['Any train', 'any'], ['Tonight’s train', 'tonight'], ['Express', 'express']] as const).map(([name, x]) => h('button', { class: train === x ? 'on' : '', 'aria-pressed': train === x, disabled: x === 'express' && !a.finished, onclick: () => a.choose!(x) }, name))),
      h('small', {}, train === 'express' ? 'Tougher fights, and every stop has a find until the Motorman. He calls a train every turn.' : run.day === null ? `Different stops every time${a.finished ? '' : '. Reach the end once to ride the express'}` : `${dated(run.day)}. The same stops until midnight, then a new line${tries.length ? `. Your best tonight, ${Math.max(...tries.map((r) => r.cleared))} of ${STATIONS.length}` : ''}`)),
    found ? null : h('div', { class: 'shape' }, run.riders.map((r) => { const c = rider(r); return h('span', {}, face(c.look), h('span', { class: 'hp', style: `--hp:${c.hp / c.maxHp}` }, `${c.hp} / ${c.maxHp}`)); })),
    !found && !meeting && retirementCard(run),
    !found && !meeting && run.riders.length > 1 && h('button', { class: 'plan-order', onclick: a.formation },
      h('b', {}, 'Formation'), h('span', {}, marchingOrder(run))),
    found || meeting ? null : h('div', { class: 'tickets' }, departures(run).map((s, i) => ticket(s, () => a.ride(i)))),
    h('div', { class: 'seats' }, run.riders.map((r, i) => seatOf(r, run.last?.[i], found ? { id: run.found!, best: i === best, go: () => a.give(i) } : undefined, flaskOf(i)))),
    a.choose && a.rides.length > 0 && logbook(a));
}
