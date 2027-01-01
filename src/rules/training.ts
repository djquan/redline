import type { Action } from './actions';
import { type Creature, alive, has } from './creature';
import { rollDice } from './core';
import { technique } from './data/training';
import type { Encounter } from './encounter';

const impactDamage = [{ amount: 12, type: 'bludgeoning' as const }];

const spent = (c: Creature, id: string) => c.used.has(id) ? 'Used this fight' : null;

export function impact(e: Encounter, c: Creature, x: Creature) {
  const { path, hazard } = e.shoved(c, x, 10);
  const braced = has(x, 'doorstop');
  const collision = !braced && !hazard && path.length < 3;
  const result = braced ? 'Braced against a push' : hazard ? 'Into ' + hazard.name + (hazard.flat ? '' : ' on a failed Reflex save')
    : collision ? (path.length === 1 ? 'Trapped' : 'Push 5 feet') + ' · falls prone' : 'Push 10 feet';
  const extra = collision && has(c, 'pile-driver') ? ' · ' + e.soak(x, impactDamage).total + ' bludgeoning' : '';
  return { result: result + extra, collision, hazard, landing: path.at(-1) };
}

/** Reuse the actual Strike, including reload, attack penalties, range and reactions. */
export function driveBack(e: Encounter, c: Creature, strike: Action): Action {
  const { id, name, text } = technique('fighter', c.feats);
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
      if (collision && alive(target) && has(c, 'pile-driver')) {
        yield e.log('Pile Driver catches ' + target.name + ' against the obstruction.', 'turn');
        yield* e.harm(target, impactDamage, c);
      }
      if (collision && alive(target)) yield* e.afflict(target, 'prone', 1, c);
    },
  };
}

export function lightFingers(e: Encounter, c: Creature): Action {
  const { id, name, text, cost } = technique('rogue', c.feats);
  const stolen = has(c, 'stolen-second');
  const why = (x: Creature) => {
    if (x.side === c.side || !alive(x)) return 'Choose a foe';
    if (x.used.has('picked-clean')) return 'Fare already taken';
    return e.inReach(c, x, 5) ? null : 'Stand next to them';
  };
  return {
    id, name, cost, group: 'class', desc: text + ' Once a fight.', blocked: spent(c, id),
    aim: { kind: 'creature', count: 1, why },
    effect: x => (e.canReact(x) ? 'Lose reaction · ' : '') + 'Off-guard until your next turn' + (stolen && !e.immuneTo(x, 'slowed') ? ' · Slowed 1' : ''),
    run: function* (t) {
      const x = e.get(t.creatures![0]!);
      c.used.add(id);
      x.used.add('picked-clean');
      e.spendReaction(x);
      const silver = rollDice(e.rng, '1d4');
      yield { event: { t: 'lift', id: c.id, target: x.id, silver } };
      yield e.log(c.name + ' lifts ' + silver + ' silver from ' + x.name + '.', 'turn');
      if (stolen) yield* e.afflict(x, 'slowed', 1, c, { when: 'end', who: x.id, turns: 1 });
      yield* e.afflict(x, 'off-guard', 1, c, { when: 'start', who: c.id, turns: 1 });
    },
  };
}

export function reelIn(e: Encounter, c: Creature, isPrey: (x: Creature) => boolean): Action {
  const { id, name, text, cost } = technique('ranger', c.feats);
  const why = (x: Creature) => {
    if (!isPrey(x) || !alive(x) || x.side === c.side) return 'Choose your prey';
    if (x.effects.some(f => f.id === 'grabbed')) return 'Already held';
    if (e.immuneTo(x, 'grabbed')) return 'Can’t be grabbed';
    if (e.gap(c, x) > 30) return 'Within 30 feet';
    return e.sees(c, x) ? null : 'No line of sight';
  };
  const pull = (x: Creature) => e.shoved(c, x, 15, 'toward');
  return {
    id, name, cost, group: 'class', desc: text + ' Once a fight.',
    blocked: spent(c, id) ?? (e.enemies(c).some(isPrey) ? null : 'Use Hunt Prey first'),
    aim: { kind: 'creature', count: 1, why },
    destination: x => pull(x).path.at(-1),
    effect: x => {
      const { path, hazard } = pull(x);
      const lead = hazard ? 'Into ' + hazard.name : path.length > 1 ? 'Pull ' + 5 * (path.length - 1) + ' feet' : 'Hold in place';
      return lead + ' · grabbed' + (has(c, 'trip-line') && !e.immuneTo(x, 'prone') ? ' · prone' : '');
    },
    run: function* (t) {
      const x = e.get(t.creatures![0]!);
      c.used.add(id);
      yield { event: { t: 'rope', id: c.id, target: x.id } };
      const dc = e.dc(c, 'class').total;
      e.apply(x, { id: 'grabbed', name: 'Reeled in', source: c.id, note: String(dc), rope: true,
        condition: { id: 'grabbed', value: 1 }, expires: { when: 'start', who: c.id, turns: 1 } });
      yield e.log(c.name + ' ropes ' + x.name + '. Escape DC ' + dc + '.', 'turn');
      yield* e.push(c, x, 15, 'toward');
      if (alive(x)) yield e.float(x, 'Grabbed', 'bad');
      if (has(c, 'trip-line')) yield* e.afflict(x, 'prone', 1, c);
    },
  };
}
