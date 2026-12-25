import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { tollFare } from '../../src/story/toll';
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
