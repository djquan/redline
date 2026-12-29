import { expect, test } from 'vitest';
import { validEntry } from '../../src/game/saved';
import { storyVictory } from '../../src/game/story-fight';
import { Timeline } from '../../src/game/timeline';
import { decide } from '../../src/rules/ai';
import { trialPlan } from './balance';
import { read } from './reader';
import { actionsFor } from '../../src/rules/actions';
import { condition } from '../../src/rules/creature';
import { act, arena, drive, foe, hero } from './harness';

function furnace() {
  const stove = foe('night-shift'), m = hero('maren'), b = hero('brannoch');
  stove.feats.add('time-cards');
  const e = arena([[stove, 6, 5], [m, 5, 5], [b, 1, 3]]);
  const hit = (amount = 1) => drive(e.land(stove, stove.attacks[0]!, m, [{ type: 'bludgeoning', amount }], false));
  const cards = () => actionsFor(e, b).filter(a => ['clock-out', 'borrow-hour'].includes(a.id) && !a.blocked);
  return { e, m, b, stove, hit, cards };
}

test('one loose card belongs to the whole party, only after a damaging hit from the working furnace', () => {
  const { e, b, m, stove, hit, cards } = furnace();
  hit(0);
  expect(cards()).toHaveLength(0);
  stove.feats.delete('time-cards');
  hit();
  expect(cards()).toHaveLength(0);
  stove.feats.add('time-cards');
  hit(); hit();
  expect(cards().map(a => a.name)).toEqual(['Clock Rosa out', 'Borrow an hour']);
  expect(actionsFor(e, stove).some(a => a.id === 'clock-out')).toBe(false);
  e.active = b;
  act(e, b, 'clock-out');
  expect(b.turn.actions).toBe(2);
  expect(stove.maxHp - stove.hp).toBeGreaterThanOrEqual(8);
  expect(stove.maxHp - stove.hp).toBeLessThanOrEqual(18);
  expect(condition(stove, 'slowed')).toBe(1);
  expect(cards()).toHaveLength(0);
  act(e, m, 'borrow-hour');
  expect(m.turn.actions).toBe(3);
  hit();
  expect(cards()).toHaveLength(0);
  e.round++;
  hit();
  expect(cards()[0]?.name).toBe('Clock Sid out');
});

test('borrowing a worker’s hour gives exactly one action and leaves the furnace hot', () => {
  const { e, b, stove, hit, cards } = furnace();
  hit();
  e.active = b;
  act(e, b, 'borrow-hour');
  act(e, b, 'borrow-hour');
  expect(b.turn.actions).toBe(4);
  expect(stove.hp).toBe(stove.maxHp);
  expect(condition(stove, 'slowed')).toBe(0);
  expect(cards()).toHaveLength(0);
  expect(e.timeCards.report()).toEqual({ borrowed: ['Rosa'], clocked: [] });
});

test('an unread card keeps its name across rounds and disappears if the stove falls', () => {
  const { e, hit, cards, stove } = furnace();
  hit();
  e.round++;
  hit();
  expect(cards()[0]?.name).toBe('Clock Rosa out');
  stove.hp = 0;
  expect(cards()).toHaveLength(0);
  expect(e.timeCards.report()).toBeUndefined();
});

test.each(['cover-shift', 'leave-shift'])('the borrowed hour survives a fight reload and follows you to Saturday · %s', async choice => {
  const priority = ['pipe-orange', 'firebox', choice, 'pipe-silver', 'cross-orange', 'valve'];
  const { tale, problems, lines } = await read(83, {
    fullCampaign: true, through: 'birthday', quit: 0.13,
    visit: ids => ['inspect-orange', 'inspect-silver'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('esther-called') ? priority.find(id => cs.some(c => c.id === id)) : undefined,
    play: (f, w) => {
      if (f.foes[0]?.id !== 'night-shift') return;
      let t = new Timeline(trialPlan(f, w.party(), 1, 'normal'));
      while (!('winner' in t.step)) {
        if ('event' in t.step) { t.proceed(); continue; }
        const { ask } = t.step;
        const borrow = t.e.timeCards.waiting === 'Rosa' && t.canAnswer({ action: 'borrow-hour' });
        t.answer(ask.kind === 'reaction' ? true : borrow ? { action: 'borrow-hour' } : decide(t.e, t.e.get(ask.id)));
        if (borrow) {
          t = Timeline.resume(structuredClone(t.save()));
          expect(t.e.timeCards.report()).toEqual({ borrowed: ['Rosa'], clocked: [] });
          expect(t.canAnswer({ action: 'borrow-hour' })).toBeFalsy();
        }
      }
      expect(t.step.winner).toBe('party');
      return storyVictory(w, t, f.chapter, 0);
    },
  });
  expect(problems).toEqual([]);
  expect(tale.flags).toEqual(expect.arrayContaining([choice, 'clocked-out', 'cross-orange', 'free-hand']));
  expect(tale.deeds.filter(d => d.includes('borrowed time from Rosa'))).toHaveLength(1);
  expect(tale.flags.includes('shift-paid')).toBe(choice === 'cover-shift');
  expect(lines.join(' ')).toContain(choice === 'cover-shift' ? 'shell on the egg' : 'names on the sheet');
});

test('a journal can only assign each loose time card once and only to a real worker', () => {
  const entry = { k: 'fight' as const, falls: 1, living: 0, fallen: [] };
  expect(validEntry(entry)).toBe(true);
  const hours = { clocked: ['Rosa', 'Anwar'], borrowed: ['Sid'] };
  expect(validEntry({ ...entry, hours })).toBe(true);
  expect(validEntry({ ...entry, hours, yielded: true })).toBe(false);
  for (const borrowed of [['Rosa'], ['Sid', 'Sid'], ['Min'], [], ['Maren']]) {
    expect(validEntry({ ...entry, hours: { ...hours, borrowed } })).toBe(false);
  }
  expect(validEntry({ ...entry, hours: null! })).toBe(false);
});
