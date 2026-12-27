import { test, expect } from 'vitest';
import { kind, read } from './reader';
import { storyItems } from '../../src/story/pack';
import { rider } from '../../src/game/run';

for (const [way, item, feat] of [['post-key', 'green-laces', 'green-laces'], ['tie-line', 'mail-tube', 'send-medicine']] as const) {
  test('a moving address leads to the yard and one permanent find via ' + way, async () => {
    const follow = (quit = 0, rideOn = false) => read(11, {
      quit,
      visit: ids => ['tin', 'phone', 'file', 'orchard', 'bell'].find(id => ids.includes(id)),
      lean: (choices, w) => ['investigate', 'turn-plate', way, 'pocket', rideOn ? 'skip' : 'yard', 'orchard-order', 'send-on', 'skip'].find(id => choices.some(c => c.id === id)) ?? kind(choices, w),
    });
    const whole = await follow();
    expect(whole.lines.join(' ')).toContain('tomorrow’s address');
    expect(whole.problems).toEqual([]);
    const t = whole.tale;
    expect(t.flags).toEqual(expect.arrayContaining(['orchard-' + way, 'orchard-order', 'minute-kept', 'night-mail']));
    expect(t.flags).not.toContain('minute-returned');
    expect(t.finds.you?.filter(id => id === 'mail-tube' || id === 'green-laces')).toEqual([item]);
    expect(rider({ build: t.you, state: {}, boons: t.finds.you! }).feats.has(feat)).toBe(true);
    expect(storyItems(t).filter(i => i.name === '14 Orchard Place')).toHaveLength(1);
    expect(whole.fights.some(f => f.scene === 'yard' || f.scene === 'window')).toBe(false);
    const again = await follow(0.33);
    expect(again.tale).toEqual(t);
    expect(again.lines).toEqual(whole.lines);

    const express = await follow(0, true);
    expect(express.problems).toEqual([]);
    expect(express.tale.flags).not.toContain('orchard-order');
    expect(express.lines.join(' ')).toContain(way === 'post-key' ? 'Her own dog knocks her flat' : 'Kit winds it in');
    expect(express.lines.join(' ')).not.toContain('tomorrow’s address');
  });
}
