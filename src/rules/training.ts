import type { Action } from './actions';
import { type Creature, alive, has } from './creature';
import { rollDice } from './core';
import { TRAINING } from './data/training';
import type { Encounter } from './encounter';

const spent = (c: Creature, id: string) => c.used.has(id) ? 'Used this fight' : null;

export function impact(e: Encounter, c: Creature, x: Creature) {
  const { path, hazard } = e.shoved(c, x, 10);
  const braced = has(x, 'doorstop');
  const collision = !braced && !hazard && path.length < 3;
  const result = braced ? 'Braced against a push' : hazard ? 'Into ' + hazard.name + (hazard.flat ? '' : ' on a failed Reflex save')
    : collision ? (path.length === 1 ? 'Trapped' : 'Push 5 feet') + ' · falls prone' : 'Push 10 feet';
  return { result, collision, hazard, landing: path.at(-1) };
}

/** Reuse the actual Strike, including reload, attack penalties, range and reactions. */
export function driveBack(e: Encounter, c: Creature, strike: Action): Action {
  const { id, name, text } = TRAINING.fighter!;
  return {
    ...strike, id, name, group: 'class', desc: text + ' Once a fight.', blocked: spent(c, id) ?? strike.blocked,
    destination: x => impact(e, c, x).landing,
    preview: x => {
      const p = strike.preview!(x);
      return { ...p, also: [impact(e, c, x).result, p.also].filter(Boolean).join(' · ') };
    },
    run: function* (t) {
      c.used.add(id);
      const target = e.get(t.creatures![0]!);
      const hit = yield* e.strike(c, strike.attack!, target);
      if (hit.degree < 2 || !alive(target)) return;
      const { collision } = impact(e, c, target);
      yield e.log(c.name + ' drives ' + target.name + ' back', 'turn');
      yield* e.push(c, target, 10);
      if (collision && alive(target)) yield* e.afflict(target, 'prone', 1, c);
    },
  };
}

export function lightFingers(e: Encounter, c: Creature): Action {
  const { id, name, text, cost } = TRAINING.rogue!;
  const why = (x: Creature) => {
    if (x.side === c.side || !alive(x)) return 'Choose a foe';
    if (x.used.has('picked-clean')) return 'Fare already taken';
    return e.inReach(c, x, 5) ? null : 'Stand next to them';
  };
  return {
    id, name, cost, group: 'class', desc: text + ' Once a fight.', blocked: spent(c, id),
    aim: { kind: 'creature', count: 1, why },
    effect: x => (e.canReact(x) ? 'Lose reaction · ' : '') + 'Off-guard until your next turn',
    run: function* (t) {
      const x = e.get(t.creatures![0]!);
      c.used.add(id);
      x.used.add('picked-clean');
      e.spendReaction(x);
      const silver = rollDice(e.rng, '1d4');
      yield { event: { t: 'lift', id: c.id, target: x.id, silver } };
      yield e.log(c.name + ' lifts ' + silver + ' silver from ' + x.name + '.', 'turn');
      yield* e.afflict(x, 'off-guard', 1, c, { when: 'start', who: c.id, turns: 1 });
    },
  };
}
