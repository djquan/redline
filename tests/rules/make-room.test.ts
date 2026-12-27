import { test, expect } from 'vitest';
import { fresh, importSave } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { PREMADES } from '../../src/rules/premades';
import { storyItems } from '../../src/story/pack';
import { RECIPES } from '../../src/story/recipes';
import { World, buildOf, newTale } from '../../src/story/world';
import { act, arena, foe, hero } from './harness';

function kitchen() {
  const a = hero('maren'), b = hero('brannoch'), other = hero('pip'), wolf = foe('wolf');
  const e = arena([[a, 5, 5], [b, 5, 7], [other, 4, 5], [wolf, 6, 5]]);
  a.cookWith = b.id;
  b.cookWith = a.id;
  const move = (c = a) => actionsFor(e, c).find(x => x.id === 'make-room');
  const swap = (x = b, c = a) => act(e, c, 'make-room', { creatures: [x.id] });
  return { a, b, other, wolf, e, move, swap };
}

test.each(RECIPES)('$name gives just the two travelling cooks a shared move', r => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  const [first, second] = r.cooks;
  w.join(first); w.join(second);
  expect(w.cookWith(first)).toBeUndefined();
  w.flag('cooked-' + r.id);
  expect(w.cookWith(first)).toBe(second);
  expect(w.cookWith(second)).toBe(first);
  expect(w.cookWith('you')).toBeUndefined();
  expect(storyItems(w.tale)[0]!.text).toContain('Make Room');
  w.muster([second]);
  expect(w.cookWith(second)).toBeUndefined();
  expect(w.cookWith(first)).toBeUndefined();
  w.muster([second, first]);
  expect(w.cookWith(second)).toBe(first);
  w.part(first, 'dead');
  expect(w.cookWith(second)).toBeUndefined();
  expect(storyItems(w.tale)[0]!.text).not.toContain('Make Room');
});

test('only the two cooks can exchange places, spending one action between them and no reaction', () => {
  const { a, b, other, wolf, e, move, swap } = kitchen();
  expect(move(other)).toBeUndefined();
  expect(move()?.desc).toContain(b.name);
  swap(a); swap(other); swap(wolf);
  expect(a.turn.actions).toBe(3);
  e.express = 7;
  e.spills.push({ kind: 'oil', cells: new Set(['5,5']), until: 3, dc: 10 });
  expect(move()?.effect?.(b)).toMatch(/train/i);
  expect(move()?.effect?.(b)).toMatch(/fire/i);
  const ac = e.ac(b).total;
  expect(swap().events).toContainEqual({ t: 'exchange', id: a.id, target: b.id, onFoot: true });
  expect(e.ac(b).total).toBe(ac + 1);
  expect(b.effects.find(x => x.id === 'make-room')?.expires).toEqual({ when: 'start', who: a.id, turns: 1 });
  expect(b.hp).toBeLessThan(b.maxHp);
  expect([a.pos.y, b.pos.y, a.turn.actions, b.turn.actions]).toEqual([7, 5, 2, 3]);
  expect(move()?.blocked).toBeTruthy();
  expect(move(b)?.blocked).toBeTruthy();
  swap(a, b);
  expect([a.pos.y, b.pos.y]).toEqual([7, 5]);
});

test('Make Room needs a clear path and both cooks standing and free', () => {
  const { a, b, e, move, swap } = kitchen();
  b.cookWith = 'pip';
  expect(move()).toBeUndefined();
  b.cookWith = a.id;
  for (const c of [a, b]) for (const id of ['prone', 'grabbed', 'restrained', 'unconscious', 'stunned'] as const) {
    c.effects.push({ id, name: id, source: c.id, condition: { id, value: 1 } });
    expect(move()?.blocked).toBeTruthy();
    swap();
    c.effects.pop();
  }
  b.pos.y = 8;
  swap();
  b.pos.y = 7;
  const wall = e.grid.at({ x: 5, y: 6 })!;
  wall.blocked = true;
  swap();
  wall.blocked = false;
  wall.sight = true;
  swap();
  wall.sight = false;
  expect(a.turn.actions).toBe(3);
  expect(move()?.blocked).toBeNull();
});

test('a save during the swap remembers both the new squares and the shared use', () => {
  const t = new Timeline({
    scene: 'mall', time: 'day', seed: 57,
    party: [
      { build: buildOf('maren'), at: { x: 4, y: 5 }, cookWith: 'brannoch' },
      { build: buildOf('brannoch'), at: { x: 3, y: 5 }, cookWith: 'maren' },
    ], foes: [{ id: 'giant-rat', at: { x: 15, y: 5 } }],
  });
  while ('event' in t.step) t.proceed();
  const who = t.e.active!, partner = t.e.get(who.cookWith!);
  const from = who.pos, to = partner.pos;
  t.answer({ action: 'make-room', target: { creatures: [partner.id] } });
  const save = fresh();
  save.fights.sandbox = t.save();
  const again = Timeline.resume(importSave(JSON.stringify(save)).fights.sandbox!);
  while ('event' in again.step) again.proceed();
  expect(again.e.get(who.id).pos).toEqual(to);
  expect(again.e.get(partner.id).pos).toEqual(from);
  for (const hero of again.heroes) expect(hero.used.has('make-room')).toBe(true);
  const cook = save.fights.sandbox.plan.party[0]!;
  for (const id of ['maren', 'nobody', 'pip']) {
    cook.cookWith = id;
    expect(() => importSave(JSON.stringify(save))).toThrow();
  }
  delete cook.cookWith;
  expect(() => importSave(JSON.stringify(save))).toThrow();
});

test('a cook dropped by the fire while crossing cannot cover the other one', () => {
  const { a, b, e, swap } = kitchen();
  a.hp = 1;
  e.spills.push({ kind: 'oil', cells: new Set(['5,7']), until: 3, dc: 10 });
  swap();
  expect(a.hp).toBe(0);
  expect(b.effects.some(x => x.id === 'make-room')).toBe(false);
});
