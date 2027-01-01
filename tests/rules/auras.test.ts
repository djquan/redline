import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { playable } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { auraChanges, auraOf, auraSource, auraTargets } from '../../src/rules/auras';
import { freshTurn } from '../../src/rules/creature';
import { SPELLS } from '../../src/rules/data/spells';
import { PREMADES } from '../../src/rules/premades';
import { areaCells, caughtIn } from '../../src/rules/spellcasting';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const point = (x: number, y = 7) => ({ x, y });
const bless = 'cast:bless:0', bane = 'cast:bane:0';
const deepen = 'sustain:bane', extend = 'sustain:bless';

function chapel(...rolls: number[]) {
  const c = hero('brannoch'), near = foe('goblin-warrior'), far = foe('archer-sentry', 1), ally = hero('maren');
  c.caster!.spells = ['bless', 'bane'];
  const dice = new LoadedDice(rolls.map(d20));
  const e = arena([[c, 3, 7], [near, 5, 7], [far, 7, 7], [ally, 3, 11]], dice);
  const action = (id: string) => actionsFor(e, c).find(a => a.id === id)!;
  function later() { e.round++; c.turn = freshTurn(); }
  return { c, near, far, ally, e, dice, action, later };
}

test('Bless reaches allies at fifteen feet including its source and moves with the caster', () => {
  const { c, ally, near, e } = chapel();
  const cast = act(e, c, bless);
  expect(cast.events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [c.id] }));
  expect(e.mods(c, 'attack').total).toBe(1);
  expect(e.mods(near, 'attack').total).toBe(0);
  expect(e.mods(ally, 'attack').total).toBe(0);
  act(e, c, 'step', { point: point(3, 8) });
  expect(e.mods(ally, 'attack').total).toBe(1);
  expect(e.mods(ally, 'damage').total).toBe(0);
  expect(e.mods(ally, 'skill').total).toBe(0);
  expect(auraSource(e, ally, 'bless', { who: ally, to: point(3, 12) })).toBeUndefined();
  expect(auraSource(e, c, 'bless', { who: c, to: point(17) })).toBe(c);
  act(e, ally, 'step', { point: point(3, 12) });
  expect(e.mods(ally, 'attack').total).toBe(0);
});

test('moving either the caster or the ally previews entering and leaving Bless without moving anyone', () => {
  const { c, ally, e } = chapel();
  act(e, c, bless);
  const ahead = point(3, 8);
  expect(auraChanges(e, c, [c.pos, ahead]).gained).toEqual([ally]);
  expect(auraChanges(e, ally, [ally.pos, point(3, 10)]).gained).toEqual([ally]);
  expect(c.pos).toEqual(point(3));
  expect(ally.pos).toEqual(point(3, 11));
  drive(e.walk(c, [c.pos, ahead]));
  expect(auraChanges(e, c, [ahead, point(3)]).lost).toEqual([ally]);
  expect(auraChanges(e, ally, [ally.pos, point(3, 12)]).lost).toEqual([ally]);
});

test('sweeping Bane over a foe along the way previews one save even if the route ends out of reach', () => {
  const { c, e, far, dice } = chapel(20, 1);
  act(e, c, bane);
  const path = [c.pos, point(4, 8), point(5, 8), point(4, 8)];
  expect(auraChanges(e, c, path).saves).toEqual([far]);
  expect(dice.left).toBe(1);
  drive(e.walk(c, path));
  expect(dice.left).toBe(0);
  expect(e.mods(far, 'attack').total).toBe(0);
  expect(auraChanges(e, c, path).saves).toEqual([]);
});

test('Sustain costs one action once per subsequent round, even with no spell slots left', () => {
  const { c, ally, e, action, later } = chapel();
  expect(action(extend)).toBeUndefined();
  act(e, c, bless);
  expect(action(extend).blocked).toBe('Available next turn');
  expect(act(e, c, extend).events).toEqual([]);
  expect(c.turn.actions).toBe(1);
  later();
  expect(action(bless).blocked).toBe('None left');
  expect(action(extend)).toMatchObject({ cost: 1, blocked: null, aim: { kind: 'emanation', radius: 25 } });
  act(e, c, extend);
  expect(c.turn.actions).toBe(2);
  expect(e.mods(ally, 'attack').total).toBe(1);
  expect(act(e, c, extend).events).toEqual([]);
  expect(c.caster!.spent).toEqual(['bless']);
  later();
  act(e, c, extend);
  expect(auraOf(c, 'bless')?.aura?.radius).toBe(35);
});

test.each(['grabbed', 'restrained'] as const)('Sustain needs no hands and never provokes while %s', condition => {
  const c = hero('brannoch'), guard = foe('orc-veteran');
  const e = arena([[c, 3, 7], [guard, 7, 7]], new LoadedDice([]));
  act(e, c, bless);
  e.round++;
  c.turn = freshTurn();
  drive(e.fold(guard, point(4)));
  drive(e.afflict(c, condition, 1, guard));
  expect(actionsFor(e, c).find(a => a.id === extend)).toMatchObject({ grabCheck: false, provokes: false, blocked: null });
  act(e, c, extend);
  expect(guard.reaction).toBe(true);
  expect(c.turn.actions).toBe(2);
});

test('Bless and Anthem share a status bonus on spell attacks and Strikes', () => {
  const c = hero('brannoch'), bard = hero('fizzwick'), goblin = foe('goblin-warrior');
  const e = arena([[c, 3, 7], [bard, 3, 8], [goblin, 4, 7]], new LoadedDice([d20(1)]));
  act(e, c, bless);
  const spell = () => actionsFor(e, c).find(a => a.spell === 'divine-lance')!.preview!(goblin);
  expect(spell().notes).toContain('+1 bless');
  const before = spell().odds;
  act(e, bard, 'cast:courageous-anthem:0');
  expect(spell().odds).toEqual(before);
  expect(e.mods(c, 'attack').total).toBe(1);
  expect(e.mods(c, 'damage').total).toBe(1);
  const { events } = drive(e.strike(c, c.attacks[0]!, goblin));
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('+1 anthem'))).toBe(true);
});

test('an intervening wall blocks an aura while cover and blindness do not', () => {
  const { c, near, ally, e, action, dice, later } = chapel(1);
  ally.pos = point(3, 10);
  e.grid.at(point(4))!.sight = true;
  e.grid.at(point(3, 8))!.cover = true;
  drive(e.afflict(c, 'blinded', 1, near));
  const aim = action(bane).aim;
  expect(caughtIn(e, c, SPELLS.bane!, aim, areaCells(e, c, aim, c.pos)).foes).toEqual([]);
  act(e, c, bane);
  expect(dice.left).toBe(1);
  act(e, c, 'step', { point: point(4, 8) });
  expect(e.mods(near, 'attack').total).toBe(-1);
  expect(dice.left).toBe(0);
  later();
  act(e, c, bless);
  expect(e.mods(ally, 'attack').total).toBe(1);
  drive(e.fold(c, point(3)));
  expect(e.mods(near, 'attack').total).toBe(0);
  expect(e.mods(ally, 'attack').total).toBe(1);
});

test.each([1, 13, 14, 20])('Bane calls for a Will save only for unaffected foes on Sustain · d20 %i', roll => {
  const failed = roll <= 13;
  const { c, near, far, e, action, dice, later } = chapel(roll, ...(failed ? [] : [2]), 10);
  act(e, c, bane);
  expect(auraOf(c, 'bane')?.aura?.failed).toEqual(failed ? [near.id] : []);
  expect(e.mods(near, 'attack').total).toBe(failed ? -1 : 0);
  expect(e.mods(far, 'attack').total).toBe(0);
  expect(act(e, c, deepen).events).toEqual([]);
  later();
  const a = action(deepen);
  expect(a.preview!(far).odds.slice(0, 2).reduce((n, m) => n + m)).toBeCloseTo(0.45);
  expect(caughtIn(e, c, SPELLS.bane!, a.aim, areaCells(e, c, a.aim, c.pos)).foes.map(x => x.id)).toEqual([near.id, far.id]);
  const { events } = act(e, c, deepen);
  expect(events.filter(ev => ev.t === 'log' && ev.text.includes('Will save'))).toHaveLength(failed ? 1 : 2);
  expect(e.mods(near, 'attack').total).toBe(-1);
  expect(e.mods(far, 'attack').total).toBe(0);
  expect(dice.left).toBe(0);
});

test.each(['stride', 'push', 'fold', 'swap', 'caster'] as const)('Bane checks new entrants during %s and keeps the same failure on reentry', mode => {
  const { c, near, ally, e, dice } = chapel(1);
  near.pos = point(6);
  if (mode === 'swap') ally.pos = point(5);
  act(e, c, bane);
  expect(dice.left).toBe(1);
  if (mode === 'caster') act(e, c, 'step', { point: point(4) });
  else if (mode === 'swap') drive(e.swap(near, ally));
  else if (mode === 'fold') drive(e.fold(near, point(5, 8)));
  else drive(e.walk(near, [near.pos, point(5, 8)], { forced: mode === 'push' }));
  expect(e.mods(near, 'attack').total).toBe(-1);
  expect(e.mods(near, 'damage').total).toBe(0);
  expect(dice.left).toBe(0);
  drive(e.fold(near, point(12)));
  expect(e.mods(near, 'attack').total).toBe(0);
  drive(e.fold(near, point(4, 8)));
  expect(strikePreview(e, near, near.attacks[0]!, c).notes).toContain('−1 bane');
});

test('Bane uses the current caster DC when foes resist and when the spell grows', () => {
  const { e, c, near, far, later, action, dice } = chapel(13, 13, 10);
  drive(e.afflict(c, 'frightened', 1, near));
  expect(action(bane).preview!(near).dc).toBe(16);
  act(e, c, bane);
  expect(e.mods(near, 'attack').total).toBe(0);
  later();
  e.drop(c, 'frightened');
  drive(e.afflict(far, 'frightened', 1, c));
  expect(action(deepen).preview!(near).dc).toBe(17);
  expect(action(deepen).preview!(far).bonus).toBe(6);
  act(e, c, deepen);
  expect(auraOf(c, 'bane')?.aura?.failed).toEqual([near.id, far.id]);
  expect(dice.left).toBe(0);
});

test('stepping back through a resisted Bane waits for Sustain before another roll', () => {
  const { c, near, far, e, dice, later } = chapel(20, 1);
  far.pos = point(15);
  act(e, c, bane);
  drive(e.walk(near, [near.pos, point(6), point(5)]));
  expect(dice.left).toBe(1);
  expect(e.mods(near, 'attack').total).toBe(0);
  later();
  act(e, c, deepen);
  expect(dice.left).toBe(0);
  expect(e.mods(near, 'attack').total).toBe(-1);
});

test('Sustain cannot force another save from a foe outside the expanded area', () => {
  const { c, near, far, e, dice, later } = chapel(20, 1);
  far.pos = point(16);
  act(e, c, bane);
  drive(e.fold(near, point(8)));
  later();
  act(e, c, deepen);
  drive(e.walk(near, [near.pos, point(7)]));
  expect(dice.left).toBe(1);
  expect(e.mods(near, 'attack').total).toBe(0);
  later();
  act(e, c, deepen);
  expect(dice.left).toBe(0);
  expect(e.mods(near, 'attack').total).toBe(-1);
});

test('mental immunity skips both the attack adjustment and the Will roll', () => {
  const { c, near, far, ally, e, later } = chapel();
  near.traits = [...near.traits, 'mindless'];
  far.immune = [...far.immune, 'mental'];
  ally.immune = [...ally.immune, 'mental'];
  act(e, c, bane);
  later();
  act(e, c, deepen);
  act(e, c, bless);
  drive(e.fold(ally, point(3, 9)));
  expect(e.mods(near, 'attack').total).toBe(0);
  expect(e.mods(far, 'attack').total).toBe(0);
  expect(e.mods(ally, 'attack').total).toBe(0);
});

test('status penalties overlap and each casting remembers its own failed saves', () => {
  const a = hero('brannoch'), b = hero('fizzwick'), f = foe('goblin-warrior');
  const e = arena([[a, 3, 7], [b, 7, 7], [f, 5, 7]], new LoadedDice([d20(1), d20(1)]));
  a.caster!.spells = b.caster!.spells = ['bane', 'bless'];
  act(e, a, bane);
  act(e, b, bane);
  expect(auraOf(a, 'bane')?.aura?.failed).toEqual([f.id]);
  expect(auraOf(b, 'bane')?.aura?.failed).toEqual([f.id]);
  expect(e.mods(f, 'attack').total).toBe(-1);
  drive(e.fold(f, point(6)));
  expect(auraSource(e, f, 'bane')).toBe(b);
  drive(e.afflict(f, 'frightened', 2, b));
  expect(e.mods(f, 'attack').total).toBe(-2);
});

test('recasting a prepared Bane starts a fresh radius and a fresh save', () => {
  const { c, near, e, later, dice } = chapel(2, 1, 20);
  c.caster!.spells = ['bane', 'bane'];
  act(e, c, bane);
  later();
  act(e, c, deepen);
  expect(auraOf(c, 'bane')?.aura?.radius).toBe(20);
  act(e, c, bane);
  expect(auraOf(c, 'bane')?.aura).toMatchObject({ radius: 10, failed: [], saved: [near.id] });
  expect(e.mods(near, 'attack').total).toBe(0);
  expect(c.caster!.spent).toEqual(['bane', 'bane']);
  expect(dice.left).toBe(0);
});

test.each([false, true])('ten starts on the caster’s initiative end Bless, even if the caster died · dead %s', dead => {
  const c = hero('brannoch'), ally = hero('maren'), guard = foe('goblin-warrior');
  guard.duty = 'guard the gate';
  const e = arena([[c, 3, 7], [ally, 5, 7], [guard, 15, 7]], new LoadedDice([d20(20), d20(10), d20(1)]));
  act(e, c, bless);
  if (dead) {
    c.wounded = 3;
    c.heroPoints = 0;
    drive(e.harm(c, [{ amount: c.hp, type: 'piercing' }], guard));
    expect(c.dead).toBe(true);
  }
  const fight = e.run(), start = e.round;
  let next = fight.next();
  for (let n = 1; n <= 10; n++) {
    while (!next.done && 'event' in next.value) next = fight.next();
    if (!dead) {
      expect(next.value).toMatchObject({ ask: { kind: 'turn', id: c.id } });
      if (n === 1) {
        next = fight.next({ action: extend });
        while (!next.done && 'event' in next.value) next = fight.next();
        expect(auraOf(c, 'bless')?.aura?.radius).toBe(25);
      }
      next = fight.next({ action: 'end' });
      while (!next.done && 'event' in next.value) next = fight.next();
    }
    expect(next.value).toMatchObject({ ask: { kind: 'turn', id: ally.id } });
    expect(e.round).toBe(start + n);
    expect(auraOf(c, 'bless')?.expires?.turns).toBe(n === 10 ? undefined : 10 - n);
    expect(e.mods(ally, 'attack').total).toBe(n === 10 ? 0 : 1);
    next = fight.next({ action: 'end' });
  }
  expect(actionsFor(e, c).some(a => a.id === extend)).toBe(false);
});

test('a surrounded cleric can follow a missed swing with Bane and spares the slot against mindless foes', () => {
  const t = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 4, challenge: 'normal',
    party: [
      { build: { ...PREMADES[2]!, spells: ['bless', 'bane'] }, at: point(3) },
      { build: { ...PREMADES[0]!, hands: { main: 'shortbow' } }, at: point(7) },
    ],
    foes: [point(5), point(4, 8), point(4, 6), point(2, 8)].map(at => ({ id: 'goblin-warrior', at })),
  }, [{ action: 'strike:main:warhammer', target: { creatures: ['foe-1'] } }]);
  const e = t.e, c = e.get('brannoch');
  expect(decide(e, c)).toEqual({ action: bane });
  expect(t.canAnswer({ action: bane })).toBe(true);
  for (const x of e.enemies(c)) x.traits = [...x.traits, 'mindless'];
  expect(decide(e, c).action).not.toBe(bane);
});

test('an automatic cleric spends the last action on a wider Bless only if it reaches new allies', () => {
  const c = hero('brannoch'), a = hero('maren'), b = hero('pip'), guard = foe('goblin-warrior');
  const e = arena([[c, 3, 7], [a, 7, 7], [b, 8, 7], [guard, 12, 7]], new LoadedDice([]));
  act(e, c, bless);
  e.round++;
  c.turn = freshTurn(1);
  expect(decide(e, c)).toEqual({ action: extend });
  expect(auraTargets(e, c, 'bless', 15)).toEqual([c]);
  drive(e.fold(a, point(4)));
  drive(e.fold(b, point(5)));
  expect(decide(e, c).action).not.toBe(extend);
});

test.each([true, false])('Continue preserves the original Bane saves and access to Sustain · modern %s', modern => {
  const { auras, ...older } = FIGHT_RULES;
  const t = new Timeline({
    ...older, ...(modern && { auras }), scene: 'metro', time: 'night', seed: 3, challenge: 'normal',
    party: [{ build: { ...PREMADES[2]!, spells: ['bless', 'bane'] }, at: point(3) }],
    foes: [{ id: 'goblin-warrior', at: point(5) }, { id: 'archer-sentry', at: point(7) }],
  }, [{ action: bane }, { action: 'end' }]);
  expect(playable(t.save())).toBe(true);
  const back = Timeline.resume(structuredClone(t.save()));
  for (const line of [t, back]) {
    expect(line.canAnswer({ action: deepen })).toBe(modern);
    const c = line.e.get('brannoch');
    if (modern) {
      line.answer({ action: deepen });
      while ('event' in line.step) line.proceed();
      expect(auraOf(c, 'bane')?.aura?.failed).toEqual(['foe-0', 'foe-1']);
    } else {
      expect(line.e.get('foe-0').effects.some(f => f.id === 'bane')).toBe(true);
      expect(auraOf(c, 'bane')).toBeUndefined();
    }
  }
  expect(t.save()).toEqual(back.save());
  expect(Timeline.resume(structuredClone(back.save())).save()).toEqual(back.save());
});
