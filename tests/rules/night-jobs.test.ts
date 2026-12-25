import { expect, test } from 'vitest';
import { JOBS, onShift, acceptJob, claimPay, mailTicket, outOfTime, jobReport, type JobId } from '../../src/game/jobs';
import { board, clear, departures, entry, give, reboard, rider, tonight } from '../../src/game/run';
import { fresh, importSave, parse } from '../../src/game/saved';
import { BOONS, FINDS } from '../../src/rules/boons';
import { freshTurn } from '../../src/rules/creature';
import { actionsFor } from '../../src/rules/actions';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, drive, foe, hero } from './harness';

const party = PREMADES.slice(0, 4);
function start(job: JobId, seed = 135) {
  const run = board(party, seed);
  run.aboard = null;
  expect(acceptJob(run, job)).toBe(true);
  return run;
}
function win(run: ReturnType<typeof start>, at: number, round = 2, healed = 4) {
  run.at = at;
  clear(run, run.riders.map(rider), undefined, { round, healed });
  if (run.found) give(run, null);
  run.aboard = null;
}

test('a job is optional at the first platform, never changes the tickets and cannot be switched after leaving', () => {
  const run = board(party, 135);
  expect(acceptJob(run, 'mail')).toBe(false);
  run.aboard = null;
  const before = departures(run);
  for (const job of ['clock', 'care', null, 'mail'] as const) {
    expect(acceptJob(run, job)).toBe(true);
    expect(run.job?.id).toBe(job ?? undefined);
    expect(departures(run)).toEqual(before);
  }
  run.at = 0;
  expect(acceptJob(run, null)).toBe(false);
  win(run, 0);
  expect(acceptJob(run, 'clock')).toBe(false);
  const daily = tonight(party, '2026-08-11');
  daily.aboard = null;
  expect(acceptJob(daily, 'care')).toBe(false);
});

test('only marked mail stops count, with a repeatable choice and room to skip a detour', () => {
  const seen = new Set<number>();
  for (let seed = 0; seed < 50; seed++) {
    const run = start('mail', seed);
    const first = mailTicket(run);
    seen.add(first);
    expect(mailTicket(structuredClone(run))).toBe(first);
    win(run, 1 - first);
    win(run, mailTicket(run));
    win(run, 2);
    expect(run.job?.stops).toEqual([1]);
    win(run, mailTicket(run));
    expect(run.job?.stops).toEqual([1, 3]);
  }
  expect([...seen].sort()).toEqual([0, 1]);
});

test.each(['care', 'clock', 'mail'] as const)('%s earns one personal gift, survives reload and resets for a return ticket', id => {
  const run = start(id);
  const item = JOBS[id].gift;
  expect(FINDS).not.toContain(item);
  expect(claimPay(run, 0)).toBe(false);
  win(run, 1 - mailTicket(run), 3, 0);
  expect(run.job?.stops).toEqual([]);
  win(run, mailTicket(run), 1, 1);
  win(run, mailTicket(run));
  expect(run.job?.stops).toEqual([1, 2]);
  expect(claimPay(run, 4)).toBe(false);
  expect(claimPay(run, 1)).toBe(true);
  expect(claimPay(run, 0)).toBe(false);
  expect(run.riders[1]!.boons).toContain(item);
  const ride = entry(run, '2026-07-14');
  const save = JSON.stringify({ ...fresh(), run, rides: [ride] });
  const restored = parse(save);
  expect(restored.run?.job).toEqual(run.job);
  expect(restored.rides[0]?.job).toEqual(run.job);
  expect(restored.album).toContain(item);
  expect(reboard(ride, party)?.job).toEqual({ id, stops: [] });
  expect(reboard(ride, party)?.riders.flatMap(r => r.boons)).not.toContain(item);
  expect(importSave(save)).toBeTruthy();
  win(run, mailTicket(run));
  expect(ride.job?.stops).toEqual([1, 2]);
});

test('a forged or premature pay claim, duplicate punch or future stop cannot enter a save', () => {
  const run = start('care');
  win(run, 0);
  win(run, 0, 6, 0);
  const save = { ...fresh(), run };
  for (const job of [{ id: 'constructor', stops: [] }, { id: 'mail', stops: [0, 0] }, { id: 'care', stops: [2] }, { id: 'care', stops: [1, 0] }, { id: 'clock', stops: null }]) {
    expect(parse(JSON.stringify({ ...save, run: { ...run, job } })).run).toBeNull();
  }
  run.riders[0]!.boons.push(JOBS.care.gift);
  expect(parse(JSON.stringify(save)).run).toBeNull();
});

test('no loose job pay can be picked up as an ordinary station find', () => {
  const run = start('clock');
  run.found = JOBS.clock.gift;
  expect(parse(JSON.stringify({ ...fresh(), run })).run).toBeNull();
});

test('missed jobs explain the gap once and stop counting when there are too few stops', () => {
  const run = start('mail');
  const job = run.job!;
  for (let i = 0; i < 4; i++) win(run, 1 - mailTicket(run));
  expect(outOfTime(job, 3)).toBe(false);
  expect(outOfTime(job, 4)).toBe(true);
  expect(jobReport(job, 4, 3)).toMatch(/No brass slot.*Too few stops/);
  win(run, mailTicket(run));
  expect(job.stops).toEqual([]);
  expect(jobReport(job, 5, 2)).toBeNull();
  expect(jobReport({ id: 'care', stops: [1] }, 3, 4)).toContain('Nobody recovered HP');
  expect(jobReport({ id: 'clock', stops: [0] }, 3, 5)).toContain('Won in round 5');
  expect(jobReport({ id: 'clock', stops: [0, 4] }, 5, 2)).toContain('Collect your pay');
});

test('a mail tube delivers one dose within sight, including to a solo wearer', () => {
  const c = hero('maren'), p = hero('pip'), guard = foe('wolf');
  BOONS[JOBS.mail.gift]!.grant(c);
  const e = arena([[c, 2, 4], [p, 8, 4], [guard, 9, 6]]);
  c.hp = p.hp = 1;
  const dose = () => actionsFor(e, c).find(a => a.id === 'send-medicine')!;
  const aim = dose().aim;
  if (aim.kind !== 'creature') throw new Error('Missing recipient');
  expect(aim.why(c)).toBeNull();
  expect(aim.why(guard)).toBeTruthy();
  p.pos.x++;
  expect(aim.why(p)).toBe('Out of range');
  p.pos.x--;
  act(e, c, 'send-medicine', { creatures: [p.id] });
  expect(p.hp).toBe(7);
  expect(c.turn.actions).toBe(2);
  expect(dose().blocked).toBeTruthy();
});

test('a quilt only protects a patient who got HP back, never stacks and expires on the healer’s turn', () => {
  const c = hero('brannoch'), p = hero('pip'), e = arena([[c, 3, 4], [p, 4, 4], [foe('wolf'), 15, 6]]);
  BOONS[JOBS.care.gift]!.grant(c);
  const ac = e.ac(p).total;
  drive(e.heal(p, 1, '', c));
  expect(e.ac(p).total).toBe(ac);
  p.hp -= 5;
  for (let i = 0; i < 2; i++) drive(e.heal(p, 1, '', c));
  expect(e.ac(p).total).toBe(ac + 2);
  const flow = e.run();
  for (let step = flow.next(); !step.done; step = flow.next('ask' in step.value ? step.value.ask.kind === 'turn' ? { action: 'end' } : false : undefined)) {
    if ('ask' in step.value && step.value.ask.kind === 'turn' && step.value.ask.id === c.id) break;
  }
  expect(e.ac(p).total).toBe(ac);
});

test('green laces cover one Step each turn, never a Stride or a second Step', () => {
  const c = hero('maren'), e = arena([[c, 2, 4], [foe('wolf'), 12, 6]]);
  BOONS[JOBS.clock.gift]!.grant(c);
  const move = (name: string) => actionsFor(e, c).find(a => a.id === name)!;
  expect(move('stride').cost).toBe(1);
  act(e, c, 'step', { point: { x: 3, y: 4 } });
  expect([c.turn.actions, c.pos.x]).toEqual([3, 3]);
  act(e, c, 'step', { point: { x: 4, y: 4 } });
  expect([c.turn.actions, c.pos.x]).toEqual([2, 4]);
  c.turn = freshTurn(3);
  expect(move('step').cost).toBe(0);
});

test('the in-fight job reminder agrees with victory and never awards early', () => {
  const result = { round: 2, healed: 0 };
  const mail = start('mail');
  expect(onShift(mail, result)).toBeNull();
  mail.at = 1 - mailTicket(mail);
  expect(onShift(mail, result)?.detail).toContain('No brass slot');
  mail.at = mailTicket(mail);
  expect(onShift(mail, result)?.ready).toBe(true);

  const care = start('care');
  care.at = 0;
  expect(onShift(care, result)?.ready).toBe(false);
  expect(onShift(care, { ...result, healed: 1 })?.ready).toBe(true);
  expect(care.job!.stops).toEqual([]);
  win(care, 0, 2, 1);
  care.at = 1;
  expect(onShift(care, result)?.title).toBe('Ward 1/2');
  win(care, 1);
  care.at = 0;
  expect(onShift(care, result)).toBeNull();

  const clock = start('clock');
  clock.at = 0;
  expect(onShift(clock, result)?.detail).toContain('Win by');
  expect(onShift(clock, { ...result, round: 3 })?.detail).toContain('Past round 2');
  for (let i = 0; i < 4; i++) win(clock, 0, 3);
  clock.at = 0;
  expect(onShift(clock, result)).toBeNull();
});

test('the first patch restocks one rider with the fewest flasks and adds to station supplies', () => {
  const run = start('care');
  const heroes = run.riders.map(rider);
  for (const hero of heroes) hero.items['healing-potion'] = 1;
  heroes[1]!.items['healing-potion'] = 0;
  heroes[2]!.items['healing-potion'] = 0;
  run.at = departures(run).findIndex(ticket => ticket.reward.kind === 'supplies');
  expect(run.at).toBeGreaterThanOrEqual(0);
  clear(run, heroes, undefined, { round: 2, healed: 1 });
  expect(run.last?.map(r => r.found)).toEqual([1, 2, 1, 1]);
  expect(run.riders.map(r => rider(r).items['healing-potion'])).toEqual([2, 2, 1, 2]);
  const loaded = importSave(JSON.stringify({ ...fresh(), run })).run!;
  expect(loaded.last).toEqual(run.last);
  loaded.aboard = null;
  win(loaded, 0);
  expect(loaded.job?.stops).toEqual([0, 1]);
  expect(loaded.last?.map(r => r.found)).toEqual([0, 0, 0, 0]);
});

test('a solo medic can earn a second flask without taking a supplies ticket', () => {
  const run = board([party[0]!], 135);
  run.aboard = null;
  acceptJob(run, 'care');
  const hard = departures(run).findIndex(ticket => ticket.reward.kind === 'boon');
  expect(hard).toBeGreaterThanOrEqual(0);
  win(run, hard, 1, 0);
  expect(run.last?.[0]?.found).toBe(0);
  const medic = rider(run.riders[0]!);
  medic.items['healing-potion'] = 0;
  run.at = 0;
  clear(run, [medic], undefined, { round: 3, healed: 2 });
  expect(run.job?.stops).toEqual([1]);
  expect(run.last?.[0]?.found).toBe(1);
  expect(rider(run.riders[0]!).items['healing-potion']).toBe(1);
});
