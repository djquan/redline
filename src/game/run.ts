import { STATIONS } from './stations';
import { stampJob, type NightJob, type Result as JobResult } from './jobs';
import { STAMPS, type Stamps } from '../rules/stamps';
import { activeSets } from '../rules/sets';
import type { Passenger } from './passengers';
import { claimant, type Answer, type Claim } from './claims';
import { BOONS, FINDS } from '../rules/boons';
import { type Carried, MOST_HERO_POINTS, carried, carry, restoreSpell } from '../rules/carry';
import { type Build, toCreature } from '../rules/character';
import { type Rng, SeededRng } from '../rules/core';
import type { Creature } from '../rules/creature';
import { MONSTERS, type MonsterDef, type Threat, THREATS, budgetFor, encounterRoll, threatOf, xpValue } from '../rules/data/monsters';
import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Goal } from '../rules/encounter';
import { type GoalKind, arrange, led } from '../rules/goals';
import type { Cast, Challenge } from '../rules/monster';
import type { Twist } from '../rules/twists';
import { SCENES, type TimeOfDay } from '../world/scenes';
import type { Loan } from './locker';
import type { Formation } from './formation';
import type { Aboard } from './aboard';
import { REQUIRED, type Signer, signerAt } from './retirement';
import { type Tally, blank, plus } from './tally';

export type Reward = { kind: 'boon'; id: string } | { kind: 'rest' } | { kind: 'supplies' } | { kind: 'end' };
export interface Stop { lateCrew?: { round: number; driverHp: number }; doubles?: Build[]; signer?: Signer; cardReady?: boolean; scene: string; time: TimeOfDay; goal: GoalKind; threat: ReturnType<typeof threatOf>; foes: string[]; twist: Twist | null; reward: Reward }
export interface Rider { stamps?: Stamps; single?: true; build: Build; state: Partial<Carried>; boons: string[]; }
export interface Recovery {
  hp: number; left: number; healed: number;
  spells: number; restored: number; used: number; found: number;
  wounds: number; shield: number; points: number;
}

export function castings(c: Creature) {
  const k = c.caster;
  return k ? (k.kind === 'prepared' ? k.spells.length - k.spent.length : k.slots) + (k.font?.left ?? 0) : 0;
}

/** Record the fight and the platform separately. Spending and gaining a potion can cancel out. */
function recovery(before: Creature, end: Creature, after: Creature): Recovery {
  const flasks = (c: Creature) => c.items['healing-potion'] ?? 0;
  const shield = (c: Creature) => (c.shield ?? c.altShield)?.hp ?? 0;
  const left = end.dead ? 0 : end.hp;
  return {
    hp: before.hp, left, healed: after.hp - left,
    spells: Math.max(0, castings(before) - castings(end)), restored: Math.max(0, castings(after) - castings(end)),
    used: Math.max(0, flasks(before) - flasks(end)), found: Math.max(0, flasks(after) - flasks(end)),
    wounds: after.wounded - before.wounded, shield: shield(after) - shield(before), points: after.heroPoints - before.heroPoints,
  };
}

/** One trip down the line. Everything about the stops ahead follows from the seed and how far the party has come. */
export interface Run {
  job?: NightJob;
  locker?: Loan;
  claim?: Claim;
  passenger?: Passenger;
  formation?: Formation;
  /** Last win, in rider order, before gifts and decisions on board. */
  last?: Recovery[];
  /** Whose name the people on the other train know. */
  other?: string;
  /** Indices of the stations where the retirement card was signed. Absent on earlier rides. */
  signatures?: number[];
  seed: number; /** Harder stops, with a find at every one. */ express: boolean; /** The difficulty it left with. */ challenge: Challenge; /** Set when this is the one train everybody gets on that date. */ day: string | null; cleared: number; /** Places already fought in. */ been: string[]; /** What the last stop offered, taken or not. The next one offers something else if it can. */ seen: string[]; riders: Rider[]; /** A scene between stations that isn't over. */ aboard: Aboard | null; /** What each hero has done all ride, by id. */ scores: Record<string, Tally>; /** The stop they are fighting at. */ at: number | null; /** A find nobody has taken yet. */ found: string | null }

/** A line in the logbook. `star` did the most damage, and is empty if nobody did any. */
export interface Ride { job?: NightJob; claim?: Claim; seed?: number; passenger?: Passenger; other?: string; retired?: boolean; on: string; daily: boolean; express: boolean; challenge: Challenge; cleared: number; star: string; finds: string[] }

export { STATIONS };
/** The easy way and the hard way, station by station. The last one has no easy way. */
const THREAT: [Threat, Threat][] = [['low', 'moderate'], ['low', 'moderate'], ['moderate', 'severe'], ['low', 'moderate'], ['moderate', 'severe'], ['severe', 'severe']];

export type Train = 'any' | 'tonight' | 'express';
export const trainOf = (run: Run): Train => (run.express ? 'express' : run.day === null ? 'any' : 'tonight');
const harder = (t: Threat): Threat => (t === 'low' ? 'moderate' : 'severe');
export const board = (party: Build[], seed: number, day: string | null = null, express = false, challenge: Challenge = 'normal'): Run => ({ seed, day, express, challenge, signatures: [], cleared: 0, been: [], seen: [], aboard: {}, riders: party.map((build) => ({ ...(party.length === 1 && { single: true as const }), build: structuredClone(build), state: {}, boons: [] })), scores: {}, at: null, found: null });
/** The date where the player is, as 2026-12-22. */
export const dateOf = (now: Date) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
export const tonight = (party: Build[], day: string, challenge?: Challenge) => board(party, Number(day.replaceAll('-', '')), day, false, challenge);
export const scoreOf = (run: Run, id: string) => run.scores[id] ?? blank();
/** Adds one fight's doings to the ride's, hero by hero. */
export function reckon(run: Run, done: Map<string, Tally>) {
  for (const { build: { id } } of run.riders) run.scores[id] = plus(scoreOf(run, id), done.get(id) ?? blank());
}
export function entry(run: Run, on: string, retired = false): Ride {
  const hurt = (r: Rider) => scoreOf(run, r.build.id).damage, top = run.riders.reduce((a, b) => (hurt(b) > hurt(a) ? b : a));
  return { seed: run.seed, ...(run.job && { job: structuredClone(run.job) }), ...(run.claim?.answer && { claim: { ...run.claim } }), ...(run.passenger && { passenger: structuredClone(run.passenger) }), ...(run.other && { other: run.other }), ...(retired && { retired }), on, daily: run.day !== null, express: run.express, challenge: run.challenge, cleared: run.cleared, star: hurt(top) ? top.build.name : '', finds: run.riders.flatMap((r) => r.boons) };
}
export function reboard(ride: Ride, party: Build[]): Run | undefined {
  if (ride.seed === undefined) return;
  const run = board(party, ride.seed, ride.daily ? ride.on : null, ride.express, ride.challenge);
  if (ride.job && !ride.daily) run.job = { id: ride.job.id, stops: [] };
  return run;
}

export const rider = (r: Rider) => prepareRider(r, true);

/** A fight already underway in an older save keeps its original equipment effects. */
export function prepareRider(r: Rider, sets: boolean): Creature {
  const c = toCreature(r.build);
  if (r.single) c.feats.add('single-fare');
  for (const b of r.boons) BOONS[b]?.grant(c);
  if (r.boons.length) {
    c.finds = r.boons.flatMap(b => BOONS[b] ?? []).map(({ name, text }) => ({ name, text }));
    if (sets) for (const set of activeSets(r.boons)) {
      set.grant(c);
      c.finds.push({ name: set.name + ' · Set bonus', text: set.text });
    }
    for (const id of r.boons) {
      const key = r.stamps?.[id];
      if (!key) continue;
      const stamp = STAMPS[key];
      stamp.grant(c);
      c.finds.push({ name: BOONS[id]!.name + ' · ' + stamp.name, text: stamp.text });
    }
  }
  return carry(c, r.state);
}
/** Conversations and a find from a cleared stop belong to that platform until the next tickets appear. */
export const platformIndex = (run: Run) => run.cleared > 0 && (run.aboard || run.found) ? run.cleared - 1 : run.cleared;

export function resumeLabel(run: Run) {
  const here = platformIndex(run);
  const location = here < run.cleared ? `After ${STATIONS[here]}, next` : `${STATIONS[here]},`;
  return `${location} stop ${run.cleared + 1} of ${STATIONS.length}`;
}

export const over = (run: Run) => run.cleared >= STATIONS.length;

/** Decide the ending after posting rewards. The logbook counts everybody, even riders who fell. */
export function finishStop(run: Run, heroes: readonly Creature[], winner: 'party' | 'foe', previousBest: number) {
  const won = winner === 'party' && over(run);
  const standing = won ? heroes.filter(c => c.hp > 0 && !c.dead) : [];
  // The actor at the gate needs a stable id even when two riders share a name.
  const first = standing.sort((a, b) => scoreOf(run, b.id).damage - scoreOf(run, a.id).damage)[0];
  return {
    done: winner === 'foe' || won,
    opened: won && previousBest < STATIONS.length,
    farthest: Math.max(previousBest, run.cleared),
    star: first ? { id: first.id, name: first.name } : null,
  };
}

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
  if (s.doubles) return {
    goal: { kind: 'slay' },
    foes: s.doubles.map(build => ({
      id: 'echo', echoOf: build.id, build, name: 'The other ' + build.name,
      look: { ...build.look, cloth: '#6674ad', accent: '#baf4ff', skin: '#b8c9db', hair: '#daeaff' },
      hp: Math.ceil(toCreature(build).maxHp * 0.7),
    })),
  };
  const { foes, goal } = arrange(s.foes, s.goal);
  if (s.reward.kind !== 'end') return { goal, foes };
  const driver = foes[0]!, crew = foes.slice(1);
  const hp = s.lateCrew?.driverHp ?? Math.round(MONSTERS[driver.id]!.hp * 1.5);
  const feats = [...MOTORMAN.feats, ...(express ? ['nonstop'] : []), ...(s.cardReady ? ['retirement'] : [])];
  if (s.lateCrew) for (const member of crew) member.round = s.lateCrew.round;
  return { goal, foes: [{ ...driver, ...MOTORMAN, feats, hp }, ...crew] };
}

/** The ways on from here. */
export function stops(run: Run): Stop[] {
  const rng = new SeededRng(run.seed + run.cleared * 7919), last = run.cleared === STATIONS.length - 1, taken = new Set(run.riders.flatMap((r) => r.boons));
  if (run.claim) taken.add(run.claim.item);
  const heroes = run.riders.map(rider), finds = FINDS.filter((id) => !taken.has(id) && heroes.some((c) => BOONS[id]!.fits(c))), scenes = Object.values(SCENES).filter(s => !s.sideTrip), used = new Set<string>([TERMINUS, ...run.been]), goals: GoalKind[] = ['slay', 'leader', 'hold'], twists: (Twist | null)[] = run.cleared && !last ? ['dark', 'wet', 'oil', 'live', 'busker', null] : [];
  const rating = (foes: string[]) => threatOf(foes.reduce((sum, id) => sum + xpValue(MONSTERS[id]!.level, 1), 0), heroes.length);
  const draw = <T>(from: T[], ok: (x: T) => boolean = () => true): T | undefined => { const fits = from.filter(ok); if (!fits.length) return undefined; const x = pick(rng, fits); from.splice(from.indexOf(x), 1); return x; };
  const fresh = <T>(from: T[], id: (x: T) => string) => { const news = from.filter((x) => !run.seen.includes(id(x))); return news.length ? news : from; };
  return THREAT[run.cleared]!.slice(last ? 1 : 0).map((usual, hard) => {
    const threat = run.express ? harder(usual) : usual;
    const scene = last ? SCENES[TERMINUS]! : pick(rng, fresh(scenes.filter((s) => !used.has(s.id)), (s) => s.id)), time = pick(rng, scene.times);
    used.add(scene.id);
    if (last) {
      const boss = bossFor(heroes.length), foes = [boss.id, ...crew(threat, heroes.length, boss, rng)];
      const cardReady = (run.signatures?.length ?? 0) >= REQUIRED;
      // At three seats the driver goes up a level. Leave a round to close the distance.
      const lateCrew = heroes.length >= 3 && !run.express && run.day === null && run.challenge !== 'hard'
        ? { round: 2, driverHp: Math.round(boss.hp * (heroes.length === 3 ? 1.1 : 1.35)) } : undefined;
      return { ...(lateCrew && { lateCrew }), ...(cardReady && { cardReady }), scene: scene.id, time, goal: 'leader', threat: rating(foes), foes, twist: null, reward: { kind: 'end' } };
    }
    const pool = Object.values(MONSTERS).filter((m) => scene.world === 'rift' || m.world === 'both' || m.world === scene.world);
    const cost = (m: MonsterDef) => xpValue(m.level, 1), room = budgetFor(threat, run.riders.length) - Math.min(...pool.map(cost)), accompanied = pool.filter((m) => cost(m) <= room);
    let roll = encounterRoll(accompanied, threat, heroes.length, 1);
    // Try the whole pool, then the closest cheaper tier. Solo Low is below even the weakest foe.
    for (let i = THREATS.indexOf(threat); !roll && i >= 0; i--) roll = encounterRoll(pool, THREATS[i]!, heroes.length, 1);
    const foes = roll ? roll(() => rng.next()) : [pool.reduce((a, b) => (b.level < a.level ? b : a)).id];
    const goal: GoalKind = foes.length < 3 ? 'slay' : draw(goals, (g) => g !== 'leader' || led(foes))!;
    const find = hard || run.express ? draw(finds, (id) => !run.seen.includes(id)) ?? draw(finds) : undefined;
    const reward: Reward = find ? { kind: 'boon', id: find } : run.cleared % 2 ? { kind: 'rest' } : { kind: 'supplies' };
    const signer = run.signatures && signerAt(run.seed, run.cleared, hard);
    return { ...(signer && { signer }), scene: scene.id, time, goal, threat: rating(foes), foes, twist: draw(twists, (t) => (t === 'dark' ? scene.world !== 'rift' && (scene.indoor || time !== 'day') : t !== 'live' || scene.world === 'dc')) ?? null, reward };
  });
}

export const UNION = STATIONS.indexOf('Union Station');

/** Add the detour after drawing the usual tickets. It never consumes one of the line's random numbers. */
export function departures(run: Run) {
  const choices = stops(run);
  if (run.cleared === UNION) choices.push({
    scene: 'glass', time: 'night', threat: 'severe', goal: 'slay', foes: [], twist: null,
    doubles: run.riders.map(r => r.build), reward: { kind: 'boon', id: 'half-ticket' },
  });
  return choices;
}

/** After a win: everyone gets up, catches half their breath, and takes what the stop had to offer. A stop where nobody went down is worth a Hero Point each. Returns whether anybody had room for theirs. */
export function clear(run: Run, heroes: Creature[], reunited?: string, result?: JobResult): boolean {
  const options = departures(run);
  const { reward, scene, signer } = options[run.at!]!, clean = run.riders.every((r, i) => { const c = heroes[i]!; return !c.dead && c.hp > 0 && c.wounded <= (r.state.wounded ?? 0); });
  if (result) stampJob(run, result);
  // The ward sends one flask after the first patch. Count supplies at the end of the fight, before recovery.
  const firstPatch = run.job?.id === 'care' && run.job.stops.length === 1 && run.job.stops[0] === run.cleared;
  const refill = firstPatch ? heroes.reduce((a, b) => (a.items['healing-potion'] ?? 0) <= (b.items['healing-potion'] ?? 0) ? a : b) : null;
  let earned = false;
  run.last = run.riders.map((r, i) => {
    const before = rider(r), c = heroes[i]!, s = carried(c), dropped = c.dead || c.hp === 0;
    if (r.single && c.caster && reward.kind !== 'rest') restoreSpell(s, toCreature(r.build).caster);
    r.state = { ...s, hp: Math.max(1, Math.ceil((s.hp + c.maxHp) / 2)), wounded: s.wounded + (dropped ? 1 : 0), focus: c.caster?.focusMax ?? 0 };
    if (c.feats.has('hot-tea')) r.state.hp = Math.min(c.maxHp, r.state.hp! + 4);
    if (reward.kind === 'rest') r.state = { items: s.items, heroPoints: s.heroPoints };
    const flasks = Number(reward.kind === 'supplies') + Number(c === refill);
    if (flasks) r.state.items = { ...s.items, 'healing-potion': (s.items['healing-potion'] ?? 0) + flasks };
    if (reward.kind === 'supplies') r.state.heroPoints = Math.min(MOST_HERO_POINTS, s.heroPoints + 1);
    if (clean && r.state.heroPoints! < MOST_HERO_POINTS) { r.state.heroPoints!++; earned = true; }
    return recovery(before, c, rider(r));
  });
  if (signer) run.signatures!.push(run.cleared);
  if (run.cleared === UNION && !run.claim?.answer) delete run.claim;
  const other = reunited && heroes.find(h => h.id === reunited);
  if (scene === 'glass' && other) run.other = other.name;
  run.seen = options.filter(s => !s.doubles).flatMap((s) => [s.scene, ...(s.reward.kind === 'boon' ? [s.reward.id] : [])]);
  run.been.push(scene); run.cleared++; run.at = null; run.found = reward.kind === 'boon' ? reward.id : null;
  run.aboard = run.cleared % 2 && !over(run) ? {} : null;
  return earned;
}

/** Hands over the find. Extra Hit Points arrive already healed. */
export function give(run: Run, to: number | null) {
  const id = run.found;
  if (!id) return;
  if (to === null) {
    if (run.claim?.item === id) delete run.claim;
    run.found = null;
    return;
  }
  const r = run.riders[to];
  if (!r || r.boons.includes(id)) return;
  const hero = rider(r);
  if (!BOONS[id]?.fits(hero)) return;
  const was = hero.maxHp;
  r.boons.push(id); run.found = null;
  if (r.state.hp !== undefined) r.state.hp += rider(r).maxHp - was;
}

/** The owner waits at Union. Boarding without answering leaves the find where it was. */
export function answerClaim(run: Run, answer: Answer) {
  const { claim } = run;
  if (!claim || claim.answer || run.cleared !== UNION || run.at !== null || run.found || run.aboard) return;
  const holder = run.riders.find(r => r.boons.includes(claim.item));
  const owner = claimant(claim.item);
  if (!holder || !owner) return;
  if (answer === 'return') {
    holder.boons[holder.boons.indexOf(claim.item)] = owner.gift;
    holder.state.hp = rider(holder).hp;
  }
  claim.answer = answer;
}
