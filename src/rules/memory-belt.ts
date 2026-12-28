import { canAct, isHero, type Creature } from './creature';
import type { Command } from './actions';
import type { Encounter, Flow } from './encounter';
import { distance, type Pt } from './grid';

const SLEEVES = ['whistle', 'waltz'] as const;
export type Sleeve = typeof SLEEVES[number];
export type Belts = Record<Sleeve, readonly [Pt, Pt]>;
export const validSleeves = (ids: Sleeve[]) => Array.isArray(ids) && ids.length <= SLEEVES.length &&
  new Set(ids).size === ids.length && ids.every(id => SLEEVES.includes(id));

/** One switch starts both belts. The other opens the return chute. The two
 * extra sleeves are optional, even if nobody is free to catch them. */
export class MemoryBelt {
  turns = 0;
  readonly rescued: Sleeve[] = [];

  constructor(private readonly lanes: Belts) {}

  get ready() { return this.turns >= 2; }

  get records() {
    if (this.ready) return [];
    return SLEEVES.filter(id => !this.rescued.includes(id)).map(id => ({ id, at: this.lanes[id][this.turns]! }));
  }

  inReach(e: Encounter, from: Pt, at: Pt) {
    return distance(from, at) <= 5 && e.grid.sees(from, at);
  }

  private catcher(e: Encounter, at: Pt) {
    return e.creatures.find(c => isHero(c) && canAct(c) && this.inReach(e, c.pos, at));
  }

  /** With both switches thrown, spare hands can fan out to the records. */
  collect(e: Encounter, hero: Creature): Command | undefined {
    const goals = this.records;
    if (goals.some(s => this.catcher(e, s.at) === hero)) return { action: 'end' };
    const open = goals.filter(s => !this.catcher(e, s.at));
    if (!open.length) return;
    const routes = [...e.walks(hero, hero.turn.actions * e.speed(hero)).values()]
      .filter(w => open.some(s => this.inReach(e, w.path.at(-1)!, s.at)) && !w.path.some(p => e.burning(hero, p)))
      .sort((a, b) => a.cost - b.cost);
    for (const route of routes) {
      const leg = e.journey(hero, route.path.at(-1)!, hero.turn.actions)?.[0];
      if (leg) return { action: 'stride', target: { point: leg.path.at(-1)! } };
    }
  }

  *advance(e: Encounter): Flow {
    if (this.ready || !e.signals.some(s => s.lit)) return;
    for (const { id, at } of this.records) {
      const hand = this.catcher(e, at);
      if (!hand) continue;
      this.rescued.push(id);
      const what = id === 'whistle' ? 'A dog whistle' : 'The first dance';
      yield e.float(hand, what, 'good');
      yield e.log(hand.name + ' saves a record · ' + what, 'good');
    }
    this.turns++;
    if (this.ready && e.signaled) e.winner = 'party';
    yield { event: { t: 'belt' } };
    yield e.log(this.ready
      ? e.signaled ? 'The morning slides safely into the tray.' : 'The belt has stopped. Light the last signal to open the chute.'
      : 'One more turn of the belt. Stand beside a blue record at round end to save it.', 'info');
  }
}
