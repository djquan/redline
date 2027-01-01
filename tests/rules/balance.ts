import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline, type FightPlan } from '../../src/game/timeline';
import { storyCrew, storyVictory } from '../../src/game/story-fight';
import { decide } from '../../src/rules/ai';
import { type Build } from '../../src/rules/character';
import { SeededRng } from '../../src/rules/core';
import { CLASSES } from '../../src/rules/data/options';
import { fit, spawnGroup, type Challenge } from '../../src/rules/monster';
import { PREMADES, randomBuild } from '../../src/rules/premades';
import type { DefeatChoice } from '../../src/story/director';
import { suggest } from '../../src/story/outfit';
import { equip } from '../../src/story/pack';
import { newTale, World } from '../../src/story/world';
import { SCENES, seat } from '../../src/world/scenes';
import { read, type Fight, type Play } from './reader';

/** Discover the real fights, keeping the same four transfers at different levels separate. */
export async function campaigns() {
  const cases = new Map<string, Fight>();
  for (let i = 0; i < 120; i++) {
    const trip = await read(i * 17 + 6, { fullCampaign: true, luck: i % 3 ? 0.5 : 0 });
    if (trip.problems.length) throw new Error('Story seed ' + (i * 17 + 6) + ' · ' + trip.problems.join(', '));
    for (const f of trip.fights) {
      // A quarrel with former companions only makes sense with the actual travelling party.
      if (f.foes.some(c => c.build)) continue;
      const id = [f.level, f.scene, JSON.stringify(f.goal), JSON.stringify(f.gatherAt), f.twist, ...f.foes.map(c => [c.id, c.hp, c.hpByParty, c.easeBy, c.round, c.soloRound, c.guest, c.feats].join('/'))].join('.');
      if (!cases.has(id)) cases.set(id, f);
    }
  }
  return [...cases.values()].sort((a, b) => a.level - b.level || a.scene.localeCompare(b.scene));
}

/** Compare default level choices at full HP without loot, cooking or friendship bonuses.
 * Use the party’s last meeting point or the scene’s start squares. Guests keep their authored positions when free. */
export function trialPlan(f: Fight, team: Build[], seed: number, challenge: Challenge): FightPlan {
  const w = new World(newTale(team[0]!));
  for (let i = 1; i < f.level; i++) w.grow({});
  return seatTrial(f, team.map(b => ({ build: w.grown(b), ...(team.length === 1 && { single: true as const }) })), seed, challenge);
}

function seatTrial(f: Fight, team: Omit<FightPlan['party'][number], 'at'>[], seed: number, challenge: Challenge): FightPlan {
  const rng = new SeededRng(seed), scene = SCENES[f.scene]!, roll = () => rng.next();
  const taken = seat(scene, 'party', team.map(() => 1), roll, [], f.gatherAt);
  const party = team.map((hero, i) => ({ ...hero, at: taken[i]! }));
  const cast = fit(f.foes, party.length, f.level), bodies = spawnGroup(cast);
  for (const side of ['foe', 'party'] as const) {
    const group = bodies.filter(b => b.side === side);
    const assigned = group.map(b => cast[bodies.indexOf(b)]?.at);
    const marks = seat(scene, side === 'foe' ? 'foes' : 'party', group.map(b => b.size === 'large' ? 2 : 1), roll, taken, { assigned });
    for (const [i, body] of group.entries()) body.pos = marks[i]!;
    taken.push(...marks);
  }
  return { sets: true, ...FIGHT_RULES, scene: f.scene, time: f.time, goal: f.goal, twist: f.twist, challenge, party, seed, foes: cast.map((c, i) => ({ ...c, at: bodies[i]!.pos })) };
}

export function playTrial(plan: FightPlan) {
  const t = new Timeline(plan);
  let down = 0, actions = 0, steps = 0;
  while (!('winner' in t.step)) {
    if (++steps > 30_000) throw new Error(`Fight stalled in ${plan.scene}, seed ${plan.seed}`);
    if ('event' in t.step) {
      const ev = t.step.event;
      if (ev.t === 'down' && t.heroes.some(c => c.id === ev.id)) down++;
      t.proceed();
      continue;
    }
    const { ask } = t.step;
    const answer = ask.kind === 'turn' ? decide(t.e, t.e.get(ask.id)) : true;
    if (!t.canAnswer(answer)) throw new Error(`Illegal decision in ${plan.scene}, seed ${plan.seed}: ${JSON.stringify(answer)}`);
    if (ask.kind === 'turn') actions++;
    t.answer(answer);
  }
  return { timeline: t, win: t.step.winner === 'party', down, rounds: t.e.round, actions };
}

type JourneyMode = 'journeys' | 'geared' | 'newest' | 'outfit';

export function journeyOutfit(world: World, mode: JourneyMode) {
  if (mode === 'journeys') return world;
  const dressed = new World({ ...world.tale, equipped: { ...world.tale.equipped } });
  const heroes = dressed.party();
  if (mode === 'outfit') {
    for (const { hero, items } of suggest(dressed.tale, heroes)) {
      for (const { id } of items) equip(dressed.tale, hero, id);
    }
  } else {
    const bag = dressed.tale.pack ?? [];
    for (const { id } of mode === 'newest' ? [...bag].reverse() : bag) {
      if (!dressed.tale.equipped?.[id]) heroes.some(hero => equip(dressed.tale, hero, id));
    }
  }
  return dressed;
}

export async function measure(runs: number, match: string, mode: 'sizes' | 'classes' | 'difficulty' | JourneyMode) {
  if (mode !== 'sizes' && mode !== 'classes' && mode !== 'difficulty') return journeys(runs, match, mode);
  const groups = mode === 'classes' ? Object.keys(CLASSES) : mode === 'difficulty' ? ['easy', 'normal', 'hard'] as const : [1, 2, 3, 4];
  const fights = (await campaigns()).filter(f => f.scene.includes(match));
  if (!fights.length) throw new Error('No fights matched ' + match);
  console.log(['level', 'scene', 'foe', 'goal', 'group', 'runs', 'wins', 'knockdowns', 'rounds/game', 'decisions/game', 'caps'].join('\t'));
  for (const f of fights) for (const group of groups) {
    let wins = 0, down = 0, rounds = 0, caps = 0, actions = 0;
    for (let i = 0; i < runs; i++) {
      const seed = 31 * i + 5, rng = new SeededRng(seed);
      const cls = typeof group === 'string' && Object.hasOwn(CLASSES, group) ? group : undefined;
      const team = cls ? [randomBuild('you', () => rng.next(), { cls })] : PREMADES.slice(0, typeof group === 'number' ? group : 4);
      const challenge = group === 'hard' || group === 'easy' ? group : 'normal';
      const result = playTrial(trialPlan(f, team, seed, challenge));
      wins += Number(result.win); down += result.down; actions += result.actions;
      rounds += result.rounds; caps += Number(result.rounds >= 60);
    }
    const lead = f.foes.find(x => !x.guest)!;
    const variant = lead.feats?.includes('slow-reel') ? ' (free return)' : lead.feats?.includes('timetable') ? ' (express)' : '';
    console.log([f.level, f.scene, lead.id + variant, f.goal?.kind ?? 'slay', group, runs, wins, down, (rounds / runs).toFixed(2), (actions / runs).toFixed(2), caps].join('\t'));
  }
}

export interface Observation {
  fight: Fight;
  seed: number;
  attempt: number;
  result: ReturnType<typeof playTrial>;
  yieldTo?: DefeatChoice;
}

export class Stranded extends Error {}
const attempts = 5;

/** Run real encounters with the party the reader recruited and the choices it
 * made so far. Start at the scene's marks, without the player's free-roam moves.
 * A defeat costs a new roll. Never turn an unwinnable fight into a scripted win. */
export function travellingParty(seed: number, observe: (trial: Observation) => void, mode: JourneyMode = 'journeys'): Play {
  const rng = new SeededRng(seed);
  return (fight, world, luck, defeat) => {
    const party = storyCrew(journeyOutfit(world, mode), luck);
    for (let falls = 0; falls < attempts; falls++) {
      const roll = Math.floor(rng.next() * 2 ** 31);
      const result = playTrial(seatTrial(fight, party, roll, 'normal'));
      const attempt = falls + 1;
      const yieldTo = !result.win && (defeat === 'let-go' || attempt === attempts) ? defeat : undefined;
      observe({ fight, seed: roll, attempt, result, yieldTo });
      if (result.win) return storyVictory(world, result.timeline, fight.chapter, falls, defeat);
      if (yieldTo) return { yielded: true, falls: attempt, fallen: [], living: 0 };
    }
    throw new Stranded('Lost five times at ' + fight.chapter);
  };
}

async function journeys(runs: number, match: string, mode: JourneyMode) {
  let stranded = 0;
  const concessions = new Map<DefeatChoice, number>();
  console.log(['story', 'level', 'scene', 'foe', 'goal', 'size', 'hero', 'boons', 'attempt', 'win', 'knockdowns', 'rounds', 'actions', 'hp%', 'battle'].join('\t'));
  for (let i = 0; i < runs; i++) {
    const seed = i * 17 + 6;
    const play = travellingParty(seed, ({ fight: f, seed: roll, attempt, result, yieldTo }) => {
      if (yieldTo) concessions.set(yieldTo, (concessions.get(yieldTo) ?? 0) + 1);
      if (!f.scene.includes(match)) return;
      const { heroes, plan } = result.timeline;
      const hp = Math.round(100 * heroes.reduce((n, c) => n + c.hp, 0) / heroes.reduce((n, c) => n + c.maxHp, 0));
      console.log([seed, f.level, f.scene, f.foes.find(x => !x.guest)?.id, f.goal?.kind ?? 'slay', plan.party.length,
        plan.party[0]!.build.cls, plan.party.flatMap(p => p.boons ?? []).length,
        attempt, Number(result.win), result.down, result.rounds, result.actions, hp, roll].join('\t'));
    }, mode);
    try {
      const trip = await read(seed, { fullCampaign: true, play });
      if (trip.problems.length) throw new Error('Story seed ' + seed + ' · ' + trip.problems.join(', '));
    } catch (e) {
      if (!(e instanceof Stranded)) throw e;
      stranded++;
    }
  }
  for (const [choice, count] of concessions) console.error(choice + ' chosen after defeat ' + count + (count === 1 ? ' time.' : ' times.'));
  console.error(runs - stranded + ' of ' + runs + ' complete. ' + stranded + ' stopped after five defeats.');
}
