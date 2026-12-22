import type { Challenge } from '../../src/rules/monster';
import { describe, expect, test } from 'vitest';
import { type Command, actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { SeededRng } from '../../src/rules/core';
import type { Creature } from '../../src/rules/creature';
import type { Encounter, Goal } from '../../src/rules/encounter';
import { Timeline } from '../../src/game/timeline';
import { MONSTERS } from '../../src/rules/data/monsters';
import { PREMADES } from '../../src/rules/premades';
import type { Director, Foes } from '../../src/story/director';
import { OPENING } from '../../src/story/opening';
import { SCENES, type TimeOfDay, buildGrid, seat } from '../../src/world/scenes';

interface Fight { scene: string; time: TimeOfDay; foes: Foes; goal: Goal | undefined }

/** Runs the whole script with one fixed way of answering, and reports where it went. */
async function read(pick: 'first' | 'last', passed: boolean) {
  const flags = new Set<string>(), fights: Fight[] = [], scenes: string[] = [], problems: string[] = [];
  let met: Foes = [], scene = '', time: TimeOfDay = 'night', visits = 0;
  const director: Director = {
    scene: async (id, t) => { scene = id; time = t ?? SCENES[id]!.times[0]!; scenes.push(id); visits = 0; if (t && !SCENES[id]!.times.includes(t)) problems.push(`${id} has no ${t}`); },
    say: async (_, ...lines) => { for (const l of lines) if (!l.trim() || /undefined|\[object/.test(l)) problems.push(l); },
    choose: async (_, _line, choices) => { const c = choices[pick === 'first' ? 0 : choices.length - 1]!; return c.check ? { id: c.id, passed, by: toCreature(PREMADES[0]!) } : { id: c.id }; },
    roam: async (spots) => {
      const grid = buildGrid(SCENES[scene]!);
      for (const s of spots) if (!grid.cells.some((_, i) => { const p = { x: i % grid.w, y: Math.floor(i / grid.w) }; return grid.open(p) && Math.max(Math.abs(p.x - s.at.x), Math.abs(p.y - s.at.y)) <= 1; })) problems.push(`nobody can reach ${s.id} in ${scene}`);
      return spots[visits++ % spots.length]!.id;
    },
    look: async () => {}, meet: async (foes) => { met = foes; }, fight: async (foes, goal) => { if (foes.some((f) => !met.some((m) => JSON.stringify(m) === JSON.stringify(f)))) problems.push(`${scene} fights someone nobody saw`); fights.push({ scene, time, foes, goal }); },
    flag: (id) => { flags.add(id); }, has: (id) => flags.has(id), worships: () => null,
  };
  for (const chapter of OPENING) await chapter.play(director);
  return { fights, scenes, problems };
}

type Player = (e: Encounter, c: Creature) => Command;
/** Someone who has never played: walks up to whoever is nearest and swings the first weapon until the actions run out. In the crypt they do go for the man the screen tells them to stop. */
const beginner: Player = (e, c) => {
  const actions = actionsFor(e, c).filter((a) => !a.blocked), up = actions.find((a) => a.id === 'stand');
  if (up) return { action: up.id };
  const { goal } = e, foes = e.enemies(c).sort((a, b) => (goal.kind === 'leader' ? Number(b.id === goal.id) - Number(a.id === goal.id) : 0) || e.gap(c, a) - e.gap(c, b));
  if (!foes[0]) return { action: 'end' };
  for (const f of foes) { const hit = actions.find((a) => a.id.startsWith('strike:') && a.aim.kind === 'creature' && !a.aim.why(f)); if (hit) return { action: hit.id, target: { creatures: [f.id] } }; }
  const walks = [...e.walks(c, e.speed(c)).values()].filter((w) => w.cost > 0), near = walks.sort((a, b) => e.gap(c, foes[0]!, a.path.at(-1)!) - e.gap(c, foes[0]!, b.path.at(-1)!))[0];
  return near && actions.some((a) => a.id === 'stride') ? { action: 'stride', target: { point: near.path.at(-1)! } } : { action: 'end' };
};

function winRate(f: Fight, runs: number, play: Player = decide, challenge: Challenge = 'normal') {
  let wins = 0;
  for (let i = 0; i < runs; i++) {
    const rng = new SeededRng(i * 31 + 5), s = SCENES[f.scene]!, party = PREMADES.slice(0, 4), at = seat(s, 'party', party.map(() => 1), () => rng.next()), spots = seat(s, 'foes', f.foes.map((x) => (MONSTERS[typeof x === 'string' ? x : x.id]!.size === 'large' ? 2 : 1)), () => rng.next(), at);
    const t = new Timeline({ scene: f.scene, time: f.time, seed: i * 31 + 5, challenge, party: party.map((build, k) => ({ build, at: at[k]! })), foes: f.foes.map((x, k) => ({ ...(typeof x === 'string' ? { id: x } : x), at: spots[k]! })), ...(f.goal ? { goal: f.goal } : {}) });
    while (!('winner' in t.step)) { if ('event' in t.step) t.proceed(); else { const { ask } = t.step; t.answer(ask.kind === 'turn' ? play(t.e, t.e.get(ask.id)) : true); } }
    if (t.step.winner === 'party') wins++;
  }
  return wins / runs;
}

describe('the opening', () => {
  test.each([['first', true], ['first', false], ['last', true], ['last', false]] as const)('reads cleanly picking the %s answer with checks passed: %s', async (pick, passed) => {
    const { scenes, fights, problems } = await read(pick, passed);
    expect(problems).toEqual([]);
    expect(scenes).toEqual(['tavern', 'ruin', 'crypt', 'rift', 'metro', 'mall']);
    expect(fights).toHaveLength(4);
  });

  test('every fight is winnable by the original four, even played by the computer', async () => {
    const { fights } = await read('first', false);
    const rates = fights.map((f) => ({ scene: f.scene, rate: winRate(f, 60), beginner: winRate(f, 60, beginner) }));
    process.stdout.write(`${JSON.stringify(rates)}\n`);
    for (const r of rates) { expect(r.rate, r.scene).toBeGreaterThan(0.85); expect(r.beginner, r.scene).toBeGreaterThan(0.4); }
  }, 120_000);

  test('Gentle gets a beginner through nearly every time, and Merciless is harder than the book but fair', async () => {
    const { fights } = await read('first', false);
    const rates = fights.map((f) => ({ scene: f.scene, gentle: winRate(f, 60, beginner, 'easy'), merciless: winRate(f, 60, decide, 'hard'), book: winRate(f, 60) }));
    process.stdout.write(`${JSON.stringify(rates)}\n`);
    for (const r of rates) { expect(r.gentle, r.scene).toBeGreaterThan(0.85); expect(r.merciless, r.scene).toBeGreaterThan(0.4); expect(r.merciless, r.scene).toBeLessThanOrEqual(r.book); }
  }, 120_000);

  test('holding the platform takes more than standing there', async () => {
    const { fights } = await read('first', false);
    expect(winRate(fights[2]!, 60, () => ({ action: 'end' }))).toBeLessThan(0.3);
  }, 60_000);
});
