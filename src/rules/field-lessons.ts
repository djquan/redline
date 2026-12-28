import { type Creature, has } from './creature';
import type { Encounter, Flow } from './encounter';

const COVER = 18;
const HEAVY_HIT = 12;

export const FIELD_LESSONS = [
  { id: 'close-ranks', cls: 'fighter', name: 'Close Ranks',
    text: `Once a fight, use your reaction to stop up to ${COVER} damage to you or a friend within 10 feet. Triggers when a foe would deal ${HEAVY_HIT} or more or put someone down.` },
];

/** The recipient gets first refusal. Don't offer to spend a reaction on a lost cause. */
export function* closeRanks(e: Encounter, target: Creature, source: Creature, damage: number): Flow<number> {
  if ((damage < HEAVY_HIT && damage < target.hp) || damage >= target.hp + COVER) return damage;
  const amount = Math.min(COVER, damage);
  for (const c of [target, ...e.allies(target)]) {
    if (!has(c, 'close-ranks') || c.used.has('close-ranks') || !e.canReact(c)) continue;
    if (c !== target && (e.gap(c, target) > 10 || !e.sees(c, target))) continue;
    const who = c === target ? 'you' : target.name;
    const prompt = `Stop ${amount} of ${damage} damage to ${who}? ${target.hp - damage + amount} HP left if you do. Once a fight.`;
    if (!(yield* e.ask(c, 'Close Ranks', prompt))) continue;
    e.spendReaction(c);
    c.used.add('close-ranks');
    yield { event: { t: 'block', id: c.id, target: target.id, amount, source: source.id } };
    const help = c === target ? 'braces' : 'steps in for ' + target.name;
    yield e.log(`${c.name} ${help}. Close Ranks stops ${amount} damage.`, 'good');
    return damage - amount;
  }
  return damage;
}
