import { expect, test } from 'vitest';
import { read } from './reader';
import { FightReport } from '../../src/game/tally';
import { fresh, parse, playable, validEntry } from '../../src/game/saved';
import { type FightPlan, Timeline } from '../../src/game/timeline';
import { World, buildOf, newTale } from '../../src/story/world';
import { storyItems } from '../../src/story/pack';
import { act, arena, drive, foe, hero } from './harness';

const start = () => {
  const w = new World(newTale({ ...buildOf('grukka'), id: 'you' }));
  w.join('maren'); w.join('brannoch'); w.join('pip');
  return w;
};
const victory = { k: 'fight' as const, falls: 0, defeated: 0, fallen: [], living: 0 };
const aid = { healer: 'pip', patient: 'maren', method: 'mail-tube', raised: true } as const;

test('a real rescue outranks ordinary care and survives a bloodless win, new gear and a save', () => {
  const pip = hero('pip'), maren = hero('maren'), smith = hero('brannoch'), wolf = foe('wolf');
  const e = arena([[pip, 1, 4], [maren, 4, 4], [smith, 4, 3], [wolf, 4, 5]]);
  const report = new FightReport();
  pip.feats.add('send-medicine');
  for (const ev of drive(e.heal(maren, 3, '', smith)).events) report.record(e, ev);
  expect(report.aid).toBeUndefined();
  maren.hp--;
  for (const ev of drive(e.heal(maren, 3, '', maren)).events) report.record(e, ev);
  expect(report.aid).toBeUndefined();
  maren.hp--;
  for (const ev of drive(e.heal(maren, 3, '', smith)).events) report.record(e, ev);
  expect(report.aid).toEqual({ healer: 'brannoch', patient: 'maren', method: 'healing', raised: false });
  drive(e.harm(maren, [{ type: 'piercing', amount: maren.hp }], wolf));
  expect(maren.dying).toBe(1);
  for (const ev of act(e, pip, 'send-medicine', { creatures: ['maren'] }).events) report.record(e, ev);
  expect(report.aid).toEqual(aid);
  expect(maren.hp).toBe(6);
  const w = start();
  w.afterFight({ ...victory, aid: report.aid });
  expect(w.tale.aid).toEqual(aid);
  expect(w.tale.silver).toBe(0);
  expect(w.guardedBy('maren')).toBeUndefined();
  w.flag('two-knots');
  const restored = parse(JSON.stringify({ ...fresh(), chapter: 'siding', tale: w.tale, trail: { tale: w.tale, entries: [{ ...victory, aid }], luck: [] } }));
  const later = new World(restored.tale!);
  expect(restored.trail.entries[0]).toMatchObject({ aid });
  expect(later.guardedBy('pip')).toBe('maren');
  expect(later.guardedBy('maren')).toBeUndefined();
  expect(storyItems(later.tale).find(i => i.icon === 'knots')?.text).toContain('Pip');
  later.muster(['pip']);
  expect(later.guardedBy('pip')).toBeUndefined();
});

test('old journals have no invented rescue and invalid healers never become partners', () => {
  expect(validEntry(victory)).toBe(true);
  expect(validEntry({ ...victory, aid })).toBe(true);
  expect(validEntry({ ...victory, aid: { ...aid, patient: 'pip' } })).toBe(false);
  expect(validEntry({ ...victory, aid, falls: 1, yielded: true })).toBe(false);
  for (const bad of [null, { ...aid, method: 'other' }, { ...aid, healer: 'you' }, { ...aid, raised: 1 }]) {
    expect(validEntry(JSON.parse(JSON.stringify({ ...victory, aid: bad })))).toBe(false);
  }
});

test('Two Knots catches a dangerous hit once, only with a conscious partner within ten feet', () => {
  const pip = hero('pip'), maren = hero('maren'), wolf = foe('wolf');
  maren.guardedBy = pip.id;
  const e = arena([[maren, 4, 4], [pip, 2, 4], [wolf, 4, 5]]);
  const hit = (amount: number) => drive(e.harm(maren, [{ type: 'piercing', amount }], wolf));
  expect(e.knotGuard(maren)).toEqual({ friend: pip, blocked: null });
  expect(e.knotGuard(pip)).toBeUndefined();
  expect(hit(2).result).toBe(2);
  maren.hp = 9; pip.pos.x = 1;
  expect(e.knotGuard(maren)?.blocked).toContain('10 feet');
  expect(hit(1).result).toBe(1);
  pip.pos.x = 2; pip.hp = 0;
  expect(e.knotGuard(maren)?.blocked).toContain('unable to act');
  expect(hit(1).result).toBe(1);
  pip.hp = 5;
  const stopped = hit(8);
  expect(stopped.result).toBe(4);
  expect(stopped.events).toContainEqual(expect.objectContaining({ t: 'log', text: expect.stringContaining('Pip') }));
  expect(maren.hp).toBe(3);
  expect(e.knotGuard(maren)?.blocked).toBe('Used this fight');
  expect(hit(4).result).toBe(4);
  expect(maren.hp).toBe(0);
});

test('rewinding a real dose erases the memory, replaying it restores the same pair and die position', () => {
  const plan: FightPlan = { scene: 'crypt', time: 'night', seed: 8,
    party: [
      { build: buildOf('pip'), at: { x: 6, y: 7 }, boons: ['mail-tube'], guardedBy: 'maren' },
      { build: buildOf('maren'), at: { x: 6, y: 8 }, state: { hp: 6 } },
    ], foes: [{ id: 'wolf', at: { x: 11, y: 7 } }] };
  const line = new Timeline(plan);
  const advance = () => { while ('event' in line.step) line.proceed(); };
  advance();
  for (let i = 0; i < 12 && 'ask' in line.step; i++) {
    const a = line.step.ask;
    if (a.id === 'pip' && a.kind === 'turn') break;
    line.answer(a.kind === 'turn' ? { action: 'end' } : false);
    advance();
  }
  const dose = { action: 'send-medicine', target: { creatures: ['maren'] } };
  expect(line.canAnswer(dose)).toBe(true);
  line.answer(dose);
  advance();
  const save = structuredClone(line.save());
  expect(playable(save)).toBe(true);
  expect(line.report.aid).toEqual(aid);
  line.replay(undefined, line.answers.length - 1, true);
  expect(line.report.aid).toBeUndefined();
  const replay = Timeline.resume(save);
  expect(replay.report.aid).toEqual(aid);
  expect(replay.e.get('pip').guardedBy).toBe('maren');
  expect(replay.save()).toEqual(save);
  save.plan.party[0]!.guardedBy = 'pip';
  expect(playable(save)).toBe(false);
  save.plan.party[0]!.guardedBy = 'brannoch';
  expect(playable(save)).toBe(false);
});

test.each([
  ['patchwork', 'quilt'], ['house-call', 'house-call'], ['share-supper', 'tiffin'],
])('records %s only when it helped a companion', (feat, method) => {
  const pip = hero('pip'), maren = hero('maren');
  const e = arena([[pip, 3, 4], [maren, 4, 4]]);
  const report = new FightReport();
  (feat === 'house-call' ? maren : pip).feats.add(feat);
  maren.hp -= 7;
  const help = feat === 'share-supper' ? act(e, pip, feat, { creatures: [maren.id] }) : drive(e.heal(maren, 2, '', pip));
  for (const ev of help.events) report.record(e, ev);
  expect(report.aid).toEqual({ ...aid, method, raised: false });
  expect(report.healed).toBe(feat === 'house-call' ? 4 : feat === 'patchwork' ? 2 : 7);
});

test('a rescue is remembered only when the knot actually kept the healer on their feet', () => {
  const w = start();
  w.afterFight({ ...victory, aid });
  w.flag('two-knots');
  const pip = hero('pip'), maren = hero('maren'), wolf = foe('wolf');
  pip.guardedBy = w.guardedBy('pip');
  const e = arena([[pip, 4, 4], [maren, 2, 4], [wolf, 4, 5]]);
  for (const amount of [5, 10, 6]) {
    pip.hp = 6;
    pip.used.clear();
    pip.dying = 0;
    const report = new FightReport();
    const hit = drive(e.harm(pip, [{ type: 'piercing', amount }], wolf));
    expect(hit.events).toContainEqual({ t: 'knots', id: 'maren', target: 'pip', saved: amount === 6 });
    for (const ev of hit.events) report.record(e, ev);
    expect(!!report.caught).toBe(amount === 6);
    w.afterFight({ ...victory, caught: report.caught });
    expect(w.has('knot-held')).toBe(amount === 6);
  }
  w.afterFight({ ...victory, caught: true });
  expect(w.tale.deeds.filter(d => d.includes('kept Pip standing'))).toHaveLength(1);
  expect(storyItems(w.tale).find(i => i.icon === 'knots')!.text).toContain('Maren kept Pip');
  expect(validEntry({ ...victory, caught: true })).toBe(true);
  expect(validEntry({ ...victory, caught: true, yielded: true, falls: 1 })).toBe(false);
  expect(validEntry(JSON.parse(JSON.stringify({ ...victory, caught: 'pip' })))).toBe(false);
});

test('a wolf would have dropped Pip without Maren, even after restoring the turn', () => {
  const t = new Timeline({ scene: 'crypt', time: 'night', seed: 50,
    party: [
      { build: buildOf('pip'), at: { x: 10, y: 11 }, guardedBy: 'maren', state: { hp: 6 } },
      { build: buildOf('maren'), at: { x: 10, y: 12 } },
    ], foes: [{ id: 'wolf', at: { x: 11, y: 11 } }] });
  while ('event' in t.step) t.proceed();
  t.answer({ action: 'end' });
  while ('event' in t.step) t.proceed();
  expect(t.e.get('pip').hp).toBe(2);
  const save = structuredClone(t.save());
  expect(t.report.caught).toBe(true);
  t.replay(undefined, 0, true);
  expect(t.report.caught).toBeUndefined();
  const replay = Timeline.resume(save);
  expect(replay.report.caught).toBe(true);
  expect(replay.save()).toEqual(save);
});

test('a companion still wears the wool when the guard stays behind', () => {
  const w = start();
  w.afterFight({ ...victory, aid });
  expect(w.wearsKnot('pip')).toBe(false);
  w.flag('two-knots');
  w.muster(['pip']);
  expect(w.guardedBy('pip')).toBeUndefined();
  expect(w.wearsKnot('pip')).toBe(true);
  expect(w.wearsKnot('brannoch')).toBe(false);
});

test.each(['gone', 'dead'] as const)('the pack keeps an honest count of knots when one companion is %s', fate => {
  const w = start();
  w.afterFight({ ...victory, aid });
  w.flag('two-knots');
  const thread = () => storyItems(w.tale).find(i => i.icon === 'knots');
  expect(thread()?.name).toBe('Two Knots');
  w.part('pip', fate);
  expect(thread()?.name).toBe('One Knot');
  expect(thread()?.text).toContain(fate === 'gone' ? 'Pip left' : 'Pip died');
  expect(thread()?.text).toContain('Maren still wears');
  expect(thread()?.text).not.toContain('prevents');
  w.part('maren', 'gone');
  expect(thread()?.name).toBe('Two Knots');
  expect(thread()?.text).not.toContain('still wears');
  expect(thread()?.text).not.toContain('prevents');
});

test('a Rescue Lamp revival remembers the light even after a transfer and reload', () => {
  const c = hero('pip'), m = hero('maren'), wolf = foe('wolf');
  const e = arena([[c, 1, 4], [m, 6, 4], [wolf, 7, 4]]);
  c.feats.add('rescue-lamp');
  drive(e.harm(m, [{ type: 'piercing', amount: m.hp }], wolf));
  const report = new FightReport();
  for (const ev of act(e, c, 'stride', { point: { x: 4, y: 4 } }).events) report.record(e, ev);
  const record = { ...aid, method: 'rescue-lamp' } as const;
  expect(report.aid).toEqual(record);
  const w = start();
  w.tale.level = 10;
  w.end('forward');
  w.afterFight({ ...victory, aid: report.aid });
  w.muster(['maren']);
  const save = parse(JSON.stringify({ ...fresh(), chapter: 'saturday', tale: w.tale, trail: { tale: w.tale, entries: [], luck: [] } }));
  expect(save.tale?.aid).toEqual(record);
  expect(validEntry({ ...victory, aid: record })).toBe(true);
});

// Go straight to the hounds so browsing the taxi can't change who takes the lift.
const toDepot = {
  visit: (ids: string[]) => ids.find(id => id === 'school-lift'),
  lean: (options: { id: string }[]) => options.find(c => c.id === 'dog-race')?.id,
};

test.each([
  [1, 'maren', 'first hour', 'freckles'],
  [24, 'ilyrene', 'halfway through a wedding', 'ring on her tongue'],
  [43, 'grukka', 'snoring', 'Both noises'],
  [63, 'brannoch', 'mended his shirt', 'pair of trousers'],
  [65, 'fizzwick', 'already laughing', 'little whistle'],
  [153, 'pip', 'every minute', 'smell of bait'],
] as const)('a rescue on the first two lines comes full circle for seed %i · %s', async (seed, patient, deed, answer) => {
  const trip = (quit: number) => read(seed, { fullCampaign: true, through: 'saturday', quit, ...(patient === 'fizzwick' && toDepot), play: (fight, w) => {
    if (!w.tale.aid && ['line-1', 'line-2'].includes(fight.chapter) && w.beside.includes(patient)) {
      const healer = w.beside.find(m => m !== patient);
      if (healer) return { ...victory, aid: { healer, patient, method: 'healing', raised: true } };
    }
    if (w.tale.aid && w.guardedBy(w.tale.aid.healer)) return { ...victory, caught: true };
  } });
  const original = await trip(0), resumed = await trip(0.16);
  expect(original.problems).toEqual([]);
  expect(resumed.problems).toEqual([]);
  expect(resumed.tale).toEqual(original.tale);
  expect(original.tale.flags).toEqual(expect.arrayContaining(['two-knots', 'knot-held', 'knot-thanks', 'knot-paid']));
  expect(original.tale.deeds.filter(line => line.includes(deed))).toHaveLength(1);
  expect(original.lines.filter(line => line.includes(answer))).toHaveLength(1);
  const thread = storyItems(resumed.tale).find(i => i.name === 'Two Knots')!;
  expect(thread.text).toContain(deed);
  expect(thread.text).toContain('10 feet');
});

test('friends who tie the thread after the last fight get a place together on the guest list', async () => {
  const last = await read(65, { fullCampaign: true, through: 'saturday', quit: 0.15, ...toDepot, play: (fight, w) => {
    if (fight.chapter === 'depot' && w.beside.includes('fizzwick') && w.beside.includes('ilyrene')) {
      return { ...victory, aid: { healer: 'ilyrene', patient: 'fizzwick', method: 'healing', raised: true } };
    }
  } });
  expect(last.problems).toEqual([]);
  expect(last.tale.flags).toContain('two-knots');
  const items = storyItems(last.tale);
  const invitation = items.find(i => i.name === 'Em’s guest list')!;
  expect(invitation.text).toContain('Ilyrene and Fizzwick');
  expect(invitation.picture).toBe('chairs');
  const thread = items.find(i => i.name === 'Two Knots')!;
  expect(thread.text).toContain('chairs');
  expect(thread.text).not.toContain('Once a fight');
});
