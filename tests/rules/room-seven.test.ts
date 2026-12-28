import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { newTale, World } from '../../src/story/world';
import { radioNotes } from '../../src/story/radio';
import { storyItems } from '../../src/story/pack';
import { read } from './reader';

function rollCall(reply: string, quit = 0, channel = 'private') {
  return read(134, {
    letter: { id: 'forward', to: 'Rowan' }, quit,
    visit: ids => ['receiver', 'dispatch', 'mic'].find(i => ids.includes(i)),
    lean: cs => [channel, 'answer', 'pass-window', 'yard', 'rub-list', reply, 'pencil-rubbing', 'send-knight', 'skip'].find(i => cs.some(c => c.id === i)),
  });
}

test.each([['name-book', 'private', 'register'], ['name-door', 'match', 'brass plate']])(
  'Nell’s lesson restores both names at the Yard and reaches the last train via %s', async (reply, channel, keepsake) => {
    const run = await rollCall(reply, 0.18, channel);
    expect(run.problems).toEqual([]);
    expect(run.tale.flags).toEqual(expect.arrayContaining(['night-mail', reply, 'brass-catch']));
    expect(run.fights.some(f => f.scene === 'yard')).toBe(false);
    const names = storyItems(run.tale).filter(i => i.name === 'First pay slip');
    expect(names).toHaveLength(1);
    expect(names[0]!.text).toContain(keepsake);
    expect(names[0]!.text).toContain('Rowan');
    expect(run.lines.join(' ')).toContain('ask Rita Bell for the last pay slip');
    expect(run.lines.join(' ')).toContain(reply === 'name-book' ? 'corridor' : 'two hands');
    expect(run.tale).toEqual((await rollCall(reply, 0, channel)).tale);
  });

test('without an answer on the radio the night shift keeps its old instructions', async () => {
  const run = await rollCall('name-book', 0, 'skip');
  expect(run.tale.flags).not.toContain('name-book');
  expect(run.lines.join(' ')).not.toContain('Isaac Green');
});

test('Nell’s pencil only points to a pay slip while there is still time to ask Rita', () => {
  const w = new World(newTale(PREMADES[0]!, { id: 'forward', to: 'Rowan' }));
  const clue = () => radioNotes(w).some(note => note.includes('Eckington Yard'));
  expect(clue()).toBe(false);
  w.flag('radio-line');
  expect(clue()).toBe(true);
  expect(storyItems(w.tale).map(i => i.name)).toContain('Nell’s pencil');
  for (const key of ['pay-slip-closed', 'night-mail', 'street-peace', 'street-blood']) {
    w.flag(key);
    expect(clue()).toBe(false);
    expect(storyItems(w.tale).map(i => i.name)).not.toContain('Nell’s pencil');
    w.unflag(key);
  }
  w.bury('vane');
  expect(clue()).toBe(false);
});
