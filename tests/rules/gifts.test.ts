import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { KEEPSAKES, SHELVES, stock, UNWRAP } from '../../src/story/gifts';
import { MATES, newTale, World } from '../../src/story/world';
import { kind, read } from './reader';

test('all three nights offer only usable presents, never the keepsake waiting at dawn', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  const replies = new Set<string>();
  for (const friend of MATES) {
    w.join(friend);
    for (const n of [0, 1, 2] as const) {
      const available = stock(w, n, friend);
      expect(available).not.toContain(KEEPSAKES[friend]);
      for (const id of available) {
        const reply = UNWRAP[id][friend];
        expect(reply, friend + ' ' + id).toBeTruthy();
        expect(replies.has(reply!)).toBe(false);
        replies.add(reply!);
      }
    }
  }
  expect(replies.size).toBeGreaterThan(36);
  w.tale.pack = [{ id: 'vest', source: 'Battle' }];
  w.flag('returned-token');
  w.tale.finds.pip = ['boots'];
  expect(stock(w, 0, 'pip')).toEqual([]);
  expect(stock(w, 0, 'maren')).toEqual(['boots']);
  expect(stock(w, 0)).toEqual(['boots']);
});

function route(seed: number, quit = 0) {
  return read(seed, {
    quit, visit: ids => ['taxi', 'road', 'down'].find(id => ids.includes(id)),
    lean: (choices, w) => {
      const has = (key: string) => choices.some(c => c.id === key);
      if (has('meter')) return has('pay') && !w.tale.flags.some(f => f.startsWith('gift-')) ? 'pay' : 'no';
      if (has('gift')) return 'gift';
      const recipient = choices.find(c => c.id.startsWith('for-'));
      if (recipient) return recipient.id;
      return SHELVES.flat().find(has) ?? kind(choices, w);
    },
  });
}

test('follow a present through the full journey and interruptions', async () => {
  const whole = await route(1);
  expect(whole.problems).toEqual([]);
  expect(whole.tale.flags.filter(f => f.startsWith('gift-'))).toEqual(['gift-maren-token']);
  expect(whole.tale.finds.maren?.filter(id => id === 'token')).toEqual(['token']);
  expect(whole.lines.filter(line => line.includes('Both sides were heads'))).toHaveLength(1);
  const resumed = await route(1, 0.35);
  expect(resumed.problems).toEqual([]);
  expect(resumed.tale).toEqual(whole.tale);
  expect(resumed.lines).toEqual(whole.lines);
});
