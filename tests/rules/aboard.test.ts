import { describe, expect, test } from 'vitest';
import { PASSAGES, affordable, bestAt, outcomeOf, passageOf, settle, tellOutcome } from '../../src/game/aboard';
import { type Run, STATIONS, board, clear, give, rider, stops } from '../../src/game/run';
import { JOBS, jobIds } from '../../src/game/jobs';
import { parse } from '../../src/game/saved';
import { BOONS, FINDS } from '../../src/rules/boons';
import { MOST_HERO_POINTS } from '../../src/rules/carry';
import { SKILL_IDS } from '../../src/rules/core';
import { PREMADES } from '../../src/rules/premades';

const at = (seed: number, cleared = 1, size = 4): Run => ({ ...board(PREMADES.slice(0, size), seed), cleared, aboard: {} });
/** Every scene, way and result, each found by riding until it comes up. */
const rides = Array.from({ length: 600 }, (_, seed) => seed);

test('a personal check uses the named hero even when someone else is more skilled', () => {
  const party = at(1, 1, 2).riders.map(rider);
  const theft = { id: 'crown', text: 'Take the crown.', check: { skill: 'thievery' as const, dc: 16 } };
  expect(bestAt(theft, party).id).toBe('pip');
  expect(bestAt({ ...theft, check: { ...theft.check, by: 'maren' } }, party.reverse()).id).toBe('maren');
});

describe('between stations', () => {
  test('every ordinary find can open a new way through a scene without changing the original rolls', () => {
    const offered = new Set<string>();
    for (const p of PASSAGES) {
      const seed = rides.find(s => passageOf(at(s)).id === p.id)!;
      const uses: string[] = [];
      for (const item of [...FINDS, 'thermos', 'compass', 'coil', 'half-ticket']) {
        const run = at(seed);
        const build = PREMADES.find(b => BOONS[item]!.fits(rider({ build: b, state: {}, boons: [] })))!;
        expect(build, item).toBeDefined();
        run.riders = board([build], seed).riders;
        const holder = run.riders[0]!;
        holder.boons.push(item);
        const choices = passageOf(run).ways;
        expect(choices.slice(0, p.ways.length)).toEqual(p.ways);
        const way = choices.find(w => w.id === 'use-' + item);
        if (!way) continue;
        uses.push(item);
        offered.add(item);
        const empty = at(seed);
        settle(empty, way.id);
        expect(empty.aboard).toEqual({});
        expect(way.why).toContain(holder.build.name);
        expect(way.why).toContain(BOONS[item]!.name);
        settle(run, way.id);
        expect(run.aboard?.by).toBe(holder.build.id);
        expect(run.aboard?.die).toBeUndefined();
        expect(holder.boons).toEqual([item]);
        const saved = JSON.stringify({ party: PREMADES.slice(0, 4), run });
        const back = parse(saved).run!;
        expect(outcomeOf(back)).toEqual(way.won);
        expect(tellOutcome(back)).toBe(tellOutcome(run));
        settle(back, way.id);
        expect(back).toEqual(run);
      }
      expect(uses.length, p.id).toBeGreaterThanOrEqual(2);
    }
    expect([...offered].sort()).toEqual([...FINDS, 'thermos', 'compass', 'coil', 'half-ticket'].sort());
  });
  test('each passage recognises one kind of job pay and preserves the outcome and its owner on reload', () => {
    const used = new Set<string>();
    for (const p of PASSAGES) {
      const seed = rides.find(s => passageOf(at(s, 3)).id === p.id)!;
      const eligible = jobIds.filter(id => {
        const run = at(seed, 3);
        run.riders[1]!.boons.push(JOBS[id].gift);
        return passageOf(run).ways.some(way => way.tool);
      });
      expect(eligible, p.id).toHaveLength(1);
      const id = eligible[0]!, run = at(seed, 3), item = JOBS[id].gift;
      used.add(item);
      run.job = { id, stops: [0, 1] };
      run.riders[1]!.boons.push(item);
      const way = passageOf(run).ways.find(w => w.id === 'use-' + item)!;
      settle(run, way.id);
      const back = parse(JSON.stringify({ party: PREMADES.slice(0, 4), run })).run!;
      expect(back.aboard?.by).toBe(run.riders[1]!.build.id);
      expect(back.riders[1]!.boons).toEqual([item]);
      expect(outcomeOf(back)).toEqual(way.won);
      expect(tellOutcome(back)).toBe(tellOutcome(run));
      settle(back, way.id);
      expect(back).toEqual(run);
    }
    expect(used.size).toBe(jobIds.length);
  });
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
      const recipient = run.riders.findIndex(r => BOONS[offered[1]!]!.fits(rider(r)));
      give(run, recipient);
      expect(run.riders[recipient]!.boons).toEqual([offered[1]]);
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
    expect(tellOutcome(run)).toContain('Ilyrene Vash spent 1 potion');
    expect(tellOutcome(run)).toContain('Everyone was already at full health');
  });
  test('a receipt names the actual find and payer, even after the screen is reloaded', () => {
    const run = at(rides.find((s) => passageOf(at(s)).id === 'inspector')!);
    run.riders.forEach((r, i) => { r.state = { items: { 'healing-potion': i === 1 ? 1 : 0 } }; });
    settle(run, 'pay');
    const message = tellOutcome(run);
    expect(message).toContain('Pip Underlark spent 1 potion');
    expect(message).toContain(BOONS[run.found!]!.name);
    expect(tellOutcome(parse(JSON.stringify({ party: PREMADES.slice(0, 4), run })).run!)).toEqual(message);
  });
  test('the receipt records only actual healing and damage, even at 1 HP', () => {
    const run = at(rides.find((s) => passageOf(at(s)).id === 'nurse')!);
    run.riders[0]!.state.hp = rider(run.riders[0]!).maxHp - 1;
    run.riders[1]!.state.hp = 1;
    settle(run, 'sleep');
    expect(tellOutcome(run)).toBe('Maren Holt recovered 1 HP. Pip Underlark recovered 3 HP.');
    const failed = at(rides.find(s => {
      const r = at(s);
      if (passageOf(r).id !== 'inspector') return false;
      settle(r, 'bluff');
      return r.aboard!.passed === false;
    })!);
    failed.riders.forEach(r => { r.state.hp = 1; });
    failed.riders[1]!.state.hp = 2;
    settle(failed, 'bluff');
    expect(tellOutcome(failed)).toBe('Pip Underlark lost 1 HP.');
  });
  test('closing the circle brings one spell back to each caster', () => {
    const seed = rides.find((s) => { const run = at(s); if (passageOf(run).id !== 'circle') return false; settle(run, 'finish'); return run.aboard!.passed; })!;
    const run = at(seed), left = () => run.riders.map(rider).flatMap((c) => (c.caster ? [c.caster.spells.length - c.caster.spent.length + c.caster.slots + (c.caster.font?.left ?? 0)] : []));
    for (const r of run.riders) { const c = rider(r); r.state = { spent: [...(c.caster?.spells ?? [])], slots: 0, font: 0 }; }
    const before = left();
    settle(run, 'finish');
    expect(left()).toEqual(before.map((n) => n + 1));
    expect(tellOutcome(run)).toContain('recovered 1 spell');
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
