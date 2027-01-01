import { describe, expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { type Build, toCreature } from '../../src/rules/character';
import { averageOf, boosted } from '../../src/rules/core';
import { type Creature, condition } from '../../src/rules/creature';
import { fit, spawnGroup } from '../../src/rules/monster';
import { PREMADES, randomBuild } from '../../src/rules/premades';
import { TOP_LEVEL, talent, talentsFor } from '../../src/rules/talents';
import { World, buildOf, newTale } from '../../src/story/world';
import { SeededRng } from '../../src/rules/core';
import { LoadedDice, act, arena, d20, drive, foe } from './harness';

const build = (id: string) => PREMADES.find((b) => b.id === id)!;
const knowing = (id: string, talents: string[], level = 2) => toCreature({ ...build(id), level, learned: talents });
const tough = (n = 0): Creature => Object.assign(foe('goblin-warrior', n), { hp: 200, maxHp: 200, saves: { fort: 0, ref: 0, will: 0 }, ac: 15 });
const strike = (c: Creature) => c.attacks.find((a) => a.melee && a.hand === 'main')!;

describe('levels', () => {
  test('each one adds a class’s worth of Hit Points and a point to everything trained', () => {
    for (const b of PREMADES) {
      const [one, two, three] = [1, 2, 3].map((level) => toCreature({ ...b, level }));
      expect(two!.maxHp - one!.maxHp, b.name).toBeGreaterThan(5);
      expect(three!.maxHp - two!.maxHp).toBe(two!.maxHp - one!.maxHp);
      expect(strike(two!).bonus).toBe(strike(one!).bonus + 1);
      expect(two!.ac).toBe(one!.ac + 1);
      expect(two!.saves.will).toBe(one!.saves.will + 1);
      if (one!.caster?.spells.length) expect(two!.caster!.dc).toBe(one!.caster.dc + 1);
    }
  });
  test('casters get a spell more each time, and roll a die more from third', () => {
    expect(toCreature({ ...build('ilyrene'), level: 2 }).caster!.spells.length).toBe(toCreature(build('ilyrene')).caster!.spells.length + 1);
    expect(toCreature({ ...build('fizzwick'), level: 3 }).caster!.slots).toBe(toCreature(build('fizzwick')).caster!.slots + 2);
    const healed = (level: number) => { const c = knowing('brannoch', [], level), pal = Object.assign(knowing('maren', []), { hp: 1, maxHp: 200 }); act(arena([[c, 5, 5], [pal, 6, 5]], new LoadedDice([[8, 8], [8, 8]].map(([a, b]) => [a!, b!] as [number, number]))), c, 'cast:heal:1', { creatures: [pal.id] }); return pal.hp - 1; };
    expect(healed(3)).toBeGreaterThan(healed(2));
  });
  test('dice can be added to', () => { expect(boosted('1d8+3', { flat: 2 })).toBe('1d8+5'); expect(boosted('1d6-1', { dice: 1 })).toBe('2d6-1'); expect(boosted('1d4-2', { flat: 2 })).toBe('1d4'); });
  test('foes keep pace, and the ones on your side do too', () => {
    const cast = [{ id: 'wolf' }, { id: 'archer-sentry', guest: true }], [wolf, friend] = spawnGroup(fit(cast, 4, 3)), [pup, was] = spawnGroup(fit(cast, 4));
    expect(wolf!.level).toBe(pup!.level + 2); expect(wolf!.maxHp).toBeGreaterThan(pup!.maxHp); expect(friend!.ac).toBe(was!.ac + 2);
    expect(averageOf(wolf!.attacks[0]!.dice)).toBe(averageOf(pup!.attacks[0]!.dice) + 4);
  });
});

describe('what there is to learn', () => {
  test('everybody has a choice at every level, and every choice does something', () => {
    const rng = new SeededRng(7), roll = () => rng.next();
    for (let i = 0; i < 300; i++) {
      let b: Build = { ...randomBuild('x', roll), level: 1, learned: [] };
      while (b.level! < TOP_LEVEL) {
        const offers = talentsFor(b), before = toCreature(b);
        expect(offers.length, `${b.cls} at ${b.level! + 1}`).toBeGreaterThan(2);
        expect(new Set(offers.map((t) => t.id)).size).toBe(offers.length);
        for (const t of offers) { expect(before.feats.has(t.id), t.id).toBe(false); expect(talent(t.id).text).toBe(t.text); }
        const pick = offers[Math.floor(roll() * offers.length)]!;
        b = { ...b, level: b.level! + 1, learned: [...b.learned!, pick.id] };
        expect(toCreature(b).feats.has(pick.id)).toBe(true);
      }
    }
  });
  test('a feat for the bow on your back comes after the ones for what’s in your hands, and says so', () => {
    const offers = talentsFor({ ...build('grukka'), level: 3 }), shot = offers.findIndex((t) => t.id === 'hunted-shot');
    expect(shot).toBeGreaterThan(0);
    expect(offers[shot]!.text).toContain('Needs a bow, so swap weapons first.');
    expect(offers.slice(0, shot).some((t) => t.text.includes('swap weapons'))).toBe(false);
  });
  test('a companion who joins late has kept pace, and keeps what was picked for them', () => {
    const w = new World(newTale(build('ilyrene'))); w.join('maren');
    const pick = w.offers(buildOf('maren'))[1]!.id;
    w.grow({ maren: pick });
    expect(w.grown(buildOf('maren')).learned).toEqual([pick]);
    w.grow({}); w.join('pip');
    expect(w.party().map((b) => [b.level, b.learned!.length])).toEqual([[3, 2], [3, 2], [3, 2]]);
    const pip = w.grown(buildOf('pip')).learned!;
    w.grow({});
    expect(w.grown(buildOf('pip')).learned!.slice(0, 2)).toEqual(pip);
    for (let i = 5; i <= 10; i++) w.grow({});
    expect(w.tale.level).toBe(10);
    w.join('grukka');
    for (const b of w.party()) {
      expect(b.level).toBe(10);
      expect(new Set(b.learned).size).toBe(9);
      expect(w.offers(b)).toEqual([]);
    }
    const max = structuredClone(w.tale);
    w.grow({});
    expect(w.tale).toEqual(max);
  });
});

describe('talents in a fight', () => {
  test('even a human who spent two general feats has three useful choices left', () => {
    const b = { ...build('grukka'), ancestry: 'human', heritage: 'versatile-human', ancestryFeat: 'general-training', generalFeats: ['fleet', 'toughness'], learned: ['incredible-initiative'], level: 2 };
    const offers = talentsFor(b);
    expect(offers.length).toBeGreaterThanOrEqual(3);
    expect(offers.map(t => t.id)).toContain('first-watch');
    const c = toCreature({ ...b, learned: [...b.learned, 'first-watch'] });
    const e = arena([[c, 5, 5], [tough(), 6, 5]]);
    e.round = 1;
    expect(e.ac(c).total).toBe(c.ac + 1);
    c.acted = true;
    expect(e.ac(c).total).toBe(c.ac);
  });
  test('Second Helping boosts the first effective heal, even a rescue, and no more', () => {
    const c = knowing('grukka', ['second-helping'], 4), e = arena([[c, 5, 5]]);
    drive(e.heal(c, 10));
    c.hp = 0; c.dying = 2;
    drive(e.heal(c, 2));
    expect([c.hp, c.dying]).toEqual([6, 0]);
    drive(e.heal(c, 2));
    expect(c.hp).toBe(8);
  });
  test('Intimidating Strike frightens on a hit, and more on a critical', () => {
    for (const [die, fear] of [[12, 1], [20, 2], [2, 0]] as const) {
      const c = knowing('maren', ['intimidating-strike']), t = tough(), e = arena([[c, 5, 5], [t, 6, 5]], new LoadedDice([d20(die), [3, 6], [3, 6], [3, 6], [3, 6]]));
      act(e, c, 'intimidating-strike', { creatures: [t.id] });
      expect(condition(t, 'frightened')).toBe(fear); expect(c.turn.actions).toBe(1);
    }
  });
  test('Lunge reaches further than a Strike', () => {
    const c = knowing('maren', ['lunge']), t = tough(), e = arena([[c, 5, 5], [t, 7, 5]]), find = (id: string) => actionsFor(e, c).find((a) => a.id === id)!, why = (id: string) => { const { aim } = find(id); return aim.kind === 'creature' ? aim.why(t) : 'wrong'; };
    expect(why(`strike:${strike(c).id}`)).toBe('Out of reach'); expect(why('lunge')).toBeNull();
  });
  test('Swipe rolls once against both foes at the same penalty', () => {
    const c = knowing('maren', ['swipe'], 4), a = tough(0), b = tough(1), dice = new LoadedDice([d20(12), [3, 8]]);
    const e = arena([[c, 5, 5], [a, 6, 5], [b, 6, 6]], dice);
    act(e, c, 'swipe', { creatures: [a.id, b.id] });
    expect(a.hp).toBeLessThan(200);
    expect(b.hp).toBe(a.hp);
    expect(dice.left).toBe(0);
    expect(c.turn.attacks).toBe(2);
  });
  test('Brutal Beating frightens on a critical only', () => {
    for (const [die, fear] of [[20, 1], [11, 0]] as const) { const c = knowing('pip', ['brutal-beating']), t = tough(), e = arena([[c, 5, 5], [t, 6, 5]], new LoadedDice([d20(die), ...Array.from({ length: 6 }, () => [2, 6] as [number, number])])); act(e, c, `strike:${strike(c).id}`, { creatures: [t.id] }); expect(condition(t, 'frightened')).toBe(fear); }
  });
  test('Mobility slips past a Reactive Strike on a short walk, not a long one', () => {
    const c = knowing('pip', ['mobility']), t = Object.assign(tough(), { feats: new Set(['reactive-strike']) }), e = arena([[t, 6, 5], [c, 5, 5]]), path = (n: number) => Array.from({ length: n + 1 }, (_, i) => ({ x: 5 - i, y: 5 }));
    expect(e.threats(c, path(2))).toHaveLength(0); expect(e.threats(c, path(4))).toHaveLength(1);
    c.feats.delete('mobility'); expect(e.threats(c, path(2))).toHaveLength(1);
  });
  test('Dread Striker finds the gap in somebody frightened', () => {
    const c = knowing('pip', ['dread-striker'], 4), t = tough(), e = arena([[c, 5, 5], [t, 6, 5]]);
    expect(e.offGuardReason(t, c)).toBeNull();
    e.apply(t, { id: 'fear', name: 'Fear', source: c.id, condition: { id: 'frightened', value: 1 } }); expect(e.offGuardReason(t, c)).toBe('afraid of you');
  });
  test('Disrupt Prey answers only the prey', () => {
    const c = knowing('grukka', ['disrupt-prey'], 4), t = tough(), e = arena([[c, 5, 5], [t, 6, 5]]), path = [{ x: 6, y: 5 }, { x: 7, y: 5 }];
    expect(e.threats(t, path)).toHaveLength(0); act(e, c, 'hunt-prey', { creatures: [t.id] }); expect(e.threats(t, path)).toHaveLength(1);
  });
  test('Hunter’s Aim adds 2 to a shot at your prey', () => {
    const c = toCreature({ ...build('grukka'), hands: { main: 'longbow' }, level: 2, learned: ['hunters-aim'] }), t = tough(), e = arena([[c, 5, 5], [t, 13, 5]]), aimed = () => actionsFor(e, c).find((a) => a.id === 'hunters-aim')!, shot = () => actionsFor(e, c).find((a) => a.attack?.range && a.id.startsWith('strike:'))!;
    const { aim } = aimed(); expect(aim.kind === 'creature' && aim.why(t)).toBe('Hunt it first');
    act(e, c, 'hunt-prey', { creatures: [t.id] });
    expect(aimed().preview!(t).bonus).toBe(shot().preview!(t).bonus! + 2);
  });
  test('Shared Light gives half back', () => {
    const c = Object.assign(knowing('brannoch', ['shared-light']), { hp: 1 }), pal = Object.assign(knowing('maren', []), { hp: 1, maxHp: 200 });
    act(arena([[c, 5, 5], [pal, 6, 5]]), c, 'cast:heal:1', { creatures: [pal.id] });
    expect(c.hp - 1).toBe(Math.floor((pal.hp - 1) / 2));
  });
  test('Overflow makes the first spell free, and only the first', () => {
    const c = knowing('fizzwick', ['overflow']), pal = Object.assign(knowing('maren', []), { hp: 1, maxHp: 200 }), e = arena([[c, 5, 5], [pal, 6, 5]]), slots = c.caster!.slots;
    act(e, c, 'cast:soothe:0', { creatures: [pal.id] }); expect(c.caster!.slots).toBe(slots);
    c.turn.actions = 3; act(e, c, 'cast:soothe:0', { creatures: [pal.id] }); expect(c.caster!.slots).toBe(slots - 1);
  });
  test('Rallying Anthem raises everyone’s AC', () => {
    const c = knowing('fizzwick', ['rallying-anthem']), pal = knowing('maren', []), e = arena([[c, 5, 5], [pal, 6, 5]]), was = e.ac(pal).total;
    act(e, c, 'cast:courageous-anthem:0'); expect(e.ac(pal).total).toBe(was + 1);
  });
  test('Showstopper frightens whoever is standing near the worst of it', () => {
    const c = knowing('ilyrene', ['showstopper'], 4); c.caster!.cantrips.push('ignition');
    const a = tough(0), near = tough(1), far = tough(2), e = arena([[c, 5, 5], [a, 8, 5], [near, 9, 5], [far, 15, 5]], new LoadedDice([[1, 4], [1, 4], [1, 4], d20(20), [1, 4]]));
    act(e, c, 'cast:ignition:0', { creatures: [a.id] });
    expect([near, far].map((x) => condition(x, 'frightened'))).toEqual([1, 0]);
  });
});

test.each([[1, 10], [2, 17], [3, 30], [4, 40]])('scales named and unnamed foes before growth for %i heroes', (heroes, base) => {
  for (const level of [1, 2, 3]) for (const name of [undefined, 'The captain']) {
    const [boss, guest] = spawnGroup(fit([{ id: 'wight', name }, { id: 'wolf', guest: true }], heroes, level));
    const hp = Math.round(base * (1 + (level - 1) / 4));
    expect(boss).toMatchObject({ hp, maxHp: hp });
    expect(guest).toMatchObject({ side: 'party', hp: spawnGroup(fit([{ id: 'wolf' }], 4, level))[0]!.hp });
  }
});

test('each unnamed duplicate keeps its own overrides', () => {
  const [first, second] = spawnGroup([{ id: 'giant-rat', hp: 1, feats: ['stench'] }, { id: 'giant-rat', hp: 2 }]);
  expect(first).toMatchObject({ hp: 1, maxHp: 1, name: 'Giant Rat 1' });
  expect(second).toMatchObject({ hp: 2, maxHp: 2, name: 'Giant Rat 2' });
  expect(first!.feats.has('stench')).toBe(true);
  expect(second!.feats.has('stench')).toBe(false);
});

test('each rider gets a distinct level seven specialty and can defer it for an earlier lesson', () => {
  const rng = new SeededRng(481);
  const crew = [...PREMADES, randomBuild('runner', () => rng.next(), { cls: 'courier' })];
  const specialties = ['pile-driver', 'stolen-second', 'morning-call', 'still-point', 'trip-line', 'counterpoint', 'priority-mail'];
  for (const [i, rider] of crew.entries()) {
    const w = new World(newTale({ ...rider, id: 'you' }));
    const offered = () => w.offers(w.you).map(t => t.id);
    while (w.tale.level < 6) {
      expect(offered().some(id => specialties.includes(id))).toBe(false);
      w.grow({});
    }
    const choice = specialties[i]!;
    expect(offered().filter(id => specialties.includes(id))).toEqual([choice]);
    expect(offered()[0]).toBe(choice);
    w.grow({ you: 'rain-or-shine' });
    expect(offered()).toContain(choice);
    w.grow({ you: choice });
    expect(offered()).not.toContain(choice);
    const restored = new World(structuredClone(w.tale));
    expect(toCreature(restored.grown(restored.you)).feats.has(choice)).toBe(true);
  }
});

test('a partially recorded rider keeps an explicit choice even if an earlier level would suggest it', () => {
  const w = new World(newTale({ ...build('maren'), id: 'you' }));
  w.tale.level = 8;
  w.tale.learned.you = ['', '', '', '', 'signal-runner'];
  const before = w.grown(w.you).learned!;
  expect(before[4]).toBe('signal-runner');
  expect(new Set(before).size).toBe(7);
  w.grow({ you: 'brass-knuckles' });
  expect(w.tale.learned.you).toEqual([...before, 'brass-knuckles']);
  expect(w.grown(w.you).learned).toEqual([...before, 'brass-knuckles']);
});
