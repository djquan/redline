import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { setOf } from '../../src/rules/sets';
import { equip, gear } from '../../src/story/pack';
import { read } from './reader';
import { pairings, suggest } from '../../src/story/outfit';
import { World, newTale, buildOf } from '../../src/story/world';

test('a personal keepsake can finish a set without disturbing a companion’s gear', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  const maren = buildOf('maren');
  const t = w.tale;
  t.finds.maren = ['deadman'];
  t.pack = [{ id: 'token', source: 'Battle' }, { id: 'vest', source: 'Battle' }, { id: 'coat', source: 'Battle' }];
  t.equipped = { token: 'you', vest: 'maren' };
  const before = structuredClone(t);
  expect(pairings(t, [w.you, maren], 'token')).toEqual([{ hero: maren, partner: 'deadman' }]);
  expect(t).toEqual(before);
  t.equipped.coat = 'maren';
  expect(pairings(t, [w.you, maren], 'token')).toEqual([{ hero: maren, partner: 'deadman', replace: ['vest', 'coat'] }]);
  delete t.equipped.coat;
  t.equipped.token = 'maren';
  expect(pairings(t, [w.you, maren], 'token')).toEqual([]);
});

test('a duplicate, a noncaster and an already active set never get misleading advice', () => {
  const t = newTale({ ...PREMADES[0]!, id: 'you' });
  const maren = buildOf('maren');
  t.finds.maren = ['deadman'];
  t.pack = ['transfer', 'token', 'deadman'].map(id => ({ id, source: 'Battle' as const }));
  for (const id of ['deadman', 'transfer']) expect(pairings(t, [maren], id)).toEqual([]);
  t.finds.maren.push('minute');
  expect(pairings(t, [maren], 'token')).toEqual([]);
});

test('two spare pieces can finish a set even if a rarer unrelated piece came first', () => {
  const w = new World(newTale({ ...buildOf('maren'), id: 'you' }));
  w.tale.pack = ['token', 'badge', 'lantern'].map(id => ({ id, source: 'Battle' }));
  const before = structuredClone(w.tale);
  expect(suggest(w.tale, w.party())[0]?.items.map(item => item.id).sort()).toEqual(['badge', 'lantern']);
  expect(w.tale).toEqual(before);
});

test('a full loadout keeps the other half of the pair and never offers an unusable find', () => {
  const maren = buildOf('maren');
  const t = newTale({ ...PREMADES[0]!, id: 'you' });
  t.pack = ['badge', 'vest', 'lantern', 'transfer', 'whistle'].map(id => ({ id, source: 'Battle' }));
  t.equipped = { badge: 'maren', vest: 'maren' };
  const before = structuredClone(t);
  expect(pairings(t, [maren], 'lantern')).toEqual([{ hero: maren, partner: 'badge', replace: ['vest'] }]);
  for (const id of ['whistle', 'transfer', 'badge', 'sneer']) expect(pairings(t, [maren], id)).toEqual([]);
  expect(t).toEqual(before);
});

test('a single move that completes two sets offers one trade per hero', () => {
  const maren = buildOf('maren'), you = { ...maren, id: 'you' };
  const t = newTale(you);
  t.pack = ['token', 'badge', 'scratcher', 'lantern'].map(id => ({ id, source: 'Battle' }));
  t.equipped = { token: 'you', badge: 'you', scratcher: 'maren', lantern: 'maren' };
  const before = structuredClone(t);
  expect(pairings(t, [you, maren], 'lantern')).toEqual([{ hero: you, partner: 'badge', replace: ['token'], trade: 'token' }]);
  expect(t).toEqual(before);
});

test('set advice keeps a working pair when possible and names an unavoidable loss', () => {
  const maren = buildOf('maren');
  const t = newTale({ ...PREMADES[0]!, id: 'you' });
  t.finds.maren = ['deadman', 'thermos'];
  t.pack = ['vest', 'badge', 'token', 'lantern'].map(id => ({ id, source: 'Battle' }));
  t.equipped = { vest: 'maren', badge: 'maren' };
  expect(pairings(t, [maren], 'token')).toEqual([{ hero: maren, partner: 'deadman', replace: ['badge'] }]);
  expect(pairings(t, [maren], 'lantern')).toEqual([{ hero: maren, partner: 'badge', replace: ['vest'], losses: ['House Call'] }]);
  t.equipped = { badge: 'maren', lantern: 'maren' };
  expect(pairings(t, [maren], 'token')).toEqual([{ hero: maren, partner: 'deadman', replace: ['badge', 'lantern'], losses: ['Night Watch'] }]);
});

test('at First Station every suggested swap works on the grown hero and predicts lost sets', async () => {
  let checked = 0;
  for (const seed of [1, 3, 5, 7]) {
    const trip = await read(seed, { fullCampaign: true, through: 'first-station', lootSeed: seed * 17 });
    const t = trip.tale, party = new World(t).party();
    for (const item of t.pack!) party.some(hero => equip(t, hero, item.id));
    const before = structuredClone(t);
    for (const { id } of t.pack!) {
      for (const { hero, replace, losses } of pairings(t, party, id)) {
        const prior = gear(t, hero).sets;
        expect(prior).not.toContain(setOf(id));
        const lost = new Set<string>();
        for (const out of replace ?? []) {
          const trial = { ...t, equipped: { ...t.equipped } };
          expect(equip(trial, hero, out)).toBe(true);
          expect(equip(trial, hero, id)).toBe(true);
          const now = gear(trial, hero).sets;
          expect(now).toContain(setOf(id));
          for (const set of prior) if (!now.includes(set)) lost.add(set.name);
          checked++;
        }
        expect([...lost]).toEqual(losses ?? []);
      }
    }
    expect(t).toEqual(before);
  }
  expect(checked).toBeGreaterThan(0);
});
