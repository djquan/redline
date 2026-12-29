import type { Action } from './actions';
import { alive, isHero, type Creature } from './creature';
import type { Encounter, Flow } from './encounter';

/** The escapement stores this round's opening health. A fork stops it until next round. */
export class Winding {
  private readonly clocks = new Map<Creature, number>();
  private readonly stopped = new Set<Creature>();
  recovered = 0;

  jammed(clock: Creature) { return this.stopped.has(clock); }
  limit(clock: Creature) { return Math.ceil(clock.maxHp / 5); }

  start(e: Encounter) {
    this.stopped.clear();
    this.clocks.clear();
    for (const c of e.creatures) {
      if (c.side === 'foe' && c.look.body === 'grandfather' && alive(c)) this.clocks.set(c, c.hp);
    }
  }

  pending(clock: Creature) {
    if (!alive(clock)) return 0;
    const lost = (this.clocks.get(clock) ?? clock.hp) - clock.hp;
    return Math.max(0, Math.min(lost, this.limit(clock)));
  }

  *rewind(e: Encounter): Flow {
    for (const clock of this.clocks.keys()) {
      const amount = this.pending(clock);
      this.clocks.delete(clock);
      if (amount) {
        yield e.float(clock, 'Rewind', 'bad');
        const before = clock.hp;
        yield* e.heal(clock, amount, 'Rewind');
        this.recovered += clock.hp - before;
      }
    }
  }

  private nearest(e: Encounter, hero: Creature) {
    return [...this.clocks.keys()].filter(c => alive(c) && e.sees(hero, c))
      .sort((a, b) => e.gap(hero, a) - e.gap(hero, b))[0];
  }

  worthJamming(e: Encounter, hero: Creature) {
    const clock = this.nearest(e, hero);
    return clock && this.pending(clock) >= Math.ceil(clock.maxHp / 12);
  }

  action(e: Encounter, hero: Creature): Action | undefined {
    if (!this.clocks.size || !isHero(hero)) return;
    const clock = this.nearest(e, hero);
    if (!clock && ![...this.clocks.keys()].some(alive)) return;
    const amount = clock && this.pending(clock);
    return {
      id: 'jam-clock', name: 'Jam clock', group: 'item', cost: 1, aim: { kind: 'none' },
      blocked: !clock ? 'Get the clock in sight' : e.gap(hero, clock) > 30 ? 'Get within 30 feet' : null,
      desc: 'Throw a fork into the nearest ticking clock within 30 feet. It can’t heal at the end of this round.',
      badge: amount ? 'Stop +' + amount + ' HP' : 'Stop rewind',
      run: function* () {
        if (!clock || !e.winding.clocks.delete(clock)) return;
        e.winding.stopped.add(clock);
        yield { event: { t: 'fork', id: hero.id, clock: clock.id } };
        yield e.log(`${hero.name} jams ${clock.name} with a fork. No rewind this round.`, 'good');
        yield e.float(clock, 'Jammed', 'good');
      },
    };
  }
}
