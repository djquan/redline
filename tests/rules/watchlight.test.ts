import { expect, test } from 'vitest';
import { BOONS, FINDS } from '../../src/rules/boons';
import { condition } from '../../src/rules/creature';
import { radioNotes } from '../../src/story/radio';
import { World } from '../../src/story/world';
import { storyItems } from '../../src/story/pack';
import { arena, drive, foe, hero } from './harness';
import { read } from './reader';

const ride = (word: string, quit = 0.2, id: 'dark' | 'open' = 'dark', radio = 'private') => read(134, {
  letter: { id, to: 'Robin' }, quit,
  visit: ids => ['receiver', 'dispatch', 'mic', 'one-down', 'bell'].find(x => ids.includes(x)),
  lean: cs => [radio, 'answer', 'investigate', word, 'lamp-oil', 'leave'].find(x => cs.some(c => c.id === x)),
});

test('the way out has two answers. Each survives interruptions, but the light and the evidence are exclusive', async () => {
  for (const word of ['write-light', 'write-steps']) {
    const trip = await ride(word);
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toContain('pike-' + word.slice(6));
    expect(trip.tale).toEqual((await ride(word, 0)).tale);
    expect(trip.lines.some(line => line.includes('Oona Pike'))).toBe(true);
    const lit = word === 'write-light';
    expect(trip.tale.finds[trip.tale.you.id]?.includes('last-match') ?? false).toBe(lit);
    expect(trip.tale.flags.includes('oil-returned')).toBe(!lit);
    expect(trip.tale.deeds.filter(d => d.includes('One down'))).toHaveLength(1);
    if (!lit) {
      expect(trip.fights.some(f => f.chapter === 'street')).toBe(false);
      expect(trip.tale.flags).toContain('street-peace');
      expect(storyItems(trip.tale).some(i => i.text.includes('Vane took'))).toBe(true);
    }
  }
});

test('either studio channel can reach Pike. Neither a different letter nor a skipped office should summon her', async () => {
  const air = await ride('write-light', 0.1, 'dark', 'match');
  expect(air.tale.flags).toEqual(expect.arrayContaining(['radio-air', 'pike-light']));
  const other = await ride('write-light', 0.1, 'open');
  expect(other.tale.flags).not.toContain('pike-light');
  const skip = await ride('write-light', 0.1, 'dark', 'pass-window');
  expect(skip.tale.flags).not.toContain('pike-light');
  expect(skip.tale.flags).toContain('pane-passed');
});

test('the pack and the journal retire Vic’s invitation together, including old saves past M Street', async () => {
  const { tale } = await ride('write-light');
  for (const flag of ['', 'pane-passed', 'pike-light', 'pike-steps', 'minute-kept', 'street-peace', 'street-blood', 'dead']) {
    const w = new World({ ...tale, ending: null, flags: ['radio-line', flag], slain: flag === 'dead' ? ['vane'] : [] });
    expect(radioNotes(w).join(' ')).toContain(flag ? 'Finish this story' : 'fogged pane');
    expect(radioNotes(w).some(line => line.includes('fogged pane'))).toBe(!flag);
    expect(storyItems(w.tale).some(i => i.name === 'Vic’s crossword')).toBe(!flag);
    if (flag === 'pike-steps') {
      w.bury('vane');
      expect(storyItems(w.tale).some(i => i.text.includes('Show it to Vane'))).toBe(false);
    }
  }
});

test('Pike’s Last Match flashes only on the first damaging enemy Strike and leaves a longer dazzle intact', () => {
  expect(FINDS).not.toContain('last-match');
  const hero1 = hero('pip'), friend = hero('maren'), wolf = foe('wolf');
  const e = arena([[wolf, 5, 5], [hero1, 6, 5], [friend, 6, 6]]);
  BOONS['last-match']!.grant(hero1);
  const hit = (by = wolf, amount = 1, strike = true) => drive(e.harm(hero1, [{ type: 'piercing', amount }], by, { strike }));
  hit(friend); hit(wolf, 0); hit(wolf, 1, false);
  expect(hero1.used.has('last-match')).toBe(false);
  drive(e.afflict(wolf, 'dazzled', 1, hero1));
  const flash = hit();
  expect(flash.events).toContainEqual(expect.objectContaining({ t: 'log', text: expect.stringContaining('Last Match') }));
  expect(condition(wolf, 'dazzled')).toBe(1);
  expect(wolf.effects.find(x => x.id === 'last-match')?.expires).toEqual({ when: 'end', who: wolf.id, turns: 1 });
  e.drop(wolf, 'last-match');
  expect(condition(wolf, 'dazzled')).toBe(1);
  e.drop(wolf, 'dazzled');
  hit();
  expect(condition(wolf, 'dazzled')).toBe(0);
});
