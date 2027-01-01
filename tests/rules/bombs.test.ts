import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { BOONS } from '../../src/rules/boons';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const acid = 'acid-flask', fire = 'alchemists-fire';

function toss(item: string, dice: LoadedDice, user = 'maren') {
  const c = hero(user), target = foe('wolf'), ally = hero('brannoch'), other = foe('wolf', 1);
  const e = arena([[c, 1, 2], [target, 5, 2], [ally, 5, 3], [other, 6, 1]], dice);
  target.ac = c.bombBonus + 10;
  c.items[item] = 1;
  const id = 'item:' + item;
  return { c, e, target, ally, other,
    preview: () => actionsFor(e, c).find(a => a.id === id)!.preview!(target),
    run: () => act(e, c, id, { creatures: [target.id] }).events };
}

for (const [item, type, direct, persistent, doubled] of [
  [acid, 'acid', 1, '1d6', '2d6'], [fire, 'fire', 5, '1', '2'],
] as const) {
  test.each([[1, 0], [6, 1], [12, 2], [20, 3]] as const)(`a ${item} roll of %i resolves degree %i on precisely the lit squares`, (die, degree) => {
    const dice = new LoadedDice([d20(die), ...(item === fire && degree >= 2 ? [[5, 8] as [number, number]] : [])]);
    const { c, target, ally, other, preview, run } = toss(item, dice);
    expect(preview().damage).toEqual(item === fire ? [5.5, 10] : [2, 3]);
    expect(preview().also).toContain('Persistent ' + type + ' · ' + persistent + ' or ' + doubled + ' on a crit');
    const events = run();
    expect(events.find(x => x.t === 'swing')?.degree).toBe(degree);
    const cells = events.find(x => x.t === 'splash')?.cells;
    expect(cells).toEqual(!degree ? undefined : degree === 1 ? [target.pos] : [target.pos, ally.pos, other.pos]);
    expect(target.maxHp - target.hp).toBe([0, 1, direct + 1, direct * 2 + 1][degree]);
    for (const neighbor of [ally, other]) expect(neighbor.maxHp - neighbor.hp).toBe(degree >= 2 ? 1 : 0);
    expect(target.persistent).toEqual(degree < 2 ? {} : { [type]: degree === 3 ? doubled : persistent });
    expect([ally.persistent, other.persistent]).toEqual([{}, {}]);
    expect([c.turn.actions, c.turn.attacks, c.items[item], dice.left]).toEqual([2, 1, 0, 0]);
  });
}

test('an adjacent thrower and a large creature each take splash just once', () => {
  const c = hero('maren'), target = foe('wolf'), brute = foe('zombie-brute', 1);
  const e = arena([[c, 4, 2], [target, 5, 2], [brute, 6, 1]], new LoadedDice([d20(20)]));
  c.items[acid] = 1;
  const { events } = act(e, c, 'item:' + acid, { creatures: [target.id] });
  expect(events.find(x => x.t === 'splash')?.cells).toHaveLength(6);
  expect(c.maxHp - c.hp).toBe(1);
  expect(brute.maxHp - brute.hp).toBe(1);
});

test('a failed concealment check consumes the flask and attack without splash or ignition', () => {
  const { c, e, target, run } = toss(fire, new LoadedDice([d20(4)]));
  drive(e.afflict(c, 'dazzled', 1, target));
  const oil = e.slicken([target.pos], 15, 'oil');
  const events = run();
  expect(events).toContainEqual(expect.objectContaining({ detail: 'flat check 4 vs 5' }));
  expect(events.filter(x => x.t === 'splash' || x.t === 'hurt' || x.t === 'blaze')).toEqual([]);
  expect(oil.until).toBeUndefined();
  expect([c.turn.attacks, c.items[fire]]).toEqual([1, 0]);
});

test('a Reactive Strike that drops the thrower before release cannot hurt the intended target', () => {
  const c = hero('brannoch'), guard = foe('orc-veteran'), wolf = foe('wolf');
  const e = arena([[c, 2, 2], [guard, 2, 3], [wolf, 6, 2]], new LoadedDice([d20(20), [5, 8]]));
  c.hp = 1;
  c.items[acid] = 1;
  const { events } = act(e, c, 'item:' + acid, { creatures: [wolf.id] }, () => false);
  expect(c.hp).toBe(0);
  expect(wolf.hp).toBe(wolf.maxHp);
  expect(events.filter(x => x.t === 'splash')).toEqual([]);
});

test.each(['mitt', 'theatre'])('%s intercepts a direct hit before the flask can break', item => {
  const { c, e, target, run, preview } = toss(acid, new LoadedDice([d20(20)]));
  BOONS[item]!.grant(target);
  if (item === 'theatre') act(e, target, 'cast-shadow', { creatures: [target.id] });
  expect(preview().damage).toEqual([0, 0]);
  expect(preview().also).toContain('stops a hit');
  expect(run().filter(x => x.t === 'hurt' || x.t === 'splash')).toEqual([]);
  expect(c.items[acid]).toBe(0);
  expect(target.persistent).toEqual({});
});

test('Burn It! and Anthem share one status bonus, with a separate bonus to persistent fire', () => {
  const { e, c, target, ally, run, preview } = toss(fire, new LoadedDice([d20(20), [4, 8]]), 'fizzwick');
  e.apply(c, { id: 'anthem', name: 'Courageous Anthem', source: c.id, mods: [{ stat: 'damage', type: 'status', value: 1, label: 'anthem' }] });
  expect(preview().damage).toEqual([6.5, 12]);
  expect(preview().also).toContain('Persistent fire · 2 or 4 on a crit');
  run();
  expect(target.maxHp - target.hp).toBe(11);
  expect(target.persistent.fire).toBe('4');
  expect(ally.maxHp - ally.hp).toBe(1);
});

test('a bomb keeps Sneak Attack but gains neither a rune bonus nor a second weapon die', () => {
  const dice = new LoadedDice([d20(12), [2, 8], [5, 6]]);
  const { e, c, target, ally, run, preview } = toss(fire, dice, 'pip');
  ally.pos = { x: 1, y: 3 };
  act(e, ally, 'cast:runic-weapon:0', { creatures: [c.id] });
  expect(actionsFor(e, c).find(a => a.id === 'strike:main:shortsword')?.rune).toBe(1);
  drive(e.afflict(target, 'off-guard', 1, c));
  expect(preview()).toMatchObject({ bonus: c.bombBonus, damage: [9, 17] });
  expect(run()).toContainEqual(expect.objectContaining({ detail: '2 fire + 1 splash + 5 sneak attack' }));
  expect(dice.left).toBe(0);
});

test('a hit applies weakness and resistance once to direct plus splash, and separately per neighbor', () => {
  const { target, other, ally, preview, run } = toss(acid, new LoadedDice([d20(12)]));
  target.weak.acid = 5;
  target.resist.acid = 3;
  other.weak.acid = 3;
  ally.resist.acid = 2;
  expect(preview().damage).toEqual([4, 5]);
  expect(preview().also).toContain('Ordinary miss · 3 to target only');
  run();
  expect([target.maxHp - target.hp, other.maxHp - other.hp, ally.maxHp - ally.hp]).toEqual([4, 4, 0]);
});

test.each(['resistance', 'immunity'])('%s can stop the entire hit and the persistent acid while splash reaches others', defense => {
  const { target, other, preview, run } = toss(acid, new LoadedDice([d20(20)]));
  if (defense === 'immunity') target.immune = [...target.immune, 'acid'];
  else target.resist.acid = 3;
  expect(preview().damage).toEqual([0, 0]);
  expect(preview().also).not.toContain('Persistent');
  run();
  expect(target.hp).toBe(target.maxHp);
  expect(target.persistent).toEqual({});
  expect(other.maxHp - other.hp).toBe(1);
});

test('only a critical hit can leave acid behind if resistance absorbs a normal hit', () => {
  const { target, preview, run } = toss(acid, new LoadedDice([d20(20)]));
  target.resist.acid = 2;
  expect(preview().damage).toEqual([0, 1]);
  expect(preview().also).toContain('Persistent acid · 2d6 on a crit');
  run();
  expect(target.persistent.acid).toBe('2d6');
});

test('a creature immune to critical hits takes normal direct and persistent damage', () => {
  const { target, preview, run } = toss(acid, new LoadedDice([d20(20)]));
  target.immune = [...target.immune, 'critical-hits'];
  expect(preview().damage).toEqual([2, 2]);
  expect(preview().also).not.toContain('2d6');
  run();
  expect(target.persistent.acid).toBe('1d6');
});

test('reapplying acid keeps the stronger effect while another type can coexist', () => {
  const { e, c, target, run, preview } = toss(acid, new LoadedDice([d20(20), d20(17)]));
  c.items[acid] = 2;
  e.persist(target, 'acid', '1');
  e.persist(target, 'fire', '1d6');
  run();
  expect(preview().also).toContain('Persistent acid · 2d6');
  expect(preview().also).not.toContain('1d6');
  run();
  expect(e.persist(target, 'acid', '1')).toBe(false);
  expect(target.persistent).toEqual({ acid: '2d6', fire: '1d6' });
});

test('a neighboring oil patch ignites only on a hit and can burn a friend outside splash range', () => {
  const { e, target, ally, other, preview, run } = toss(fire, new LoadedDice([d20(6)]));
  const oil = e.slicken([other.pos, { x: 7, y: 1 }], 15, 'oil');
  ally.pos = { x: 7, y: 1 };
  expect(preview().also).toContain('Oil can burn ' + ally.name);
  run();
  expect(oil.until).toBeUndefined();
  expect(target.maxHp - target.hp).toBe(1);
  const hit = toss(fire, new LoadedDice([d20(12), [3, 8], [3, 6], [4, 6]]));
  hit.ally.pos = { x: 7, y: 1 };
  hit.e.slicken([hit.other.pos, hit.ally.pos], 15, 'oil');
  expect(hit.run().some(x => x.t === 'blaze')).toBe(true);
  expect(hit.ally.hp).toBeLessThan(hit.ally.maxHp);
});

test('the AI favors a cluster, then changes targets to spare a friend', () => {
  const { e, c, target, ally, other } = toss(fire, new LoadedDice([]));
  c.turn.actions = 1;
  target.ac = 9;
  other.ac = 10;
  ally.pos = { x: 10, y: 10 };
  const throwAt = (id: string) => ({ action: 'item:' + fire, target: { creatures: [id] } });
  expect(decide(e, c)).toEqual(throwAt(target.id));
  ally.pos = { x: 5, y: 3 };
  expect(decide(e, c)).toEqual(throwAt(other.id));
  e.slicken([target.pos, ally.pos], 15, 'oil');
  expect(decide(e, c).action).not.toBe('item:' + fire);
});

function openingThrow(seed: number, modern: boolean) {
  const { splash, ...older } = FIGHT_RULES;
  return new Timeline({
    ...older, ...(modern && { splash }), seed, scene: 'metro', time: 'night', challenge: 'normal',
    party: [
      { build: { ...PREMADES[1]!, items: { [acid]: 2 } }, at: { x: 3, y: 7 } },
      { build: PREMADES[2]!, at: { x: 7, y: 6 } },
    ],
    foes: [{ id: 'zombie-shambler', at: { x: 7, y: 7 }, hp: 80 }],
  }, [{ action: 'item:' + acid, target: { creatures: ['foe-0'] } }]);
}

test('a critical Acid Flask rolls both dice before the zombie recovers at the end of its turn', () => {
  const t = openingThrow(1, true);
  t.answer({ action: 'end' });
  const details: string[] = [];
  const restored = Timeline.resume(structuredClone(t.save()), event => {
    if (event.t === 'log' && event.detail) details.push(event.detail);
  });
  expect(details.slice(-2)).toEqual(['8 persistent acid', 'flat check 20 vs 15']);
  expect(restored.e.get('foe-0').hp).toBe(57);
  expect(restored.e.get('foe-0').persistent.acid).toBeUndefined();
});

for (const modern of [false, true]) test.each([1, 3])('seed %i preserves the flask result and replay mark · remaster ' + modern, seed => {
  const t = openingThrow(seed, modern);
  expect(t.answers).toHaveLength(1);
  const resumed = Timeline.resume(structuredClone(t.save()));
  expect(resumed.save()).toEqual(t.save());
  expect(resumed.mark).toBe(t.mark);
  const target = resumed.e.get('foe-0');
  expect(target.hp).toBe(seed === 3 ? 79 : modern ? 65 : 77);
  expect(target.persistent).toEqual(seed === 3 ? {} : { acid: modern ? '2d6' : '1d6' });
  expect(resumed.e.get('brannoch').hp).toBe(modern && seed === 3 ? 20 : 19);
});
