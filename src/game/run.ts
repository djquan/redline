import { BOONS } from '../rules/boons';
import { type Carried, MOST_HERO_POINTS, carried, carry } from '../rules/carry';
import { type Build, toCreature } from '../rules/character';
import { type Rng, SeededRng } from '../rules/core';
import type { Creature } from '../rules/creature';
import { MONSTERS, type MonsterDef, type Threat, budgetFor, rollEncounter, xpValue } from '../rules/data/monsters';
import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Goal } from '../rules/encounter';
import { type GoalKind, arrange, led } from '../rules/goals';
import type { Cast, Challenge } from '../rules/monster';
import type { Twist } from '../rules/twists';
import { SCENES, type TimeOfDay } from '../world/scenes';
import type { Aboard } from './aboard';
import { type Tally, blank, plus } from './tally';

export type Reward = { kind: 'boon'; id: string } | { kind: 'rest' } | { kind: 'supplies' } | { kind: 'end' };
export interface Stop { scene: string; time: TimeOfDay; goal: GoalKind; threat: Threat; foes: string[]; twist: Twist | null; reward: Reward }
export interface Rider { build: Build; state: Partial<Carried>; boons: string[]; }
/** One trip down the line. Everything about the stops ahead follows from the seed and how far the party has come. */
export interface Run { seed: number; /** Harder stops, with a find at every one. */ express: boolean; /** The difficulty it left with. */ challenge: Challenge; /** Set when this is the one train everybody gets on that date. */ day: string | null; cleared: number; /** Places already fought in. */ been: string[]; /** What the last stop offered, taken or not. The next one offers something else if it can. */ seen: string[]; riders: Rider[]; /** A scene between stations that isn't over. */ aboard: Aboard | null; /** What each hero has done all ride, by id. */ scores: Record<string, Tally>; /** The stop they are fighting at. */ at: number | null; /** A find nobody has taken yet. */ found: string | null }

/** A line in the logbook. `star` did the most damage, and is empty if nobody did any. */
export interface Ride { on: string; daily: boolean; express: boolean; challenge: Challenge; cleared: number; star: string; finds: string[] }

export const STATIONS = ['Gallery Place', 'Judiciary Square', 'Union Station', 'Rhode Island Avenue', 'Brookland', 'Fort Totten'];
/** The easy way and the hard way, station by station. The last one has no easy way. */
const THREAT: [Threat, Threat][] = [['low', 'moderate'], ['low', 'moderate'], ['moderate', 'severe'], ['low', 'moderate'], ['moderate', 'severe'], ['severe', 'severe']];

export type Train = 'any' | 'tonight' | 'express';
export const trainOf = (run: Run): Train => (run.express ? 'express' : run.day === null ? 'any' : 'tonight');
const harder = (t: Threat): Threat => (t === 'low' ? 'moderate' : 'severe');
export const board = (party: Build[], seed: number, day: string | null = null, express = false, challenge: Challenge = 'normal'): Run => ({ seed, day, express, challenge, cleared: 0, been: [], seen: [], aboard: {}, riders: party.map((build) => ({ build: structuredClone(build), state: {}, boons: [] })), scores: {}, at: null, found: null });
/** The date where the player is, as 2026-12-22. */
export const dateOf = (now: Date) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
export const tonight = (party: Build[], day: string, challenge?: Challenge) => board(party, Number(day.replaceAll('-', '')), day, false, challenge);
export const scoreOf = (run: Run, id: string) => run.scores[id] ?? blank();
/** Adds one fight's doings to the ride's, hero by hero. */
export function reckon(run: Run, done: Map<string, Tally>) {
  for (const { build: { id } } of run.riders) run.scores[id] = plus(scoreOf(run, id), done.get(id) ?? blank());
}
export function entry(run: Run, on: string): Ride {
  const hurt = (r: Rider) => scoreOf(run, r.build.id).damage, top = run.riders.reduce((a, b) => (hurt(b) > hurt(a) ? b : a));
  return { on, daily: run.day !== null, express: run.express, challenge: run.challenge, cleared: run.cleared, star: hurt(top) ? top.build.name : '', finds: run.riders.flatMap((r) => r.boons) };
}
export const rider = (r: Rider): Creature => { const c = toCreature(r.build); for (const b of r.boons) BOONS[b]?.grant(c); if (r.boons.length) c.finds = r.boons.flatMap((b) => BOONS[b] ?? []).map(({ name, text }) => ({ name, text })); return carry(c, r.state); };
export const over = (run: Run) => run.cleared >= STATIONS.length;

/** Where the line ends, and who has been driving. */
const TERMINUS = 'metro';
export const MOTORMAN = { name: 'The Motorman', look: MONSTER_LOOKS.motorman!, feats: ['conducts'] };

const pick = <T>(rng: Rng, from: readonly T[]): T => from[Math.floor(rng.next() * from.length)]!;

const UNDEAD = Object.values(MONSTERS).filter((m) => m.traits.includes('undead') && m.size !== 'large').sort((a, b) => b.level - a.level);
/** The strongest thing the Motorman can be without leaving a small party no chance. */
const bossFor = (size: number) => UNDEAD.find((m) => xpValue(m.level, 1) <= budgetFor('severe', size) * 0.7) ?? UNDEAD.at(-1)!;
/** Whoever is left on the last train, up to what the threat allows after the boss. */
function crew(threat: Threat, size: number, boss: MonsterDef, rng: Rng): string[] {
  const out: string[] = [], pool = UNDEAD.filter((m) => m.level < boss.level);
  for (let left = budgetFor(threat, size) - xpValue(boss.level, 1); ;) {
    const fits = pool.filter((m) => xpValue(m.level, 1) <= left);
    if (!fits.length) return out;
    const m = pick(rng, fits); out.push(m.id); left -= xpValue(m.level, 1);
  }
}

/** Who turns up at a stop, and how it's won. On the express, the Motorman's trains don't stop coming. */
export function lineup(s: Stop, express = false): { foes: Cast[]; goal: Goal } {
  const { foes, goal } = arrange(s.foes, s.goal);
  return { goal, foes: s.reward.kind === 'end' ? foes.map((f, i) => (i ? f : { ...f, ...MOTORMAN, feats: [...MOTORMAN.feats, ...(express ? ['nonstop'] : [])], hp: Math.round(MONSTERS[f.id]!.hp * 1.5) })) : foes };
}

/** The ways on from here. */
export function stops(run: Run): Stop[] {
  const rng = new SeededRng(run.seed + run.cleared * 7919), last = run.cleared === STATIONS.length - 1, taken = new Set(run.riders.flatMap((r) => r.boons));
  const heroes = run.riders.map(rider), finds = Object.keys(BOONS).filter((id) => !taken.has(id) && heroes.some((c) => BOONS[id]!.fits(c))), scenes = Object.values(SCENES), used = new Set<string>([TERMINUS, ...run.been]), goals: GoalKind[] = ['slay', 'leader', 'hold'], twists: (Twist | null)[] = run.cleared && !last ? ['dark', 'wet', 'oil', 'live', 'busker', null] : [];
  const draw = <T>(from: T[], ok: (x: T) => boolean = () => true): T | undefined => { const fits = from.filter(ok); if (!fits.length) return undefined; const x = pick(rng, fits); from.splice(from.indexOf(x), 1); return x; };
  const fresh = <T>(from: T[], id: (x: T) => string) => { const news = from.filter((x) => !run.seen.includes(id(x))); return news.length ? news : from; };
  return THREAT[run.cleared]!.slice(last ? 1 : 0).map((usual, hard) => {
    const threat = run.express ? harder(usual) : usual;
    const scene = last ? SCENES[TERMINUS]! : pick(rng, fresh(scenes.filter((s) => !used.has(s.id)), (s) => s.id)), time = pick(rng, scene.times);
    used.add(scene.id);
    if (last) { const boss = bossFor(run.riders.length); return { scene: scene.id, time, goal: 'leader', threat, foes: [boss.id, ...crew(threat, run.riders.length, boss, rng)], twist: null, reward: { kind: 'end' } }; }
    const pool = Object.values(MONSTERS).filter((m) => scene.world === 'rift' || m.world === 'both' || m.world === scene.world);
    const cost = (m: MonsterDef) => xpValue(m.level, 1), room = budgetFor(threat, run.riders.length) - Math.min(...pool.map(cost)), accompanied = pool.filter((m) => cost(m) <= room);
    const rolled = rollEncounter(accompanied.length ? accompanied : pool, threat, run.riders.length, 1, () => rng.next());
    const foes = rolled.length ? rolled : [pool.reduce((a, b) => (b.level < a.level ? b : a)).id];
    const goal: GoalKind = foes.length < 3 ? 'slay' : draw(goals, (g) => g !== 'leader' || led(foes))!;
    const find = hard || run.express ? draw(finds, (id) => !run.seen.includes(id)) ?? draw(finds) : undefined;
    const reward: Reward = find ? { kind: 'boon', id: find } : run.cleared % 2 ? { kind: 'rest' } : { kind: 'supplies' };
    return { scene: scene.id, time, goal, threat, foes, twist: draw(twists, (t) => (t === 'dark' ? scene.world !== 'rift' && (scene.indoor || time !== 'day') : t !== 'live' || scene.world === 'dc')) ?? null, reward };
  });
}

/** After a win: everyone gets up, catches half their breath, and takes what the stop had to offer. A stop where nobody went down is worth a Hero Point each. Returns whether anybody had room for theirs. */
export function clear(run: Run, heroes: Creature[]): boolean {
  const { reward, scene } = stops(run)[run.at!]!, clean = run.riders.every((r, i) => { const c = heroes[i]!; return !c.dead && c.hp > 0 && c.wounded <= (r.state.wounded ?? 0); });
  let earned = false;
  run.riders.forEach((r, i) => {
    const c = heroes[i]!, s = carried(c), dropped = c.dead || c.hp === 0;
    r.state = { ...s, hp: Math.max(1, Math.ceil((s.hp + c.maxHp) / 2)), wounded: s.wounded + (dropped ? 1 : 0), focus: c.caster?.focusMax ?? 0 };
    if (reward.kind === 'rest') r.state = { items: s.items, heroPoints: s.heroPoints };
    if (reward.kind === 'supplies') { r.state.items = { ...s.items, 'healing-potion': (s.items['healing-potion'] ?? 0) + 1 }; r.state.heroPoints = Math.min(MOST_HERO_POINTS, s.heroPoints + 1); }
    if (clean && r.state.heroPoints! < MOST_HERO_POINTS) { r.state.heroPoints!++; earned = true; }
  });
  run.seen = stops(run).flatMap((s) => [s.scene, ...(s.reward.kind === 'boon' ? [s.reward.id] : [])]);
  run.been.push(scene); run.cleared++; run.at = null; run.found = reward.kind === 'boon' ? reward.id : null;
  run.aboard = run.cleared % 2 && !over(run) ? {} : null;
  return earned;
}

/** Hands over the find. Extra Hit Points arrive already healed. */
export function give(run: Run, to: number) {
  const r = run.riders[to]!, was = rider(r).maxHp;
  r.boons.push(run.found!); run.found = null;
  if (r.state.hp !== undefined) r.state.hp += rider(r).maxHp - was;
}
