import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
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
  expect(pairings(t, [w.you, maren], 'token')).toEqual([]);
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
