import { expect, test } from 'vitest';
import { fit, spawnGroup } from '../../src/rules/monster';
import { read } from './reader';
import { PREMADES } from '../../src/rules/premades';
import { storyItems } from '../../src/story/pack';
import { TOLL_NOTICE, lastChance, tollFare } from '../../src/story/toll';
import { World, newTale } from '../../src/story/world';

test('the altar sketch records who used it and who drew it only when you learn those things', () => {
  const w = new World(newTale(PREMADES[0]!));
  const map = () => storyItems(w.tale).find(item => item.icon === 'route');
  expect(map()).toBeUndefined();
  w.flag('knows-map');
  expect(map()?.text).toContain('Shady Grove');
  expect(map()?.text).not.toMatch(/Tollkeeper|ILYRENE/);
  w.flag('map-checked');
  expect(map()?.text).toContain('Tollkeeper');
  expect(map()?.text).not.toContain('ILYRENE');
  w.flag('vell-credit');
  expect(map()?.text).toContain('ILYRENE VASH');
  expect(storyItems(w.tale).filter(item => item.icon === 'route')).toHaveLength(1);
});

test('the Tollkeeper counts only companions on the Mall', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  expect(tollFare(w)).toEqual({ crew: false, fare: 0 });
  for (const m of ['grukka', 'pip', 'ilyrene', 'brannoch'] as const) w.join(m);
  expect(tollFare(w)).toEqual({ crew: false, fare: 150 });
  w.muster(['grukka', 'brannoch']);
  expect(tollFare(w)).toEqual({ crew: false, fare: 100 });
  w.flag('denise-trusts');
  expect(tollFare(w)).toEqual({ crew: false, fare: 100 });
  w.flag('riders-saved');
  expect(tollFare(w)).toEqual({ crew: true, fare: 50 });
  w.muster(['grukka']);
  expect(tollFare(w)).toEqual({ crew: false, fare: 50 });
  w.muster([]);
  expect(tollFare(w)).toEqual({ crew: false, fare: 0 });
});

test('the taxi notice hints at a crew ticket before the crossing without revealing the passenger list', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  const paper = () => storyItems(w.tale).find(item => item.name === 'Notice from the taxi');
  expect(paper()).toBeUndefined();
  w.flag('toll-notice');
  expect(paper()?.text).toBe(TOLL_NOTICE);
  w.flag('riders-saved');
  expect(paper()?.text).toContain('last car');
  w.flag('know-dead');
  expect(paper()).toBeUndefined();
});

test('both companions have to cross together and the knot has to have held to qualify as a rescue crew', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  w.join('maren'); w.join('pip'); w.join('ilyrene');
  w.flag('two-knots');
  w.tale.aid = { healer: 'pip', patient: 'maren', method: 'mail-tube', raised: false };
  expect(tollFare(w)).toEqual({ crew: false, fare: 150 });
  w.afterFight({ falls: 0, living: 0, fallen: [], caught: true, defeated: 0 });
  expect(tollFare(w)).toEqual({ crew: true, fare: 50 });
  w.muster(['maren', 'ilyrene']);
  expect(tollFare(w)).toEqual({ crew: false, fare: 100 });
  w.muster(['maren', 'pip']);
  expect(tollFare(w)).toEqual({ crew: true, fare: 50 });
  w.part('pip', 'gone');
  expect(tollFare(w)).toEqual({ crew: false, fare: 50 });
});

test('only the other half of a tied pair can intervene at the toll and only in person', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  w.join('maren'); w.join('pip'); w.join('grukka');
  w.tale.aid = { healer: 'pip', patient: 'maren', method: 'mail-tube', raised: false };
  expect(w.knotPartner('pip')).toBeUndefined();
  w.flag('two-knots');
  expect(w.knotPartner('pip')).toBe('maren');
  expect(w.knotPartner('maren')).toBe('pip');
  expect(w.knotPartner('grukka')).toBeUndefined();
  expect(w.knotPartner('pip', 'along')).toBe('maren');
  w.muster(['pip', 'grukka']);
  expect(w.knotPartner('pip', 'along')).toBeUndefined();
  expect(w.knotPartner('pip')).toBe('maren');
  w.part('maren', 'gone');
  expect(w.knotPartner('pip')).toBeUndefined();
  expect(w.knotPartner('maren')).toBe('pip');
});

test('the last chance at the toll only offers ways out the party can actually use', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  w.join('maren'); w.join('pip');
  w.earn(99);
  const options = () => lastChance(w, 'maren').map(c => c.id);
  expect(options()).toEqual(['defend', 'give']);
  w.flag('ferry-pass');
  expect(options()).toEqual(['cross', 'defend', 'give']);
  w.earn(1);
  expect(options()).toEqual(['cross', 'spend', 'defend', 'give']);
  expect(lastChance(w, 'maren').find(c => c.id === 'give')).toMatchObject({ tone: 'blood', why: expect.stringContaining('Maren dies') });
  w.flag('riders-saved');
  expect(lastChance(w, 'maren').find(c => c.id === 'spend')?.text).toContain('50 silver');
});

test('a lone traveller or pair meets the original Tollkeeper while a full crew meets his stronger form', async () => {
  const { fights } = await read(839, { through: 'mall' });
  const f = fights.find(f => f.scene === 'mall' && f.foes[0]?.id === 'wight')!;
  expect(f.level).toBe(2);
  const guards = (n: number) => spawnGroup(fit(f.foes, n, f.level));
  expect(guards(1)).toMatchObject([{ level: 3, maxHp: 12 }]);
  expect(guards(2)).toMatchObject([{ level: 3, maxHp: 29 }, { name: 'Skeleton Guard' }]);
  expect(guards(3)[0]).toMatchObject({ level: 4, maxHp: 41 });
  expect(guards(4)[0]).toMatchObject({ level: 4, maxHp: 44 });
});
