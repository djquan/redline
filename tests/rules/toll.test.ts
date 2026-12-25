import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { storyItems } from '../../src/story/pack';
import { TOLL_NOTICE, tollFare } from '../../src/story/toll';
import { World, newTale } from '../../src/story/world';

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
