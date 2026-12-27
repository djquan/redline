import { expect, test } from 'vitest';
import { DRILLS, drillPlan, grade, type Marks } from '../../src/game/drills';
import { LESSONS } from '../../src/game/lessons';
import { Timeline } from '../../src/game/timeline';
import { fresh, importSave, parse, playable } from '../../src/game/saved';
import { PREMADES } from '../../src/rules/premades';
import { key } from '../../src/rules/grid';
import { autoplay } from './harness';

test('the courier lesson quotes the same objective a player can tap', () => {
  const drill = DRILLS.find(d => d.id === 'parcel')!;
  const { e } = new Timeline(drillPlan(drill, PREMADES.slice(0, 4), 'normal'));
  expect(LESSONS.hold!.text(true, [], e, [])).toContain('Keep the courier alive through round 3 or defeat every wave first. Tap “Protect the courier”');
});

test('a leader can be your first fight and you only learn movement once', () => {
  const drill = DRILLS.find(d => d.id === 'oil')!;
  const { e } = new Timeline(drillPlan(drill, PREMADES.slice(0, 4), 'normal'));
  for (const touch of [false, true]) {
    const how = touch ? 'Tap a square to preview' : 'Click a square to move';
    expect(LESSONS.leader!.text(touch, [], e, [])).toContain(how);
    expect(LESSONS.leader!.text(touch, [], e, ['move'])).not.toContain(how);
    const next = LESSONS.move!.text(touch, [], e, ['leader']);
    expect(next).not.toContain(how);
    expect(next).toContain('Each diamond');
  }
});

test.each([1, 2, 3, 4])('the drills have a repeatable legal opening for %i heroes', size => {
  for (const d of DRILLS) {
    const party = PREMADES.slice(0, size);
    const plan = drillPlan(d, party, 'normal');
    expect(drillPlan(d, party, 'normal')).toEqual(plan);
    const t = new Timeline(plan);
    const all = t.e.creatures.concat(t.e.late.map(x => x.c));
    expect(all.filter(c => c.side === 'foe').length).toBeGreaterThan(0);
    expect(all.every(c => t.e.grid.open(c.pos)), d.name).toBe(true);
    expect(new Set(all.map(c => key(c.pos))).size).toBe(all.length);
    expect(playable(t.save())).toBe(true);
    expect(Timeline.resume(t.save()).plan).toEqual(plan);
    expect(t.heroes).toHaveLength(size);
  }
});

test('every exercise can be won by the starting party and a repeat uses the same roll sequence', () => {
  for (const d of DRILLS) {
    const t = new Timeline(drillPlan(d, PREMADES.slice(0, 4), 'normal'));
    const choose = autoplay(t.e);
    for (let i = 0; !('winner' in t.step); i++) {
      if (i > 3000) throw new Error('No conclusion for ' + d.name);
      if ('event' in t.step) t.proceed(); else t.answer(choose(t.step.ask));
    }
    expect(t.e.winner, d.name).toBe('party');
    const again = Timeline.resume(structuredClone(t.save()));
    while ('event' in again.step) again.proceed();
    expect(again.e.winner).toBe('party');
    expect(again.mark).toBe(t.mark);
    const marks: Marks = {};
    grade(marks, again);
    expect(marks[d.id]?.clear).toBe('normal');
    expect(again.credit).toBe(t.credit);
  }
});

test('unrecognized drill labels cannot control a saved fight', () => {
  const s = new Timeline(drillPlan(DRILLS[0]!, PREMADES.slice(0, 4), 'normal')).save();
  s.plan.drill = 'missing';
  expect(playable(s)).toBe(false);
});

test('the night shift teaches the signals, the river and a proper three-round escort even for one rider', () => {
  const yard = DRILLS.find(d => d.scene === 'yard');
  expect(yard?.goal.kind).toBe('signal');
  const bridge = DRILLS.find(d => d.scene === 'bridge')!;
  expect(bridge).toBeDefined();
  for (const size of [1, 2, 3, 4]) {
    const lineup = PREMADES.slice(0, size);
    const escort = drillPlan(DRILLS.find(d => d.id === 'parcel')!, lineup, 'normal');
    expect(escort.foes.some(f => f.round === 3)).toBe(true);
    const trip = new Timeline(drillPlan(yard!, lineup, 'normal'));
    expect(trip.e.signals).toHaveLength(2);
  }
  const t = new Timeline(drillPlan(bridge, PREMADES.slice(0, 4), 'normal'));
  const events = () => {
    const logs: string[] = [];
    while ('event' in t.step) {
      if (t.step.event.t === 'log') logs.push(t.step.event.text);
      t.proceed();
    }
    return logs;
  };
  events();
  expect(t.step).toMatchObject({ ask: { kind: 'turn', id: 'maren' } });
  t.answer({ action: 'shove', target: { creatures: ['foe-0'] } });
  const logs = events();
  expect(logs.join(' ')).toContain('river');
  expect(t.credit).toBe(true);
  expect(Timeline.resume(structuredClone(t.save())).credit).toBe(true);
  const marks: Marks = {};
  grade(marks, t);
  expect(marks).toEqual({});
  t.replay(undefined, 0);
  expect(t.credit).toBe(false);
});

test('every lone student can move first in the yard and see the oil before a charge', () => {
  for (const id of ['lamps', 'oil']) for (const challenge of ['easy', 'normal', 'hard'] as const) {
    for (const student of PREMADES) {
      const d = DRILLS.find(d => d.id === id)!;
      const t = new Timeline(drillPlan(d, [student], challenge));
      while ('event' in t.step) t.proceed();
      expect(t.step, id + ' / ' + student.id + ' / ' + challenge).toMatchObject({ ask: { id: student.id, kind: 'turn' } });
      const c = t.heroes[0]!;
      expect(c.hp).toBe(c.maxHp);
      expect(t.e.get('foe-0').pos).toEqual(d.cast[0]!.at);
    }
  }
});

test('the oil lesson opens with a visible trail that burns the captain and spares the party', () => {
  const lesson = DRILLS.find(d => d.id === 'oil')!;
  for (const size of [1, 2, 3, 4]) {
    const t = new Timeline(drillPlan(lesson, PREMADES.slice(0, size), 'normal'));
    const spark = { x: 8, y: 6 };
    const caught = t.e.flash([spark]).caught;
    expect(caught.some(x => x.id === 'foe-0')).toBe(true);
    expect(caught.every(x => x.side === 'foe')).toBe(true);
    expect(t.e.burnRange(t.e.get('foe-0'))[0]).toBeGreaterThan(0);
    expect(t.e.spills.flatMap(s => [...s.cells]).every(k => {
      const [x, y] = k.split(',').map(Number);
      return t.e.grid.open({ x: x!, y: y! });
    })).toBe(true);
  }
});

test('a saved lesson keeps its own trail, including older openings before there was a fuse', () => {
  const plan = drillPlan(DRILLS.find(d => d.id === 'oil')!, [PREMADES[0]!], 'normal');
  const s = new Timeline(plan).save();
  expect(playable(s)).toBe(true);
  s.plan.oilTrail = [{ x: 99, y: 100 }];
  expect(playable(s)).toBe(false);
  delete s.plan.oilTrail;
  expect(playable(s)).toBe(true);
  expect(Timeline.resume(s).e.flash([{ x: 8, y: 6 }]).caught).toEqual([]);
});

test('wins and extra credit remember their best difficulties independently', () => {
  const marks: Marks = {};
  const d = DRILLS.find(x => x.id === 'river')!;
  for (const challenge of ['normal', 'hard', 'easy'] as const) {
    const t = new Timeline(drillPlan(d, PREMADES.slice(0, 4), challenge));
    const choose = autoplay(t.e);
    let shove = challenge !== 'hard';
    for (let step = 0; !('winner' in t.step); step++) {
      if (step > 3000) throw Error('Bridge encounter did not finish');
      if ('event' in t.step) t.proceed();
      else if (shove && t.step.ask.kind === 'turn') {
        t.answer({ action: 'shove', target: { creatures: ['foe-0'] } });
        shove = false;
      } else {
        const order = choose(t.step.ask);
        t.answer(challenge === 'hard' && typeof order === 'object' && order.action === 'shove' ? { action: 'end' } : order);
      }
    }
    expect(t.e.winner).toBe('party');
    expect(t.credit).toBe(challenge !== 'hard');
    grade(marks, t);
  }
  expect(marks).toEqual({ river: { clear: 'hard', credit: 'normal' } });
  const state = { ...fresh(), marks };
  expect(importSave(JSON.stringify(state)).marks).toEqual(marks);
  const { marks: earned, ...legacy } = state;
  expect(importSave(JSON.stringify(legacy)).marks).toEqual({});
  for (const bad of [{ missing: earned.river }, { lamps: { clear: 'easy', credit: 'normal' } }, { oil: { clear: 'very' } }, { cellar: { clear: ['hard'] } }]) {
    const text = JSON.stringify({ ...state, marks: bad });
    expect(parse(text).marks).toEqual({});
    expect(() => importSave(text)).toThrow();
  }
});

test('the studio opens with a real Crossfire angle and earns its star after a saved signal', () => {
  const d = DRILLS.find(x => x.id === 'crossfire')!;
  const t = new Timeline(drillPlan(d, PREMADES.slice(0, 4), 'normal'));
  const ready = (line: Timeline) => { while ('event' in line.step) line.proceed(); };
  ready(t);
  const target = { creatures: ['foe-0'] };
  expect(t.e.active!.id).toBe('maren');
  t.answer({ action: 'crossfire', target });
  ready(t);
  expect(t.credit).toBe(false);
  const again = Timeline.resume(structuredClone(t.save()));
  for (const line of [t, again]) {
    ready(line);
    line.answer({ action: 'end' });
    ready(line);
    expect(line.e.active!.id).toBe('pip');
    line.answer({ action: 'strike:main:shortsword', target });
    ready(line);
    expect(line.credit).toBe(true);
    expect(line.e.get('foe-0').effects.some(e => e.id === 'crossfire')).toBe(false);
  }
  expect(again.save()).toEqual(t.save());
});
