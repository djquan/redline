import { expect, test } from 'vitest';
import { Timeline } from '../../src/game/timeline';
import { decide } from '../../src/rules/ai';
import { freshTurn } from '../../src/rules/creature';
import { FINDS } from '../../src/rules/boons';
import { World } from '../../src/story/world';
import { gear } from '../../src/story/pack';
import { RUN_FOES } from '../../src/rules/data/monsters';
import { fit, introduce, spawnGroup } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';
import { playTrial, trialPlan } from './balance';
import { arena, drive, foe, hero } from './harness';
import { read } from './reader';

test('the kitchen trunk gives one party member a working doorstop, including after reloading', async () => {
  const trip = await read(37, {
    fullCampaign: true, through: 'heavy-cup', quit: 0.16,
    visit: ids => ['trunk', 'clock', 'heights'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('plover-trunk') ? cs.find(c => c.id === w.you.id)?.id : undefined,
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['ada-home', 'plover-trunk', 'clock-read', 'measured', 'market-hearing']));
  expect(Object.values(trip.tale.finds).flat().filter(f => f === 'doorstop')).toHaveLength(1);
  expect(FINDS).not.toContain('doorstop');
  const w = new World(trip.tale), build = w.party()[0]!;
  const { c } = gear(w.tale, build), attacker = foe('zombie-brute');
  const e = arena([[attacker, 4, 5], [c, 5, 5]]);
  const pit = { name: 'the pit', dice: '2d6', type: 'bludgeoning', dc: 20, falls: 'tumbles' } as const;
  e.grid.at({ x: 7, y: 5 })!.hazard = pit;
  expect(e.shoved(attacker, c, 10)).toEqual({ path: [c.pos] });
  drive(e.push(attacker, c, 10));
  expect(c.pos).toEqual({ x: 5, y: 5 });
  c.feats.delete('doorstop');
  expect(e.shoved(attacker, c, 10).hazard).toBe(pit);
});

test('help from the neighbors, a truck and breaking the jaw have different consequences', async () => {
  for (const [job, flag] of [['line', 'crew-help'], ['crane', 'lost-truck'], ['jaw', 'jaw-broken']] as const) {
    const trip = await read(8, {
      fullCampaign: true, through: 'heavy-cup',
      lean: (cs, w) => w.has('ada-ticket') ? ['low', 'tenants', job, 'count'].find(id => cs.some(c => c.id === id)) : undefined,
    });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['neighbors-called', flag, 'ada-home', 'pledge-count']));
    expect(trip.fights.some(f => f.chapter === 'plover-street')).toBe(job === 'jaw');
  }
});

test('the shovel pushes on damaging hits and a brace stops it', () => {
  const c = foe('iron-jaw'), target = hero('pip'), scoop = c.attacks[0]!;
  const e = arena([[c, 4, 5], [target, 6, 5]]);
  expect(c.look.body).toBe('excavator');
  expect(RUN_FOES.some(f => f.id === 'iron-jaw')).toBe(false);
  expect(e.soak(c, [{ type: 'electricity', amount: 5 }]).total).toBe(10);
  expect(scoop.reach).toBe(10);
  const land = (amount: number) => drive(e.land(c, scoop, target, [{ amount, type: scoop.type }], false));
  land(0);
  expect(target.pos).toEqual({ x: 6, y: 5 });
  land(1);
  expect(target.pos).toEqual({ x: 7, y: 5 });
  target.feats.add('doorstop');
  land(1);
  expect(target.pos).toEqual({ x: 7, y: 5 });
});

test('a lone hero can face the Jaw and defend Kavi, with the same opponents they saw on the approach', async () => {
  const trip = await read(52, { fullCampaign: true, through: 'rescue',
    lean: (cs, w) => w.has('ada-ticket') ? ['jaw', 'laundry', 'roofs', 'vote', 'roof', 'shield'].find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  for (const chapter of ['plover-street', 'rescue']) {
    const f = trip.fights.find(x => x.chapter === chapter)!;
    expect(f).toBeDefined();
    if (chapter === 'rescue') {
      expect(f.gatherAt).toHaveLength(4);
      const plan = trialPlan(f, PREMADES.slice(0, 4), 17, 'normal');
      expect(plan.party.map(p => p.at)).toEqual(f.gatherAt);
      expect(plan.foes[0]?.at).toEqual({ x: 7, y: 7 });
      expect(plan.party.every(p => Math.max(Math.abs(p.at.x - 7), Math.abs(p.at.y - 7)) === 1)).toBe(true);
      expect(plan.foes[0]?.hp).toBeGreaterThanOrEqual(30);
    }
    const health: number[] = [];
    for (const size of [1, 2, 3, 4]) {
      const cast = fit(f.foes, size, f.level);
      expect(introduce(f.foes, size, f.level).slice(0, cast.length)).toEqual(cast);
      expect(cast[0]).not.toHaveProperty('hpByParty');
      health.push(spawnGroup(cast)[0]!.hp);
    }
    const order = chapter === 'rescue' ? -1 : 1;
    expect(health).toEqual([...new Set(health)].sort((a, b) => order * (a - b)));
    const wins = Array.from({ length: 16 }, (_, i) => playTrial(trialPlan(f, PREMADES.slice(0, 1), 31 * i + 5, 'normal')).win);
    expect(wins.filter(Boolean).length, chapter).toBeGreaterThanOrEqual(8);
  }
});

test.each([
  ['deed', 'loop', 'read the lease'],
  ['explain', 'ear', 'practice lock'],
  ['space', 'loop', 'cut it on the slant'],
] as const)('the repaired cup reaches the ball field after %s', async (breakfast, repair, echo) => {
  const trip = await read(37, { fullCampaign: true, through: 'birthday', quit: 0.13,
    visit: ids => ['loose-handle', 'party-bag', 'party-cake'].find(id => ids.includes(id)),
    lean: cs => [breakfast, 'cup-' + repair].find(id => cs.some(c => c.id === id) && (id !== breakfast || cs.some(c => c.id === 'deed'))),
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('cup-' + repair);
  expect(trip.lines.some(line => line.includes(echo))).toBe(true);
  expect(trip.lines.some(line => line.includes(repair === 'loop' ? 'whole hand' : 'one handle each'))).toBe(true);
});

test('the first volley on the High Road is aimed at the hand on the brake', async () => {
  const trip = await read(52, { fullCampaign: true, through: 'rescue',
    lean: (cs, w) => w.has('ada-ticket') ? ['jaw', 'laundry', 'roofs', 'vote', 'roof', 'shield'].find(id => cs.some(c => c.id === id)) : undefined });
  const rescue = trip.fights.find(f => f.chapter === 'rescue')!;
  const team = [PREMADES.find(c => c.cls === 'wizard')!];
  const plan = trialPlan(rescue, team, 17, 'normal');
  const target = (round: number) => {
    const { e } = new Timeline(plan);
    const archer = e.get('foe-1');
    archer.turn = freshTurn(3);
    e.round = round;
    return decide(e, archer).target?.creatures;
  };
  expect(target(1)).toEqual(['foe-0']);
  expect(target(2)).toEqual([team[0]!.id]);
  // Older saved fights keep their original first volley.
  delete plan.foes[1]!.feats;
  expect(target(1)).toEqual([team[0]!.id]);
});
