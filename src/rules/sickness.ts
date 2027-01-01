import { type Action, odds } from './actions';
import { signed } from './core';
import { type Creature, alive, condition, fortune, has, isUndead } from './creature';
import type { Encounter, Flow } from './encounter';
import type { Pt } from './grid';

export function cannotSwallow(e: Encounter, target: Creature) {
  return !!e.rules.sickness && alive(target) && !condition(target, 'unconscious') && !!condition(target, 'sickened');
}

export function* sicken(e: Encounter, target: Creature, source: Creature, cause: 'stench' | 'phantom-pain', value: number, dc: number): Flow {
  if (!alive(target)) return;
  if (e.apply(target, { id: cause, name: 'Sickened', source: source.id, good: false, condition: { id: 'sickened', value, dc } })) {
    yield e.float(target, `sickened ${condition(target, 'sickened')}`, 'bad');
  }
}

function immunity(e: Encounter, c: Creature) {
  e.apply(c, { id: 'stench-immunity', name: 'Immune to Stench', source: c.id, good: true,
    about: 'Protected against all Stench auras for 10 rounds.', expires: { when: 'start', who: c.id, turns: 10 } });
}

export function stenchAt(e: Encounter, c: Creature, at: Pt, from?: Pt) {
  if (!e.rules.sickness || !alive(c) || isUndead(c) || e.immuneTo(c, 'sickened') || c.effects.some(x => x.id === 'stench-immunity')) return;
  const inside = (foe: Creature, p: Pt) => e.gap(c, foe, p) <= 10 && e.sees(c, foe, p);
  const source = e.enemies(c).find(x => has(x, 'stench') && inside(x, at) && (!from || !inside(x, from)));
  if (source) return { source, dc: e.dc(source, 'stench').total };
}

export function* checkStench(e: Encounter, c: Creature, from?: Pt): Flow {
  const aura = stenchAt(e, c, c.pos, from);
  if (!aura) return;
  const { source, dc } = aura;
  yield e.log(`${c.name} is in ${source.name}’s Stench`, 'info');
  const result = yield* e.save(c, 'fort', dc, ['olfactory']);
  if (result >= 2) {
    immunity(e, c);
    return;
  }
  yield* sicken(e, c, source, 'stench', 1, dc);
  if (result === 0 && e.apply(c, { id: 'stench-slow', name: 'Slowed by Stench', source: source.id, good: false, condition: { id: 'slowed', value: 1 } })) {
    yield e.log(`${c.name} is slowed 1 until the sickness clears`, 'bad');
    yield e.float(c, 'slowed 1', 'bad');
  }
}

export function retch(e: Encounter, c: Creature): Action {
  const severity = condition(c, 'sickened');
  const causes = c.effects.filter(f => f.condition?.id === 'sickened');
  const dc = Math.max(...causes.filter(f => f.condition!.value === severity).map(f => f.condition!.dc ?? 15));
  const bonus = c.saves.fort + e.saveMods(c, 'fort', ['sickened']).total;
  const [crit, pass] = odds(bonus, dc, fortune(c));
  const chance = Math.round(100 * (crit + pass)) + '%';
  const stench = causes.some(f => f.id === 'stench');
  const pain = causes.some(f => f.id === 'phantom-pain') && c.persistent.mental;
  const relief = (pain ? ' Recovery ends persistent mental damage.' : '') +
    (c.effects.some(f => f.id === 'stench-slow') ? ' Recover from Stench to end slowed 1.' : '');
  return {
    id: 'retch', name: 'Retch', cost: 1, group: 'defend', aim: { kind: 'none' }, blocked: null, badge: chance,
    desc: `${chance} to reduce sickened ${severity}. Fortitude ${signed(bonus)} vs DC ${dc}. Reduce by 1, or 2 on a critical success.${relief}`,
    *run() {
      if (e.rules.sickness) yield { event: { t: 'pose', id: c.id, pose: 'retch' } };
      const result = yield* e.save(c, 'fort', dc, ['sickened']);
      if (result < 2) return;
      const amount = result - 1;
      c.effects = c.effects.filter(f => {
        if (f.condition?.id !== 'sickened') return true;
        f.condition.value -= amount;
        return f.condition.value > 0;
      });
      if (stench && !c.effects.some(f => f.id === 'stench')) {
        e.drop(c, 'stench-slow');
        immunity(e, c);
      }
      if (pain && !c.effects.some(f => f.id === 'phantom-pain')) {
        delete c.persistent.mental;
        yield e.log('Phantom Pain ends', 'good');
      }
      const left = condition(c, 'sickened');
      yield e.log(left ? `${c.name} reduces sickened to ${left}` : `${c.name} recovers from sickened`, 'good');
      yield e.float(c, left ? `sickened ${left}` : 'Recovered', 'good');
    },
  };
}
