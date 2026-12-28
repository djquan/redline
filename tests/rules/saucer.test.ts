import { expect, test } from 'vitest';
import { key, reachable } from '../../src/rules/grid';
import { RETURN_LIGHTS } from '../../src/world/ferry';
import { SCENES, buildGrid, spawnPoints } from '../../src/world/scenes';
import { fresh, importSave } from '../../src/game/saved';
import { cityPapers } from '../../src/story/network-notes';
import { PREMADES } from '../../src/rules/premades';
import { trialPlan } from './balance';
import { read } from './reader';

test('the three return lamps have working freestanding posts with space to reach them on foot', () => {
  const deck = SCENES.saucer!;
  expect(deck?.sideTrip).toBe(true);
  const grid = buildGrid(deck);
  const paths = reachable({ grid, from: spawnPoints(deck, 'party')[0]!, space: 1, budget: 2000, occupancy: () => 'free' });
  expect(RETURN_LIGHTS.map(l => l.id)).toEqual(['star', 'gull', 'bell']);
  for (const [index, { at }] of RETURN_LIGHTS.entries()) {
    expect(deck.props).toContainEqual(expect.objectContaining({ prop: 'return-lamp', variant: index, ...at }));
    expect(grid.open(at)).toBe(false);
    expect(paths.has(key({ x: at.x, y: at.y - 1 })) || paths.has(key({ x: at.x, y: at.y + 1 }))).toBe(true);
  }
});


const lamps = ['home-star', 'home-gull', 'home-bell'];
const pick = (ids: string[], want: string[]) => want.find(x => ids.includes(x));

test('each correct lamp weakens the Mudhook for every party size, even if you switch plans', async () => {
  for (const n of [0, 1, 2]) {
    const stops = [...lamps.slice(0, n), 'iron'];
    const trip = await read(781, { fullCampaign: true, through: 'night-ferry', quit: 0.14,
      lean: cs => pick(cs.map(c => c.id), ['step-aboard', 'fight-iron', 'ferry-hill']),
      visit: ids => ids.includes(stops[0]!) ? stops.shift() : undefined });
    expect(trip.problems).toEqual([]);
    expect(stops).toEqual([]);
    const fight = trip.fights.find(f => f.scene === 'saucer')!;
    expect(fight.foes.map(f => f.round ?? 1)).toEqual([1, 1, 3, 4]);
    for (const size of [1, 2, 3, 4]) {
      const { foes } = trialPlan(fight, PREMADES.slice(0, size), 31, 'normal');
      expect(foes[0]?.hp).toBe(16 + 9 * size - (3 + size) * n);
    }
    expect(trip.tale.flags).toContain('broke-iron');
    expect(trip.tale.flags).not.toContain('cast-off');
  }
});

test('an incorrect light gives a clue and keeps the other lamps, even through interruptions', async () => {
  const visit = ['ferry-box', 'home-gull', 'home-star', 'home-bell', 'home-gull', 'home-bell'];
  const trip = await read(781, { fullCampaign: true, through: 'common', quit: 0.19,
    lean: cs => pick(cs.map(c => c.id), ['step-aboard', 'ferry-hill', 'deck-load']),
    visit: ids => ids.includes(visit[0]!) ? visit.shift() : undefined });
  expect(trip.problems).toEqual([]);
  expect(visit).toEqual([]);
  expect(trip.lines.join(' ')).toContain('start with the star');
  expect(trip.lines.join(' ')).toContain('bird before the bell');
  expect(trip.fights.some(f => f.scene === 'saucer')).toBe(false);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['ferry-box', 'cast-off', 'ferry-hill', 'deck-load', 'rescued-flock', 'rescued-seed', 'rescued-plates']));
  const s = fresh();
  s.tale = trip.tale;
  s.trail.tale = structuredClone(trip.tale);
  const back = importSave(JSON.stringify(s)).tale!;
  const prizes = back.pack?.filter(f => f.source === 'Ferry chest');
  expect(prizes).toHaveLength(1);
  expect(prizes![0]?.stamp).toBeTruthy();
  expect(cityPapers(back).find(p => p.name === 'Saucer’s timetable')?.text).toContain('third load');
});

test('fight the Mudhook on Saucer or send a boat to recover her on the next shift', async () => {
  for (const cross of [true, false]) {
    const trip = await read(128, { fullCampaign: true, through: 'home-service', quit: 0.09,
      lean: cs => pick(cs.map(c => c.id), [cross ? 'step-aboard' : 'next-boat', 'fight-iron', 'ferry-river', 'listen-eels', 'ring-buoy']),
      visit: ids => pick(ids, ['ferry-box', 'iron']) });
    expect(trip.problems).toEqual([]);
    const fights = trip.fights.filter(f => f.scene === 'saucer');
    expect(fights).toHaveLength(cross ? 1 : 0);
    expect(trip.tale.flags.some(f => f.startsWith('last-word-'))).toBe(true);
    if (cross) {
      expect(fights[0]).toMatchObject({ goal: { kind: 'leader', id: 'foe-0' }, level: 9 });
      expect(fights[0]!.foes[0]?.id).toBe('mudhook');
      // In the game everyone gathers behind the cargo before initiative.
      const plan = trialPlan(fights[0]!, PREMADES.slice(0, 4), 31, 'normal');
      expect(plan.party.map(hero => hero.at)).toEqual([{ x: 9, y: 4 }, { x: 9, y: 5 }, { x: 8, y: 3 }, { x: 8, y: 6 }]);
      expect(trip.tale.flags).toEqual(expect.arrayContaining(['broke-iron', 'ferry-river', 'ring-buoy', 'led-eels']));
      expect(trip.tale.flags).not.toContain('deck-load');
      expect(trip.lines.join(' ')).toContain('didn’t charge the boats');
      expect(trip.tale.pack?.filter(f => f.source === 'Ferry chest')).toHaveLength(1);
    } else {
      expect(trip.tale.flags).toContain('sent-launch');
      expect(trip.tale.flags).not.toContain('ferry-box');
      expect(trip.lines.join(' ')).toContain('boatmen got her loose');
    }
  }
});

test('a return crossing does not depend on remembering the paper boat in Washington', async () => {
  const trip = await read(29, { fullCampaign: true, through: 'night-ferry',
    lean: cs => pick(cs.map(c => c.id), ['step-aboard', 'last-pay', 'ferry-river']),
    visit: ids => pick(ids, ['denise', ...lamps]) });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).not.toContain('ferry-pass');
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['cast-off', 'ferry-river']));
  expect(trip.tale.pack?.filter(f => f.source === 'Ferry chest')).toHaveLength(1);
  expect(trip.lines.join(' ')).toMatch(/tremendous clang.*LAMPLIGHTERS’ PAY/);
  expect(trip.lines.join(' ')).toContain('Start in the sky');
});
