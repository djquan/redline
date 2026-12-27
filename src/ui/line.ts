import { PASSENGERS, type Guest, type Passenger, farewell, guests, storyOf } from '../game/passengers';
import { TITLES } from '../game/returnTrips';
import { COLLECTIBLES, GIFTS } from '../game/album';
import { affordable, flaskFor, outcomeOf, passageOf, payer, tellOutcome, termsOf } from '../game/aboard';
import { type Recovery, castings, type Ride, type Rider, type Run, STATIONS, UNION, type Stop, type Train, lineup, over, rider, departures, trainOf, platformIndex } from '../game/run';
import { lockerOptions, matchingSet, type Loan } from '../game/locker';
import { STAFF, REQUIRED } from '../game/retirement';
import { claimant, type Answer, type Claim } from '../game/claims';
import { activeSets, setOf } from '../rules/sets';
import { BOONS, type Boon } from '../rules/boons';
import type { Creature } from '../rules/creature';
import { jobNote, mailTicket, outOfTime } from '../game/jobs';
import { jobBoard, type JobActions } from './jobs';
import { carWindow } from './car-window';
import { findArt } from './findArt';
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

interface LineActions { jobs: JobActions; borrow: (loan: Loan) => void; postcards: Passenger[]; album: string[]; request: (id: string) => void; answerClaim: (answer: Answer) => void; invite: (id: Guest, prior?: Passenger) => void; rebook: (ride: Ride) => void; returning?: Ride; formation: () => void; note: () => void; /** Picks which train to board. Null once the party is on one. */ choose: ((train: Train) => void) | null; /** Whether the party has ever reached the end, which opens the express. */ finished: boolean; rides: Ride[]; back: () => void; quit: (() => void) | null; settle: (way: string) => void; carryOn: () => void; ride: (stop: number) => void; give: (rider: number | null) => void; drink: (rider: number) => void }

/** Each reward's name, what the ticket promises, and what the party is told on getting it. */
export const REWARDS = { rest: ['A quiet platform', 'Everyone back to full health, spells included.', 'It’s quiet enough to sleep. Everyone is back to full health, spells included.'], supplies: ['A vending machine', 'A healing potion and a Hero Point each.', 'The vending machine still works. A healing potion and a Hero Point each.'], end: ['Stand clear', 'Move off the lit tracks before his next turn. Defeat the Motorman to win.', ''] } as const;

const rewardOf = ({ reward, cardReady }: Stop) => cardReady ? ['Stand clear', 'Leave the lit tracks before his next turn. Defeat him or hand him the card while a train is due.'] : (reward.kind === 'boon' ? [BOONS[reward.id]!.name, BOONS[reward.id]!.text] : REWARDS[reward.kind]);

function recommendation(item: Boon, party: Creature[]) {
  const eligible = party.filter(c => item.fits(c)).sort((a, b) => item.suits(b) - item.suits(a));
  const [first, second] = eligible;
  const short = (c: Creature) => {
    const name = c.name.split(' ')[0]!;
    return party.some(p => p !== c && p.name.split(' ')[0] === name) ? c.name : name;
  };
  const preferred = first && (!second || item.suits(first) > item.suits(second)) ? first : undefined;
  const label = !first ? 'Nobody aboard can use it.' : !second ? 'Only ' + short(first)
    : eligible.length < party.length ? 'Can use · ' + eligible.map(short).join(', ')
    : preferred ? 'Anyone · Best fit for ' + short(preferred) : 'Anyone can use it';
  return { label, preferred, first };
}

function preview(id: string, party?: Creature[], riders?: Rider[]) {
  const boon = BOONS[id]!;
  const pairs = riders?.filter((r, i) => party?.[i] && boon.fits(party[i]!) && matchingSet(id, r)) ?? [];
  return h('span', { class: 'find-preview' }, findArt(id), h('span', {},
    h('b', {}, boon.name), h('span', {}, boon.text), h('small', { class: 'set-name' }, setOf(id)?.name),
    pairs.length ? h('small', { class: 'set-effect' }, 'Completes a set for ', pairs.map(r => r.build.name).join(', '))
      : party && h('small', { class: 'wearers' }, recommendation(boon, party).label)));
}

function ticket(s: Stop, party: Creature[], riders: Rider[], ride: () => void, mail: boolean) {
  if (s.doubles) return h('button', { class: 'mirror-ticket', onclick: ride },
    h('img', { src: 'scenes/glass.webp', alt: '' }),
    h('span', {}, h('b', {}, 'Platform Zero'), h('small', {}, 'Detour · No signature'),
      'Face your doubles. Defeat them or speak your name beside your own.',
      h('strong', {}, 'Half a Ticket · Trade places with a foe')));
  const tally = new Map<string, { n: number; look: Look; name: string }>(), [prize, about] = rewardOf(s);
  for (const f of lineup(s).foes) {
    const name = (f.name ?? MONSTERS[f.id]!.name) + (f.round && f.round > 1 ? ' · Round ' + f.round : '');
    const seen = tally.get(name);
    if (seen) seen.n++;
    else tally.set(name, { n: 1, name, look: f.look ?? spawnMonster(f.id, 0).look });
  }
  return h('button', { class: 'ticket', onclick: ride }, h('img', { src: `scenes/${s.scene}.webp`, alt: '' }), s.signer && h('span', { class: 'signer' }, 'Signature · ', s.signer.name), mail && h('span', { class: 'mail-route' }, 'Mail route'), h('b', {}, s.reward.kind === 'end' ? STATIONS.at(-1)! : SCENES[s.scene]!.name), h('span', { class: 'terms', 'data-threat': s.threat }, h('strong', {}, titleCase(s.threat)), ` ${GOALS[s.goal].name}`), s.twist && h('span', { class: 'twist' }, h('b', {}, TWISTS[s.twist].name), TWISTS[s.twist].about),
    h('span', { class: 'crowd' }, [...tally.values()].map(({ n, name, look }) => h('span', {}, face(look), h('small', {}, n > 1 ? `${n} × ${name}` : name)))), h('span', { class: 'prize' }, s.reward.kind === 'boon' ? preview(s.reward.id, party, riders) : [h('b', {}, prize), about]));
}

/** Sits where the choices were, so it lets the second half of a double tap go by. */
function carryOn(go: () => void) {
  const b = h('button', { class: 'primary', disabled: true, onclick: go }, 'Carry on');
  setTimeout(() => { b.disabled = false; }, 450);
  return b;
}

/** Somebody or something between stations, and then what came of it. */
function passage(run: Run, a: LineActions) {
  const p = passageOf(run), party = run.riders.map(rider), { way, by, die, passed } = run.aboard!;
  const check = p.ways.find(w => w.id === way)?.check, gains = way && tellOutcome(run);
  const body = way ? [
    check && h('p', { class: 'roll' }, rolled(party.find(c => c.id === by)!, check, die!, passed!)),
    h('p', { class: 'told' }, outcomeOf(run).text),
    gains && h('p', { class: 'gains' }, gains),
    carryOn(a.carryOn),
  ] : [
    h('p', {}, p.lines),
    h('div', { class: 'choices' }, p.ways.toSorted((a, b) => Number(!!b.tool) - Number(!!a.tool)).map(w => {
      const pick = () => a.settle(w.id);
      if (p.id === 'box' && typeof w.won.find === 'string') {
        return h('button', { 'data-choice': w.id, class: 'claim', onclick: pick }, preview(w.won.find, party),
          w.tagged && h('small', { class: 'name-tag' }, claimant(w.id)!.name, ' · Trade at Union Station'));
      }
      const b = choice({ ...w, why: w.tool ? w.why : termsOf(w, party) }, party, pick);
      if (w.tool) {
        b.classList.add('improvise');
        const icon = findArt(w.tool.item);
        if (icon) b.prepend(icon);
        b.append(h('small', {}, termsOf(w, party), ' · Keep the item'));
      }
      b.disabled = !affordable(w, party);
      return b;
    })),
  ];
  return h('div', { class: 'passage', 'data-passage': p.id },
    carWindow(p, run.aboard!, party),
    h('div', { class: 'words' }, h('h2', {}, p.title),
      run.passenger?.previous && h('small', { class: 'episode' }, TITLES[run.passenger.id]),
      ...body, !way && run.passenger && conversations(run.passenger)));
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
  const bonus = offer && matchingSet(offer.id, r);
  return h('article', { class: 'seat' }, face(c.look), h('div', {}, h('b', {}, c.name), h('div', { class: 'hp', style: `--hp:${c.hp / c.maxHp}` }, `${c.hp} / ${c.maxHp}`),
    h('small', {}, [`${c.heroPoints} of ${MOST_HERO_POINTS} Hero Points`, slots !== null && `${slots} spell${slots === 1 ? '' : 's'} left`, potions > 0 && `${potions} potion${potions === 1 ? '' : 's'}`, c.wounded > 0 && `wounded ${c.wounded}`].filter(Boolean).join(', ')),
    last && receipt(last),
    r.single && h('small', { class: 'fare' }, 'Single fare · You stay up until your first turn.', k && ' Recover one spent spell per win.'),
    r.boons.length > 0 && h('details', { class: 'carried' }, h('summary', { class: 'found' }, r.boons.map(b => BOONS[b]!.name).join(', ')),
      r.boons.map(b => preview(b))),
    activeSets(r.boons).map(s => h('small', { class: 'set-effect' }, h('b', {}, s.name, ' active'), ' · ', s.text)),
    can && bonus && h('small', { class: 'set-effect' }, h('b', {}, 'Complete ', bonus.name), ' · ', bonus.text),
    offer?.best && !bonus && h('small', { class: 'found' }, 'Best fit'), offer && h('button', { class: offer.best ? 'primary' : '', disabled: !can, onclick: offer.go }, can ? 'Take it' : 'No use to them'), flask && h('button', { onclick: flask.drink }, `Drink ${flask.of === c.name ? 'a potion' : `${flask.of.split(' ')[0]}’s potion`}`, h('small', {}, `Heals ${CONSUMABLES['healing-potion']!.heal}`))));
}

const dated = (on: string) => new Date(`${on}T12:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
function company(a: LineActions, daily: boolean) {
  const home = a.postcards.filter(card => !card.previous);
  return h('details', { class: 'companions' },
    h('summary', {}, 'Or give up the find for a travelling companion'),
    h('p', {}, 'Share three conversations. Get a companion to Fort Totten to unlock a second story.'),
    home.length > 0 && h('section', { class: 'postcards' },
      h('h3', {}, 'Postcards from Fort Totten'),
      daily && h('p', {}, 'Choose Any train or Express to play a second story.'),
      home.map(card => {
        const done = a.postcards.find(c => c.id === card.id && c.previous);
        const guest = PASSENGERS[card.id];
        return h('article', { 'data-card': card.id },
          h('strong', {}, guest.name), h('p', {}, farewell(card)),
          done && h('p', { class: 'after' }, farewell(done)),
          !daily && h('button', { 'data-sequel': card.id, onclick: () => a.invite(card.id, card) },
            h('b', {}, done ? 'Replay' : 'Next story', ' · ', TITLES[card.id]),
            h('small', {}, 'At Union Station, choose ', BOONS[guest.gift]!.name, ' or a potion for each rider.')));
      })),
    home.length > 0 && h('h3', {}, 'First meetings'),
    h('div', {}, guests.map(id => {
      const p = PASSENGERS[id], gift = BOONS[p.gift]!;
      return h('button', { 'data-passenger': id, onclick: () => a.invite(id) },
        face(p.look), h('strong', {}, p.name), h('span', {}, p.pitch), h('small', { class: 'gift' }, findArt(p.gift), h('span', {}, gift.name, '. ', gift.text)));
    })));
}

function conversations(p: Passenger) {
  if (!p.replies.length) return null;
  const story = storyOf(p);
  return h('details', { class: 'conversation-book' },
    h('summary', {}, 'Earlier conversations'),
    p.replies.map((choice, i) => h('section', {},
      h('b', {}, STATIONS[i * 2]), h('p', {}, story.questions[i]![choice]),
      h('p', {}, story.answers[i]![choice]))));
}

function companyStatus(p: Passenger) {
  const guest = PASSENGERS[p.id], next = ['Gallery Place', 'Union Station', 'Brookland'][p.replies.length];
  return h('aside', { class: 'seatmate', 'aria-label': 'Travelling companion' }, face(guest.look),
    h('div', {}, h('b', {}, guest.name, p.previous && ' · ' + TITLES[p.id]),
      h('p', {}, next ? `Talk after ${next}. ${p.replies.length} of 3 conversations.` : 'One more stop. See them home at Fort Totten.'),
      conversations(p)));
}

function claimRecord(claim: Claim, home: boolean) {
  const owner = claimant(claim.item)!;
  return h('small', { class: 'souvenir' }, h('b', {}, owner.name), ' · ',
    claim.answer === 'return' ? 'Returned ' : 'Kept ', BOONS[claim.item]!.name,
    home && claim.answer && ' · ' + owner.after[claim.answer]);
}

function exchange(run: Run, claim: Claim, respond: (answer: Answer) => void) {
  const owner = claimant(claim.item)!, original = BOONS[claim.item]!;
  const reward = BOONS[owner.gift]!, returned = claim.answer === 'return';
  const seat = run.riders.find(r => r.boons.includes(returned ? owner.gift : claim.item))!;
  const name = seat.build.name;
  if (run.cleared < UNION) return h('aside', { class: 'claim-note' },
    h('strong', {}, owner.name, ' · Union Station'), h('span', {}, '“', owner.tag, '”'));
  if (run.cleared !== UNION) return null;
  const before = rider(seat);
  const swapped = seat.boons.map(id => id === claim.item ? owner.gift : id);
  const after = rider({ ...seat, boons: swapped });
  const held = activeSets(seat.boons), next = activeSets(swapped);
  const option = (answer: Answer, id: string) => {
    const item = BOONS[id]!;
    return h('button', { 'data-claim': answer, onclick: () => respond(answer) },
      findArt(id), h('span', {}, h('b', {}, answer === 'keep' ? 'Keep ' : 'Trade for ', item.name), item.text,
        h('small', { class: 'set-name' }, setOf(id)?.name),
        answer === 'return' && next.filter(s => !held.includes(s)).map(s => h('small', { class: 'set-effect' }, 'Gain ', s.name, ' · ', s.text)),
        answer === 'return' && held.filter(s => !next.includes(s)).map(s => h('small', { class: 'set-lost' }, 'Lose ', s.name, ' · ', s.text)),
        answer === 'return' && before.maxHp !== after.maxHp && h('small', {},
          `${name} · ${before.hp}/${before.maxHp} → ${after.hp}/${after.maxHp} HP`)));
  };
  return h('aside', { class: 'exchange', 'aria-label': 'Lost property at Union Station' },
    face(owner.look), h('div', {}, h('h2', {}, owner.name),
      claim.answer ? [
        h('p', {}, owner.reply[claim.answer]),
        h('strong', { role: 'status' }, name, returned ? ' received ' + reward.name : ' kept ' + original.name, '.'),
      ] : [
        h('p', {}, owner.offer),
        h('small', {}, name, ' carries ', original.name, '. Board without trading to keep it.'),
        h('div', { class: 'exchange-offer' }, option('keep', claim.item), option('return', owner.gift)),
      ]));
}

/** A punch for each find that made it back from a previous ride, including personal gifts. */
function album(a: LineActions, party: Creature[], regular: boolean) {
  const from = payer(party);
  const available = regular && !a.returning;
  const hint = !available ? 'Choose Any train for a fresh ride to request gear. Daily, Express and repeat routes keep their own opening.'
    : from ? `Request one regular find instead of the box or a companion. The clerk takes one of ${from.name}’s healing potions.`
    : 'Bring a healing potion to request something from the clerk.';
  const missing = Object.keys(GIFTS).filter(id => !a.album.includes(id));
  return h('details', { class: 'album' },
    h('summary', {}, 'Lost Property album', h('span', {}, `${a.album.length} / ${COLLECTIBLES.length}`)),
    h('p', {}, hint),
    h('div', { class: 'drawers' }, a.album.slice().reverse().map(id => {
      const gift = GIFTS[id], owner = claimant(id);
      return h('article', { 'data-keepsake': id }, preview(id, gift ? undefined : party),
        gift ? h('small', {}, gift) : owner && h('small', { class: 'name-tag' }, owner.name, ' · Union Station'),
        !gift && available && from && h('button', { 'data-request': id, 'aria-label': 'Request ' + BOONS[id]!.name + ' for one potion',
          disabled: !party.some(c => BOONS[id]!.fits(c)), onclick: () => a.request(id) }, 'Request · 1 potion'));
    })),
    h('p', {}, 'Clear at least one stop. When the ride ends, your finds stay in the album, even if you lost.'),
    missing.length > 0 && h('section', { class: 'unclaimed' }, h('h3', {}, 'Gifts still to find'),
      missing.map(id => h('p', {}, GIFTS[id]))));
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
      r.job && h('small', { class: 'souvenir' }, jobNote(r.job, home)),
      r.claim && claimRecord(r.claim, home),
      r.passenger && h('small', { class: 'souvenir' }, h('b', {}, PASSENGERS[r.passenger.id].name, r.passenger.previous && ' · ' + TITLES[r.passenger.id]), ' · ', home ? farewell(r.passenger) : `${r.passenger.replies.length} of 3 conversations`),
      r.seed !== undefined && (!r.express || a.finished) && h('button', { 'data-rebook': i, onclick: () => a.rebook(r), 'aria-label': `Repeat route ${i + 1}, ${dated(r.on)}` }, 'Repeat route'));
  })));
}

function locker(run: Run, borrow: (loan: Loan) => void) {
  if (run.locker) {
    const { item, to } = run.locker, r = run.riders[to]!;
    return h('div', { class: 'crew-receipt', role: 'status' }, findArt(item),
      h('span', {}, h('b', {}, 'Crew locker'), ' · ', r.build.name, ' took ', BOONS[item]!.name, '.'));
  }
  const offers = lockerOptions(run);
  if (!offers.length) return null;
  return h('details', { class: 'crew-locker' },
    h('summary', {}, 'Crew locker · Choose one free find'),
    h('p', {}, 'Two signatures, one brass key. Someone’s tied it to the card with a note. “Take what you need. Bring him home.”'),
    h('div', {}, offers.map(offer => {
      const r = run.riders[offer.to]!, bonus = matchingSet(offer.item, r);
      return h('button', { 'data-loan': offer.item, onclick: () => borrow(offer) },
        preview(offer.item), bonus && h('small', { class: 'set-effect' }, 'Completes ', bonus.name, ' · ', bonus.text),
        h('strong', {}, 'Give to ', r.build.name));
    })));
}

function retirementCard(run: Run) {
  const ink = run.signatures;
  if (!ink || !run.cleared) return null;
  const ready = ink.length >= REQUIRED, left = STAFF.length + 1 - run.cleared;
  const line = ready ? 'When a train is due, stand next to the Motorman and give him the card under Gear. Two actions end the fight.'
    : ink.length + left < REQUIRED ? 'You’ll have to fight him this time. The card needs three names.'
    : 'Win marked tickets. Two signatures open the crew locker at Fort Totten. Three can send the Motorman home alive.';
  return h('aside', { class: 'retirement', 'aria-label': 'Retirement card' },
    h('div', {}, h('b', {}, 'Happy retirement, Motorman'), h('p', {}, line)),
    h('div', { class: 'postmarks' }, STAFF.map(({ name }, i) => {
      const signed = ink.includes(i + 1), missed = run.cleared > i + 1;
      const status = signed ? name : missed ? 'Passed ' + name : 'Waiting for ' + name;
      return h('span', { class: signed ? 'signed' : '', role: 'img', 'aria-label': status, title: status }, signed ? ['L', 'S', 'R', '♪'][i] : missed ? '–' : '');
    }), h('b', {}, ready ? 'Ready to give' : `${ink.length} of ${REQUIRED} signed`)));
}

/** The platform can be several screens long when a passenger, jobs and the locker are all present. */
function shortcuts(screen: HTMLElement) {
  const bar = h('nav', { class: 'platform-links', 'aria-label': 'On this platform' });
  const link = (target: HTMLElement, name: string, count?: number) => {
    target.tabIndex = -1;
    const button = h('button', { onclick: () => {
      target.focus({ preventScroll: true });
      if (target === heading) screen.scrollTop = 0;
      else target.scrollIntoView({ block: 'start' });
    } }, name, count && h('span', {}, count));
    bar.append(button);
  };
  const heading = screen.querySelector('h1')!;
  link(heading, 'Platform');
  const tickets = screen.querySelector<HTMLElement>('.tickets');
  if (tickets) link(tickets, 'Tickets', tickets.childElementCount);
  link(screen.querySelector<HTMLElement>('.seats')!, 'Riders');
  const book = screen.querySelector<HTMLElement>('.logbook');
  if (book) link(book, 'Logbook');
  screen.querySelector('header')!.after(bar);
}

/** The map between fights: where the party is, what shape they're in, and the ways on. */
export function line(run: Run, a: LineActions): HTMLElement {
  const platform = platformIndex(run);
  const train = trainOf(run), here = STATIONS[platform], found = run.found && run.aboard?.way === undefined && BOONS[run.found]!, meeting = !!run.aboard && !found;
  const party = run.riders.map(rider);
  const fit = found ? recommendation(found, party) : undefined;
  const set = found && setOf(run.found!);
  const pairs = found && run.riders.some((r, i) => found.fits(party[i]!) && matchingSet(run.found!, r));
  const flaskOf = (i: number) => { const from = found ? undefined : flaskFor(party, party[i]!); return from && { of: from.name, drink: () => a.drink(i) }; };
  const tries = a.rides.filter((r) => r.daily && r.on === run.day);
  const screen = h('section', { class: 'screen line-screen' },
    h('header', { class: 'head' }, h('h1', {}, 'Last Train'), h('div', { class: 'row' }, jot(a.note), a.quit && h('button', { onclick: a.quit }, 'Give up'), h('button', { 'data-back': true, onclick: a.back }, 'Menu'))),
    h('ol', { class: 'map' }, STATIONS.map((s, i) => h('li', { class: i < platform ? 'past' : i === platform ? 'here' : '', ...(i === platform ? { 'aria-current': 'step' } : {}) }, s))),
    run.challenge === 'normal' || over(run) ? null : h('p', { class: 'grade' }, `Difficulty: ${CHALLENGES[run.challenge].name}`),
    a.returning && h('p', { class: 'returning', role: 'status' }, `Return ticket · ${dated(a.returning.on)} · ${CHALLENGES[run.challenge].name}. Same route with your current party. Choices and combat rolls can change.`),
    found ? h('div', { class: 'find' }, findArt(run.found!), h('div', {}, h('h2', {}, found.name), h('p', {}, found.text),
      set && h('p', { class: 'set-name' }, set.name, ' · Two pieces on one rider · ', set.text),
      h('strong', {}, fit?.first ? 'Who carries it?' : 'Nobody aboard can use it.')),
      !fit?.first && h('button', { onclick: () => a.give(null) }, 'Leave it')) : meeting ? passage(run, a) : h('p', { class: 'lede' }, over(run) ? '' : `Stop ${run.cleared + 1} of ${STATIONS.length}, ${here}. ${run.cleared ? 'Each' : 'Wounds and spent spells ride along. Each'} win gives back half the health you’re missing, and a Hero Point each if nobody goes down.`),
    meeting && !run.cleared && company(a, run.day !== null),
    a.choose && a.album.length > 0 && album(a, party, train === 'any'),
    !meeting && run.passenger && companyStatus(run.passenger),
    !found && !meeting && run.claim && exchange(run, run.claim, a.answerClaim),
    a.choose && h('div', { class: 'trains' }, h('div', { class: 'chips' }, ([['Any train', 'any'], ['Tonight’s train', 'tonight'], ['Express', 'express']] as const).map(([name, x]) => h('button', { class: train === x ? 'on' : '', 'aria-pressed': train === x, disabled: x === 'express' && !a.finished, onclick: () => a.choose!(x) }, name))),
      h('small', {}, train === 'express' ? 'Tougher fights, and every stop has a find until the Motorman. He calls a train every turn.' : run.day === null ? `Different stops every time${a.finished ? '' : '. Reach the end once to ride the express'}` : `${dated(run.day)}. The same stops until midnight, then a new line${tries.length ? `. Your best tonight, ${Math.max(...tries.map((r) => r.cleared))} of ${STATIONS.length}` : ''}`)),
    found || (meeting && run.cleared > 0) ? null : h('div', { class: 'shape' }, run.riders.map((r) => { const c = rider(r); return h('span', {}, face(c.look), h('span', { class: 'hp', style: `--hp:${c.hp / c.maxHp}` }, `${c.hp} / ${c.maxHp}`)); })),
    !found && !meeting && jobBoard(run, a.jobs, a.album),
    !found && !meeting && retirementCard(run),
    !found && !meeting && locker(run, a.borrow),
    !found && !meeting && run.riders.length > 1 && h('button', { class: 'plan-order', onclick: a.formation },
      h('b', {}, 'Formation'), h('span', {}, marchingOrder(run))),
    found || meeting ? null : h('div', { class: 'tickets' }, departures(run).map((s, i) => ticket(s, party, run.riders, () => a.ride(i),
      run.job?.id === 'mail' && run.job.stops.length < 2 && !outOfTime(run.job, run.cleared) && i === mailTicket(run)))),
    h('div', { class: 'seats' }, run.riders.map((r, i) => seatOf(r, run.last?.[i], found ? { id: run.found!, best: pairs ? !!matchingSet(run.found!, r) && found.fits(party[i]!) : party[i] === fit?.preferred, go: () => a.give(i) } : undefined, flaskOf(i)))),
    a.choose && a.rides.length > 0 && logbook(a));
  if (!found && (!meeting || a.choose)) shortcuts(screen);
  return screen;
}
