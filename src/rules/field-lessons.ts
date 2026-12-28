import { rollDice } from './core';
import type { Action } from './actions';
import { key, type Pt } from './grid';
import { type Creature, alive, has } from './creature';
import type { Encounter, Flow } from './encounter';

const COVER = 18;
const HEAVY_HIT = 12;

const CUT = { id: 'cut-through', cls: 'rogue', name: 'Cut Through',
  text: 'Move up to 20 feet through foes without provoking reactions. Leave each foe you cross off-guard until your next turn. Once a fight.' };

export const BELLWIRE = { id: 'bellwire', cls: 'ranger', name: 'Bellwire',
  text: 'Your first Hunt Prey each fight sets a bell. −4 to that foe’s next Strike. If it misses, the foe takes 3d6 sonic damage.' };

export function* ringBell(e: Encounter, foe: Creature, source: string): Flow {
  if (!alive(foe)) return;
  const ranger = e.get(source);
  yield { event: { t: 'bellwire', id: foe.id } };
  yield e.log(foe.name + ' trips ' + ranger.name + '’s Bellwire.', 'good');
  yield* e.harm(foe, [{ type: 'sonic', amount: rollDice(e.rng, '3d6') }], ranger);
}

export const FIELD_LESSONS = [
  BELLWIRE,
  CUT,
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

export function crossedFoes(e: Encounter, c: Creature, path: Pt[]) {
  const crossed = new Set<Creature>();
  for (const p of path.slice(1, -1)) {
    const foe = e.occupant(p, c);
    if (foe && foe.side !== c.side && alive(foe) && !e.immuneTo(foe, 'off-guard')) crossed.add(foe);
  }
  return [...crossed];
}

export function cutThrough(e: Encounter, c: Creature, blocked: string | null): Action {
  const walks = () => e.walks(c, 20, c.pos, c.turn.diagonal, true);
  return {
    id: CUT.id, name: CUT.name, desc: CUT.text, group: 'move', cost: 1,
    blocked: c.used.has(CUT.id) ? 'Used this fight' : blocked,
    aim: { kind: 'move', safe: true, walks },
    *run({ point }) {
      const { path } = walks().get(key(point!))!;
      const crossed = crossedFoes(e, c, path);
      c.used.add(CUT.id);
      yield e.log(c.name + ' cuts through the line.', 'turn');
      yield* e.walk(c, path, { step: true, vault: true });
      if (!alive(c)) return;
      for (const x of crossed) yield* e.afflict(x, 'off-guard', 1, c, { when: 'start', who: c.id, turns: 1 });
    },
  };
}

/** Leave as many fresh openings as possible, but have a target in reach on landing. */
export function vaultRoute(e: Encounter, c: Creature, move: Action): Pt | undefined {
  if (move.aim.kind !== 'move') return;
  let score = 0, best: Pt | undefined;
  for (const { path, cost } of move.aim.walks().values()) {
    const at = path.at(-1)!;
    if (path.length < 3 || path.slice(1).some(p => e.burning(c, p)) || e.inLane(c, at) || e.playback.danger(c, at)) continue;
    const exposed = crossedFoes(e, c, path).filter(x => !e.offGuardReason(x, c, c.attacks[0]));
    if (!exposed.some(x => e.inReach(c, x, 5, at))) continue;
    const gain = exposed.length * 25 - cost;
    if (gain > score) { score = gain; best = at; }
  }
  return best;
}
