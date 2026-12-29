import { FightReport } from '../../src/game/tally';
import { SeededRng } from '../../src/rules/core';
import { Encounter } from '../../src/rules/encounter';
import { spawnGroup } from '../../src/rules/monster';
import { Grid } from '../../src/rules/grid';
import { expect, test } from 'vitest';
import { lost } from '../../src/game/outcome';
import { arena, drive, foe, hero } from './harness';

test('a wipe between waves has an explanation even when no enemy is standing', () => {
  const c = hero('maren'), rat = foe('giant-rat'), e = arena([[c, 4, 4], [rat, 4, 5]]);
  c.hp = rat.hp = 0;
  e.late.push({ c: foe('wolf'), round: 3 });
  e.checkOver();
  expect(e.winner).toBe('foe');
  expect(lost(e)).toContain('reinforcements');
});

test('a defeat points to unused healing potions only when a hero actually had one', () => {
  const c = hero('maren'), e = arena([[c, 4, 4], [foe('wolf'), 4, 5]]);
  c.hp = 0;
  e.checkOver();
  expect(lost(e)).toContain('1 healing potion left');
  expect(lost(e)).toContain('Gear');
  c.items = {};
  expect(lost(e)).not.toContain('potion');
});

test('a fatal blow even at full health explains the damage without recommending a potion', () => {
  const c = hero('maren'), wolf = foe('wolf'), e = arena([[c, 4, 4], [wolf, 4, 5], [foe('giant-rat'), 6, 4]]);
  e.round = 1;
  drive(e.harm(c, [{ type: 'piercing', amount: c.maxHp }], wolf, { strike: true, crit: true }));
  e.checkOver();
  expect(lost(e)).toContain(`${c.maxHp} HP at full health`);
  expect(lost(e)).not.toMatch(/potion|nearest to falling/);
  expect(lost(e)).toContain('2 enemies');
});

test('the last fall names the attacker and actual round after shields and resistances', () => {
  const c = hero('maren'), wolf = foe('wolf'), e = arena([[c, 4, 4], [wolf, 4, 5]]);
  c.hp = 3;
  e.round = 4;
  drive(e.harm(c, [{ type: 'piercing', amount: 8 }], wolf, { strike: true, crit: true }));
  e.checkOver();
  expect(lost(e)).toContain(`Round 4. ${wolf.name} dropped ${c.name} with a critical hit for 8 damage.`);
  expect(lost(e)).toContain('Under Gear');
});

test('recovering from a hit and orc ferocity are never reported as the cause of defeat', () => {
  const c = hero('grukka'), foe1 = foe('wolf'), e = arena([[c, 4, 4], [foe1, 4, 5]]);
  c.feats.add('orc-ferocity');
  drive(e.harm(c, [{ type: 'piercing', amount: 80 }], foe1));
  expect(c.hp).toBe(1);
  expect(e.lastFall).toBeUndefined();
  drive(e.harm(c, [{ type: 'piercing', amount: 10 }], foe1));
  expect(e.lastFall?.id).toBe(c.id);
  drive(e.heal(c, 5, 'potion'));
  expect(lost(e)).not.toContain('dropped');
});

test('burning oil gives a warning about the floor instead of blaming the nearest enemy', () => {
  const c = hero('pip'), wolf = foe('wolf'), e = arena([[c, 4, 4], [wolf, 4, 5]]);
  c.hp = 1;
  e.slicken([c.pos], 15, 'oil');
  drive(e.ignite([c.pos]));
  e.checkOver();
  expect(e.winner).toBe('foe');
  expect(lost(e)).toContain('Burning oil dropped Pip');
  expect(lost(e)).not.toContain('Wolf dropped');
});

test.each(['reaction', 'parting'])('a %s strike gets the right advice, even out of turn', cause => {
  const c = hero('maren'), wolf = foe('wolf'), enemy = foe('wolf', 1);
  const e = arena([[c, 4, 4], [wolf, 4, 5], [enemy, 10, 10]]);
  c.hp = c.ac = 1;
  wolf.reaction = true;
  if (cause === 'reaction') {
    wolf.feats.add('reactive-strike');
    drive(e.provoke(c, 'moves'));
  } else {
    wolf.feats.add('final-spite');
    drive(e.harm(wolf, [{ type: 'piercing', amount: 100 }], c));
  }
  e.checkOver();
  expect(e.winner).toBe('foe');
  expect(lost(e)).toContain(cause === 'reaction' ? 'Step away' : 'from a distance');
});

test('the report counts actual HP lost and restored, without overkill or overhealing', () => {
  const c = hero('maren'), wolf = foe('wolf'), e = arena([[c, 4, 4], [wolf, 4, 5]]);
  const stats = new FightReport();
  for (const event of [
    ...drive(e.harm(c, [{ type: 'fire', amount: 3 }], undefined, { cause: 'oil' })).events,
    ...drive(e.heal(c, 20, 'help', c)).events,
    ...drive(e.harm(c, [{ type: 'piercing', amount: c.maxHp + 20 }], wolf, { cause: 'reaction' })).events,
  ]) stats.record(e, event);
  expect(stats.healed).toBe(3);
  expect(stats.lost).toBe(c.maxHp + 3);
  expect([...stats.losses]).toEqual([['Burning oil', 3], [wolf.name + ' · Reaction', c.maxHp]]);
  expect([...stats.attackers]).toEqual([[wolf.name + ' · Reaction', wolf.look]]);
});

test('the report only credits damage the party dealt to its actual objective', () => {
  const c = hero('maren'), chief = foe('wolf'), guard = foe('wolf', 1);
  const e = new Encounter(new Grid(8, 8), [c, chief, guard], new SeededRng(1), undefined, { goal: { kind: 'leader', id: chief.id } });
  const stats = new FightReport();
  for (const [target, source] of [[guard, c], [chief, c], [chief, guard]] as const) {
    for (const ev of drive(e.harm(target, [{ type: 'piercing', amount: 2 }], source)).events) stats.record(e, ev);
  }
  expect(stats.leader).toBe(2);
  expect(stats.dealt).toBe(4);
  expect(stats.lost).toBe(0);
});

test('a holdout loss counts rounds, even with several foes left on the bridge', () => {
  const c = hero('maren');
  const e = new Encounter(new Grid(8, 8), [c, foe('wolf'), foe('wolf', 1)], new SeededRng(1), undefined, { goal: { kind: 'hold', rounds: 4 } });
  c.hp = 0;
  e.round = 2;
  e.checkOver();
  expect(e.winner).toBe('foe');
  expect(lost(e)).toContain('round 2 of 4');
  expect(lost(e)).not.toContain('still up');
  e.round = 4;
  expect(lost(e)).toContain('last round. Keep at least one hero above 0 HP through round 4.');
});

test('a holdout names the person to protect even when the party falls first', () => {
  const c = hero('maren'), group = spawnGroup([{ id: 'ruffian-foe', name: 'Denise', guest: true, duty: 'Working the fare gate.' }, { id: 'wolf' }]);
  const guide = group[0]!;
  const e = new Encounter(new Grid(8, 8), [c, ...group], new SeededRng(1), undefined, { goal: { kind: 'hold', rounds: 6, guard: guide.id } });
  c.hp = 0;
  e.checkOver();
  expect(e.winner).toBe('foe');
  expect(lost(e)).toContain(`Keep ${guide.name} and at least one hero above 0 HP through round 6.`);
  c.hp = c.maxHp;
  guide.hp = 0;
  expect(lost(e)).toContain(`${guide.name} fell before help arrived.`);
});

test('a rewind loss explains the health the clock actually got back across rounds', () => {
  const maren = hero('maren'), clock = foe('grandfather');
  const e = new Encounter(new Grid(8, 8), [maren, clock], new SeededRng(5), undefined,
    { goal: { kind: 'leader', id: clock.id } });
  for (const damage of [20, 3]) {
    e.winding.start(e);
    clock.hp -= damage;
    drive(e.winding.rewind(e));
  }
  maren.hp = 0;
  e.checkOver();
  expect(lost(e)).toContain('wound back 13 HP');
  expect(lost(e)).toContain('Gear → Jam clock');
  expect(lost(e)).not.toContain('potion');
});

test('the Receiver suggests returning a shock until you do, then helps with the other marks', () => {
  const maren = hero('maren'), receiver = foe('receiver');
  maren.pos = { x: 1, y: 1 };
  const e = new Encounter(new Grid(8, 8), [maren, receiver], new SeededRng(1), undefined,
    { goal: { kind: 'leader', id: receiver.id } });
  drive(e.playback.record(e));
  expect(lost(e)).toContain('Gear → Return call');
  drive(e.playback.action(e, maren)!.run({}));
  e.round++;
  drive(e.playback.record(e));
  expect(lost(e)).not.toContain('Gear → Return call');
  expect(lost(e)).toContain('off red');
});

test('the stove points you to a real card, and the Mudhook to a way to jam the chain', () => {
  const maren = hero('maren'), stove = foe('night-shift'), anchor = foe('mudhook');
  const battle = (boss: typeof stove) => new Encounter(new Grid(8, 8), [maren, boss], new SeededRng(1), undefined,
    { goal: { kind: 'leader', id: boss.id } });
  const e = battle(stove);
  expect(lost(e)).not.toContain('Clock Rosa out');
  drive(e.timeCards.catch(e, stove, maren));
  expect(lost(e)).toContain('Gear → Clock Rosa out');
  expect(lost(e)).not.toContain('healing potion');
  expect(lost(battle(anchor))).toContain('jam the chain');
});
