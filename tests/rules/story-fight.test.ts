import { expect, test } from 'vitest';
import { rider } from '../../src/game/run';
import { storyCrew } from '../../src/game/story-fight';
import { Timeline } from '../../src/game/timeline';
import { PREMADES } from '../../src/rules/premades';
import { equip, gear } from '../../src/story/pack';
import { World, newTale } from '../../src/story/world';
import { travellingParty } from './balance';
import { read } from './reader';

test('leaving camp alone guarantees a first decision, and bringing a friend retires the single fare', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  w.join('pip');
  w.muster([]);
  expect(storyCrew(w, []).map(rider)[0]!.feats.has('single-fare')).toBe(true);
  w.muster(['pip']);
  expect(storyCrew(w, []).map(rider).every(c => !c.feats.has('single-fare'))).toBe(true);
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
    }, true);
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
