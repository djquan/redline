import { expect, test } from 'vitest';
import { condition } from '../../src/rules/creature';
import { RUN_FOES } from '../../src/rules/data/monsters';
import { key } from '../../src/rules/grid';
import { cityPapers } from '../../src/story/network-notes';
import { HOPS } from '../../src/world/recess';
import { SCENES, buildGrid } from '../../src/world/scenes';
import { arena, drive, foe, hero } from './harness';
import { read } from './reader';

test('ink glides through its own spills, sets in the cold and splashes eyes for a turn', () => {
  const ink = foe('printers-ink'), c = hero('maren'), e = arena([[ink, 7, 6], [c, 8, 7]]);
  const spill = { x: 8, y: 6 };
  const cell = buildGrid(SCENES.composing!).at(spill)!;
  expect(cell.difficult).toBe('ink');
  e.grid.at(spill)!.difficult = cell.difficult!;
  expect(e.walks(ink, 5).has(key(spill))).toBe(true);
  c.feats.add('rock-runner');
  expect(e.walks(c, 5).has(key(spill))).toBe(false);
  expect(e.walks(c, 10).has(key(spill))).toBe(true);
  expect(RUN_FOES.some(f => f.id === 'printers-ink')).toBe(false);
  expect(e.soak(ink, [{ type: 'cold', amount: 3 }]).total).toBe(8);
  drive(e.land(ink, ink.attacks[0]!, c, [{ type: 'bludgeoning', amount: 2 }], false));
  expect(condition(c, 'dazzled')).toBe(1);
  expect(c.effects.find(f => f.id === 'dazzled')?.expires).toEqual({ when: 'end', who: c.id, turns: 1 });
});

test('the tram pin and the forgery both matter and the stopped press stays stopped', async () => {
  const trip = await read(327, { fullCampaign: true, through: 'composing', quit: 0.21,
    visit: ids => ['play-train', ...HOPS.map(h => 'hop-' + h.answer), 'machine', 'letters', 'tray'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('find-nico') ? ['show-pin', 'pass', 'proof', 'help-stop'].find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['bay-pass', 'kept-proof', 'admission', 'sutter-with', 'press-stopped']));
  expect(trip.fights.some(f => f.chapter === 'composing')).toBe(false);
  expect(cityPapers(trip.tale).map(i => i.name)).toEqual(expect.arrayContaining(['Nico’s proof', 'Sutter’s key']));
  expect(cityPapers(trip.tale).find(i => i.name === 'Roll of Room Nine')?.text).toContain('Ada is safe');
});

test.each([
  ['pay-paper', 'rubbing', 'spoil', false],
  ['spill', 'tell-birdie', 'lift-type', true],
  ['copy-pass', 'proof', 'brake-press', true],
] as const)('the route via %s preserves the right evidence through a reload', async (way, ask, stop, fought) => {
  const trip = await read(114, { fullCampaign: true, through: 'composing', quit: 0.15, luck: 0,
    visit: ids => ['machine', 'letters', 'tray'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('find-nico') ? ['teacher', way, ask, stop].find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['press-stopped', 'stop-' + stop]));
  expect(trip.fights.some(f => f.chapter === 'composing')).toBe(fought);
  const papers = cityPapers(trip.tale).map(i => i.name);
  expect(papers.includes('Nico’s proof')).toBe(fought);
  expect(papers.includes('Nico’s rubbing')).toBe(!fought);
  expect(papers.includes('Thirty nameplates')).toBe(stop === 'lift-type');
});
