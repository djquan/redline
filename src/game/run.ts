import { BOONS } from '../rules/boons';
import { type Carried, MOST_HERO_POINTS, carried, carry } from '../rules/carry';
import { type Build, toCreature } from '../rules/character';
import { type Rng, SeededRng } from '../rules/core';
import type { Creature } from '../rules/creature';
import { MONSTERS, type Threat, rollEncounter } from '../rules/data/monsters';
import type { GoalKind } from '../rules/goals';
import { SCENES, type TimeOfDay } from '../world/scenes';
import { type Tally, blank, plus } from './tally';

export type Reward = { kind: 'boon'; id: string } | { kind: 'rest' } | { kind: 'supplies' } | { kind: 'end' };
export interface Stop { scene: string; time: TimeOfDay; goal: GoalKind; threat: Threat; foes: string[]; reward: Reward }
export interface Rider { build: Build; state: Partial<Carried>; boons: string[]; }
/** One trip down the line. Everything about the stops ahead follows from the seed and how far the party has come. */
export interface Run { seed: number; /** Set when this is the one train everybody gets on that date. */ day: string | null; cleared: number; riders: Rider[]; /** What each hero has done all ride, by id. */ scores: Record<string, Tally>; /** The stop they are fighting at. */ at: number | null; /** A find nobody has taken yet. */ found: string | null }

/** A line in the logbook. `star` did the most damage, and is empty if nobody did any. */
export interface Ride { on: string; daily: boolean; cleared: number; star: string; finds: string[] }

export const STATIONS = ['Friendship Heights', 'Tenleytown', 'Van Ness', 'Cleveland Park', 'Woodley Park', 'Dupont Circle'];
/** The easy way and the hard way, station by station. The last one has no easy way. */
const THREAT: [Threat, Threat][] = [['low', 'moderate'], ['low', 'moderate'], ['moderate', 'severe'], ['low', 'moderate'], ['moderate', 'severe'], ['severe', 'severe']];

export const board = (party: Build[], seed: number, day: string | null = null): Run => ({ seed, day, cleared: 0, riders: party.map((build) => ({ build: structuredClone(build), state: {}, boons: [] })), scores: {}, at: null, found: null });
/** The date where the player is, as 2026-12-22. */
export const dateOf = (now: Date) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
export const tonight = (party: Build[], day: string) => board(party, Number(day.replaceAll('-', '')), day);
export const scoreOf = (run: Run, id: string) => run.scores[id] ?? blank();
/** Adds one fight's doings to the ride's, hero by hero. */
export function reckon(run: Run, done: Map<string, Tally>) {
  for (const { build: { id } } of run.riders) run.scores[id] = plus(scoreOf(run, id), done.get(id) ?? blank());
}
export function entry(run: Run, on: string): Ride {
  const hurt = (r: Rider) => scoreOf(run, r.build.id).damage, top = run.riders.reduce((a, b) => (hurt(b) > hurt(a) ? b : a));
  return { on, daily: run.day !== null, cleared: run.cleared, star: hurt(top) ? top.build.name : '', finds: run.riders.flatMap((r) => r.boons) };
}
export const rider = (r: Rider): Creature => { const c = toCreature(r.build); for (const b of r.boons) BOONS[b]?.grant(c); return carry(c, r.state); };
export const over = (run: Run) => run.cleared >= STATIONS.length;

const pick = <T>(rng: Rng, from: readonly T[]): T => from[Math.floor(rng.next() * from.length)]!;

/** The ways on from here. */
export function stops(run: Run): Stop[] {
  const rng = new SeededRng(run.seed + run.cleared * 7919), last = run.cleared === STATIONS.length - 1, taken = new Set(run.riders.flatMap((r) => r.boons));
  const heroes = run.riders.map(rider), scenes = Object.values(SCENES), used = new Set<string>();
  return THREAT[run.cleared]!.slice(last ? 1 : 0).map((threat, hard) => {
    const scene = pick(rng, scenes.filter((s) => !used.has(s.id)));
    used.add(scene.id);
    const pool = Object.values(MONSTERS).filter((m) => scene.world === 'rift' || m.world === 'both' || m.world === scene.world);
    const rolled = rollEncounter(pool, threat, run.riders.length, 1, () => rng.next()), foes = rolled.length ? rolled : [pool.reduce((a, b) => (b.level < a.level ? b : a)).id];
    const goal: GoalKind = foes.length < 3 ? 'slay' : last ? 'leader' : pick(rng, ['slay', 'slay', 'leader', 'hold'] as const);
    const finds = Object.keys(BOONS).filter((id) => !taken.has(id) && heroes.some((c) => BOONS[id]!.fits(c)));
    const reward: Reward = last ? { kind: 'end' } : hard && finds.length ? { kind: 'boon', id: pick(rng, finds) } : run.cleared % 2 ? { kind: 'rest' } : { kind: 'supplies' };
    return { scene: scene.id, time: pick(rng, scene.times), goal, threat, foes, reward };
  });
}

/** After a win: everyone gets up, catches half their breath, and takes what the stop had to offer. */
export function clear(run: Run, heroes: Creature[]) {
  const { reward } = stops(run)[run.at!]!;
  run.riders.forEach((r, i) => {
    const c = heroes[i]!, s = carried(c), dropped = c.dead || c.hp === 0;
    r.state = { ...s, hp: Math.max(1, Math.ceil((s.hp + c.maxHp) / 2)), wounded: s.wounded + (dropped ? 1 : 0), focus: c.caster?.focusMax ?? 0 };
    if (reward.kind === 'rest') r.state = { items: s.items, heroPoints: s.heroPoints };
    if (reward.kind === 'supplies') { r.state.items = { ...s.items, 'healing-potion': (s.items['healing-potion'] ?? 0) + 1 }; r.state.heroPoints = Math.min(MOST_HERO_POINTS, s.heroPoints + 1); }
  });
  run.cleared++; run.at = null; run.found = reward.kind === 'boon' ? reward.id : null;
}

export function give(run: Run, to: number) { run.riders[to]!.boons.push(run.found!); run.found = null; }
