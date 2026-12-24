import type { Action } from './actions';
import { alive, condition, isHero, type Creature } from './creature';
import type { Encounter } from './encounter';
import type { Pt } from './grid';

/** A forced move to the nearest safe square beside the rescuer. Don't drag anyone through fire or across a slick edge. */
export function pullClear(e: Encounter, c: Creature): Action | undefined {
  if (!isHero(c) || (e.express === null && !e.spills.some(s => s.until))) return;
  const danger = (x: Creature, at = x.pos) => e.inLane(x, at) || e.burning(x, at);
  if (!e.allies(c).some(x => alive(x) && danger(x))) return;
  const routes = new Map<Creature, Pt[] | null>();
  const route = (x: Creature) => {
    if (!routes.has(x)) {
      const walks = e.walks(x, 10, x.pos, 0);
      const best = [...walks.values()].find(({ path }) => {
        const to = path.at(-1)!;
        return !danger(x, to) && e.inReach(x, c, 5, to) && !e.slippery(path)
          && !path.slice(1).some(p => e.burning(x, p) || e.occupant(p, x));
      });
      routes.set(x, best?.path ?? null);
    }
    return routes.get(x)!;
  };
  const held = (x: Creature) => condition(x, 'grabbed') || condition(x, 'restrained');
  return {
    id: 'pull-clear', name: 'Pull Clear', group: 'move', cost: 1,
    desc: 'Pull a friend within 10 feet out of fire or the train’s path to safety beside you. Neither of you provokes a strike.',
    blocked: danger(c) ? 'Get clear first' : held(c) ? 'You’re held in place' : condition(c, 'prone') ? 'Stand up first' : null,
    aim: { kind: 'creature', count: 1, why: x =>
      x === c || x.side !== c.side || !alive(x) ? 'Choose a conscious friend' :
      !danger(x) ? 'Already clear' : held(x) ? 'Held in place' : e.space(x) > 1 ? 'Too big' :
      e.gap(c, x) > 10 ? 'Out of reach' : !e.sees(c, x) ? 'No line of sight' :
      route(x) ? null : 'No safe square beside you' },
    destination: x => route(x)?.at(-1),
    effect: x => `Pull ${x.name} to safety beside you`,
    *run({ creatures }) {
      const friend = e.get(creatures![0]!);
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      yield* e.walk(friend, route(friend)!, { forced: true });
      yield e.float(friend, 'Clear!', 'good');
      yield e.log(`${c.name} pulls ${friend.name} clear`, 'good');
    },
  };
}
