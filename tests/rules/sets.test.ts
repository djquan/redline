import { expect, test } from 'vitest';
import { board, give, rider } from '../../src/game/run';
import { Timeline, type FightPlan } from '../../src/game/timeline';
import { BOONS } from '../../src/rules/boons';
import { PREMADES } from '../../src/rules/premades';
import { activeSets, SETS, setOf } from '../../src/rules/sets';
import { equip, gear } from '../../src/story/pack';
import { newTale } from '../../src/story/world';
import { arena, d20, drive, LoadedDice } from './harness';

const build = PREMADES[0]!;
const dressed = (...boons: string[]) => rider({ build, boons, state: {} });

test('every find belongs to one set, two different pieces unlock it only once', () => {
  expect(SETS.flatMap(s => s.pieces).sort()).toEqual(Object.keys(BOONS).sort());
  for (const set of SETS) {
    const [a, b, c] = set.pieces;
    expect(activeSets([a!, a!])).toEqual([]);
    expect(activeSets([a!, b!, c!])).toEqual([set]);
    expect(setOf(a!)).toBe(set);
  }
  expect(activeSets(['token', 'whistle', 'sneer', 'band'])).toHaveLength(2);
});

test('matching Speed and Reflex apply to the wearer in both modes and come off on a transfer', () => {
  const tale = newTale({ ...build, id: 'you' });
  tale.finds.you = ['boots'];
  tale.pack = [{ id: 'coat', source: 'Battle' }];
  const before = gear(tale, tale.you).c;
  expect(equip(tale, tale.you, 'coat')).toBe(true);
  const after = gear(tale, tale.you).c;
  expect(after.speed).toBe(before.speed + 5);
  expect(after.saves.ref).toBe(before.saves.ref + 1);
  expect(after.speed).toBe(dressed('coat', 'boots').speed);
  expect(equip(tale, build, 'coat')).toBe(true);
  expect(gear(tale, tale.you).c.speed).toBe(before.speed);
  expect(gear(tale, build).c.speed).toBe(dressed().speed);
  const run = board(PREMADES.slice(0, 2), 17);
  for (const id of ['boots', 'coat']) { run.found = id; give(run, 0); }
  expect(rider(run.riders[0]!).speed).toBe(after.speed);
  expect(rider(run.riders[1]!).finds).toBeUndefined();
});

test('a living patient gets the extra healing only when hurt and not past full', () => {
  const c = dressed('vest', 'thermos');
  const e = arena([[c, 4, 5]]);
  c.hp = 1;
  drive(e.heal(c, 0));
  expect(c.hp).toBe(1);
  drive(e.heal(c, 3));
  expect(c.hp).toBe(6);
  drive(e.heal(c, c.maxHp));
  expect(c.hp).toBe(c.maxHp);
});

test('a matched ticket cancels one critical failure, leaves ordinary failures alone, and spends no extra roll', () => {
  const c = dressed('token', 'half-ticket');
  const dice = new LoadedDice([d20(9), d20(1), d20(1)]);
  const e = arena([[c, 4, 5]], dice);
  const save = () => drive(e.save(c, 'will', c.saves.will + 11, []));
  expect(save().result).toBe(1);
  const saved = save();
  expect(saved.result).toBe(1);
  expect(JSON.stringify(saved.events)).toContain('Last Chance');
  expect(save().result).toBe(0);
  expect(dice.left).toBe(0);
});

test('the line crew adds flat electricity alongside a Live Wire on both weapon sets', () => {
  const c = dressed('maul', 'spark', 'punch');
  for (const a of [...c.attacks, ...(c.altAttacks ?? [])]) {
    expect(a.extra?.filter(x => x.type === 'electricity').map(x => x.dice)).toEqual(['1d4', '1']);
  }
});

test('new battles keep their armor bonus across resume, and old battles keep their original rules', () => {
  const plan: FightPlan = { scene: 'ruin', time: 'day', seed: 75, party: [{ build, boons: ['badge', 'sneer'], at: { x: 5, y: 5 } }], foes: [{ id: 'giant-rat', at: { x: 7, y: 5 } }] };
  for (const [p, n] of [[plan, 0], [{ ...plan, sets: true }, 1]] as const) {
    const t = new Timeline(p);
    expect(t.heroes[0]!.ac).toBe(dressed().ac + n);
    const again = Timeline.resume(JSON.parse(JSON.stringify(t.save())));
    expect(again.heroes[0]!.ac).toBe(t.heroes[0]!.ac);
    expect(again.heroes[0]!.finds?.some(f => f.name.includes('Night Watch'))).toBe(!!n);
  }
});
