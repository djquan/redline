import { Timeline, type FightPlan } from '../../src/game/timeline';
import { decide } from '../../src/rules/ai';
import { type Build } from '../../src/rules/character';
import { SeededRng } from '../../src/rules/core';
import { CLASSES } from '../../src/rules/data/options';
import { fit, spawnGroup, type Challenge } from '../../src/rules/monster';
import { PREMADES, randomBuild } from '../../src/rules/premades';
import { ACT_ONE } from '../../src/story/story';
import { newTale, World } from '../../src/story/world';
import { SCENES, seat } from '../../src/world/scenes';
import { read, type Fight } from './reader';

const firstAct = new Set(ACT_ONE.map(c => c.id));

/** Discover the real fights, keeping the same four transfers at different levels separate. */
export async function campaigns() {
  const cases = new Map<string, Fight>();
  for (let i = 0; i < 120; i++) {
    const trip = await read(i * 17 + 6, { fullCampaign: true, luck: i % 3 ? 0.5 : 0 });
    if (trip.problems.length) throw new Error('Story seed ' + (i * 17 + 6) + ' · ' + trip.problems.join(', '));
    for (const f of trip.fights) {
      if (firstAct.has(f.chapter)) continue;
      const id = [f.level, f.scene, JSON.stringify(f.goal), f.twist, ...f.foes.map(c => [c.id, c.hp, c.hpByParty, c.round, c.guest, c.feats].join('/'))].join('.');
      if (!cases.has(id)) cases.set(id, f);
    }
  }
  return [...cases.values()].sort((a, b) => a.level - b.level || a.scene.localeCompare(b.scene));
}

/** Compare default level choices at full HP without loot, cooking or friendship bonuses.
 * Play from the scene's start squares. Guests keep their authored positions when free. */
export function trialPlan(f: Fight, team: Build[], seed: number, challenge: Challenge): FightPlan {
  const w = new World(newTale(team[0]!));
  for (let i = 1; i < f.level; i++) w.grow({});
  const rng = new SeededRng(seed), scene = SCENES[f.scene]!, roll = () => rng.next();
  const taken = seat(scene, 'party', team.map(() => 1), roll);
  const party = team.map((b, i) => ({ build: w.grown(b), at: taken[i]! }));
  const cast = fit(f.foes, party.length, f.level), bodies = spawnGroup(cast);
  for (const side of ['foe', 'party'] as const) {
    const group = bodies.filter(b => b.side === side);
    const assigned = group.map(b => cast[bodies.indexOf(b)]?.at);
    const marks = seat(scene, side === 'foe' ? 'foes' : 'party', group.map(b => b.size === 'large' ? 2 : 1), roll, taken, { assigned });
    for (const [i, body] of group.entries()) body.pos = marks[i]!;
    taken.push(...marks);
  }
  return { scene: f.scene, time: f.time, goal: f.goal, twist: f.twist, challenge, party, seed, foes: cast.map((c, i) => ({ ...c, at: bodies[i]!.pos })) };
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
  return { win: t.step.winner === 'party', down, rounds: t.e.round, actions };
}

export async function measure(runs: number, match: string, mode: 'sizes' | 'classes' | 'difficulty') {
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
    console.log([f.level, f.scene, f.foes.find(x => !x.guest)?.id + (f.foes[0]?.feats?.includes('slow-reel') ? ' (free return)' : ''), f.goal?.kind ?? 'slay', group, runs, wins, down, (rounds / runs).toFixed(2), (actions / runs).toFixed(2), caps].join('\t'));
  }
}
