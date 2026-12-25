import { expect, test } from 'vitest';
import { passageOf, settle } from '../../src/game/aboard';
import { claimant } from '../../src/game/claims';
import { answerClaim, board, clear, departures, entry, give, reboard, rider, type Run } from '../../src/game/run';
import { fresh, importSave, parse } from '../../src/game/saved';
import { BOONS, FINDS } from '../../src/rules/boons';
import { PREMADES } from '../../src/rules/premades';
import { arena, drive, foe, hero } from './harness';

const party = PREMADES.slice(0, 4);
const restore = (run: Run) => importSave(JSON.stringify({ ...fresh(), run })).run!;
function win(run: Run) {
  run.at = 0;
  clear(run, run.riders.map(rider));
  run.aboard = null;
}

function tagged(seed: number) {
  const run = board(party, seed);
  const choices = passageOf(run).ways;
  const offer = choices.find(w => w.tagged);
  if (!offer) return;
  settle(run, offer.id);
  expect(run.claim).toEqual({ item: offer.id });
  const i = run.riders.findIndex(r => BOONS[offer.id]!.fits(rider(r)));
  give(run, i);
  return { run, i, item: offer.id };
}

test('a single physical find may carry a tag, independent of stop rolls and stable on a return ticket', () => {
  const gifts = new Set<string>();
  for (let seed = 0; seed < 100; seed++) {
    const run = board(party, seed);
    const paths = passageOf(run).ways;
    const tags = paths.filter(x => x.tagged);
    expect(tags.length).toBe(paths.some(x => claimant(x.id)) ? 1 : 0);
    if (!tags.length) continue;
    const owner = claimant(tags[0]!.id)!;
    expect(FINDS).not.toContain(owner.gift);
    gifts.add(owner.gift);
    expect(passageOf(restore(run))).toEqual(passageOf(run));
    const other = paths.find(p => !p.tagged)!;
    settle(run, other.id);
    expect(run.claim).toBeUndefined();
    expect(passageOf(reboard(entry(run, '2026-12-24'), party)!).ways).toEqual(paths);
  }
  expect(gifts.size).toBe(3);
});

test('the choice at Union belongs to the named rider, costs exactly the item and cannot reroll either ticket', () => {
  const seen = new Set<string>();
  for (let seed = 0; seed < 600; seed++) {
    const trip = tagged(seed);
    if (!trip || seen.has(trip.item)) continue;
    const { run, i, item } = trip;
    seen.add(item);
    const original = structuredClone(run);
    answerClaim(run, 'return');
    expect(run).toEqual(original);
    win(run); win(run);
    const before = departures(run);
    const kept = restore(run);
    answerClaim(kept, 'keep');
    answerClaim(kept, 'return');
    expect(kept.riders[i]!.boons).toEqual([item]);
    expect(kept.claim?.answer).toBe('keep');
    answerClaim(run, 'return');
    const gift = claimant(item)!.gift;
    expect(run.riders[i]!.boons).toEqual([gift]);
    expect(run.riders[i]!.state.hp).toBe(rider(run.riders[i]!).maxHp);
    expect(departures(run)).toEqual(before);
    const copy = restore(run);
    answerClaim(copy, 'keep');
    expect(copy).toEqual(run);
    const record = entry(copy, '2026-12-24');
    expect(record.claim).toEqual({ item, answer: 'return' });
    expect(reboard(record, party)!.claim).toBeUndefined();
    for (let i = 0; i < 3; i++) {
      win(run);
      for (const { reward } of departures(run)) if (reward.kind === 'boon') expect(reward.id).not.toBe(item);
    }
  }
  expect([...seen].sort()).toEqual(FINDS.filter(id => claimant(id) && party.some(build => BOONS[id]!.fits(rider({ build, state: {}, boons: [] })))).sort());
});

test('a missing, malformed or late claim cannot swap equipment', () => {
  const { run } = Array.from({ length: 10 }, (_, seed) => tagged(seed)).find(Boolean)!;
  const bad = (claim: unknown) => JSON.stringify({ ...fresh(), run: { ...run, claim } });
  for (const claim of [null, {}, { item: 'constructor' }, { item: 'not-a-find' }, { item: run.claim!.item, answer: 'return' }, { ...run.claim, answer: 'again' }]) {
    expect(parse(bad(claim)).run).toBeNull();
    expect(() => importSave(bad(claim))).toThrow();
  }
  const old = structuredClone(run);
  delete old.claim;
  expect(restore(old)).toEqual(old);
  win(run); win(run);
  run.at = 0;
  answerClaim(run, 'return');
  expect(run.claim?.answer).toBeUndefined();
  win(run);
  const past = structuredClone(run);
  answerClaim(run, 'return');
  expect(run).toEqual(past);
  expect(entry(run, '2026-12-24').claim).toBeUndefined();
});

test('the coil takes the first damaging hit, once per fight and after resistance', () => {
  const c = hero('maren'), wolf = foe('wolf'), e = arena([[c, 5, 5], [wolf, 6, 5]]);
  BOONS.coil!.grant(c);
  const hp = c.hp;
  c.resist.fire = 3;
  const hit = (amount: number) => drive(e.harm(c, [{ amount, type: 'fire' }], wolf, { strike: true }));
  hit(2);
  hit(10);
  expect(c.hp).toBe(hp - 2);
  hit(10);
  expect(c.hp).toBe(hp - 9);
});

test('the thermos heals after a win without overfilling, and the compass helps in rough terrain', () => {
  const run = board(party, 905);
  const seat = run.riders[0]!;
  seat.boons = ['thermos'];
  const heroes = run.riders.map(rider), c = heroes[0]!;
  c.hp = 1;
  run.at = 0;
  clear(run, heroes);
  expect(rider(seat).hp).toBe(Math.ceil((c.maxHp + 1) / 2) + 4);
  win(run);
  expect(rider(seat).hp).toBe(c.maxHp);
  const scout = hero('maren'), before = scout.initiative;
  BOONS.compass!.grant(scout);
  expect(scout.initiative).toBe(before + 3);
  expect(scout.feats.has('rock-runner')).toBe(true);
  expect(scout.feats.has('wildwood-halfling')).toBe(true);
});
