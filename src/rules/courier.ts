import type { Action } from './actions';
import { technique } from './data/training';
import { rollDice } from './core';
import { type Creature, type Effect, alive, has } from './creature';
import type { Encounter } from './encounter';

export const runUp = (c: Creature) => has(c, 'back-streets') ? 2 : 3;
export const momentum = (c: Creature) => c.effects.find(x => x.id === 'momentum');

/** Only a single voluntary run counts. Previews supply the number of squares they plan to cover. */
export function delivery(c: Creature, squares = 0) {
  const held = momentum(c);
  if (held) return held.momentum;
  if (!has(c, 'running-start') || c.turn.free.has('running-start') || squares < runUp(c)) return;
  return has(c, 'post-road') ? '1d8' : '1d6';
}

export function parcel(from: Creature, to: Creature, dice: string, priority = false): Effect {
  return { id: 'momentum', name: 'Momentum', source: from.id, momentum: dice, good: true,
    about: (priority ? '+2 status to hit. ' : '') + `+${dice} damage on the next Strike that hits. Lasts to the end of ${to.name}’s turn.`,
    ...(priority && { mods: [{ stat: 'attack', type: 'status', value: 2, label: 'Priority Mail' }] }),
    expires: { when: 'end', who: to.id, turns: 1 } };
}

const ROUTE = 15;
export const recipients = (e: Encounter, c: Creature) => e.allies(c).filter(x =>
  alive(x) && !momentum(x) && e.gap(c, x) <= ROUTE && e.sees(c, x));

export function courierActions(e: Encounter, c: Creature): Action[] {
  const held = momentum(c), bonus = held?.source === c.id && held.momentum;
  const blocked = bonus ? null : held ? 'Use the delivery you received first' : c.turn.free.has('running-start')
    ? 'Already spent this turn' : `Run ${runUp(c)} squares in one move first`;
  const out: Action[] = [];
  if (has(c, 'chain-letter')) {
    const { id, name, text, cost } = technique('courier', c.feats);
    const priority = has(c, 'priority-mail');
    const double = bonus === '1d8' ? '2d8' : '2d6';
    out.push({
      id, name, cost, group: 'class', blocked: c.used.has(id) ? 'Used this fight' : blocked,
      desc: text + ' Once a fight.', aim: { kind: 'emanation', radius: ROUTE },
      effect: x => (priority ? '+2 to hit · ' : '') + '+' + (x === c ? double : bonus) + ' on hit',
      run: function* () {
        if (!bonus) return;
        const friends = recipients(e, c);
        c.used.add(id);
        e.apply(c, parcel(c, c, double, priority));
        for (const x of friends) e.apply(x, parcel(c, x, bonus, priority));
        yield { event: { t: 'letters', id: c.id, targets: friends.map(x => x.id) } };
        const sent = friends.length ? ' Sends +' + bonus + ' to ' + friends.map(x => x.name).join(', ') + '.' : '';
        yield e.log(c.name + ' doubles Momentum to +' + double + '.' + sent, 'good');
      },
    });
  }
  if (has(c, 'relay')) {
    const range = has(c, 'long-throw') ? 20 : 5;
    out.push({
      id: 'relay', group: 'class', cost: 0, name: 'Relay', blocked,
      desc: `Give your Momentum to a friend within ${range} feet. Their next hit deals extra damage.`,
      aim: { kind: 'creature', count: 1, why: x =>
        x === c || x.side !== c.side || !alive(x) ? 'Choose a standing friend' : momentum(x) ? 'Already has Momentum'
          : e.gap(c, x) > range ? 'Out of range' : e.sees(c, x) ? null : 'No line of sight' },
      effect: () => `+${bonus} damage on the next hit`,
      run: function* (t) {
        if (!bonus) return;
        const x = e.get(t.creatures![0]!);
        e.drop(c, 'momentum');
        e.apply(x, parcel(c, x, bonus));
        yield e.log(`${c.name} passes Momentum to ${x.name} (+${bonus})`, 'good');
        yield e.float(x, 'Momentum', 'good');
        if (has(c, 'second-wind') && c.hp < c.maxHp && !c.used.has('second-wind')) {
          c.used.add('second-wind');
          yield* e.heal(c, rollDice(e.rng, '1d6'), 'Second Wind', c);
        }
      },
    });
  }
  if (has(c, 'emergency-parcel')) out.push({
    id: 'emergency-parcel', group: 'class', cost: 1, name: 'Emergency Parcel',
    desc: 'Spend Momentum to heal yourself or a friend beside you. Once per fight.',
    blocked: c.used.has('emergency-parcel') ? 'Used this fight' : blocked,
    aim: { kind: 'creature', count: 1, why: x =>
      x.side !== c.side || x.dead ? 'Not a friend' : x.hp >= x.maxHp ? 'Already at full health'
        : x === c || e.inReach(c, x, 5) ? null : 'Out of reach' },
    effect: () => `Restores 1d8+${c.level} HP`,
    run: function* (t) {
      c.used.add('emergency-parcel');
      e.drop(c, 'momentum');
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      yield* e.heal(e.get(t.creatures![0]!), rollDice(e.rng, '1d8') + c.level, 'Emergency Parcel', c);
    },
  });
  return out;
}
