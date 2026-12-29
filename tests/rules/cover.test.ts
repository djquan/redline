import { expect, test } from 'vitest';
import { playable } from '../../src/game/saved';
import { Timeline, type FightPlan } from '../../src/game/timeline';
import { actionsFor, strikePreview } from '../../src/rules/actions';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, drive, foe, hero } from './harness';

test('ducking behind a low obstacle improves both the attack preview and Reflex only across it', () => {
  const m = hero('maren'), east = foe('archer-sentry'), south = foe('archer-sentry', 1);
  const e = arena([[m, 6, 8], [east, 11, 8], [south, 6, 13]]);
  const take = () => actionsFor(e, m).find(a => a.id === 'take-cover')!;
  const armor = () => strikePreview(e, east, east.attacks[0]!, m);
  expect(take().blocked).toContain('Nothing');
  e.grid.at({ x: 7, y: 8 })!.cover = true;
  expect(armor().dc).toBe(m.ac + 2);
  expect(e.saveMods(m, 'ref', [], east).total).toBe(2);
  expect(e.saveMods(m, 'ref', [], south).total).toBe(0);
  act(e, m, 'take-cover');
  expect(m.turn.actions).toBe(2);
  expect(take().blocked).toContain('Already');
  expect(armor().dc).toBe(m.ac + 4);
  expect(armor().notes).toContain('AC +4 greater cover');
  expect(e.saveMods(m, 'ref', [], east).total).toBe(4);
  expect(e.saveMods(m, 'fort', [], east).total).toBe(0);
  expect(e.ac(m, south).total).toBe(m.ac + 2);
  expect(e.saveMods(m, 'ref', [], south).total).toBe(2);
  act(e, m, 'raise-shield');
  expect(armor().dc).toBe(m.ac + 4);
  expect(e.ac(m, south).total).toBe(m.ac + 2);
  drive(e.walk(m, [m.pos, { x: 6, y: 9 }], { forced: true }));
  expect(m.effects.some(x => x.id === 'cover')).toBe(false);
});

test('a body in the way is not a second wall and a shot breaks the stance', () => {
  const p = hero('pip'), ally = hero('maren'), archer = foe('archer-sentry');
  const e = arena([[p, 3, 4], [ally, 6, 4], [archer, 10, 4]]);
  e.grid.at({ x: 3, y: 5 })!.cover = true;
  expect(e.cover(archer, p)).toBe(1);
  act(e, p, 'swap');
  act(e, p, 'take-cover');
  expect(e.ac(p, archer).total).toBe(p.ac + 2);
  expect(e.saveMods(p, 'ref', [], archer).total).toBe(2);
  const bow = actionsFor(e, p).find(a => a.attack?.range === 60)!;
  act(e, p, bow.id, { creatures: [archer.id] });
  expect(e.ac(p, archer).total).toBe(p.ac + 1);
  expect(e.saveMods(p, 'ref', [], archer).total).toBe(0);
});

test.each([true, false])('a save, undo and replay keep the original cover rule · greater %s', modern => {
  const plan: FightPlan = {
    ...(modern && { greaterCover: true as const }), scene: 'metro', time: 'night', seed: 1, challenge: 'easy',
    party: [{ build: PREMADES[0]!, at: { x: 6, y: 8 } }],
    foes: [{ id: 'archer-sentry', at: { x: 11, y: 8 } }],
  };
  const line = new Timeline(plan);
  line.replay(undefined, 0, true);
  expect(line.canAnswer({ action: 'take-cover' })).toBe(true);
  line.answer({ action: 'take-cover' });
  const save = line.save();
  expect(playable(save)).toBe(true);
  expect(playable({ ...save, plan: { ...plan, greaterCover: 'yes' } } as unknown as typeof save)).toBe(false);
  const back = Timeline.resume(JSON.parse(JSON.stringify(save)));
  expect(back.answers).toEqual([{ action: 'take-cover' }]);
  const protection = () => {
    const m = back.heroes[0]!;
    return back.e.ac(m, back.e.get('foe-0')).total - m.ac;
  };
  expect(protection()).toBe(modern ? 4 : 2);
  back.replay(undefined, 0, true);
  expect(protection()).toBe(2);
  back.answer({ action: 'take-cover' });
  expect(back.save()).toEqual(save);
});

test('moving for cover forecasts the new angle without moving the hero or leaking foes behind walls', () => {
  const m = hero('maren'), east = foe('archer-sentry'), south = foe('archer-sentry', 1);
  const e = arena([[m, 6, 5], [east, 11, 8], [south, 6, 13]]);
  const bench = { x: 6, y: 8 };
  e.grid.at({ x: 7, y: 8 })!.cover = true;
  expect(e.acrossCover(m)).toEqual([]);
  expect(e.acrossCover(m, bench)).toEqual([east]);
  expect(m.pos).toEqual({ x: 6, y: 5 });
  e.grid.at({ x: 9, y: 8 })!.sight = true;
  expect(e.acrossCover(m, bench)).toEqual([]);
});
