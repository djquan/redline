import { describe, expect, test } from 'vitest';
import type { Creature } from '../../src/rules/creature';
import { MOTORMAN, STATIONS, board, clear, dateOf, entry, finishStop, give, lineup, over, platformIndex, resumeLabel, reckon, rider, scoreOf, stops, tonight } from '../../src/game/run';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { BOONS } from '../../src/rules/boons';
import { MOST_HERO_POINTS } from '../../src/rules/carry';
import { MONSTERS, threatOf, xpValue } from '../../src/rules/data/monsters';
import { PREMADES } from '../../src/rules/premades';
import { SCENES } from '../../src/world/scenes';
import { arena, drive, foe } from './harness';

const party = PREMADES.slice(0, 4), seeds = Array.from({ length: 60 }, (_, i) => i * 977 + 1);
const fresh = (seed = 5) => board(party, seed);

test('a find waits for an eligible rider, then a second tap cannot award it again', () => {
  const run = fresh();
  run.found = 'gloves';
  const healer = run.riders.findIndex(r => BOONS.gloves!.fits(rider(r)));
  expect(healer).toBeGreaterThan(0);
  give(run, 0);
  give(run, -1);
  expect(run.found).toBe('gloves');
  expect(run.riders[0]!.boons).toEqual([]);
  give(run, healer);
  give(run, healer);
  expect(run.found).toBeNull();
  expect(run.riders[healer]!.boons).toEqual(['gloves']);
});

describe('the stops', () => {
  test('are the same however many times you look', () => { const run = fresh(); expect(stops(JSON.parse(JSON.stringify(run)) as typeof run)).toEqual(stops(run)); });
  test.each([1, 2, 4])('are always playable, differ from each other, and end with one, for a party of %i', (size) => {
    for (const seed of seeds) for (let at = 0; at < STATIONS.length; at++) {
      const run = { ...board(party.slice(0, size), seed), cleared: at }, ways = stops(run), last = at === STATIONS.length - 1;
      expect(ways).toHaveLength(last ? 1 : 2);
      expect(new Set(ways.map((s) => s.scene)).size).toBe(ways.length);
      for (const s of ways) { expect(s.foes.length).toBeGreaterThan(0); expect(s.foes.every((f) => MONSTERS[f])).toBe(true); expect(SCENES[s.scene]!.times).toContain(s.time); expect(s.reward.kind === 'end').toBe(last); }
      if (!last) expect(ways[1]!.reward.kind).toBe('boon');
      if (size === 4) for (const w of ways) expect(w.foes.length, `${seed} at ${at}`).toBeGreaterThan(1);
    }
  });
});

describe('a whole ride', () => {
  test.each([1, 2, 4])('never repeats a place, and gives the two ways on different goals and twists, for a party of %i', (size) => {
    for (const seed of seeds) {
      const run = board(party.slice(0, size), seed), places: string[] = [];
      while (!over(run)) {
        const ways = stops(run), [a, b] = ways;
        for (const s of ways) if (s.twist === 'dark') expect(SCENES[s.scene]!.indoor || s.time !== 'day').toBe(true);
        if (b && a!.foes.length > 2 && b.foes.length > 2) expect(a!.goal).not.toBe(b.goal);
        if (b && a!.twist) expect(a!.twist).not.toBe(b.twist);
        if (!run.cleared) expect(ways.every((s) => s.twist === null)).toBe(true);
        run.at = seed % ways.length; places.push(ways[run.at]!.scene);
        clear(run, run.riders.map(rider)); run.found = null;
      }
      expect(new Set(places).size).toBe(STATIONS.length);
    }
  });
  test('by express has a find at every stop and never an easy fight, and everything else the same', () => {
    for (const seed of seeds) for (let cleared = 0; cleared < STATIONS.length - 1; cleared++) {
      const ways = stops({ ...board(party, seed, null, true), cleared }), found = ways.map((s) => (s.reward.kind === 'boon' ? s.reward.id : ''));
      expect(new Set(found).size).toBe(2);
      expect(found).not.toContain('');
      expect(ways.every((s) => s.threat === 'moderate' || s.threat === 'severe')).toBe(true);
    }
  });
  test('a stop where nobody goes down is worth a Hero Point, and one where somebody does isn’t', () => {
    const after = (hurt: (c: Creature) => void) => { const run = { ...board(party, 5), at: 1 }, heroes = run.riders.map(rider); hurt(heroes[2]!); return [clear(run, heroes), run.riders.map((r, i) => r.state.heroPoints! - heroes[i]!.heroPoints)]; };
    const bonus = stops(board(party, 5))[1]!.reward.kind === 'supplies' ? 1 : 0;
    expect(after((c) => { c.hp = 1; })).toEqual([true, Array(4).fill(bonus + 1)]);
    expect(after((c) => { c.hp = 0; })).toEqual([false, Array(4).fill(bonus)]);
    expect(after((c) => { c.wounded = 1; })).toEqual([false, Array(4).fill(bonus)]);
    const run = { ...board(party, 5), at: 1 }, full = run.riders.map((r) => Object.assign(rider(r), { heroPoints: 3 }));
    expect(clear(run, full)).toBe(false);
    expect(run.riders.map((r) => r.state.heroPoints)).toEqual([3, 3, 3, 3]);
  });
  test('a Safety Vest helps whoever is already hurt', () => {
    const run = board(party, 5);
    run.riders[0]!.state = { hp: 7 }; run.found = 'vest';
    give(run, 0);
    const c = rider(run.riders[0]!);
    expect([c.hp, c.maxHp]).toEqual([13, rider({ ...run.riders[0]!, boons: [] }).maxHp + 6]);
  });
  test.each([1, 2, 3, 4])('Fort Totten gives larger parties one round before the crew arrives, party of %i', size => {
    const run = { ...board(party.slice(0, size), 41), cleared: STATIONS.length - 1 };
    for (const option of [{}, { challenge: 'easy' }, { challenge: 'hard' }, { day: '2026-04-24' }, { express: true }] as const) {
      const trip = { ...run, ...option };
      const stop = stops(trip)[0]!;
      const [boss, ...crew] = lineup(stop, trip.express).foes;
      const delayed = size >= 3 && !trip.day && !trip.express && trip.challenge !== 'hard';
      expect(boss!.round).toBeUndefined();
      expect(boss!.hp).toBe(Math.round(MONSTERS[boss!.id]!.hp * (delayed ? size === 3 ? 1.1 : 1.35 : 1.5)));
      if (delayed) expect(crew.length).toBeGreaterThan(0);
      for (const member of crew) expect(member.round ?? 1).toBe(delayed ? 2 : 1);
    }
  });

  test.each([1, 2, 3, 4])('ends with the Motorman, tougher than what he was, and never past what a party of %i can take', (size) => {
    for (const seed of seeds) {
      const stop = stops({ ...board(party.slice(0, size), seed), cleared: STATIONS.length - 1 })[0]!, { foes, goal } = lineup(stop);
      expect(foes[0]).toMatchObject(MOTORMAN);
      expect(foes[0]!.hp).toBeGreaterThan(MONSTERS[foes[0]!.id]!.hp);
      expect(goal).toEqual({ kind: 'leader', id: 'foe-0' });
      expect(threatOf(foes.reduce((t, f) => t + xpValue(MONSTERS[f.id]!.level, 1), 0), size)).toMatch(/moderate|severe/);
    }
  });
});

describe('clearing a stop', () => {
  /** A run standing at a stop whose reward is `kind`, with the heroes as they came out of the fight. */
  const at = (kind: string) => {
    for (const seed of seeds) for (let cleared = 0; cleared < STATIONS.length; cleared++) { const run = { ...fresh(seed), cleared }, i = stops(run).findIndex((s) => s.reward.kind === kind); if (i >= 0) { run.at = i; return { run, heroes: run.riders.map(rider) }; } }
    throw new Error(`No stop offers ${kind}`);
  };
  test('gives back half of what’s missing, and leaves the fallen wounded', () => {
    const { run, heroes } = at('boon'), [a, b, c] = heroes;
    a!.hp = 1; b!.hp = 0; c!.hp = 0; c!.dead = true;
    clear(run, heroes);
    const after = run.riders.map(rider);
    expect(after[0]!.hp).toBe(Math.ceil((1 + a!.maxHp) / 2));
    expect(after.map((x) => x.wounded)).toEqual([0, 1, 1, 0]);
    expect(after.every((x) => x.hp > 0 && !x.dead)).toBe(true);
  });
  test('keeps spent spells spent until a rest', () => {
    const spend = (kind: string) => { const { run, heroes } = at(kind), i = heroes.findIndex((c) => c.caster?.spells.length), k = heroes[i]!.caster!; k.spent = [k.spells[0]!]; k.slots = 0; clear(run, heroes); return rider(run.riders[i]!).caster!.spent.length; };
    expect([spend('supplies'), spend('rest')]).toEqual([1, 0]);
  });
  test('a rest mends everything but hands out nothing', () => {
    const { run, heroes } = at('rest');
    for (const c of heroes) { c.hp = 1; c.wounded = 2; c.heroPoints = 0; }
    clear(run, heroes);
    for (const c of run.riders.map(rider)) expect([c.hp, c.wounded, c.heroPoints]).toEqual([c.maxHp, 0, 0]);
  });
  test('supplies stop at the Hero Point limit', () => {
    const { run, heroes } = at('supplies'), potions = heroes.map((c) => c.items['healing-potion'] ?? 0);
    heroes[0]!.heroPoints = MOST_HERO_POINTS;
    clear(run, heroes);
    const after = run.riders.map(rider);
    expect(after[0]!.heroPoints).toBe(MOST_HERO_POINTS);
    expect(after.map((c) => c.items['healing-potion'] ?? 0)).toEqual(potions.map((n) => n + 1));
  });
  test('a find goes to one hero, once, and isn’t offered again', () => {
    const { run, heroes } = at('boon'), left = STATIONS.length - 1 - run.cleared;
    clear(run, heroes);
    const id = run.found!, to = run.riders.findIndex((r) => BOONS[id]!.fits(rider(r)));
    expect(to).toBeGreaterThanOrEqual(0);
    give(run, to);
    expect([run.found, run.riders[to]!.boons]).toEqual([null, [id]]);
    if (left > 0) expect(stops(run).some((s) => s.reward.kind === 'boon' && s.reward.id === id)).toBe(false);
  });
  test('six of them finish the line', () => {
    const run = fresh();
    for (let i = 0; i < STATIONS.length; i++) { expect(over(run)).toBe(false); run.at = 0; clear(run, run.riders.map(rider)); if (run.found) give(run, 0); }
    expect(over(run)).toBe(true);
  });
});

describe('finds', () => {
  test.each(Object.keys(BOONS))('%s changes a hero it fits, and only then', (id) => {
    const all = PREMADES.map((build) => ({ build, state: {}, boons: [] as string[] })), fitting = all.filter((r) => BOONS[id]!.fits(rider(r)));
    expect(fitting.length).toBeGreaterThan(0);
    const show = (r: (typeof all)[number]) => JSON.stringify(rider(r), (_, v: unknown) => (v instanceof Set ? [...v] : v));
    for (const r of fitting) expect(show({ ...r, boons: [id] })).not.toBe(show(r));
  });
  test('a taught trick turns up among the actions', () => {
    const pupil = PREMADES.map((build) => rider({ build, state: {}, boons: [] })).find((c) => BOONS.dash!.fits(c))!;
    BOONS.dash!.grant(pupil);
    expect(actionsFor(arena([[pupil, 5, 5], [foe('giant-rat'), 9, 9]]), pupil).some((a) => a.id === 'sudden-charge')).toBe(true);
  });
  test('a Dead Man’s Handle keeps a hero up once a fight', () => {
    const c = rider({ build: party[0]!, state: {}, boons: ['deadman'] }), e = arena([[c, 5, 5], [foe('giant-rat'), 9, 9]]), hurt = () => drive(e.harm(c, [{ amount: c.hp + 1, type: 'slashing', label: 'test' }], undefined));
    hurt(); expect(c.hp).toBe(1);
    hurt(); expect(c.hp).toBe(0);
  });
  test('a Blind Spot Mirror pays off with a light weapon, against somebody off-guard', () => {
    const c = PREMADES.map((build) => rider({ build, state: {}, boons: [] })).find((x) => BOONS.blindspot!.fits(x))!, rat = foe('giant-rat'), e = arena([[c, 5, 5], [rat, 6, 5]]), light = c.attacks.find((a) => a.traits.includes('agile') || a.traits.includes('finesse') || a.range)!;
    const hit = (offGuard: boolean) => e.expected(c, light, rat, { offGuard })[0], [square, open] = [hit(false), hit(true)];
    BOONS.blindspot!.grant(c);
    expect([hit(false) - square, hit(true) - open]).toEqual([0, 3.5]);
  });
  test('ride into the fight, along with wounds', () => {
    const build = party[0]!, t = new Timeline({ scene: 'mall', time: 'day', seed: 1, party: [{ build, at: { x: 3, y: 3 }, state: { hp: 7, wounded: 1 }, boons: ['boots', 'vest'] }], foes: [{ id: 'giant-rat', at: { x: 9, y: 9 } }] }), [c] = t.heroes, plain = rider({ build, state: {}, boons: [] });
    expect([c!.hp, c!.wounded, c!.speed, c!.maxHp]).toEqual([7, 1, plain.speed + 10, plain.maxHp + 6]);
  });
});

describe('who gets the most from a find', () => {
  const best = (id: string) => { const b = BOONS[id]!; return board(party, 1).riders.map(rider).filter(b.fits).sort((x, y) => b.suits(y) - b.suits(x))[0]?.id; };
  test.each([['maul', 'maren'], ['vest', 'ilyrene'], ['transfer', 'ilyrene'], ['boots', 'brannoch'], ['kit', 'ilyrene']])('%s goes to %s', (id, who) => { expect(best(id)).toBe(who); });
  test('every find ranks everyone it fits', () => { for (const b of Object.values(BOONS)) for (const c of board(party, 1).riders.map(rider).filter(b.fits)) expect(Number.isFinite(b.suits(c)), `${b.name} for ${c.name}`).toBe(true); });
});

describe('tonight’s train', () => {
  test('is the same for everyone on a date, and different the next', () => {
    const at = (day: string) => STATIONS.map((_, cleared) => stops({ ...tonight(party, day), cleared }));
    expect(at('2026-12-22')).toEqual(at('2026-12-22'));
    expect(at('2026-12-22')).not.toEqual(at('2026-12-23'));
  });
  test('goes by the date where the player is', () => { expect(dateOf(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'); expect(dateOf(new Date(2026, 0, 6, 0, 1))).toBe('2026-01-06'); });
});

test('a ride adds up every fight, and the logbook names whoever hit hardest', () => {
  const run = tonight(party, '2026-12-22'), t = (damage: number, downs = 0, healing = 0) => ({ damage, downs, healing });
  reckon(run, new Map([['maren', t(10, 1)], ['pip', t(4)], ['foe-0', t(99)]]));
  reckon(run, new Map([['maren', t(3)], ['pip', t(12, 2)], ['brannoch', t(0, 0, 8)]]));
  run.cleared = 2; run.riders[1]!.boons.push('boots');
  expect([scoreOf(run, 'maren'), scoreOf(run, 'pip'), scoreOf(run, 'brannoch'), scoreOf(run, 'ilyrene')]).toEqual([t(13, 1), t(16, 2), t(0, 0, 8), t(0)]);
  expect(entry(run, '2026-12-22')).toEqual({ seed: 20261222, on: '2026-12-22', daily: true, express: false, challenge: 'normal', cleared: 2, star: 'Pip Underlark', finds: ['boots'] });
  expect(entry(board(party, 1), '2026-12-22').star).toBe('');
});

test.each([1, 2, 3, 4])('every ticket rates the enemies aboard for %i riders', (size) => {
  for (const seed of seeds.slice(0, 16)) for (const express of [false, true]) for (let cleared = 0; cleared < STATIONS.length; cleared++) {
    const options = stops({ ...board(party.slice(0, size), seed, null, express), cleared });
    for (const stop of options) {
      const xp = stop.foes.reduce((sum, id) => sum + xpValue(MONSTERS[id]!.level, 1), 0);
      expect(stop.threat, JSON.stringify({ size, seed, cleared, express, xp })).toBe(threatOf(xp, size));
      if (size >= 3 && cleared < 5) {
        const harder = stop === options[1], high = cleared === 2 || cleared === 4;
        const expected = high && (harder || express) || express && harder ? 'severe' : high || harder || express ? 'moderate' : 'low';
        expect(stop.threat).toBe(expected);
      }
    }
  }
});

test('the ending chooses a standing rider, independently of the logbook leader', () => {
  const run = fresh(), heroes = run.riders.map(rider);
  run.cleared = STATIONS.length;
  run.scores[heroes[0]!.id] = { damage: 20, healing: 0, downs: 0 };
  run.scores[heroes[2]!.id] = { damage: 15, healing: 0, downs: 0 };
  heroes[0]!.hp = 0;
  heroes[1]!.name = heroes[2]!.name;
  expect(finishStop(run, heroes, 'party', 5)).toEqual({
    done: true, opened: true, farthest: 6, star: { id: heroes[2]!.id, name: heroes[2]!.name },
  });
  expect(entry(run, '2026-01-01').star).toBe(heroes[0]!.name);
  for (const c of heroes) c.hp = 0;
  expect(finishStop(run, heroes, 'party', 6)).toEqual({ done: true, opened: false, farthest: 6, star: null });
  run.cleared = 2;
  expect(finishStop(run, heroes, 'foe', 4)).toEqual({ done: true, opened: false, farthest: 4, star: null });
  expect(finishStop(run, heroes, 'party', 0)).toEqual({ done: false, opened: false, farthest: 2, star: null });
});

test('passengers and loot stay at the stop they came from until ticket selection', () => {
  const run = board(PREMADES.slice(0, 4), 33);
  expect(platformIndex(run)).toBe(0);
  run.cleared = 3;
  expect(resumeLabel(run)).toBe('After Union Station, next stop 4 of 6');
  expect(STATIONS[platformIndex(run)]).toBe('Union Station');
  run.aboard = null;
  run.found = 'vest';
  expect(STATIONS[platformIndex(run)]).toBe('Union Station');
  give(run, 0);
  expect(STATIONS[platformIndex(run)]).toBe('Rhode Island Avenue');
});
