import type { Action } from './actions';
import { rollDice } from './core';
import { type Pt, distance, key, unkey } from './grid';
import type { Boon } from './boons';
import { type Creature, alive, canAct, has } from './creature';
import type { Encounter, Flow } from './encounter';

interface Masterwork extends Boon {
  from: number | 'river';
  storyOnly: true;
}

function piece(from: Masterwork['from'], id: string, name: string, text: string, suits: Boon['suits'], supply?: (c: Creature) => void): Masterwork {
  return { from, name, text, storyOnly: true, suits, fits: c => !has(c, id),
    grant(c) { c.feats.add(id); supply?.(c); } };
}

export const BLOOM = 8;
export const WATERING = `Pocket Greenhouse · Also heals the drinker and friends in sight within 10 feet of them for ${BLOOM} HP.`;

/** Campaign treasures have a level of arrival. They never change the deals in a seeded Ride. */
export const MASTERWORKS: Record<string, Masterwork> = {
  planetarium: piece(10, 'planetarium', 'Pocket Planetarium',
    'Star Show under Gear. Two actions, once a fight. Foes in sight within 30 feet are dazzled and off-guard until your next turn.', c => c.initiative),
  fastclock: piece(10, 'fastclock', 'Fast Clock',
    'Borrow an action from your second turn each fight. Gain one extra action on your first turn and lose one on your second.', c => c.initiative),
  bellows: piece(9, 'bellows', 'Bellows of the North Wind',
    'North Wind under Gear. One action, once a fight. Push every foe in sight within 10 feet up to 15 feet away, farthest first. Watch for ledges.', c => -c.ac),
  'rescue-lamp': piece(9, 'rescue-lamp', 'Rescue Lamp',
    'End a Stride at least 15 feet from its start. Heal 15 HP for the friend in sight within 10 feet missing the most HP, yourself included. Fallen friends come first. Once a fight.', c => c.speed),
  pencil: piece(8, 'pencil', 'Proofreader’s Red Pencil',
    'Once a fight, turn a Strike that misses by 1 or 2 into a hit. Won’t fix a critical miss.', c => Math.max(...c.attacks.map(a => a.bonus))),
  boxcamera: piece(8, 'boxcamera', 'Box Camera',
    'Take a Picture under Gear. One action, once a fight. At the end of the subject’s turn, they return to the photographed square if it’s clear. Works on you, friends and foes within 45 feet.', c => c.initiative),
  theatre: piece(7, 'theatre', 'Paper Theatre',
    'Cast a Shadow under Gear. One action, once a fight. Cover yourself or a friend in sight within 30 feet. The shadow takes the damage of the next enemy Strike to hit before your next turn.', c => c.initiative),
  alleycat: piece(7, 'alleycat', 'Alley Cat Brooch',
    'Once a fight, when you take damage and have half your HP or less left, hide from all foes if conscious. Step to stay hidden. Striding or attacking reveals you.', c => -c.ac),
  bandstand: piece(6, 'bandstand', 'Wind-up Bandstand',
    'Start the Parade under Gear. One action, once a fight. You and friends within 15 feet stop fleeing, lose frightened and gain +15 feet of Speed until your next turn.', c => c.initiative),
  snail: piece(6, 'snail', 'Tin Snail',
    'Once a fight, stun the first foe to hurt you with a melee Strike. It can’t react and loses one action on its next turn.', c => -c.ac),
  pilot: piece('river', 'pilot', 'River Pilot’s Pin',
    'Resist 8 fire and 8 electricity damage. Wade through water at full speed.', c => -c.saves.ref, c => {
      c.feats.add('river-stride');
      for (const t of ['fire', 'electricity'] as const) c.resist[t] = Math.max(8, c.resist[t] ?? 0);
    }),
  kingfisher: piece('river', 'kingfisher', 'Clockwork Kingfisher',
    'Send the Bird under Gear. One action, once a fight. A foe in sight within 60 feet is off-guard and can’t react until your next turn.', c => c.initiative),
  stormjar: piece('river', 'stormjar', 'Storm Jar',
    'Uncork under Gear. Two actions, once a fight. Deal 3d6 + your level in electricity damage to a foe within 30 feet. Half as much jumps to the nearest other foe within 15 feet of it.', c => c.level),
  glasshouse: piece(5, 'glasshouse', 'Pocket Greenhouse',
    `One extra Minor Healing Potion. Your first healing drink each fight heals ${BLOOM} more HP and restores ${BLOOM} HP to friends the drinker sees within 10 feet.`,
    c => c.speed, c => { c.items['healing-potion'] = (c.items['healing-potion'] ?? 0) + 1; }),
  mitt: piece(5, 'mitt', 'Fielder’s Mitt',
    'Once a fight, catch the first enemy ranged Strike that hits you while conscious. Ignore its damage and effects, even on a critical hit.', c => -c.ac),
};

export function* fastClock(e: Encounter, c: Creature): Flow {
  if (!c.used.has('fastclock')) {
    c.used.add('fastclock');
    c.turn.actions++;
    e.apply(c, { id: 'on-loan', name: 'Loan', source: c.id, about: 'Fast Clock takes one action back next turn.' });
    yield e.log(c.name + ' winds the Fast Clock. One extra action now, one fewer next turn.', 'good');
    yield e.float(c, '+1 action', 'good');
  } else if (c.effects.some(f => f.id === 'on-loan')) {
    e.drop(c, 'on-loan');
    if (!c.turn.actions) return;
    c.turn.actions--;
    yield e.log('The Fast Clock takes one action back from ' + c.name + '.', 'turn');
    yield e.float(c, '−1 action', 'info');
  }
}

export const stargazers = (e: Encounter, c: Creature) =>
  e.enemies(c).filter(x => alive(x) && e.gap(c, x) <= 30 && e.sees(c, x));

export function starShow(e: Encounter, c: Creature): Action {
  return {
    id: 'star-show', name: 'Star Show', group: 'item', cost: 2, desc: MASTERWORKS.planetarium!.text,
    blocked: c.used.has('planetarium') ? 'Used this fight' : !stargazers(e, c).length ? 'No foes in sight within 30 feet' : null,
    aim: { kind: 'emanation', radius: 30 },
    *run() {
      const foes = stargazers(e, c);
      c.used.add('planetarium');
      yield { event: { t: 'star-show', id: c.id, targets: foes.map(x => x.id) } };
      yield e.log(c.name + ' lifts the lid. Seven stars hang in the air.', 'good');
      for (const x of foes) {
        const applied = (['dazzled', 'off-guard'] as const).filter(id =>
          e.apply(x, { id: 'star-' + id, name: id, condition: { id, value: 1 }, source: c.id,
            expires: { when: 'start', who: c.id, turns: 1 } }));
        yield e.float(x, applied.join(' · ') || 'Immune', applied.length ? 'bad' : 'info');
      }
    },
  };
}

export const LAMP_HEAL = 15;

export function lampPatient(e: Encounter, c: Creature, from: Pt, to: Pt) {
  if (!has(c, 'rescue-lamp') || c.used.has('rescue-lamp') || !canAct(c) || distance(from, to) < 15) return;
  return [c, ...e.allies(c)]
    .filter(x => x.hp < x.maxHp && (x === c || (e.gap(c, x, to) <= 10 && e.sees(c, x, to))))
    .sort((a, b) => Number(alive(a)) - Number(alive(b)) || (b.maxHp - b.hp) - (a.maxHp - a.hp))[0];
}

export function gustTargets(e: Encounter, c: Creature) {
  return e.enemies(c).filter(x => alive(x) && e.gap(c, x) <= 10 && e.sees(c, x))
    .sort((a, b) => e.gap(c, b) - e.gap(c, a));
}

// Project in push order. Assume everyone survives, including anyone hauled back to the edge.
export function gustForecast(e: Encounter, c: Creature, foes = gustTargets(e, c)) {
  const moved = new Map<Creature, Pt>();
  return foes.map(foe => {
    const result = e.shoved(c, foe, 15, 'away', moved);
    moved.set(foe, result.path.at(-1)!);
    return { foe, ...result };
  });
}

export function northWind(e: Encounter, c: Creature): Action {
  return {
    id: 'north-wind', name: 'North Wind', cost: 1, group: 'item', desc: MASTERWORKS.bellows!.text,
    blocked: c.used.has('bellows') ? 'Used this fight' : !gustTargets(e, c).length ? 'No foes in sight within 10 feet' : null,
    aim: { kind: 'emanation', radius: 10 },
    *run() {
      const foes = gustTargets(e, c);
      c.used.add('bellows');
      yield { event: { t: 'gust', id: c.id, targets: foes.map(x => x.id) } };
      yield e.log(c.name + ' opens the bellows. The north wind blows.', 'good');
      for (const foe of foes) if (alive(foe) && !e.winner) yield* e.push(c, foe, 15);
    },
  };
}

export const pencilReady = (c: Creature) => has(c, 'pencil') && !c.used.has('pencil');
export const narrowMiss = (degree: number, total: number, dc: number) => degree === 1 && total < dc && total >= dc - 2;

export function takePicture(e: Encounter, c: Creature): Action {
  return {
    id: 'take-picture', name: 'Take a Picture', group: 'item', cost: 1, desc: MASTERWORKS.boxcamera!.text,
    blocked: c.used.has('boxcamera') ? 'Used this fight' : null,
    aim: { kind: 'creature', count: 1, why: x =>
      !alive(x) ? 'Already down' : x.effects.some(f => f.id === 'snapshot') ? 'Already photographed' :
      e.gap(c, x) > 45 ? 'Out of range' : !e.sees(c, x) ? 'No line of sight' : null },
    effect: x => 'Return to this square if clear at the end of ' + (x === c ? 'your turn' : x.name + '’s turn'),
    *run({ creatures }) {
      const x = e.get(creatures![0]!);
      c.used.add('boxcamera');
      e.apply(x, { id: 'snapshot', name: 'Photo', source: c.id, good: c.side === x.side, note: key(x.pos),
        about: 'Returns to the camera mark at the end of their turn if it’s clear.' });
      yield { event: { t: 'snapshot', id: x.id } };
      yield e.float(x, 'Photographed', 'info');
      yield e.log(x.name + ' returns to the camera mark at turn’s end if it’s clear.', 'info');
    },
  };
}

export function* developPicture(e: Encounter, c: Creature): Flow {
  const spot = c.effects.find(f => f.id === 'snapshot')?.note;
  if (!spot) return;
  e.drop(c, 'snapshot');
  if (!alive(c) || key(c.pos) === spot) return;
  const to = unkey(spot);
  if (e.cells(c, to).some(p => !e.grid.open(p) || e.grid.at(p)?.hazard || e.occupant(p, c))) {
    yield e.log('The picture fades. There’s no room for ' + c.name + ' to go back.', 'info');
    return;
  }
  yield e.log(c.name + ' snaps back into the picture.', 'info');
  yield* e.fold(c, to);
}

export function castShadow(e: Encounter, c: Creature): Action {
  return {
    id: 'cast-shadow', name: 'Cast a Shadow', group: 'item', cost: 1, desc: MASTERWORKS.theatre!.text,
    blocked: c.used.has('theatre') ? 'Used this fight' : null,
    aim: { kind: 'creature', count: 1, why: x =>
      x.side !== c.side ? 'Choose a friend' : !alive(x) ? 'Already down' :
      x.effects.some(f => f.id === 'paper-shadow') ? 'Already covered' :
      e.gap(c, x) > 30 ? 'Out of range' : !e.sees(c, x) ? 'No line of sight' : null },
    effect: () => 'Absorb the next enemy Strike to hit before your next turn',
    *run({ creatures }) {
      const x = e.get(creatures![0]!);
      c.used.add('theatre');
      e.apply(x, { id: 'paper-shadow', name: 'Paper shadow', source: c.id, good: true,
        about: 'Takes the damage of one enemy Strike.', expires: { when: 'start', who: c.id, turns: 1 } });
      yield { event: { t: 'shadow', id: x.id, torn: false } };
      yield e.log(c.name + ' sets up the Paper Theatre. ' + x.name + ' has a second shadow.', 'good');
      yield e.float(x, 'Paper shadow', 'good');
    },
  };
}

export function* hideCat(e: Encounter, x: Creature): Flow {
  if (x.used.has('alleycat') || x.hp * 2 > x.maxHp || !canAct(x)) return;
  const foes = e.enemies(x);
  if (!foes.length) return;
  e.drop(x, 'hidden');
  if (!e.apply(x, { id: 'hidden', name: 'Hidden', source: x.id, note: foes.map(f => f.id).join(' '),
    condition: { id: 'hidden', value: 1 }, good: true })) return;
  x.used.add('alleycat');
  yield e.log('The Alley Cat arches its back. ' + x.name + ' slips out of sight.', 'good');
  yield e.float(x, 'Hidden', 'good');
}

export function* tinSnail(e: Encounter, wearer: Creature, foe: Creature): Flow {
  if (foe.side === wearer.side || !alive(foe) || wearer.used.has('snail')) return;
  wearer.used.add('snail');
  if (e.immuneTo(foe, 'stunned')) {
    yield e.log(foe.name + ' shakes off the Tin Snail. Immune to stun.', 'info');
    return;
  }
  yield e.log(wearer.name + '’s Tin Snail catches ' + foe.name + ' by the heel.', 'good');
  yield* e.afflict(foe, 'stunned', 1, wearer);
}

const MARCH = 15;
export function marchers(e: Encounter, c: Creature) {
  return [c, ...e.allies(c)].filter(x => alive(x) && e.gap(c, x) <= MARCH);
}

export function startParade(e: Encounter, c: Creature): Action {
  return {
    id: 'start-parade', name: 'Start the Parade', group: 'item', cost: 1,
    desc: 'Clear frightened and fleeing. +15 feet of Speed until your next turn. Once a fight.',
    blocked: c.used.has('bandstand') ? 'Used this fight' : null,
    aim: { kind: 'emanation', radius: MARCH },
    *run() {
      const friends = marchers(e, c);
      c.used.add('bandstand');
      yield { event: { t: 'parade', id: c.id, targets: friends.map(x => x.id) } };
      yield e.log(c.name + ' winds the bandstand. The drummer counts you in.', 'good');
      for (const x of friends) {
        x.effects = x.effects.filter(f => f.condition?.id !== 'frightened' && f.condition?.id !== 'fleeing');
        e.apply(x, { id: 'parade', name: 'On parade', good: true, source: c.id, expires: { when: 'start', who: c.id, turns: 1 },
          mods: [{ stat: 'speed', type: 'status', value: 15, label: 'on parade' }] });
        yield e.float(x, '+15 Speed', 'good');
      }
    },
  };
}

export function catchMissile(c: Creature, source: Creature) {
  return c.side !== source.side && canAct(c) && has(c, 'mitt') && !c.used.has('mitt');
}

export function* bloom(e: Encounter, user: Creature, drinker: Creature): Flow {
  user.used.add('glasshouse');
  yield e.log(`${user.name} waters the Pocket Greenhouse. The windows fly open.`, 'good');
  for (const friend of [drinker, ...e.allies(drinker)]) {
    if (friend.hp < friend.maxHp && e.gap(drinker, friend) <= 10 && e.sees(drinker, friend)) {
      yield* e.heal(friend, BLOOM, 'Pocket Greenhouse', user);
    }
  }
}

const foeInSight = (e: Encounter, c: Creature, feet: number) => (x: Creature) =>
  x.side === c.side ? 'Choose a foe' : !alive(x) ? 'Already down' : e.gap(c, x) > feet ? 'Out of range' : !e.sees(c, x) ? 'No line of sight' : null;

export function flyKingfisher(e: Encounter, c: Creature): Action {
  return {
    id: 'fly-kingfisher', name: 'Send the Bird', group: 'item', cost: 1, desc: MASTERWORKS.kingfisher!.text,
    blocked: c.used.has('kingfisher') ? 'Used this fight' : null,
    aim: { kind: 'creature', count: 1, why: foeInSight(e, c, 60) },
    effect: x => (e.immuneTo(x, 'off-guard') ? '' : 'Off-guard · ') + 'No reactions until your next turn',
    *run({ creatures }) {
      const x = e.get(creatures![0]!);
      c.used.add('kingfisher');
      yield { event: { t: 'kingfisher', id: c.id, target: x.id } };
      const expires = { when: 'start' as const, who: c.id, turns: 1 };
      e.apply(x, { id: 'kingfisher', source: c.id, name: 'Clockwork Kingfisher', about: 'Cannot take reactions.', expires,
        ...(!e.immuneTo(x, 'off-guard') && { condition: { id: 'off-guard' as const, value: 1 } }) });
      yield e.float(x, 'No reactions', 'bad');
      yield e.log(`${c.name} sends the bird. ${x.name} can’t react until ${c.name}’s next turn.`, 'good');
    },
  };
}

/** Resolve ties in encounter order, both on hover and on release. */
function arcTarget(e: Encounter, c: Creature, first: Creature) {
  let best: Creature | undefined, distance = 16;
  for (const other of e.enemies(c)) {
    if (other === first || !alive(other)) continue;
    const gap = e.gap(first, other);
    if (gap < distance && e.sees(first, other)) { distance = gap; best = other; }
  }
  return best;
}

export function stormPath(e: Encounter, c: Creature, first: Creature) {
  const next = arcTarget(e, c, first);
  const targets = next ? [first, next] : [first];
  const wet = [...new Set(targets.flatMap(x => e.stirs(x, 'electricity').caught))];
  return { targets, wet, next };
}

export function uncorkStorm(e: Encounter, c: Creature): Action {
  return {
    id: 'uncork-storm', name: 'Uncork', group: 'item', cost: 2, desc: MASTERWORKS.stormjar!.text,
    blocked: c.used.has('stormjar') ? 'Used this fight' : null,
    aim: { kind: 'creature', count: 1, why: foeInSight(e, c, 30) },
    effect: first => {
      const next = arcTarget(e, c, first);
      const main = first.immune.includes('electricity') ? 'Immune to electricity' : `3d6 + ${c.level} electricity`;
      if (!next) return main;
      return main + ' · ' + (next.immune.includes('electricity') ? next.name + ' is immune' : 'Half to ' + next.name);
    },
    *run({ creatures }) {
      const first = e.get(creatures![0]!), { targets, next } = stormPath(e, c, first);
      c.used.add('stormjar');
      yield { event: { t: 'stormjar', id: c.id, targets: targets.map(x => x.id) } };
      const amount = rollDice(e.rng, '3d6') + c.level;
      yield e.log(c.name + ' uncorks a storm' + (next ? '. It jumps to ' + next.name : '') + '.', 'good');
      for (const x of targets) if (alive(x)) yield* e.harm(x, [{ type: 'electricity', amount: x === first ? amount : Math.floor(amount / 2) }], c, { magical: true });
    },
  };
}
