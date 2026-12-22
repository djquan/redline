import { describe, expect, test } from 'vitest';
import { PASSAGES, affordable, outcomeOf, passageOf, settle, tellOutcome } from '../../src/game/aboard';
import { type Run, STATIONS, board, clear, give, rider, stops } from '../../src/game/run';
import { parse } from '../../src/game/saved';
import { BOONS } from '../../src/rules/boons';
import { MOST_HERO_POINTS } from '../../src/rules/carry';
import { SKILL_IDS } from '../../src/rules/core';
import { PREMADES } from '../../src/rules/premades';

const at = (seed: number, cleared = 1, size = 4): Run => ({ ...board(PREMADES.slice(0, size), seed), cleared, aboard: {} });
/** Every scene, way and result, each found by riding until it comes up. */
const rides = Array.from({ length: 600 }, (_, seed) => seed);

describe('between stations', () => {
  test('a scene follows the first, third and fifth stops, never the same one twice in a ride', () => {
    for (const seed of rides.slice(0, 60)) {
      const run = board(PREMADES.slice(0, 4), seed), met: string[] = [];
      for (let i = 0; i < STATIONS.length; i++) {
        run.at = 0; clear(run, run.riders.map(rider)); if (run.found) give(run, 0);
        expect(!!run.aboard).toBe([1, 3, 5].includes(run.cleared));
        if (run.aboard) met.push(passageOf(run).id);
        run.aboard = null;
      }
      expect(new Set(met).size).toBe(3);
    }
  });
  test('a ride starts with three different finds that somebody can use, or none', () => {
    for (const seed of rides) for (const size of [1, 4]) {
      const run = board(PREMADES.slice(0, size), seed), offered = passageOf(run).ways.map((w) => w.id), none = offered.pop()!;
      expect(new Set(offered).size).toBe(3);
      for (const id of offered) expect(run.riders.some((r) => BOONS[id]!.fits(rider(r)))).toBe(true);
      const empty = structuredClone(run); settle(empty, none);
      expect([empty.found, empty.aboard]).toEqual([null, null]);
      settle(run, offered[1]!);
      expect([run.found, run.aboard]).toEqual([offered[1], null]);
      give(run, 0);
      expect(run.riders[0]!.boons).toEqual([offered[1]]);
    }
  });
  test('every scene turns up, and has a way through that asks for nothing', () => {
    expect(new Set(rides.map((s) => passageOf(at(s)).id)).size).toBe(PASSAGES.length);
    for (const p of PASSAGES) {
      expect(p.ways.some((w) => !w.check && !w.pays), p.id).toBe(true);
      expect(new Set(p.ways.map((w) => w.id)).size).toBe(p.ways.length);
      for (const w of p.ways) { if (w.check) expect(SKILL_IDS).toContain(w.check.skill); expect(!!w.lost, `${p.id} ${w.id}`).toBe(!!w.check); }
    }
  });
  test('every skill gets its moment', () => {
    expect(new Set(PASSAGES.flatMap((p) => p.ways.flatMap((w) => w.check?.skill ?? [])))).toEqual(new Set(SKILL_IDS));
  });
  test('every way settles, inside every limit, and the same way each time', () => {
    const seen = new Set<string>();
    for (const seed of rides) for (const size of [1, 4]) for (const w of passageOf(at(seed)).ways) {
      const run = at(seed, 1, size);
      for (const r of run.riders) r.state = { hp: 2, heroPoints: seed % 4, items: { 'healing-potion': seed % 2 } };
      const again = structuredClone(run), kept = structuredClone(run), next = stops(run);
      settle(run, w.id); settle(again, w.id);
      expect(again).toEqual(run);
      if (!affordable(w, kept.riders.map(rider))) { expect(run).toEqual(kept); continue; }
      seen.add(`${passageOf(run).id} ${w.id} ${run.aboard!.passed ?? ''}`);
      for (const r of run.riders) {
        const c = rider(r);
        expect(c.hp).toBeGreaterThanOrEqual(1); expect(c.hp).toBeLessThanOrEqual(c.maxHp);
        expect(c.heroPoints).toBeGreaterThanOrEqual(0); expect(c.heroPoints).toBeLessThanOrEqual(MOST_HERO_POINTS);
        expect(c.items['healing-potion'] ?? 0).toBeGreaterThanOrEqual(0);
      }
      if (outcomeOf(run).find) { const id = run.found!, to = run.riders.findIndex((r) => BOONS[id]!.fits(rider(r))); expect(to).toBeGreaterThanOrEqual(0); give(run, to); }
      const { all, by } = outcomeOf(run);
      expect(!!tellOutcome({ ...run, found: 'boots' })).toBe(!!(all || by || outcomeOf(run).find));
      if (!outcomeOf(run).find) expect(stops(run).map((s) => [s.scene, s.foes, s.goal])).toEqual(next.map((s) => [s.scene, s.foes, s.goal]));
    }
    expect(seen.size).toBe(PASSAGES.flatMap((p) => p.ways.flatMap((w) => (w.check ? [1, 0] : [1]))).length);
  });
  test('paying takes the potion from whoever has the most', () => {
    const seed = rides.find((s) => passageOf(at(s)).id === 'knight')!, run = at(seed);
    run.riders.forEach((r, i) => { r.state = { items: { 'healing-potion': i } }; });
    settle(run, 'drink');
    expect(run.riders.map((r) => r.state.items!['healing-potion'] ?? 0)).toEqual([0, 1, 2, 2]);
  });
  test('closing the circle brings one spell back to each caster', () => {
    const seed = rides.find((s) => { const run = at(s); if (passageOf(run).id !== 'circle') return false; settle(run, 'finish'); return run.aboard!.passed; })!;
    const run = at(seed), left = () => run.riders.map(rider).flatMap((c) => (c.caster ? [c.caster.spells.length - c.caster.spent.length + c.caster.slots + (c.caster.font?.left ?? 0)] : []));
    for (const r of run.riders) { const c = rider(r); r.state = { spent: [...(c.caster?.spells ?? [])], slots: 0, font: 0 }; }
    const before = left();
    settle(run, 'finish');
    expect(left()).toEqual(before.map((n) => n + 1));
  });
  test('a scene survives a save, and a broken one is dropped', () => {
    const saved = (aboard: unknown) => parse(JSON.stringify({ party: PREMADES.slice(0, 4), run: { ...at(5), aboard } })).run!.aboard;
    expect(saved({})).toEqual({});
    expect(saved(undefined)).toBeNull();
    expect(saved({ way: 'nonsense', by: 'maren' })).toBeNull();
    const run = at(5); settle(run, passageOf(run).ways[0]!.id);
    expect(saved(run.aboard)).toEqual(run.aboard);
  });
});
