import { FIELD_MAGIC } from './data/training';
import { rollDice } from './core';
import type { Action } from './actions';
import { momentum, parcel } from './courier';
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

const TRIP = { id: 'round-trip', cls: 'courier', name: 'Round Trip',
  text: 'Free once a fight. Return to the start of this turn’s Momentum run within one Stride. No reactions. Regain Momentum if spent.' };

export const FIELD_LESSONS = [
  ...FIELD_MAGIC.map(({ cls, id, name, text, cost }) => ({
    cls, id, name, text: text + ' Once a fight.', use: `Magic · ${cost} action${cost === 1 ? '' : 's'}`,
  })),
  { ...TRIP, use: 'Move · Free after a run' },
  { ...BELLWIRE, use: 'Attack · Hunt Prey' },
  { ...CUT, use: 'Move · 1 action' },
  { id: 'close-ranks', cls: 'fighter', name: 'Close Ranks', use: 'Reaction · When a blow lands',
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

export function roundTrip(e: Encounter, c: Creature, stopped: string | null): Action {
  const start = c.turn.returnTo;
  const route = start && !stopped && !c.used.has(TRIP.id) && e.walks(c, e.speed(c)).get(key(start));
  const dice = has(c, 'post-road') ? '1d8' : '1d6';
  return {
    id: TRIP.id, name: TRIP.name, desc: TRIP.text, group: 'move', cost: 0,
    blocked: c.used.has(TRIP.id) ? 'Used this fight' : stopped ?? (!start ? 'Build Momentum this turn first'
      : key(start) === key(c.pos) ? 'Already back at the start' : e.occupant(start, c) ? 'Start square occupied'
      : !route ? 'Cannot get back in one Stride' : null),
    aim: { kind: 'move', safe: true, walks: () => start && route ? new Map([[key(start), route]]) : new Map() },
    badge: '+' + (momentum(c)?.momentum ?? dice),
    *run() {
      if (!route || !start) return;
      c.used.add(TRIP.id);
      yield e.log(c.name + ' runs the return leg.', 'turn');
      yield* e.walk(c, route.path, { step: true, returning: true });
      if (!alive(c) || key(c.pos) !== key(start) || momentum(c)) return;
      e.apply(c, parcel(c, c, dice));
      yield e.float(c, 'Momentum +' + dice, 'good');
    },
  };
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
