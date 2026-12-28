import { expect, test } from 'vitest';
import { lessonFor } from '../../src/game/lessons';
import { Timeline } from '../../src/game/timeline';
import { decide } from '../../src/rules/ai';
import { key } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, drive, foe, hero, LoadedDice, d20 } from './harness';

test('Playback records the floor, stays put through movement, and never attacks an empty square', () => {
  const a = hero('maren'), r = foe('receiver');
  const e = arena([[a, 4, 6], [r, 12, 6]], new LoadedDice([]));
  expect(lessonFor(e, a, [])).not.toBe('playback');
  drive(e.playback.record(e));
  expect(e.playback.marks).toEqual([{ x: 4, y: 6 }]);
  expect(lessonFor(e, a, [])).toBe('playback');
  act(e, a, 'step', { point: { x: 5, y: 6 } });
  expect(e.playback.danger(a)).toBe(false);
  expect(e.playback.danger(a, { x: 4, y: 6 })).toBe(true);
  const { events } = drive(e.playback.discharge(e));
  expect(events[0]).toMatchObject({ t: 'playback', cells: [{ x: 4, y: 6 }] });
  expect(events.some(ev => ev.t === 'hurt')).toBe(false);
  expect(e.playback.marks).toEqual([]);
});

test('at half HP crosses merge, spare blocked cells and can catch their maker only once', () => {
  const a = hero('maren'), b = hero('pip'), r = foe('receiver');
  const dice = new LoadedDice([[3, 6], [4, 6], [5, 6], d20(6)]);
  const e = arena([[a, 1, 1], [b, 1, 2], [r, 7, 6]], dice);
  e.grid.at({ x: 1, y: 0 })!.blocked = true;
  r.hp = r.maxHp / 2;
  expect(drive(e.playback.record(e)).events[0]).toMatchObject({ t: 'record', wide: true });
  expect(e.playback.marks.map(key).sort()).toEqual(['0,1', '0,2', '1,1', '1,2', '1,3', '2,1', '2,2']);
  a.pos = { x: 4, y: 9 }; b.pos = { x: 6, y: 7 }; r.pos = { x: 0, y: 1 };
  expect(e.playback.danger(r)).toBe(true);
  const { events } = drive(e.playback.discharge(e));
  expect(events.filter(ev => ev.t === 'hurt')).toEqual([expect.objectContaining({ id: r.id, amount: 19, type: 'electricity', cause: 'playback' })]);
  expect(dice.left).toBe(0);
});

test('a gap on the reel grants one free return, disabling it stops the next shock', () => {
  const a = hero('maren'), r = foe('receiver');
  const e = arena([[a, 5, 5], [r, 9, 5]], new LoadedDice([[6, 6]]));
  e.round = 1;
  r.feats.add('slow-reel');
  drive(e.playback.record(e));
  expect(e.playback.action(e, a)?.cost).toBe(0);
  act(e, a, 'return-call');
  expect(a.turn.actions).toBe(3);
  expect(e.playback.recorder).toBeUndefined();
  expect(e.playback.action(e, a)).toBeUndefined();
  expect(drive(e.playback.discharge(e)).events).toEqual([]);
  expect(e.playback.danger(a)).toBe(false);
  e.round++;
  drive(e.playback.record(e));
  expect(e.playback.danger(a)).toBe(true);
  expect(e.playback.action(e, a)?.cost).toBe(1);
  drive(e.harm(r, [{ type: 'force', amount: 200, label: 'test' }], a));
  expect(e.playback.marks).toEqual([]);
  expect(drive(e.playback.discharge(e)).events).toEqual([]);
});

test('a round ends with a real save and shock, followed by new marks for the next round', () => {
  const t = new Timeline({ seed: 81, scene: 'distance', time: 'night',
    party: [{ build: { ...PREMADES[0]!, level: 10 }, at: { x: 1, y: 8 } }],
    foes: [{ id: 'receiver', at: { x: 18, y: 5 } }] });
  const events = [];
  while (!('winner' in t.step) && t.e.round < 3) {
    if ('event' in t.step) { events.push(t.step.event); t.proceed(); }
    else {
      const again = Timeline.resume(structuredClone(t.save()));
      while ('event' in again.step) again.proceed();
      expect(again.answers).toEqual(t.answers);
      expect(again.e.playback.marks).toEqual(t.e.playback.marks);
      const answer = t.step.ask.kind === 'turn' ? { action: 'end' } : false;
      expect(t.canAnswer(answer)).toBe(true);
      t.answer(answer);
    }
  }
  expect(events.filter(ev => ev.t === 'record' || ev.t === 'playback').map(ev => ev.t)).toEqual(['record', 'playback', 'record', 'playback']);
  expect(events.some(ev => ev.t === 'hurt' && ev.cause === 'playback')).toBe(true);
});

test('an automated hero can return a shock with just one action left', () => {
  const c = hero('maren'), r = foe('receiver');
  const e = arena([[c, 4, 2], [r, 5, 1]]);
  drive(e.playback.record(e));
  c.turn.actions = 1;
  const choice = decide(e, c);
  expect(choice.action).toBe('return-call');
  act(e, c, choice.action);
  expect(e.playback.danger(c)).toBe(false);
  expect(c.turn.actions).toBe(0);
});

test('one return per party clears exactly one spot, spends one action and hits the weakness', () => {
  const a = hero('maren'), b = hero('pip'), r = foe('receiver');
  const e = arena([[a, 1, 1], [b, 2, 3], [r, 11, 6]], new LoadedDice([[5, 6]]));
  drive(e.playback.record(e));
  expect(e.playback.action(e, r)).toBeUndefined();
  const sent = act(e, a, 'return-call');
  expect(sent.events.find(x => x.t === 'hurt')).toMatchObject({ id: r.id, type: 'electricity', amount: 13 });
  expect(a.turn.actions).toBe(2);
  expect(e.playback.danger(a)).toBe(false);
  expect(e.playback.danger(b)).toBe(true);
  expect(e.playback.action(e, b)?.blocked).toMatch(/Already returned/);
  drive(e.playback.record(e));
  expect(e.playback.action(e, b)?.blocked).toBeNull();
});
