import { expect, test } from 'vitest';
import { board, clear, give, rider } from '../../src/game/run';
import { fresh, importSave } from '../../src/game/saved';
import { PREMADES } from '../../src/rules/premades';

test('a vending machine reports both a potion spent and the replacement, even if the count is unchanged', () => {
  const run = board(PREMADES.slice(0, 4), 19);
  const lead = run.riders[0]!;
  lead.state = { items: { 'healing-potion': 1 }, heroPoints: 0, hp: 15 };
  run.at = 0;
  const party = run.riders.map(rider);
  const c = party[0]!;
  c.hp = 4;
  c.items['healing-potion'] = 0;
  c.shield!.hp -= 3;
  clear(run, party);
  expect(run.last?.[0]).toMatchObject({
    hp: 15, left: 4, healed: rider(lead).hp - 4, used: 1, found: 1, points: 2, shield: -3, wounds: 0,
  });
  const read = () => importSave(JSON.stringify({ ...fresh(), run }));
  expect(read().run?.last).toEqual(run.last);
  run.last![0]!.used = -1;
  expect(read).toThrow();
  run.last![0]!.used = 1;
  run.last!.pop();
  expect(read).toThrow();
  delete run.last;
  expect(read().run?.last).toBeUndefined();
});

test('wounds and spell use survive handing out a find, then rest replaces the previous account', () => {
  const run = board(PREMADES.slice(0, 4), 80);
  run.at = 1;
  const party = run.riders.map(rider);
  party[0]!.hp = 0;
  const cleric = party[2]!.caster!;
  cleric.font!.left--;
  cleric.spent.push(cleric.spells[0]!);
  clear(run, party);
  expect(run.last?.[0]).toMatchObject({ left: 0, wounds: 1 });
  expect(run.last?.[2]).toMatchObject({ spells: 2, restored: 0 });
  const last = structuredClone(run.last);
  give(run, 0);
  expect(run.last).toEqual(last);
  run.at = 0;
  clear(run, run.riders.map(rider));
  expect(run.last?.[0]).toMatchObject({ wounds: -1 });
  expect(run.last?.[2]).toMatchObject({ spells: 0, restored: 2 });
});

test('a single fare notes the casting returned even when the rider spent it this turn', () => {
  const run = board([PREMADES[3]!], 103);
  run.at = 1;
  const wizard = rider(run.riders[0]!);
  wizard.caster!.spent.push(wizard.caster!.spells[0]!);
  clear(run, [wizard]);
  expect(run.last?.[0]).toMatchObject({ spells: 1, restored: 1 });
});
