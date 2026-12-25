import { expect, test } from 'vitest';
import { outcomeOf, passageOf, settle } from '../../src/game/aboard';
import { collectRide, RIDES_KEPT } from '../../src/game/album';
import { type Passenger, farewell, guests, invite, PASSENGERS } from '../../src/game/passengers';
import { board, clear, departures, entry, give, rider } from '../../src/game/run';
import { fresh, importSave, parse } from '../../src/game/saved';
import { PREMADES } from '../../src/rules/premades';

const trip = () => board(PREMADES.slice(0, 4), 831);
const replies = (path: number): Passenger['replies'] => [1, 2, 4].map(bit => (bit & path) ? 1 : 0);
for (const id of guests) {
  test(`${id} remembers all eight previous journeys and can reach eight more endings`, () => {
    const memories = new Set<string>(), endings = new Set<string>();
    for (let prior = 0; prior < 8; prior++) {
      const old = { id, replies: replies(prior) };
      for (let path = 0; path < 8; path++) {
        let run = trip();
        const tickets = departures(run);
        invite(run, id, old);
        expect(departures(run)).toEqual(tickets);
        for (let i = 0; i < 6; i++) {
          run.at = 0;
          clear(run, run.riders.map(rider));
          if (run.found) give(run, null);
          if (!run.aboard) continue;
          const p = passageOf(run);
          if (!i) memories.add(p.lines + p.ways.map(w => w.text).join());
          const before = run.riders.map(r => rider(r).items['healing-potion'] ?? 0);
          const way = p.ways[replies(path)[i / 2]!]!;
          settle(run, way.id);
          const said = outcomeOf(run);
          const snapshot = JSON.stringify({ ...fresh(), run });
          run = importSave(snapshot).run!;
          expect(outcomeOf(run)).toEqual(said);
          settle(run, way.id);
          expect(run.passenger?.replies).toHaveLength(1 + i / 2);
          run.aboard = null;
          if (i === 2 && (path & 2)) {
            expect(run.found).toBeNull();
            expect(run.riders.map(r => rider(r).items['healing-potion'])).toEqual(before.map(n => n + 1));
          } else if (i === 2) {
            expect(run.found).toBe(PASSENGERS[id].gift);
            give(run, 0);
          }
        }
        const passenger = entry(run, '2026-12-20').passenger!;
        expect(passenger.previous).toEqual(old.replies);
        endings.add(farewell(passenger));
      }
    }
    expect(memories.size).toBe(8);
    expect(endings.size).toBe(8);
  });
}

test('only the last completed ride of each story survives outside the logbook, including older saves', () => {
  const first: Passenger = { id: 'supper', replies: [1, 0, 0] };
  const original = entry({ ...trip(), passenger: first, cleared: 6 }, '2026-12-15');
  const raw = JSON.stringify({ ...fresh(), postcards: undefined, rides: [original] });
  const save = importSave(raw);
  expect(save.postcards).toEqual([first]);
  collectRide(save, { ...original, passenger: { ...first, previous: first.replies } });
  collectRide(save, { ...original, passenger: { ...first, replies: [0, 1, 1] } });
  for (let i = 0; i < RIDES_KEPT + 1; i++) collectRide(save, { ...original, cleared: 5 });
  expect(save.rides.every(r => r.cleared === 5)).toBe(true);
  const again = importSave(JSON.stringify(save));
  expect(again.postcards).toEqual([{ id: 'supper', replies: [0, 1, 1] }, { ...first, previous: first.replies }]);
});

test('invalid or unfinished postcards cannot start another trip or corrupt older saves', () => {
  const run = trip();
  invite(run, 'pigeon', { id: 'pigeon', replies: [1, 0] });
  invite(run, 'corner', { id: 'pigeon', replies: [0, 0, 1] });
  expect(run.passenger).toBeUndefined();
  for (const previous of [[1, 2, 0], [0, 0], 'abc', null]) {
    const bad = JSON.stringify({ ...fresh(), run: { ...run, passenger: { id: 'corner', replies: [], previous } } });
    expect(parse(bad).run).toBeNull();
    expect(() => importSave(bad)).toThrow();
    const badBook = JSON.stringify({ ...fresh(), postcards: [{ id: 'corner', replies: previous }] });
    expect(parse(badBook).postcards).toEqual([]);
    expect(() => importSave(badBook)).toThrow();
  }
});
