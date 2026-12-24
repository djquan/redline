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
