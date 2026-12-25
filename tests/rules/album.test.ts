import { expect, test } from 'vitest';
import { payer, requestFind, settle } from '../../src/game/aboard';
import { albumFrom, collectRide, GIFTS, RIDES_KEPT } from '../../src/game/album';
import { invite } from '../../src/game/passengers';
import { board, entry, give, rider, type Ride } from '../../src/game/run';
import { fresh, importSave, parse } from '../../src/game/saved';
import { PREMADES } from '../../src/rules/premades';
import { BOONS, FINDS } from '../../src/rules/boons';

const party = PREMADES.slice(0, 4);
const ride = (finds: string[], cleared = 2): Ride => ({
  on: '2026-12-24', seed: 12, challenge: 'normal', express: false, daily: false, star: '', finds, cleared,
});

test('old logbooks fill the album, including what a passenger returned, but a zero-stop loss does not', () => {
  const past: Ride[] = [
    { ...ride(['coil', 'boots']), claim: { item: 'lantern', answer: 'return' } },
    ride(['spark'], 0), ride(['boots', 'boots']), ride(['minute']),
  ];
  const copy = importSave(JSON.stringify({ ...fresh(), album: undefined, rides: past }));
  expect(copy.album.sort()).toEqual(['boots', 'coil', 'lantern']);
  for (let n = 0; n <= RIDES_KEPT; n++) collectRide(copy, ride(['badge']));
  expect(copy.rides).toHaveLength(RIDES_KEPT);
  expect(copy.rides.every(r => r.finds[0] === 'badge')).toBe(true);
  expect(importSave(JSON.stringify(copy)).album.sort()).toEqual(['badge','boots','coil','lantern']);
  expect(albumFrom([], [ride(['half-ticket','tiffin','thermos'])]).sort()).toEqual(['half-ticket','thermos','tiffin']);
});

test.each([{}, ['front-key'], ['constructor'], ['band', 'band'], ['boots', 23]])('an invalid album cannot replace a save (%j)', album => {
  const raw = JSON.stringify({ ...fresh(), album });
  expect(() => importSave(raw)).toThrow();
  expect(parse(raw).album).toEqual([]);
});

test('reserving gear replaces the opening, charges one flask once and survives a reload before assignment', () => {
  const run = board(party, 412);
  const potions = () => run.riders.map(rider).reduce((n,c) => n + (c.items['healing-potion'] ?? 0), 0);
  const before = potions();
  const from = payer(run.riders.map(rider))!;
  const album = ['vest','kit'];
  expect(requestFind(run, album, 'vest')).toBe(true);
  expect(run.found).toBe('vest');
  expect(run.claim).toEqual({item:'vest'});
  expect(run.aboard).toBeNull();
  expect(potions()).toBe(before - 1);
  expect(rider(run.riders.find(r => r.build.id === from.id)!).items['healing-potion']).toBe(from.items['healing-potion']! - 1);
  expect(requestFind(run, album, 'kit')).toBe(false);
  invite(run, 'pigeon');
  settle(run, 'none');
  expect(potions()).toBe(before - 1);
  const copy = importSave(JSON.stringify({ ...fresh(), run, album })).run!;
  expect(copy).toEqual(run);
  give(copy, 1);
  expect(copy.riders[1]!.boons).toEqual(['vest']);
  expect(entry(copy, '2026-12-25').finds).toEqual(['vest']);
});

test('only known usable public finds can replace a fresh, uncommitted regular opening', () => {
  const normal = board(party, 48);
  const solo = board([party[0]!], 3);
  const noFlask = board(party, 72);
  for (const r of noFlask.riders) r.state.items = {};
  const wrong = FINDS.find(id => !BOONS[id]!.fits(rider(solo.riders[0]!)))!;
  expect(wrong).toBeTruthy();
  const album = ['boots', ...Object.keys(GIFTS), wrong];
  for (const run of [board(party, 8, '2026-12-25'), board(party, 8, null, true), noFlask,
    { ...normal, cleared: 1 }, { ...normal, at: 0 }, { ...normal, aboard: null }]) {
    const before = structuredClone(run);
    expect(requestFind(run, album, 'boots')).toBe(false);
    expect(run).toEqual(before);
  }
  expect(requestFind(solo, album, wrong)).toBe(false);
  for (const id of [...Object.keys(GIFTS), 'token', 'minute', 'unknown']) expect(requestFind(normal, album, id)).toBe(false);
  expect(normal).toEqual(board(party, 48));
});
