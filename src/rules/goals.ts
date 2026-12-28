import { MONSTERS } from './data/monsters';
import type { Goal } from './encounter';
import type { Cast } from './monster';

/** Arranged encounters can be played on any field. The trolley needs its own rail bed. */
export type GoalKind = Exclude<Goal['kind'], 'trolley'>;
export const GOALS: Record<GoalKind, { name: string; about: string }> = {
  relay: { name: 'Run the cable', about: 'Under Gear, take the gold plug and connect it beside the blue socket. Pass it to another hero or defeat all foes.' },
  signal: { name: 'Light the way', about: 'Reach both gold signals. Spend one action under Gear beside each lamp, or defeat the opposition.' },
  slay: { name: 'Clear them out', about: 'Drop everyone. The last of a big group may run.' },
  leader: { name: 'Stop the leader', about: 'The fight ends when the strongest foe falls.' },
  winch: { name: 'Raise the gate', about: 'End two rounds with a conscious hero on any blue winch square, or defeat every foe.' },
  hold: { name: 'Hold out', about: 'Last five rounds. Half of them arrive late.' },
};
const HOLD_ROUNDS = 5;
const byRank = (a: string, b: string) => MONSTERS[b]!.level - MONSTERS[a]!.level || MONSTERS[b]!.hp - MONSTERS[a]!.hp;
/** Whether one of them stands out enough to be the leader. */
export const led = (ids: string[]) => { const [first, ...rest] = [...ids].sort(byRank).map((id) => MONSTERS[id]!); return !!first && rest.every((x) => first.level > x.level && first.hp > x.hp); };

/** Turns a list of foes into a fight with a way to win it. The leader comes first; late arrivals come last. */
export function arrange(ids: string[], kind: GoalKind): { foes: Cast[]; goal: Goal } {
  const ranked = [...ids].sort(byRank);
  if (kind === 'leader') return { foes: ranked.map((id) => ({ id })), goal: { kind, id: 'foe-0' } };
  if (kind === 'hold') { const first = Math.ceil(ids.length / 2); return { foes: ids.map((id, i) => ({ id, round: i < first ? 1 : 2 + ((i - first) % 3) })), goal: { kind, rounds: HOLD_ROUNDS } }; }
  return { foes: ids.map((id) => ({ id })), goal: { kind } };
}
