import { describe, expect, test } from 'vitest';
import { drink } from '../../src/game/aboard';
import { STATIONS, board, lineup, rider, stops } from '../../src/game/run';
import { Timeline } from '../../src/game/timeline';
import { BOONS } from '../../src/rules/boons';
import { generalFeatBlocked, problems, toCreature } from '../../src/rules/character';
import { actionsFor } from '../../src/rules/actions';
import { SeededRng } from '../../src/rules/core';
import { CLASSES } from '../../src/rules/data/options';
import { FOE_TRAITS } from '../../src/rules/data/monsters';
import { spawnGroup } from '../../src/rules/monster';
import { PREMADES, idleFeats, outfit, randomBuild, settle } from '../../src/rules/premades';
import { act, arena, drive, foe, hero } from './harness';

describe('Final Spite', () => {
  const kill = (seed: number, y: number) => {
    const [maren, wight] = [hero('maren'), foe('wight')], e = arena([[maren, 5, 5], [wight, 5, y]], new SeededRng(seed));
    return { maren, wight, events: drive(e.harm(wight, [{ amount: 500, type: 'slashing', label: 'test' }], maren), () => false).events };
  };
  test('lands a real blow on whoever is next to it, and it still dies', () => {
    let hits = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const { maren, wight, events } = kill(seed, 6);
      expect(events.flatMap((x) => (x.t === 'swing' ? [x.parting] : []))).toEqual([true]);
      expect([wight.hp, wight.dead]).toEqual([0, true]);
      if (maren.hp < maren.maxHp) hits++;
    }
    expect(hits).toBeGreaterThan(5);
  });
  test('is never spent on a friend', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const [boss, wight] = spawnGroup(['wight', 'wight']), e = arena([[boss!, 5, 5], [wight!, 5, 6], [hero('maren'), 15, 15]], new SeededRng(seed));
      expect(drive(e.harm(wight!, [{ amount: 500, type: 'bludgeoning', label: 'test' }], boss!)).events.some((x) => x.t === 'swing')).toBe(false);
    }
  });
  test('still loses when it takes the last hero with it', () => {
    const outcomes = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const [maren, wight] = [hero('maren'), foe('wight')], e = arena([[maren, 5, 5], [wight, 5, 6]], new SeededRng(seed));
      Object.assign(maren, { hp: 1, wounded: 3, heroPoints: 0 });
      drive(e.harm(wight, [{ amount: 500, type: 'slashing', label: 'test' }], maren), () => false);
      expect(e.winner).toBe('party');
      outcomes.add(maren.dead ? 'fell' : 'stood');
    }
    expect(outcomes).toEqual(new Set(['fell', 'stood']));
  });
  test('needs somebody in reach', () => expect(kill(1, 12).events.some((x) => x.t === 'swing')).toBe(false));
});

describe('It Always Leaves', () => {
  const floor = (feats: string[]) => {
    const maren = hero('maren'), [boss] = spawnGroup([{ id: 'wight', name: 'The Motorman', hp: 28, feats }]), e = arena([[maren, 5, 5], [boss!, 12, 5]], new SeededRng(3));
    Object.assign(e, { goal: { kind: 'leader', id: boss!.id } });
    drive(e.afflict(boss!, 'frightened', 2, maren));
    const drop = () => drive(e.harm(boss!, [{ amount: 500, type: 'slashing', label: 'test' }], maren), () => false);
    return { e, boss: boss!, drop };
  };
  test('gets the Motorman up once at half, clear-headed, with the trains running closer together', () => {
    const { e, boss, drop } = floor(['conducts', 'timetable']);
    drop();
    expect([boss.hp, boss.dead, e.winner]).toEqual([14, false, undefined]);
    expect(boss.effects).toEqual([]);
    expect(boss.feats.has('nonstop')).toBe(true);
    drop();
    expect([boss.dead, e.winner]).toEqual([true, 'party']);
  });
  test('is gone once he has been talked round', () => { const { e, drop } = floor(['conducts']); drop(); expect(e.winner).toBe('party'); });
  test('is explained to the player', () => expect(FOE_TRAITS.timetable).toBeTruthy());
});

test('hunting prey leaves a waiting Hero Point alone', () => {
  const grukka = hero('grukka'), rat = foe('giant-rat'), e = arena([[grukka, 5, 5], [rat, 9, 5]]);
  grukka.feats.add('monster-hunter');
  e.apply(grukka, { id: 'inspired', name: 'Hero Point', source: grukka.id, good: true });
  act(e, grukka, 'hunt-prey', { creatures: [rat.id] });
  expect(grukka.effects.some((x) => x.id === 'inspired')).toBe(true);
});

test('the express line’s Motorman calls the next train as soon as one has gone', () => {
  const run = board(PREMADES.slice(0, 4), 3, null, true); run.cleared = STATIONS.length - 1;
  const boss = lineup(stops(run)[0]!, true).foes[0]!, local = lineup(stops(run)[0]!).foes[0]!;
  expect([boss.feats, local.feats]).toEqual([['conducts', 'nonstop'], ['conducts']]);
  for (const f of boss.feats!) expect(FOE_TRAITS[f]).toBeTruthy();
  const t = new Timeline({ scene: 'metro', time: 'night', seed: 4, party: PREMADES.slice(0, 4).map((build, i) => ({ build, at: { x: 1 + i, y: 12 } })), foes: [{ ...boss, hp: 500, at: { x: 21, y: 5 } }] }), kinds: string[] = [];
  while (!('winner' in t.step) && kinds.length < 5) { if ('ask' in t.step) { t.answer(t.step.ask.kind === 'turn' ? { action: 'end' } : false); continue; } if (['called', 'express'].includes(t.step.event.t)) kinds.push(t.step.event.t); t.proceed(); }
  expect(kinds).toEqual(['called', 'express', 'called', 'express', 'called']);
});

describe('kits follow the feats', () => {
  const ranger = { ...PREMADES.find((p) => p.cls === 'ranger')!, classFeats: ['hunted-shot'] };
  test('a suggested kit has a bow in it for somebody who learned Hunted Shot', () => {
    expect(idleFeats({ ...ranger, hands: { main: 'hatchet', off: 'hatchet' }, altHands: undefined } as typeof ranger)).toEqual([{ id: 'hunted-shot', needs: 'a bow' }]);
    expect(idleFeats(outfit(ranger))).toEqual([]);
  });
  test.each(['fighter', 'ranger'] as const)('every pair of first-level %s feats has a legal suggested kit', (cls) => {
    const hero = PREMADES.find(p => p.cls === cls)!;
    const feats = CLASSES[cls]!.feats;
    for (const [i, a] of feats.entries()) for (const b of feats.slice(i + 1)) {
      for (const keyAbility of CLASSES[cls]!.keys) {
        const build = settle({ ...hero, cls, ancestry: 'human', ancestryFeat: 'natural-ambition', keyAbility, classFeats: [a.id, b.id] }, () => 0.35);
        const kit = outfit(build);
        expect(kit.classFeats).toEqual([a.id, b.id]);
        expect(problems(kit)).toEqual([]);
        expect(idleFeats(kit), kit.classFeats.join(' & ')).toEqual([]);
        if (kit.classFeats.includes('point-blank-stance')) expect(kit.altHands?.main).toBe('shortbow');
      }
    }
  });
  test('nobody is handed a general feat their class already covers', () => {
    const rng = new SeededRng(8);
    expect(generalFeatBlocked(ranger, 'weapon-proficiency')).toBeTruthy();
    expect(generalFeatBlocked(PREMADES.find((p) => p.cls === 'wizard')!, 'weapon-proficiency')).toBeNull();
    for (let i = 0; i < 300; i++) { const b = settle(randomBuild(`x${i}`, () => rng.next()), () => rng.next()); expect(problems(b)).toEqual([]); for (const f of b.generalFeats) expect(generalFeatBlocked(b, f), `${b.cls} ${f}`).toBeNull(); }
  });
  test.each(PREMADES.map((p) => [p.id, p] as const))('%s can use every class feat they come with', (_, p) => expect(idleFeats(p)).toEqual([]));
});

test('a potion on the train heals whoever drinks it, once, the same way every time', () => {
  const run = board(PREMADES.slice(0, 4), 5);
  run.riders.forEach((r, i) => { r.state = { hp: i === 1 ? 3 : 99, items: { 'healing-potion': i === 0 ? 1 : 0 } }; });
  const again = structuredClone(run), full = structuredClone(run);
  drink(full, 0); expect(full).toEqual(run);
  drink(run, 1); drink(again, 1);
  expect(run).toEqual(again);
  expect(rider(run.riders[1]!).hp).toBeGreaterThan(3); expect(rider(run.riders[1]!).hp).toBeLessThanOrEqual(11);
  expect(rider(run.riders[0]!).items['healing-potion']).toBe(0);
  const after = structuredClone(run); drink(run, 1); expect(run).toEqual(after);
});

test('two arrows for one action say what the second one is worth', () => {
  const wren = toCreature(outfit({ ...PREMADES.find((p) => p.cls === 'ranger')!, classFeats: ['hunted-shot'] })), [rat] = spawnGroup(['giant-rat']), e = arena([[wren, 5, 5], [rat!, 9, 5]]);
  act(e, wren, 'hunt-prey', { creatures: [rat!.id] });
  const shot = actionsFor(e, wren).find((a) => a.id === 'hunted-shot')!, first = shot.preview!(rat!);
  expect(first.also).toMatch(/^Then again at \d+%$/);
  expect(Number(first.also!.match(/\d+/)![0]) / 100).toBeLessThan(first.odds[0] + first.odds[1]);
});

test('a Track Lantern is only offered to somebody the dark gets in the way of', () => {
  for (const c of PREMADES.map(toCreature)) expect(BOONS.lantern!.fits(c), c.name).toBe(c.vision === 'normal');
});
