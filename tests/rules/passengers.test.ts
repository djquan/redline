import { expect, test } from 'vitest';
import { outcomeOf, passageOf, settle } from '../../src/game/aboard';
import { board, clear, departures, entry, give, reboard, rider } from '../../src/game/run';
import { PASSENGERS, guests, invite, farewell } from '../../src/game/passengers';
import { fresh, importSave, parse } from '../../src/game/saved';
import { BOONS, FINDS } from '../../src/rules/boons';
import { actionsFor, strikePreview } from '../../src/rules/actions';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, autoplay, drive, foe, hero, LoadedDice } from './harness';

const trip = () => board(PREMADES.slice(0, 4), 831);
for (const id of guests) {
  test(`${id} takes the free seat, without drawing new tickets or switching passengers`, () => {
    const run = trip(), tickets = departures(run);
    invite(run, id);
    expect(run.passenger).toEqual({ id, replies: [] });
    expect([run.found, run.aboard]).toEqual([null, null]);
    invite(run, id === 'pigeon' ? 'supper' : 'pigeon');
    expect(run.passenger!.id).toBe(id);
    expect(departures(run)).toEqual(tickets);
    const ordinary = trip();
    settle(ordinary, 'none');
    invite(ordinary, id);
    expect(ordinary.passenger).toBeUndefined();
  });

  test(`${id} remembers all eight paths across stops, exports, and the logbook`, () => {
    const endings = new Set<string>();
    for (let path = 0; path < 8; path++) {
      let run = trip();
      invite(run, id);
      const restore = () => { run = importSave(JSON.stringify({ ...fresh(), run })).run!; };
      for (let i = 0; i < 6; i++) {
        run.at = 0;
        clear(run, run.riders.map(rider));
        if (run.found) give(run, null);
        if (!run.aboard) continue;
        restore();
        const stage = i / 2, p = passageOf(run);
        expect(p.ways).toHaveLength(2);
        const reply = p.ways[(path >> stage) & 1]!;
        settle(run, reply.id);
        const said = outcomeOf(run);
        expect(said.text).toBeTruthy();
        const decided = structuredClone(run);
        settle(run, reply.id);
        expect(run).toEqual(decided);
        restore();
        expect(outcomeOf(run)).toEqual(said);
        expect(run.passenger?.replies).toHaveLength(stage + 1);
        run.aboard = null;
        if (i === 2) {
          const boon = PASSENGERS[id].gift;
          expect(run.found).toBe(boon);
          expect(FINDS).not.toContain(boon);
          give(run, 0);
          expect(rider(run.riders[0]!).finds?.some(x => x.name === BOONS[boon]!.name)).toBe(true);
        }
        restore();
      }
      const ride = entry(run, '2026-12-24');
      const archive = importSave(JSON.stringify({ ...fresh(), rides: [ride] })).rides[0]!;
      expect(archive.passenger).toEqual(run.passenger);
      endings.add(farewell(archive.passenger!));
    }
    expect(endings.size).toBe(8);
  });
}

test('malformed invitations or choices from a future stop cannot enter a save', () => {
  for (const passenger of [null, { id: 'constructor', replies: [] }, { id: 'corner', replies: [4] }, { id: 'supper', replies: [1] }, { id: 'pigeon', replies: '0' }]) {
    const raw = JSON.stringify({ ...fresh(), run: { ...trip(), passenger } });
    expect(parse(raw).run).toBeNull();
    expect(() => importSave(raw)).toThrow();
  }
});

test('Call Ahead moves one action to the next turn, including when riding alone', () => {
  for (const solo of [false, true]) {
    const user = hero('maren'), friend = solo ? user : hero('pip'), wolf = foe('wolf');
    BOONS.radio!.grant(user);
    const e = solo ? arena([[user, 3, 5], [wolf, 10, 5]]) : arena([[user, 3, 5], [friend, 12, 5], [wolf, 10, 5]]);
    const radio = () => actionsFor(e, user).find(a => a.id === 'call-ahead')!;
    const aim = radio().aim;
    if (aim.kind !== 'creature') throw Error('Expected a radio call');
    expect(aim.why(wolf)).toBeTruthy();
    expect(aim.why(friend)).toBeNull();
    act(e, user, 'call-ahead', { creatures: [friend.id] });
    expect(user.turn.actions).toBe(2);
    expect(radio().blocked).toBeTruthy();
    expect(aim.why(friend)).toBeTruthy();
    // Let the recipient act before the wolf or the other hero can end the fight.
    friend.initiative += 30;
    let first: number | undefined;
    const play = autoplay(e);
    drive(e.run(), ask => {
      if (ask.kind === 'turn' && ask.id === friend.id) first ??= friend.turn.actions;
      return play(ask);
    });
    expect(first).toBe(4);
    expect(friend.effects.some(x => x.id === 'encore')).toBe(false);
  }
});

test('a meal is shared once, rolls real healing dice and never changes the supply of potions', () => {
  const cook = hero('maren'), lost = hero('pip'), rival = foe('wolf');
  BOONS.tiffin!.grant(cook);
  const e = arena([[cook, 4, 4], [lost, 5, 4], [rival, 3, 5]], new LoadedDice([[4, 8]]));
  lost.hp = 1;
  const before = { ...cook.items };
  const get = () => actionsFor(e, cook).find(a => a.id === 'share-supper');
  const aim = get()!.aim;
  if (aim.kind !== 'creature') throw Error('Expected someone to feed');
  expect(aim.why(rival)).toBeTruthy();
  expect(aim.why(cook)).toBeTruthy();
  lost.pos.x = 9;
  expect(aim.why(lost)).toBeTruthy();
  lost.pos.x = 5;
  act(e, cook, 'share-supper', { creatures: [lost.id] });
  expect(lost.hp).toBe(10);
  expect(cook.items).toEqual(before);
  expect(cook.turn.actions).toBe(2);
  expect(get()?.blocked ?? 'spent').toBeTruthy();
});

test('the pigeon lends fortune to the first attack and the wraps resist physical damage', () => {
  const m = hero('maren'), w = foe('wolf');
  const e = arena([[m, 5, 4], [w, 6, 4]]);
  const odds = () => strikePreview(e, m, m.attacks[0]!, w).odds[0];
  const standard = odds();
  BOONS.band!.grant(m);
  expect(odds()).toBeGreaterThan(standard);
  act(e, m, 'strike:main:longsword', { creatures: [w.id] });
  expect(m.effects.some(x => x.id === 'sure-strike')).toBe(false);
  BOONS.wraps!.grant(m);
  expect(m.resist).toMatchObject({ bludgeoning: 2, piercing: 2, slashing: 2 });
});

test('a return ticket preserves the chosen route, grade and date, with a clean current party', () => {
  const run = board(PREMADES.slice(0, 3), 190555, '2026-12-10', false, 'hard');
  const start = structuredClone(run);
  invite(run, 'corner');
  run.at = 1;
  clear(run, run.riders.map(rider));
  const ride = entry(run, '2026-12-10');
  const copy = importSave(JSON.stringify({ ...fresh(), rides: [ride] })).rides[0]!;
  expect(reboard(copy, PREMADES.slice(0, 3))).toEqual(start);
  expect(reboard(copy, [PREMADES[2]!])!.riders).toHaveLength(1);
  expect(reboard({ ...copy, seed: undefined }, PREMADES)).toBeUndefined();
  for (const wrong of [{ seed: 3.2 }, { challenge: 'constructor' }, { daily: true, express: true }]) {
    const raw = JSON.stringify({ ...fresh(), rides: [{ ...copy, ...wrong }] });
    expect(parse(raw).rides).toEqual([]);
    expect(() => importSave(raw)).toThrow();
  }
});

test('a passenger cannot collect the same answer twice or change the choice on a result screen', () => {
  const run = trip();
  invite(run, 'corner');
  run.at = 0;
  clear(run, run.riders.map(rider));
  settle(run, 'left');
  const old = structuredClone(run);
  settle(run, 'right');
  expect(run).toEqual(old);
  run.aboard!.way = 'right';
  expect(() => importSave(JSON.stringify({ ...fresh(), run }))).toThrow();
});
