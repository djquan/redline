import { expect, test } from 'vitest';
import { board, stops } from '../../src/game/run';
import { PREMADES } from '../../src/rules/premades';
import { hands } from '../../src/story/finale';
import { storyItems } from '../../src/story/pack';
import { World } from '../../src/story/world';
import { SCENES, buildGrid } from '../../src/world/scenes';
import { read } from './reader';

test('the mail train stands on the back track, clear of the postmaster and the seeded ride', () => {
  const yard = SCENES.yard!;
  expect(yard?.sideTrip).toBe(true);
  const g = buildGrid(yard);
  expect(g.open({ x: 11, y: 1 })).toBe(false);
  expect(g.open({ x: 9, y: 4 })).toBe(true);
  expect(g.open({ x: 9, y: 5 })).toBe(true);
  const run = board(PREMADES.slice(0, 4), 1);
  for (let seed = 1; seed <= 100; seed++) expect(stops({ ...run, seed }).some(s => s.scene === 'yard')).toBe(false);
});

test('a courier can deliver the order to stop without hurting the night shift', async () => {
  // Rescuing Ray opens Eckington Yard regardless of who joined the party.
  const want = ['yard', 'countersign', 'send-on', 'skip', 'back'];
  const { tale, fights, lines, problems } = await read(74, {
    cls: 'courier', quit: 0.3, lean: cs => want.find(id => cs.some(c => c.id === id)),
  });
  expect(problems).toEqual([]);
  expect(tale.flags).toContain('riders-saved');
  expect(tale.flags).toContain('night-mail');
  expect(lines.join(' ')).toContain('a receipt for the receipt');
  expect(fights.some(f => f.scene === 'yard')).toBe(false);
});

test.each(['flags', 'whistle', 'show-receipt', 'walk-away'])('the night mail remembers %s through interruptions', async route => {
  const want = ['investigate', 'return', 'two-rings', 'yard', route, 'flags', 'send-on', 'skip'];
  const { tale, fights, lines, problems } = await read(74, {
    luck: 1, quit: 0.3, lean: cs => want.find(id => cs.some(c => c.id === id)),
  });
  expect(problems).toEqual([]);
  expect(lines.some(l => l.includes('NIGHT MAIL'))).toBe(true);
  expect(lines.some(l => l.includes('I’ll ring you back'))).toBe(route === 'show-receipt');
  expect(lines.some(l => l.includes('little hammer between the bells'))).toBe(route === 'show-receipt');
  expect(fights.filter(f => f.scene === 'yard').map(f => f.goal?.kind)).toEqual(route === 'flags' ? ['signal'] : []);
  expect(tale.flags.includes('sent-on')).toBe(route !== 'walk-away');
  expect(storyItems(tale).find(item => item.name === 'The brass catch')).toBeUndefined();
  expect(lines.some(l => l.includes('In a second-grade classroom'))).toBe(route !== 'walk-away');
  const w = new World(tale), before = hands(w);
  w.unflag('night-mail');
  expect(before - hands(w)).toBe(['whistle', 'show-receipt'].includes(route) ? 1 : 0);
});

test.each(['post', 'stay-here'])('one last delivery, %s, with a mid-chapter restart', async final => {
  const want = ['investigate', 'return', 'two-rings', 'yard', 'show-receipt', 'pencil-rubbing', 'send-button', 'skip',
    'neighbors', 'riders', 'out', 'back', 'keys', 'badge', 'talk', 'stop', 'tell', 'sorry', 'come', 'share', 'forward', final, 'hold'];
  const { tale, lines, problems } = await read(74, {
    luck: 1, quit: 0.3, lean: cs => want.find(id => cs.some(c => c.id === id)),
  });
  expect(problems).toEqual([]);
  expect(tale.flags).toEqual(expect.arrayContaining(['minute-returned', 'night-mail']));
  expect(tale.flags).toEqual(expect.arrayContaining(['brass-catch', 'sent-button']));
  expect(storyItems(tale).filter(item => item.name === 'The brass catch')).toEqual([
    expect.objectContaining({ text: expect.stringContaining('platform side') }),
  ]);
  expect(tale.deeds.filter(deed => deed.includes('chessboard'))).toHaveLength(1);
  expect(lines.join(' ')).toContain('I know that catch');
  expect(lines.some(line => line.includes('He’s kept his thumb there'))).toBe(final === 'post');
  expect(tale.ending).toBe(final === 'post' ? 'forward' : 'open');
  const left = lines.some(l => l.includes('still the last car'));
  expect(left).toBe(final !== 'post');
  if (final === 'post') expect(lines.join(' ')).toMatch(/nine hundred signatures/);
});
