import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { storyItems } from '../../src/story/pack';
import { TOLL_NOTICE, tollFare } from '../../src/story/toll';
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
