import { describe, expect, test } from 'vitest';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { SeededRng } from '../../src/rules/core';
import { Encounter } from '../../src/rules/encounter';
import { spawnGroup } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';
import type { Director } from '../../src/story/director';
import { OPENING } from '../../src/story/opening';
import { SCENES, type TimeOfDay, buildGrid, lightingFor, seat } from '../../src/world/scenes';

interface Fight { scene: string; time: TimeOfDay; foes: string[] }

/** Runs the whole script with one fixed way of answering, and reports where it went. */
async function read(pick: 'first' | 'last', passed: boolean) {
  const flags = new Set<string>(), fights: Fight[] = [], scenes: string[] = [], problems: string[] = [];
  let scene = '', time: TimeOfDay = 'night', visits = 0;
  const director: Director = {
    scene: async (id, t) => { scene = id; time = t ?? SCENES[id]!.times[0]!; scenes.push(id); visits = 0; if (t && !SCENES[id]!.times.includes(t)) problems.push(`${id} has no ${t}`); },
    say: async (_, ...lines) => { for (const l of lines) if (!l.trim() || /undefined|\[object/.test(l)) problems.push(l); },
    choose: async (_, _line, choices) => { const c = choices[pick === 'first' ? 0 : choices.length - 1]!; return c.check ? { id: c.id, passed, by: toCreature(PREMADES[0]!) } : { id: c.id }; },
    roam: async (spots) => {
      const grid = buildGrid(SCENES[scene]!);
      for (const s of spots) if (!grid.cells.some((_, i) => { const p = { x: i % grid.w, y: Math.floor(i / grid.w) }; return grid.open(p) && Math.max(Math.abs(p.x - s.at.x), Math.abs(p.y - s.at.y)) <= 1; })) problems.push(`nobody can reach ${s.id} in ${scene}`);
      return spots[visits++ % spots.length]!.id;
    },
    fight: async (foes) => { fights.push({ scene, time, foes }); },
    flag: (id) => { flags.add(id); }, has: (id) => flags.has(id),
  };
  for (const chapter of OPENING) await chapter.play(director);
  return { fights, scenes, problems };
}

function winRate(f: Fight, runs: number) {
  let wins = 0;
  for (let i = 0; i < runs; i++) {
    const rng = new SeededRng(i * 31 + 5), s = SCENES[f.scene]!, party = PREMADES.slice(0, 4).map(toCreature), foes = spawnGroup(f.foes);
    seat(s, 'P', party.map(() => 1), () => rng.next()).forEach((p, k) => { party[k]!.pos = p; });
    seat(s, 'F', foes.map((x) => (x.size === 'large' ? 2 : 1)), () => rng.next()).forEach((p, k) => { foes[k]!.pos = p; });
    const e = new Encounter(buildGrid(s), [...party, ...foes], rng, lightingFor(s, f.time)), flow = e.run();
    let step = flow.next();
    while (!step.done) step = 'event' in step.value ? flow.next() : flow.next(step.value.ask.kind === 'turn' ? decide(e, e.get(step.value.ask.id)) : true);
    if (step.value === 'party') wins++;
  }
  return wins / runs;
}

describe('the opening', () => {
  test.each([['first', true], ['first', false], ['last', true], ['last', false]] as const)('reads cleanly picking the %s answer with checks passed: %s', async (pick, passed) => {
    const { scenes, fights, problems } = await read(pick, passed);
    expect(problems).toEqual([]);
    expect(scenes).toEqual(['tavern', 'ruin', 'crypt', 'rift', 'metro', 'mall']);
    expect(fights).toHaveLength(3);
  });

  test('every fight is winnable by the original four, even played by the computer', async () => {
    const { fights } = await read('first', false);
    const rates = fights.map((f) => ({ scene: f.scene, rate: winRate(f, 60) }));
    process.stdout.write(`${JSON.stringify(rates)}\n`);
    for (const r of rates) expect(r.rate, r.scene).toBeGreaterThan(0.6);
  }, 120_000);
});
