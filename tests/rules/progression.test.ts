import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { toCreature } from '../../src/rules/character';
import { parseDice, SeededRng } from '../../src/rules/core';
import { Encounter } from '../../src/rules/encounter';
import { Grid } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { spellRank, weaponDice } from '../../src/rules/progression';
import { act, arena, drive, foe, LoadedDice } from './harness';

const veteran = (id: string, level: number, ...learned: string[]) => toCreature({ ...PREMADES.find(b => b.id === id)!, level, learned });

test('both weapon sets, thrown variants and unarmed strikes gain dice at five and nine', () => {
  for (const [level, count] of [[4, 1], [5, 2], [8, 2], [9, 3], [10, 3]] as const) {
    expect(weaponDice(level)).toBe(count);
    for (const b of PREMADES) {
      const c = veteran(b.id, level);
      for (const a of [...c.attacks, ...c.altAttacks ?? []]) expect(parseDice(a.dice).count, a.name).toBe(count);
    }
  }
});

test.each([3, 4, 5, 6, 7, 8, 9, 10])('level %i heal and barrage roll the advertised dice', level => {
  const nurse = veteran('brannoch', level), patient = veteran('maren', 10), mage = veteran('ilyrene', level);
  const target = foe('zombie-shambler'), rank = Math.ceil(level / 2), shards = level < 5 ? 1 : level < 9 ? 2 : 3;
  expect(spellRank(level)).toBe(rank);
  const rolls = new LoadedDice([...Array.from({ length: rank }, (): [number, number] => [1, 8]), ...Array.from({ length: shards }, (): [number, number] => [1, 4])]);
  const e = arena([[nurse, 2, 2], [patient, 3, 2], [mage, 2, 3], [target, 6, 3]], rolls);
  patient.hp = 1;
  act(e, nurse, 'cast:heal:0', { creatures: [patient.id] });
  expect(patient.hp).toBe(1 + rank);
  e.active = mage;
  const volley = actionsFor(e, mage).find(a => a.id === 'cast:force-barrage:0')!;
  expect(volley.desc).toContain(`${volley.variant} per action, each 1d4+1 force`);
  expect(volley.aim).toMatchObject({ count: shards });
  act(e, mage, 'cast:force-barrage:0', { creatures: [target.id] });
  expect(target.maxHp - target.hp).toBe(shards * 2);
  expect(rolls.left).toBe(0);
});

test('training affects speed, HP, trained skills, saves and incoming damage', () => {
  const c = veteran('maren', 10, 'signal-runner', 'night-porter', 'rain-or-shine', 'night-school', 'double-lining', 'iron-rail');
  const base = veteran('maren', 10);
  expect(c.speed - base.speed).toBe(10);
  expect(c.maxHp - base.maxHp).toBe(20);
  for (const s of ['fort', 'ref', 'will'] as const) expect(c.saves[s] - base.saves[s]).toBe(2);
  for (const skill of c.trained) expect(c.skills[skill] - base.skills[skill]).toBe(2);
  const e = arena([[c, 2, 2]]);
  for (const type of ['fire', 'cold', 'slashing', 'piercing', 'bludgeoning'] as const) {
    expect(e.soak(c, [{ type, amount: 10 }]).total).toBe(type === 'fire' || type === 'cold' ? 6 : 4);
  }
});

test('positioning, target health and critical hits change the damage forecast', () => {
  const c = veteran('pip', 10, 'side-by-side', 'opening-gambit', 'cut-the-line', 'brass-knuckles');
  const friend = veteran('maren', 10), target = foe('wolf');
  const e = arena([[c, 2, 2], [friend, 1, 2], [target, 3, 2]]);
  expect(e.ac(c).total).toBe(c.ac + 1);
  friend.pos.x = 8;
  expect(e.ac(c).total).toBe(c.ac);
  const damage = () => e.expected(c, c.attacks[0]!, target);
  const [hit, critical] = damage();
  target.hp--;
  expect(damage()).toEqual([hit - 3.5, critical - 7]);
  target.hp = Math.floor(target.maxHp / 2);
  expect(damage()).toEqual([hit, critical]);
  c.feats.delete('brass-knuckles');
  expect(damage()).toEqual([hit, critical - 9]);
});

test('All Aboard helps nearby survivors once, even when its owner goes down', () => {
  const c = veteran('maren', 10, 'all-aboard'), near = veteran('pip', 10), far = veteran('grukka', 10);
  const e = arena([[c, 2, 2], [near, 5, 2], [far, 6, 2], [foe('wolf'), 8, 2]]);
  near.hp = far.hp = 1;
  drive(e.harm(c, [{ amount: c.hp, type: 'force' }], undefined));
  expect([c.hp, near.hp, far.hp]).toEqual([0, 16, 1]);
  drive(e.heal(c, 30));
  drive(e.harm(c, [{ amount: 1, type: 'force' }], undefined));
  expect([c.hp, near.hp]).toEqual([29, 16]);
});

test('service talents grant actions on their own rounds and Second Bell rings once', () => {
  const c = veteran('maren', 10, 'early-service', 'through-service', 'second-bell'), enemy = foe('wolf');
  expect(c.initiative).toBe(veteran('maren', 10).initiative + 4);
  c.hp = 7;
  enemy.pos = { x: 9, y: 9 };
  enemy.speed = 0;
  const e = new Encounter(new Grid(10, 10), [c, enemy], new SeededRng(3), undefined, { goal: { kind: 'hold', rounds: 4 } });
  const turns: number[] = [];
  drive(e.run(), ask => {
    if (ask.kind === 'turn') turns.push(c.turn.actions);
    return { action: 'end' };
  });
  expect(turns).toEqual([4, 4, 4, 3]);
  expect(c.hp).toBe(27);
});
