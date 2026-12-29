import { expect, test } from 'vitest';
import { read } from './reader';
import { matchingPairs } from '../../src/story/matching-pairs';
import { PREMADES } from '../../src/rules/premades';
import { World, newTale } from '../../src/story/world';
import { equip, gear, validPack } from '../../src/story/pack';
import { MASTERWORKS } from '../../src/rules/masterworks';
import { ENDINGS } from '../../src/story/finale';

test('the taxi sells one stamped partner between floors, even after repeated reloads', async () => {
  const trip = (quit: number) => read(427, { fullCampaign: true, lootSeed: 911, through: 'layover', quit,
    visit: ids => ['matching-pairs', 'school-lift'].find(id => ids.includes(id)),
    lean: cs => cs.find(c => c.id === 'pair-hush')?.id ?? cs.find(c => c.id.startsWith('pair-'))?.id });
  const a = await trip(0), b = await trip(0.2);
  expect(a.problems).toEqual([]);
  expect(b.problems).toEqual([]);
  expect(b.tale).toEqual(a.tale);
  expect(a.tale.pack?.filter(f => f.source === 'Matching pairs')).toMatchObject([{ stamp: 'hush' }]);
  expect(validPack(a.tale)).toBe(true);
});

test('each quoted pair fits the suggested rider and excludes later, reserved and returned finds', () => {
  const offered = new Set<string>();
  for (const ending of Object.keys(ENDINGS)) {
    const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
    w.end(ending);
    w.tale.level = 7;
    w.bond('ilyrene').standing = 'camp';
    w.flag('returned-umbrella');
    w.tale.pack = ['vest', 'maul', 'token', 'dash', 'whistle'].map(id => ({ id, source: 'Battle' }));
    const pairs = matchingPairs(w);
    expect(pairs.length).toBeGreaterThan(1);
    expect(new Set(pairs.map(p => p.set.name)).size).toBe(pairs.length);
    w.tale.equipped = { vest: 'you', maul: 'you' };
    expect(matchingPairs(w)).toEqual(pairs);
    for (const { id, match, hero, set } of pairs) {
      offered.add(id);
      expect(id).not.toBe('umbrella');
      expect(w.tale.pack.some(f => f.id === id)).toBe(false);
      expect(MASTERWORKS[id]?.from ?? 1).toBeLessThanOrEqual(7);
      const t = structuredClone(w.tale);
      t.equipped = {};
      t.pack!.push({ id, scene: 'siding', source: 'Matching pairs', stamp: 'sprint' });
      expect(equip(t, hero, match)).toBe(true);
      expect(equip(t, hero, id)).toBe(true);
      expect(gear(t, hero).sets).toContain(set);
      expect(gear(t, hero).stamps[id]).toBe('sprint');
    }
  }
  expect(offered.size).toBeGreaterThan(5);
});

test('closing the taxi leaves its stock and the purse intact until a stamp is chosen', async () => {
  const windows: { stock: string[], silver: number }[] = [];
  let visits = 0;
  const trip = await read(427, { fullCampaign: true, lootSeed: 911, through: 'layover', quit: .2,
    visit: ids => {
      if (ids.includes('matching-pairs') && ++visits < 4) return 'matching-pairs';
      return ids.find(id => id === 'school-lift');
    },
    lean: (choices, w) => {
      if (choices.some(c => c.id === 'pairs-leave')) {
        windows.push({ stock: choices.map(c => c.id), silver: w.tale.silver });
        return windows.length < 3 ? 'pairs-leave' : choices[0]!.id;
      }
      return choices.find(c => c.id === 'pair-sprint')?.id;
    },
  });
  expect(trip.problems).toEqual([]);
  expect(visits).toBe(3);
  expect(windows).toEqual(Array(3).fill(windows[0]));
  expect(trip.tale.silver).toBe(windows[0]!.silver - 60);
  expect(trip.tale.pack?.filter(f => f.source === 'Matching pairs')).toMatchObject([{ stamp: 'sprint' }]);
});
