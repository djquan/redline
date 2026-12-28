import { expect, test } from 'vitest';
import { pigeonWaiting } from '../../src/story/pigeon';
import { PREMADES } from '../../src/rules/premades';
import { MATES, newTale, firstName, type Mate, World } from '../../src/story/world';
import { radioNotes } from '../../src/story/radio';
import { storyItems } from '../../src/story/pack';
import { read } from './reader';

function airMail(from: Mate | null, reply: string, quit = 0, channel = 'private') {
  return read(134, {
    letter: { id: 'exchange', to: 'Robin', ...(from && { farewell: { from, to: 'Tern' } }) }, quit,
    visit: ids => ['receiver', 'dispatch', 'mic'].find(i => ids.includes(i)),
    lean: cs => [channel, 'answer', 'pass-window', 'yard', 'bird-post', reply, 'pencil-rubbing', 'send-button', 'skip'].find(i => cs.some(c => c.id === i)),
  });
}

test('Sixpence carries the all-clear without a fight and still gets Nell her move', async () => {
  for (const from of MATES) {
    const got = await airMail(from, 'next-line', 0.2);
    expect(got.problems).toEqual([]);
    expect(got.tale.flags).toEqual(expect.arrayContaining(['night-mail', 'next-line', 'brass-catch', 'sent-button']));
    expect(got.fights.some(f => f.scene === 'yard')).toBe(false);
    expect(got.lines.join(' ')).toContain('Tern');
    expect(got.lines.join(' ')).toContain(firstName(from));
    expect(got.lines.join(' ')).toContain('P.S.');
    expect(got.tale).toEqual((await airMail(from, 'next-line')).tale);
    expect(radioNotes(new World(got.tale)).join(' ')).not.toContain('Eckington');
  }
});

test('an unsigned exchange letter can send a blank page through the pigeon post', async () => {
  const got = await airMail(null, 'blank-page', 0.15, 'match');
  expect(got.problems).toEqual([]);
  expect(got.tale.flags).toEqual(expect.arrayContaining(['radio-air', 'night-mail', 'blank-page']));
  expect(got.lines.join(' ')).toContain('Robin');
  expect(got.lines.join(' ')).toContain('both sides');
  expect(storyItems(got.tale).filter(i => i.name === 'Sixpence’s receipt')).toHaveLength(1);
  const skipped = await airMail(null, 'next-line', 0, 'skip');
  expect(skipped.tale.flags).not.toContain('next-line');
  expect(skipped.tale.flags).toContain('bird-passed');
  expect(storyItems(skipped.tale).some(i => i.name === 'Sixpence’s receipt')).toBe(false);
});

test('the post route is only advertised between replying to Kit and choosing a route through the yard', () => {
  const w = new World(newTale(PREMADES[0]!, { id: 'exchange', to: 'Robin' }));
  expect(pigeonWaiting(w.tale)).toBe(false);
  w.flag('radio-line');
  expect(pigeonWaiting(w.tale)).toBe(true);
  expect(radioNotes(w).join(' ')).toContain('Eckington Yard');
  expect(storyItems(w.tale).map(i => i.name)).toContain('Kit’s racing card');
  for (const key of ['night-mail', 'street-peace', 'street-blood', 'bird-passed', 'next-line', 'blank-page']) {
    w.flag(key);
    expect(pigeonWaiting(w.tale)).toBe(false);
    w.unflag(key);
  }
  w.bury('vane');
  expect(pigeonWaiting(w.tale)).toBe(false);
});
