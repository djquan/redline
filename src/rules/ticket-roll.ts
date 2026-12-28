import type { Action } from './actions';
import { canAct, condition, type Creature } from './creature';
import type { Encounter, Flow } from './encounter';
import { type Pt, distance } from './grid';
import type { Signal } from './signals';

interface Fetch { lamp: Signal; path: Pt[] }

/** The depot prints one transfer per round. A hound leaves the fight
 * after carrying one, even if the other lamp still needs a ticket. */
export class TicketRoll {
  private issued = -1;
  private readonly deliveries = new Set<string>();
  get punches() { return this.deliveries.size; }
  carried(id: string) { return this.deliveries.has(id); }
  ready(e: Encounter) { return e.round !== this.issued; }
  feed(e: Encounter) { this.issued = e.round; }

  private fetch(e: Encounter, dog: Creature): Fetch | undefined {
    // Find the closest switch by actual walking distance. No shortcuts
    // through the inspection pits or over a hero's square.
    const beside = e.nearbySignal(dog.pos);
    if (beside) return { lamp: beside, path: [dog.pos] };
    const walks = e.walks(dog, 2 * e.speed(dog));
    let best: Fetch | undefined, cost = Infinity;
    for (const w of walks.values()) {
      if (w.cost >= cost) continue;
      const lamp = e.nearbySignal(w.path.at(-1)!);
      if (!lamp || e.slippery(w.path) || w.path.some(p => e.burning(dog, p))) continue;
      best = { lamp, path: w.path };
      cost = w.cost;
    }
    return best;
  }

  action(e: Encounter, c: Creature): Action {
    // These previews only live as long as this decision.
    const routes = new Map<Creature, Fetch | undefined>();
    const route = (dog: Creature) => {
      if (!routes.has(dog)) routes.set(dog, this.fetch(e, dog));
      return routes.get(dog);
    };
    const why = (dog: Creature) => {
      if (dog.side !== 'foe' || dog.look.body !== 'punch-dog' || !canAct(dog)) return 'Choose a ticket hound';
      if (condition(dog, 'grabbed') || condition(dog, 'restrained') || condition(dog, 'prone')) return 'The hound can’t run';
      if (distance(c.pos, dog.pos) > 25) return 'Within 25 feet';
      if (!e.sees(c, dog)) return 'No line of sight';
      if (!route(dog)) return 'No clear route to a lamp';
      return null;
    };
    return {
      id: 'throw-ticket', name: 'Throw ticket', group: 'skill', cost: 1,
      desc: 'Choose a hound within 25 feet. It lets go, lights the nearest gold signal for you and leaves. One ticket per round.',
      aim: { kind: 'creature', count: 1, why }, blocked: this.ready(e) ? null : 'Fresh ticket next round',
      destination: dog => route(dog)?.lamp.at,
      effect: dog => route(dog)?.lamp === e.signals[0] ? 'Lights the lamp by the tram and leaves.' : 'Lights the far lamp and leaves.',
      run: target => {
        const dog = e.get(target.creatures![0]!);
        return this.deliver(e, c, dog, route(dog)!);
      },
    };
  }

  private *deliver(e: Encounter, c: Creature, dog: Creature, { lamp, path }: Fetch): Flow {
    this.feed(e);
    e.releaseBy(dog);
    yield { event: { t: 'ticket', id: c.id, dog: dog.id } };
    yield* e.walk(dog, path, { forced: true, fetch: true });
    lamp.lit = true;
    this.deliveries.add(dog.id);
    dog.dead = true;
    if (e.signaled) e.winner = 'party';
    e.checkOver();
    yield e.log(dog.name + ' punches a hole and noses the signal green.' + (e.winner ? '' : ' Fresh ticket next round.'), 'good');
    yield { event: { t: 'fled', id: dog.id } };
  }
}
