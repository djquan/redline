import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import { isHero } from '../rules/creature';
import type { Build } from '../rules/character';
import type { Encounter, GameEvent, Goal } from '../rules/encounter';
import { type Cast, type Challenge, CHALLENGES, fit } from '../rules/monster';
import type { Twist } from '../rules/twists';
import { FIGHT_RULES } from './fight-rules';
import type { FightPlan, Timeline } from './timeline';

type Spot = [number, number];
type Placed = Cast & { at: { x: number; y: number } };

export interface Drill {
  id: string;
  name: string;
  scene: string;
  seed: number;
  /** A lone student needs time to see the floor before the opposition closes. */
  soloSeed?: number;
  brief: string;
  tip: string;
  extra: string;
  note: string;
  earns: (e: Encounter, event: GameEvent) => boolean;
  opening: [Spot, Spot, Spot, Spot];
  cast: Placed[];
  goal: Goal;
  twist?: Twist;
  oilTrail?: Spot[];
}
const at = (id: string, x: number, y: number, options: Omit<Cast, 'id' | 'at'> = {}): Placed => ({ id, at: { x, y }, ...options });

export const DRILLS: Drill[] = [
  {
    id: 'cellar', name: 'Before the kettle boils', scene: 'tavern', seed: 42,
    extra: 'Clear the taproom in the first round.',
    note: 'Hob sets down a plate. “Didn’t even have to turn the eggs.”',
    earns: (e, ev) => ev.t === 'over' && e.round === 1,
    brief: 'Hob has a rat under the table and a breakfast rush in two minutes. Clear the taproom.',
    tip: 'Move up, strike, then raise a shield or step away. A third swing is much less accurate.',
    opening: [[7, 8], [7, 7], [6, 8], [6, 7]],
    cast: [at('giant-rat', 10, 8), at('giant-rat', 11, 6)],
    goal: { kind: 'slay' },
  },
  {
    id: 'parcel', name: 'Special delivery', scene: 'window', seed: 1958,
    extra: 'Finish with the courier at full health. Healing counts.',
    note: '“You ought to see the way they drive here.” He offers you a lift on the handlebars.',
    earns: (e, ev) => ev.t === 'over' && e.get('foe-0').hp === e.get('foe-0').maxHp,
    brief: 'The courier insists on going back for his bicycle. Keep him alive for three rounds.',
    tip: 'Stand beside the courier. Under Gear, use Guard Ally with Shield Block or give him a potion. More enemies arrive in rounds two and three.',
    opening: [[8, 7], [7, 7], [9, 7], [6, 7]],
    cast: [
      at('ruffian-foe', 9, 8, { name: 'The courier', guest: true, hp: 26 }),
      at('skeleton-guard', 13, 8), at('skeleton-guard', 3, 9, { round: 2 }),
      at('ghoul-stalker', 14, 4, { round: 3, hp: 10 }), at('zombie-shambler', 12, 6),
    ],
    goal: { kind: 'hold', rounds: 3, guard: 'foe-0' },
  },
  {
    id: 'river', name: 'A long way down', scene: 'bridge', seed: 17,
    extra: 'Send an enemy into the river.',
    note: 'A wet hand comes up over the side. “I’ll need a receipt for that.”',
    earns: (e, ev) => ev.t === 'plunge' && e.get(ev.id).side === 'foe',
    brief: 'The toll collectors have taken the bridge. One of them is standing very close to the edge.',
    tip: 'Try Shove under Skills before you strike. With a free hand, a shield or a shove weapon, you can push someone right over the side.',
    opening: [[6, 4], [5, 5], [7, 5], [4, 6]],
    cast: [at('bandit', 6, 3, { name: 'The toll collector', hp: 12 }), at('goblin-warrior', 9, 6), at('goblin-warrior', 11, 8)],
    goal: { kind: 'slay' },
  },
  {
    id: 'lamps', name: 'The mail must go through', scene: 'yard', seed: 846, soloSeed: 6,
    extra: 'Light both lamps without dropping an enemy.',
    note: 'The night shift waves you through. One of them salutes with a sandwich.',
    earns: (e, ev) => ev.t === 'over' && e.signaled && e.creatures.every(c => c.side !== 'foe' || c.hp > 0),
    brief: 'A letter for the last car. Turn both signals green before the night shift catches you.',
    tip: 'Tap Find to locate a lamp. Run to a square beside one and use Light signal under Gear. You can win without hurting anybody.',
    opening: [[4, 9], [5, 9], [5, 8], [4, 8]],
    cast: [at('ruffian-foe', 14, 5, { hp: 16 }), at('archer-sentry', 15, 8, { hp: 13 }), at('cultist', 13, 4, { round: 2, hp: 8 })],
    goal: { kind: 'signal' },
  },
  {
    id: 'oil', name: 'No naked flames', scene: 'carriage', seed: 29, soloSeed: 128,
    extra: 'Light the oil under Captain Wick.',
    note: 'The captain files a maintenance request. Under “cause” he writes “me”.',
    earns: (e, ev) => ev.t === 'blaze' && ev.cells.some(p => p.x === e.get('foe-0').pos.x && p.y === e.get('foe-0').pos.y),
    brief: 'Captain Wick still lights the lamps by hand. Trouble is, the bottom’s gone out of his can. Take down the captain.',
    tip: 'Follow the trail to his boots. Toss a match under Gear or use fire magic. Stay clear for two rounds. Skeletons resist the flames.',
    oilTrail: [[8, 6], [8, 7], [9, 7], [10, 7], [11, 7], [12, 7], [13, 7], [14, 7], [15, 7], [16, 7]],
    opening: [[6, 7], [5, 6], [5, 7], [4, 7]],
    cast: [at('plague-zombie', 16, 7, { name: 'Captain Wick', hp: 48 }), at('skeleton-guard', 12, 6), at('skeleton-guard', 13, 7), at('zombie-shambler', 14, 8)],
    goal: { kind: 'leader', id: 'foe-0' }, twist: 'oil',
  },
  {
    id: 'express', name: 'Mind the gap', scene: 'metro', seed: 9,
    extra: 'Give the driver his card while the express is due.',
    note: 'He reads every name twice. Then he asks which train goes to the ballpark.',
    earns: (e, ev) => ev.t === 'over' && e.retired,
    brief: 'The night driver calls a train every turn. Take him down or hand him the retirement card.',
    tip: 'Get out of the lit lane, or use Throw the switch under Gear to divert one train. Give the card under Gear from beside the driver while a train is due.',
    opening: [[1, 6], [3, 8], [3, 9], [2, 6]],
    cast: [at('skeleton-guard', 16, 7, { name: 'The Motorman', look: MONSTER_LOOKS.motorman!, feats: ['conducts', 'nonstop', 'retirement'], hp: 26 }), at('skeleton-guard', 13, 8), at('zombie-shambler', 15, 7)],
    goal: { kind: 'leader', id: 'foe-0' },
  },
  {
    id: 'crossfire', name: 'Both sides of the story', scene: 'studio', seed: 13,
    extra: 'Land a +3 Crossfire hit. Solo, finish at full health.',
    note: '“Did you hear it?” Lou asks. “You both came in on exactly the same beat.”',
    earns: (e, ev) => {
      if (ev.t === 'swing') return (ev.crossfire === 3 && ev.degree >= 2) || (ev.second?.crossfire === 3 && ev.second.degree >= 2);
      if (ev.t !== 'over') return false;
      const heroes = e.creatures.filter(isHero);
      return heroes.length === 1 && heroes[0]!.hp === heroes[0]!.maxHp;
    },
    brief: 'A heckler has got into the studio. Get him away from the microphone before he reads the shipping forecast.',
    tip: 'Choose Crossfire under Attack. Call out the heckler, end your turn and Strike with a teammate opposite you. Green squares show the +3 angle when you move. A bow works too.',
    opening: [[7, 7], [9, 7], [8, 6], [8, 8]],
    cast: [at('ruffian-foe', 8, 7, { name: 'The heckler', hp: 30 }), at('giant-rat', 13, 8), at('giant-rat', 15, 7)],
    goal: { kind: 'leader', id: 'foe-0' },
  },
];

/** Everything a drill needs travels in its ordinary Sandbox save, including the original party. */
export function drillPlan(d: Drill, party: Build[], challenge: Challenge): FightPlan {
  // The courier needs an escort for all three rounds even when just one hero signs up.
  const cast = fit(d.cast, d.id === 'parcel' ? Math.max(3, party.length) : party.length);
  return {
    ...FIGHT_RULES, drill: d.id, scene: d.scene, time: 'night', seed: party.length === 1 ? d.soloSeed ?? d.seed : d.seed, challenge, goal: d.goal,
    ...(d.twist && { twist: d.twist }),
    ...(d.oilTrail && { oilTrail: d.oilTrail.map(([x, y]) => ({ x, y })) }),
    party: party.map((build, i) => {
      const [x, y] = d.opening[i]!;
      return { build: structuredClone(build), at: { x, y } };
    }),
    foes: cast.map(f => ({ ...f, at: f.at! })),
  };
}

export type Marks = Record<string, { clear: Challenge; credit?: Challenge }>;

const best = (a: Challenge, b?: Challenge) => b && CHALLENGES[b].step > CHALLENGES[a].step ? b : a;

export function grade(marks: Marks, line: Timeline) {
  const d = line.drill;
  if (!d || line.e.winner !== 'party') return '';
  const level = line.plan.challenge ?? 'normal', old = marks[d.id];
  const clear = best(level, old?.clear);
  const credit = line.credit ? best(level, old?.credit) : old?.credit;
  marks[d.id] = credit ? { clear, credit } : { clear };
  return line.credit ? 'Extra credit! ' + d.note : 'For a star · ' + d.extra;
}
