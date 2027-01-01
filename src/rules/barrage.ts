import { boosted, rollDice, signed } from './core';
import type { Creature } from './creature';
import type { DamagePart, Encounter, Flow } from './encounter';
import { spellRank } from './progression';

export const shardsPerAction = (level: number) => Math.ceil(spellRank(level) / 2);
export const shardLabel = (count: number) => count + (count === 1 ? ' shard' : ' shards');
export function forceBoltDice(level: number) {
  const n = shardsPerAction(level);
  return `${n}d4+${n}`;
}

/** Earlier fights added dice to a single shard, including a third die at level 8. */
export const legacyShard = (level: number) => level < 5 ? '1d4+1' : boosted('1d4+1', { dice: Math.floor(level / 4) });

export function forceDamage(e: Encounter, c: Creature, target: Creature, shards: number) {
  const bonus = e.mods(c, 'damage', { target }).total;
  const damage = (each: number) => e.soak(target, [{ type: 'force', amount: each * shards + bonus }]).total;
  const min = damage(2), max = damage(5);
  return { average: damage(3.5), range: min === max ? String(min) : min + '–' + max };
}

export function* fireForce(e: Encounter, c: Creature, targets: Creature[], die: string): Flow {
  const hits = new Map<Creature, DamagePart[]>();
  for (const t of targets) {
    const parts = hits.get(t) ?? [];
    parts.push({ amount: rollDice(e.rng, die), type: 'force' });
    hits.set(t, parts);
  }
  for (const [t, parts] of hits) {
    const bonus = e.rules.barrage && e.mods(c, 'damage', { target: t });
    if (bonus && bonus.total) {
      const rolled = parts.reduce((sum, p) => sum + p.amount, 0);
      const notes = bonus.used.map(m => signed(m.value) + ' ' + m.label).join(', ');
      yield* e.harm(t, [{ amount: rolled + bonus.total, type: 'force', label: `force (${rolled} rolled, ${notes})` }], c, { magical: true });
    } else yield* e.harm(t, parts, c, { magical: true });
  }
}
