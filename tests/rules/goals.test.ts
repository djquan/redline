import { expect, test } from 'vitest';
import { board, stops, STATIONS } from '../../src/game/run';
import { arrange, led } from '../../src/rules/goals';
import { MONSTERS } from '../../src/rules/data/monsters';
import { PREMADES } from '../../src/rules/premades';

test('whoever leads outranks and outlasts everyone else', () => {
  for (let seed = 1; seed < 200; seed++) for (let at = 0; at < STATIONS.length - 1; at++) for (const s of stops({ ...board(PREMADES.slice(0, 4), seed), cleared: at })) {
    if (s.goal !== 'leader') continue;
    const [first, ...rest] = arrange(s.foes, 'leader').foes.map((f) => MONSTERS[f.id]!);
    for (const r of rest) { expect(first!.level).toBeGreaterThan(r.level); expect(first!.hp).toBeGreaterThan(r.hp); }
  }
  expect(led(['giant-rat', 'zombie-shambler'])).toBe(false);
});

test('a stop offers new places and a new find when it can', () => {
  for (let seed = 1; seed < 100; seed++) {
    const run = { ...board(PREMADES.slice(0, 4), seed), cleared: 1 }, seen = stops(run).flatMap((s) => [s.scene, ...(s.reward.kind === 'boon' ? [s.reward.id] : [])]);
    for (const s of stops({ ...run, seen, cleared: 2 })) { expect(seen).not.toContain(s.scene); if (s.reward.kind === 'boon') expect(seen).not.toContain(s.reward.id); }
  }
});
