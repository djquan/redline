import { boosted, parseDice, rollDice } from './core';
import { type Creature, alive } from './creature';
import type { Encounter, Flow } from './encounter';
import { key } from './grid';
import { castingLevel, spellRank } from './progression';

export function fireRayPower(level: number, feats?: ReadonlySet<string>) {
  const rank = spellRank(level), flat = feats?.has('burn-it') ? 1 : 0;
  return { rank, impact: `${2 * rank}d6`, ground: boosted(`${rank}d6`, { flat }) };
}

export function fireRayText(level: number, feats?: ReadonlySet<string>) {
  const { impact, ground } = fireRayPower(level, feats);
  const hit = feats?.has('burn-it') ? impact + '+1' : impact;
  return `Spell attack for ${hit} fire. Even a miss lights the target’s space unless you critically fail. Until the end of their next turn, anyone ending a turn there takes ${ground} fire.`;
}

export interface RayFire {
  source: string;
  target: string;
  cells: string[];
  rank: number;
  dice: string;
}

export function* lightGround(e: Encounter, caster: Creature, target: Creature): Flow {
  const { rank, ground } = fireRayPower(castingLevel(caster), caster.feats);
  const cells = e.cells(target);
  e.rayFires.push({ source: caster.id, target: target.id, cells: cells.map(key), rank, dice: ground });
  yield e.log(`Fire Ray lights the ground under ${target.name}. End a turn there and take ${ground} fire.`, 'magic');
  yield* e.ignite(cells);
}

/** Duplicate spells use the highest rank, then the most recent casting. */
function fireAt(e: Encounter, c: Creature, at = c.pos) {
  if (!e.rayFires.length) return;
  const cells = e.cells(c, at).map(key);
  let best: RayFire | undefined;
  for (const fire of e.rayFires) {
    if ((!best || fire.rank >= best.rank) && cells.some(cell => fire.cells.includes(cell))) best = fire;
  }
  return best;
}

export function fireRisk(e: Encounter, c: Creature, at = c.pos) {
  const fire = fireAt(e, c, at);
  if (!fire) return;
  const { count, faces, bonus } = parseDice(fire.dice);
  if (e.soak(c, [{ type: 'fire', amount: count * faces + bonus }]).total) return fire.dice;
}

export function* burnAtTurnEnd(e: Encounter, c: Creature): Flow {
  const fire = fireAt(e, c);
  if (!fire || !alive(c)) return;
  const amount = rollDice(e.rng, fire.dice);
  yield* e.harm(c, [{ type: 'fire', amount, label: 'burning ground' }], e.get(fire.source), { magical: true });
}
