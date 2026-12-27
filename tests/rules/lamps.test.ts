import { expect, test } from 'vitest';
import { kind, read } from './reader';

function ride(lootSeed: number, give: boolean, quit = 0) {
  return read(74, {
    lootSeed, quit,
    visit: ids => ['road', 'chest', 'down', 'taxi', 'denise'].find(id => ids.includes(id)),
    lean: (cs, w) => {
      const has = (id: string) => cs.some(c => c.id === id);
      if (has('meter')) return give && has('lost') && w.tale.pack?.some(f => f.id === 'lantern') ? 'lost' : 'no';
      if (has('heal') && has('calm')) return 'yes';
      if (has('back') && has('leave')) return has('three-shorts') ? 'three-shorts' : 'back';
      return ['lantern', 'return', 'fight', 'go'].find(has) ?? kind(cs, w);
    },
  });
}

test.each([false, true])('a stamped lamp or its receipt brings the tea cart, returned %s', async give => {
  const whole = await ride(13, give);
  expect(whole.problems).toEqual([]);
  expect(whole.tale.flags.includes('returned-lantern')).toBe(give);
  expect(whole.tale.flags).toEqual(expect.arrayContaining(['tea-call', 'boarding-call', 'riders-saved']));
  expect(whole.tale.pack?.some(f => f.id === 'lantern')).toBe(!give);
  expect(whole.fights.filter(f => f.chapter === 'farragut')).toHaveLength(1);
  expect(whole.lines.some(line => line.includes('my lamp back'))).toBe(give);
  expect(whole.lines.some(line => line.includes('right about the train'))).toBe(false);
  expect(whole.lines.some(line => line.includes('His wife was at the back'))).toBe(true);
  const resumed = await ride(13, give, 0.38);
  expect(resumed.tale).toEqual(whole.tale);
  expect(resumed.lines).toEqual(whole.lines);
});
