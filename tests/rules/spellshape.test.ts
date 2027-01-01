import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { playable } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, aimed } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { BOONS } from '../../src/rules/boons';
import { problems, toCreature } from '../../src/rules/character';
import { SPELLS } from '../../src/rules/data/spells';
import { PREMADES } from '../../src/rules/premades';
import { areaCells, caughtIn } from '../../src/rules/spellcasting';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const reach = 'shape:reach', widen = 'shape:widen', fire = 'cast:breathe-fire:0';
const point = (x: number, y = 7) => ({ x, y });
const who = (id: string) => ({ creatures: [id] });

function school(...rolls: [number, number][]) {
  const c = hero('ilyrene'), wolf = foe('wolf'), goblin = foe('goblin-warrior', 1);
  c.feats.add('widen-spell');
  const dice = new LoadedDice(rolls);
  const e = arena([[c, 3, 7], [wolf, 7, 7], [goblin, 6, 8]], dice);
  const action = (id: string) => actionsFor(e, c).find(a => a.id === id)!;
  return { e, c, wolf, goblin, action, dice };
}

test('one action of Heal reaches 30 feet exactly and does not pick up the two-action bonus', () => {
  const c = hero('brannoch'), close = hero('maren'), far = hero('pip');
  c.feats.add('reach-spell');
  close.hp = far.hp = 1;
  const e = arena([[c, 3, 7], [close, 9, 7], [far, 10, 7]], new LoadedDice([[4, 8]]));
  act(e, c, reach);
  const heal = actionsFor(e, c).filter(a => a.spell === 'heal');
  expect(heal.map(a => a.shaped)).toEqual(['30 ft', '60 ft', undefined]);
  expect(heal[0]!.desc).toContain('Reach 30 feet for 1 action, or 60 feet for 2');
  expect(aimed(e, c, heal[1]!, who(far.id))).toBe(true);
  expect(act(e, c, heal[0]!.id, who(far.id)).events).toEqual([]);
  expect(c.turn).toMatchObject({ actions: 2, shape: 'reach' });
  expect(c.caster!.font!.left).toBe(4);
  act(e, c, heal[0]!.id, who(close.id));
  expect(close.hp).toBe(5);
  expect(c.caster!.font!.left).toBe(3);
  expect(c.turn.actions).toBe(1);
  expect(c.turn.shape).toBeUndefined();
});

test.each(['cast:harm:0', 'cast:runic-weapon:0'])('%s stops at 30 feet after Reach', id => {
  const c = toCreature({ ...PREMADES[2]!, font: 'harm' }), other = id.includes('harm') ? foe('wolf') : hero('maren');
  const e = arena([[c, 3, 7], [other, 10, 7]]);
  c.feats.add('reach-spell');
  act(e, c, reach);
  const cast = actionsFor(e, c).find(a => a.id === id)!;
  expect(cast.shaped).toBe('30 ft');
  expect(aimed(e, c, cast, who(other.id))).toBe(false);
  other.pos = point(9);
  expect(aimed(e, c, cast, who(other.id))).toBe(true);
  expect(act(e, c, id, who(other.id)).events.some(ev => ev.t === 'cast')).toBe(true);
});

test('Reach extends the center of a burst and a teleport, without stretching either area', () => {
  const { c, e, action, dice } = school([1, 6], [2, 6], [3, 6], [4, 6]);
  c.caster!.classSpells = ['fold-the-map', 'gravity-well'];
  act(e, c, reach);
  expect(action('cast:gravity-well:0').aim).toEqual({ kind: 'burst', radius: 10, range: 90 });
  const fold = action('cast:fold-the-map:0');
  expect(fold.aim).toMatchObject({ kind: 'move', departureRadius: 10 });
  expect(aimed(e, c, fold, { point: point(16) })).toBe(false);
  act(e, c, fold.id, { point: point(15) });
  expect(c.pos).toEqual(point(15));
  expect(dice.left).toBe(0);
  expect(c.turn.shape).toBeUndefined();
});

test('Widen changes the real cone, the forecast and the cast without changing the next caster’s spell', () => {
  const { c, e, wolf, goblin, action, dice } = school([3, 6], [4, 6], d20(10), d20(10));
  const aimAt = point(7), spell = SPELLS['breathe-fire']!;
  const victims = () => {
    const aim = action(fire).aim;
    return caughtIn(e, c, spell, aim, areaCells(e, c, aim, aimAt)).foes;
  };
  expect(victims()).toEqual([goblin]);
  act(e, c, widen);
  expect(victims()).toEqual([wolf, goblin]);
  expect(action(fire).desc).toContain('20-foot cone');
  expect(action(reach).blocked).toBe('Already shaping a spell');
  const { events } = act(e, c, fire, { point: aimAt });
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [wolf.id, goblin.id] }));
  expect(action(fire).aim).toEqual({ kind: 'cone', length: 15 });
  expect(c.turn.actions).toBe(0);
  expect(c.caster!.spent).toEqual(['breathe-fire']);
  expect(dice.left).toBe(0);
});

test('Widen adds ten feet to a long cone and five to a large burst, skipping emanations and lasting effects', () => {
  const { c, e, action } = school();
  c.caster!.classSpells = ['whistle-stop', 'gravity-well', 'dizzying-colors', 'caustic-blast', 'concordant-choir', 'chilling-spray'];
  act(e, c, widen);
  expect(action('cast:whistle-stop:0').aim).toEqual({ kind: 'cone', length: 30 });
  expect(action('cast:whistle-stop:0').desc).toContain('30-foot cone');
  expect(action('cast:gravity-well:0').aim).toEqual({ kind: 'burst', radius: 15, range: 60 });
  expect(action('cast:gravity-well:0').desc).toContain('15-foot burst');
  expect(action('cast:chilling-spray:0').aim).toEqual({ kind: 'cone', length: 20 });
  expect(action('cast:concordant-choir:1').aim).toEqual({ kind: 'burst', radius: 15, range: 30 });
  expect(action('cast:concordant-choir:2').aim).toEqual({ kind: 'emanation', radius: 30 });
  expect(action('cast:caustic-blast:0').aim).toEqual({ kind: 'burst', radius: 5, range: 30 });
  expect(action('cast:dizzying-colors:0').aim).toEqual({ kind: 'cone', length: 15 });
  expect(action('cast:dizzying-colors:0').shaped).toBeUndefined();
});

test('the last two actions cannot pay for Widen and a two-action cone', () => {
  const { c, e, action } = school();
  c.turn.actions = 2;
  expect(action(widen).blocked).toContain('No eligible spell');
  expect(act(e, c, widen).events).toEqual([]);
  expect(action(reach).blocked).toBeNull();
  expect(action(reach).desc).toContain('Force Bolt 60 ft');
  c.turn.actions = 1;
  expect(action(reach).blocked).toContain('Needs an action');
});

test('the Widen boon needs an eligible spell and cannot spend an action on an empty slot', () => {
  const c = hero('ilyrene'), e = arena([[c, 3, 7]]);
  c.caster!.spells = ['dizzying-colors', 'sleep', 'grease'];
  expect(BOONS.exits!.fits(c)).toBe(false);
  c.caster!.spells.push('breathe-fire');
  expect(BOONS.exits!.fits(c)).toBe(true);
  BOONS.exits!.grant(c);
  c.caster!.spent.push('breathe-fire');
  expect(act(e, c, widen).events).toEqual([]);
  expect(c.turn.actions).toBe(3);
});

test.each(['step', 'stride', 'hero-point', 'cast:shield:0'])('%s loses an unused shape, including free actions', id => {
  const { c, e, action } = school();
  c.heroPoints = 1;
  act(e, c, reach);
  const a = action(id);
  const { events } = act(e, c, id, a.aim.kind === 'move' ? { point: point(4) } : undefined);
  expect(events).toContainEqual(expect.objectContaining({ text: 'Ilyrene Vash loses Reach Spell' }));
  expect(c.turn.actions).toBe(2 - a.cost);
  expect(c.turn.shape).toBeUndefined();
});

test('a rejected action keeps Widen and spending a reaction loses it', () => {
  const { e, c, action } = school();
  act(e, c, widen);
  act(e, c, 'stride', { point: point(19) });
  act(e, c, fire, { point: c.pos });
  expect(c.turn).toMatchObject({ actions: 2, shape: 'widen' });
  expect(action(fire).shaped).toBe('20 ft cone');
  e.spendReaction(c);
  expect(c.turn.shape).toBeUndefined();
  expect(action(fire).shaped).toBeUndefined();
});

test.each([4, 5])('Widen is a separate manipulate action while grabbed, flat roll %i', roll => {
  const { c, e, wolf, action, dice } = school(d20(roll));
  drive(e.afflict(c, 'grabbed', 1, wolf));
  expect(action(widen)).toMatchObject({ grabCheck: true, provokes: true });
  expect(action(reach)).toMatchObject({ grabCheck: false, provokes: false });
  act(e, c, widen);
  expect(c.turn.shape).toBe(roll === 4 ? undefined : 'widen');
  expect(c.turn.actions).toBe(2);
  expect(c.caster!.spent).toEqual([]);
  expect(dice.left).toBe(0);
});

test('a restrained cleric can still use Reach to give Guidance', () => {
  const c = hero('brannoch'), friend = hero('pip'), guard = foe('orc-veteran');
  const e = arena([[c, 3, 7], [friend, 14, 7], [guard, 4, 7]], new LoadedDice([]));
  c.feats.add('reach-spell');
  drive(e.afflict(c, 'restrained', 1, guard));
  act(e, c, reach);
  act(e, c, 'cast:guidance:0', who(friend.id));
  expect(friend.used.has('guidance')).toBe(true);
  expect(guard.reaction).toBe(true);
  expect(c.turn.actions).toBe(1);
});

test('a critical Reactive Strike interrupts Widen before the spell slot is committed', () => {
  const c = hero('ilyrene'), guard = foe('orc-veteran');
  c.feats.add('widen-spell');
  const e = arena([[c, 3, 7], [guard, 4, 7]], new LoadedDice([d20(20), [1, 8]]));
  expect(decide(e, c).action).not.toBe(widen);
  const { events } = act(e, c, widen);
  expect(events.some(ev => ev.t === 'log' && ev.text.includes('disrupted'))).toBe(true);
  expect(c.caster!.spent).toEqual([]);
  expect(guard.reaction).toBe(false);
  expect(c.turn.actions).toBe(2);
  expect(c.turn.shape).toBeUndefined();
});

test.each([true, false])('an automatic caster pays for a better angle and casts immediately · cone %s', cone => {
  const wizard = PREMADES.find(p => p.id === 'ilyrene')!;
  const build = {
    ...wizard, subclass: 'unified', classFeats: ['widen-spell'], hands: { main: 'fist' },
    cantrips: [cone ? 'daze' : 'electric-arc', 'light', cone ? 'frostbite' : 'telekinetic-projectile', 'shield', 'ignition'],
  };
  expect(problems(build)).toEqual([]);
  const t = new Timeline({
    ...FIGHT_RULES, challenge: 'normal', scene: 'metro', time: 'night', seed: 1,
    party: [{ build, at: point(3) }],
    foes: [{ id: 'wolf', at: point(cone ? 7 : 11) }, { id: 'goblin-warrior', at: point(cone ? 6 : 13, 8) }],
  });
  while ('event' in t.step) t.proceed();
  const c = t.e.get(build.id), before = t.mark;
  const action = decide(t.e, c);
  expect(action).toEqual({ action: cone ? widen : reach });
  expect(c.turn.shape).toBeUndefined();
  expect(t.mark).toBe(before);
  t.answer(action);
  while ('event' in t.step) t.proceed();
  const cast = decide(t.e, c);
  expect(cast.action).toBe(cone ? fire : 'cast:electric-arc:0');
  expect(t.canAnswer(cast)).toBe(true);
  t.answer(cast);
  expect(c.turn.actions).toBe(0);
  expect(c.turn.shape).toBeUndefined();
});

test('ending the turn drops a shape before the next creature acts', () => {
  const wizard = PREMADES.find(p => p.id === 'ilyrene')!;
  const t = new Timeline({
    ...FIGHT_RULES, scene: 'metro', time: 'night', seed: 1, challenge: 'normal',
    party: [{ build: wizard, at: point(3) }],
    foes: [{ id: 'wolf', at: point(11) }, { id: 'goblin-warrior', at: point(13, 8) }],
  }, [{ action: reach }]);
  const c = t.e.get(wizard.id);
  expect(c.turn.shape).toBe('reach');
  t.answer({ action: 'end' });
  expect(c.turn.shape).toBeUndefined();
});

test.each([true, false])('Continue keeps the original touch rule and action sequence · modern %s', modern => {
  const { spellshape, ...older } = FIGHT_RULES;
  const t = new Timeline({
    ...older, ...(modern && { spellshape }), scene: 'metro', time: 'night', seed: 2, challenge: 'normal',
    party: [
      { build: PREMADES[2]!, at: point(3), boons: ['overhead'] },
      { build: PREMADES[0]!, at: point(9), state: { hp: 5 } },
      { build: PREMADES[1]!, at: point(10, 6), state: { hp: 5 } },
    ],
    foes: [{ id: 'wolf', at: point(11, 8) }],
  }, [{ action: reach }]);
  expect(playable(t.save())).toBe(true);
  const back = Timeline.resume(structuredClone(t.save()));
  for (const line of [t, back]) {
    expect(line.canAnswer({ action: 'cast:heal:0', target: who('pip') })).toBe(!modern);
    expect(line.canAnswer({ action: 'cast:heal:0', target: who('maren') })).toBe(true);
    line.answer({ action: 'step', target: { point: point(4) } });
    while ('event' in line.step) line.proceed();
    expect(line.e.get('brannoch').turn.shape).toBe(modern ? undefined : 'reach');
    expect(line.canAnswer({ action: 'cast:heal:0', target: who('maren') })).toBe(!modern);
  }
  expect(t.save()).toEqual(back.save());
  expect(Timeline.resume(structuredClone(back.save())).save()).toEqual(back.save());
});
