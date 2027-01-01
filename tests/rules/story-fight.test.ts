import { expect, test } from 'vitest';
import { rider } from '../../src/game/run';
import { storyCrew } from '../../src/game/story-fight';
import { Timeline } from '../../src/game/timeline';
import { SeededRng } from '../../src/rules/core';
import { fit, spawnGroup, type Cast } from '../../src/rules/monster';
import { PREMADES, randomBuild } from '../../src/rules/premades';
import { equip, gear } from '../../src/story/pack';
import { encounterKey } from '../../src/story/journal';
import { World, newTale } from '../../src/story/world';
import { suggest } from '../../src/story/outfit';
import { campaigns, journeyOutfit, playTrial, travellingParty, trialPlan } from './balance';
import { read } from './reader';

test('leaving camp alone guarantees a first decision, and bringing a friend retires the single fare', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  w.join('pip');
  w.muster([]);
  expect(storyCrew(w, []).map(rider)[0]!.feats.has('single-fare')).toBe(true);
  w.muster(['pip']);
  expect(storyCrew(w, []).map(rider).every(c => !c.feats.has('single-fare'))).toBe(true);
});

test('duel scaling applies to the designated foe once and leaves witnesses and saved victories alone', () => {
  const crew: Cast[] = [{ id: 'wight' }, { id: 'cultist', guest: true }];
  const tuned: Cast[] = [{ ...crew[0]!, easeBy: [2, 1] }, crew[1]!];
  expect(encounterKey(tuned)).toEqual(encounterKey(crew));
  for (const size of [1, 2, 3, 4]) {
    const roles = fit(tuned, size, 4), [boss, witness] = spawnGroup(roles);
    expect(roles[0]).not.toHaveProperty('easeBy');
    expect(boss!.level).toBe(3 + Math.min(size, 3));
    expect(witness!.level).toBe(spawnGroup(fit(crew, size, 4))[1]!.level);
    if (size > 2) expect(roles).toEqual(fit(crew, size, 4));
  }
  expect(spawnGroup(fit(tuned, 1, 2))[0]!.level).toBe(3);
});

test.each([
  [23, 'metro', 'wight'], [40, 'metro', 'ruffian-foe'], [57, 'window', 'skeletal-champion'],
  [57, 'annuity', 'skeletal-champion'], [108, 'tidecourt', 'skeletal-champion'],
] as const)('solo spellcasters have a fighting chance at %s · %s · %s without any loot', async (seed, scene, foe) => {
  const trip = await read(seed, { fullCampaign: true,
    lean: choices => scene === 'annuity' ? choices.find(c => c.id === 'chimes')?.id : undefined });
  const fight = trip.fights.find(f => f.scene === scene && f.foes[0]?.id === foe)!;
  const full = fit(fight.foes, 4, fight.level);
  expect(full[0]!.against).toBe(fight.level);
  let wins = 0;
  for (const cls of ['bard', 'wizard', 'cleric']) for (let i = 0; i < 16; i++) {
    const roll = i * 31 + 5, rng = new SeededRng(roll);
    const hero = randomBuild('you', () => rng.next(), { cls });
    const result = playTrial(trialPlan(fight, [hero], roll, 'normal'));
    wins += Number(result.win);
  }
  expect(wins).toBeGreaterThanOrEqual(14);
});

test('equipment, bonus supplies and earned Hero Points enter a fight exactly once', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  w.join('pip');
  w.flag('flasks');
  w.tale.pack = [{ id: 'vest', source: 'Battle', stamp: 'aid' }];
  expect(equip(w.tale, w.you, 'vest')).toBe(true);
  const before = structuredClone(w.tale);
  const [hero, pip] = storyCrew(w, ['pip', 'you', 'pip']).map(rider);
  const dressed = gear(w.tale, w.you).c;
  expect(hero!.maxHp).toBe(dressed.maxHp);
  expect(hero!.heroPoints).toBe(dressed.heroPoints + 1);
  expect(hero!.items['healing-potion']).toBe((dressed.items['healing-potion'] ?? 0) + 1);
  expect(pip!.heroPoints).toBe(gear(w.tale, w.party()[1]!).c.heroPoints + 2);
  expect(w.tale).toEqual(before);
});

test('a journey with real fights gives the same loot and decisions after interruptions', async () => {
  async function travel(quit: number) {
    const wins: string[] = [];
    let equipped = false;
    const play = travellingParty(6, ({ fight, result, attempt }) => {
      const { timeline } = result;
      const recorded = JSON.parse(JSON.stringify(timeline.save()));
      const restored = Timeline.resume(recorded);
      expect(restored.answers).toEqual(timeline.answers);
      if (timeline.plan.party.some(p => p.stamps && Object.keys(p.stamps).length)) equipped = true;
      if (result.win) wins.push([fight.scene, attempt, timeline.mark].join('/'));
    }, 'geared');
    const trip = await read(6, { fullCampaign: true, play, quit });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.level).toBe(10);
    expect(wins.length).toBeGreaterThan(5);
    expect(trip.tale.pack?.length).toBeGreaterThan(1);
    expect(equipped).toBe(true);
    return { wins, tale: trip.tale };
  }
  expect(await travel(0.15)).toEqual(await travel(0));
});

test('the balance sweep covers every level including both Motorman routes without drafting rivals from another party', async () => {
  const samples = await campaigns();
  expect(new Set(samples.map(f => f.level))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
  const drivers = samples.filter(f => f.chapter === 'last-train' && f.foes[0]?.id === 'wight');
  expect(drivers).toHaveLength(2);
  const express = drivers.find(f => f.foes[0]!.feats?.includes('timetable'))!;
  const relieved = drivers.find(f => !f.foes[0]!.feats?.includes('timetable'))!;
  const platform = samples.find(f => f.chapter === 'last-train' && f.foes[0]?.id === 'ruffian-foe')!;
  for (const size of [1, 2, 3, 4]) {
    // Convincing him to stay down must never make him hit harder.
    const boss = fit(express.foes, size, express.level)[0]!;
    expect(fit(relieved.foes, size, relieved.level)[0]).toEqual({ ...boss, feats: ['conducts'] });
    expect(spawnGroup([boss])[0]!.level).toBe([3, 5, 6, 6][size - 1]);
    expect(fit(platform.foes, size, platform.level)[0]!.against).toBe(size === 1 ? 2 : 4);
  }
  expect(samples.some(f => f.foes.some(c => c.build))).toBe(false);
}, 30_000);

test('one traveller can face the rush-hour passenger before the second zombie arrives', async () => {
  const hold = (await read(6)).fights.find(f => f.foes[0]?.id === 'plague-zombie')!;
  const solo = fit(hold.foes, 1, hold.level);
  expect(solo).toHaveLength(3);
  expect(solo[2]).toMatchObject({ id: 'zombie-shambler', round: 3 });
  expect(spawnGroup(solo)[0]).toMatchObject({ level: 1, maxHp: 23 });
  for (const size of [2, 3, 4]) {
    const group = fit(hold.foes, size, hold.level);
    expect(group[2]?.round ?? 1).toBe(1);
    expect(spawnGroup(group)[0]).toMatchObject({ level: 2, maxHp: [51, 60, 63][size - 2] });
  }
  for (const role of solo) {
    expect(role).not.toHaveProperty('soloRound');
    expect(role).not.toHaveProperty('hpByParty');
  }
});

test('journey simulations can try new finds or the pack’s own suggestions without changing the save', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  w.tale.level = 10;
  w.tale.pack = ['mitt', 'snail', 'boxcamera', 'planetarium'].map(id => ({ id, source: 'Battle' }));
  const before = structuredClone(w.tale);
  const fit = (mode: 'geared' | 'newest' | 'outfit') => journeyOutfit(w, mode).tale.equipped;
  expect(fit('geared')).toEqual({ mitt: 'you', snail: 'you' });
  expect(fit('newest')).toEqual({ planetarium: 'you', boxcamera: 'you' });
  const planned = suggest(w.tale, w.party()).flatMap(p => p.items.map(i => [i.id, p.hero.id]));
  expect(fit('outfit')).toEqual(Object.fromEntries(planned));
  expect(w.tale).toEqual(before);
});

test('Denise can win the platform and remember it when she asks for help three weeks later', async () => {
  const play = async (quit: number) => read(40, {
    fullCampaign: true, through: 'other-side', quit,
    play(f, w, _luck, defeat) {
      if (f.chapter !== 'last-train' || f.foes[0]?.id !== 'ruffian-foe') return;
      expect(defeat).toBe('stand-down');
      expect(w.has('denise-trusts')).toBe(true);
      return { yielded: true, falls: 1, living: 0, fallen: [] };
    },
  });
  const trip = await play(0);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('denise-held');
  for (const flag of ['denise-trusts', 'platform-blood', 'cause']) expect(trip.tale.flags).not.toContain(flag);
  expect(trip.tale.slain).not.toContain('denise');
  expect(trip.lines.join(' ')).toContain('empty hands');
  expect(trip.lines.join(' ')).toContain('He saw you put your hands up');
  expect((await play(0.15)).tale).toEqual(trip.tale);
});

test('a bard and a wizard can lose all five attempts against Denise and still play through level ten', async () => {
  const outcomes: string[] = [];
  const journey = travellingParty(176, () => {});
  const platform = travellingParty(206, ({ result, yieldTo }) => outcomes.push(result.win ? 'win' : yieldTo ?? 'loss'));
  const trip = await read(176, {
    fullCampaign: true, quit: 0.11,
    play: (fight, ...args) => (fight.chapter === 'last-train' && fight.foes[0]?.name === 'Denise Okafor' ? platform : journey)(fight, ...args),
  });
  expect(outcomes).toEqual(['loss', 'loss', 'loss', 'loss', 'stand-down']);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['denise-held', 'first-arrival']));
  expect(trip.tale.flags).not.toContain('platform-blood');
  expect(trip.tale.slain).not.toContain('denise');
  expect(trip.tale.level).toBe(10);
});
