import type { Preview } from './actions';
import { averageOf, DEGREE_NAMES, parseDice, rollDice } from './core';
import { type Creature, deathAt } from './creature';
import type { Encounter, Flow } from './encounter';

/** Getting somebody back into the fight is worth more than extra HP once awake. */
export const REVIVAL = 26;
export const treatments = {
  trained: { dc: 15, hit: '2d8', crit: '4d8' },
  expert: { dc: 20, hit: '2d8+10', crit: '4d8+10' },
};
type Tier = keyof typeof treatments;
export type Medicine = Tier | 'stabilize';

function canKill(target: Creature, maxDamage: number) {
  return maxDamage > 0 && maxDamage >= target.hp && (target.dying || target.wounded) + 1 >= deathAt(target);
}

function injury(e: Encounter, target: Creature, amount: number) {
  return e.soak(target, [{ type: 'slashing', amount }]).total;
}

export function medicalPreview(e: Encounter, target: Creature, method: Medicine, p: Preview): Preview {
  const range = (formula: string) => {
    const { count, faces, bonus } = parseDice(formula);
    const min = e.healing(target, count + bonus).amount, max = e.healing(target, count * faces + bonus).amount;
    return min === max ? String(min) : `${min}–${max}`;
  };
  if (method === 'stabilize') return { ...p, title: 'Medicine', also: 'Stabilizes at 0 HP. Still unconscious.', risk: target.dying + 1 >= deathAt(target) ? 'Can kill' : 'Dying +1' };
  const { hit, crit } = treatments[method];
  const gain = range(hit), high = range(crit);
  const also = `Restores ${gain} HP${gain === high ? '' : ', ' + high + ' on a critical'}${target.hp ? '' : ' · Wakes them'}`;
  const low = injury(e, target, 1), max = injury(e, target, 8);
  const harm = !max ? 'No damage' : low === 1 && max === 8 ? '1d8 damage' : `${low}–${max} damage`;
  const consequence = canKill(target, max) ? 'Can kill' : !max || target.hp ? '' : target.dying ? 'Dying +1' : `Dying ${target.wounded + 1}`;
  const risk = consequence ? `${harm} · ${consequence}${low || target.hp ? '' : ' if hurt'}` : harm;
  return { ...p, title: 'Medicine', also, risk };
}

export function medicineScore(e: Encounter, target: Creature, method: Medicine, p: Preview) {
  const [crit, hit] = p.odds, chance = crit + hit, risk = p.criticalFailure!;
  if (method === 'stabilize') {
    if (risk && target.dying + 1 >= deathAt(target)) return 0;
    return chance >= 0.5 ? 24 * (chance - risk) : 0;
  }
  const max = injury(e, target, 8);
  if (risk && canKill(target, max)) return 0;
  if (!target.hp) return REVIVAL * (chance - risk * Math.min(1, max / 8));
  if (target.hp >= target.maxHp * 0.45) return 0;
  const dice = treatments[method];
  const gain = (formula: string) => e.healing(target, averageOf(formula)).amount;
  const low = injury(e, target, 1);
  const loss = low ? (low + max) / 2 : max * (max + 1) / 16;
  return crit * gain(dice.crit) + hit * gain(dice.hit) - risk * loss;
}

export function* battleMedicine(e: Encounter, c: Creature, target: Creature, tier: Tier): Flow {
  const { dc, hit, crit } = treatments[tier];
  yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
  const r = yield* e.skillCheck(c, 'medicine', dc);
  target.used.add('battle-medicine');
  yield e.log(`${c.name} ${target === c ? 'tends to their own wounds' : `patches up ${target.name}`}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'bad', r.detail);
  if (r.degree >= 2) yield* e.heal(target, rollDice(e.rng, r.degree === 3 ? crit : hit), 'Battle Medicine', c);
  else if (r.degree === 0) yield* e.harm(target, [{ amount: rollDice(e.rng, '1d8'), type: 'slashing' }], c, { treatment: true });
}
