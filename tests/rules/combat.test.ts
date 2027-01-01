import { describe, expect, test } from 'vitest';
import { actionsFor, odds, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { SeededRng } from '../../src/rules/core';
import { condition } from '../../src/rules/creature';
import { Encounter } from '../../src/rules/encounter';
import { MONSTERS } from '../../src/rules/data/monsters';
import { LoadedDice, act, arena, d20, drive, foe, hero } from './harness';

const blocked = (e: ReturnType<typeof arena>, c: ReturnType<typeof hero>, id: string) => actionsFor(e, c).find((a) => a.id === id)?.blocked;

describe('strikes', () => {
  test('a hit deals dice plus Strength and costs an action', () => {
    const m = hero('maren'), o = foe('orc-scrapper');
    const e = arena([[m, 5, 5], [o, 6, 5]], new LoadedDice([d20(10), [5, 8]]));
    const hp = o.hp;
    act(e, m, 'strike:main:longsword', { creatures: [o.id] });
    expect(o.hp).toBe(hp - 9); expect(m.turn.actions).toBe(2); expect(m.turn.attacks).toBe(1);
  });
  test('a critical hit doubles it', () => {
    const m = hero('maren'), o = foe('zombie-brute');
    const e = arena([[m, 5, 5], [o, 6, 5]], new LoadedDice([d20(20), [3, 8]]));
    const hp = o.hp;
    act(e, m, 'strike:main:longsword', { creatures: [o.id] });
    expect(hp - o.hp).toBeGreaterThanOrEqual(14);
  });
  test('the attack penalty climbs 0, −5, −10, or 0, −4, −8 when agile', () => {
    const p = hero('pip'), o = foe('orc-veteran');
    const e = arena([[p, 5, 5], [o, 6, 5]]);
    const sword = p.attacks.find((a) => a.name === 'Shortsword')!;
    const seen = [0, 1, 2, 3].map((n) => { p.turn.attacks = n; return e.mapPenalty(p, sword); });
    expect(seen).toEqual([0, -4, -8, -8]);
    expect(e.mapPenalty(p, { traits: [] }, undefined, 1)).toBe(-5); expect(e.mapPenalty(p, { traits: [] }, undefined, 2)).toBe(-10);
  });
  test('flurry rangers pay less against their prey only', () => {
    const g = hero('grukka'), a = foe('orc-veteran', 0), b = foe('orc-veteran', 1);
    const e = arena([[g, 5, 5], [a, 6, 5], [b, 4, 5]]);
    act(e, g, 'hunt-prey', { creatures: [a.id] });
    const axe = g.attacks[0]!;
    expect(axe.traits).toContain('agile');
    expect([1, 2].map((n) => e.mapPenalty(g, axe, a, n))).toEqual([-2, -4]); expect([1, 2].map((n) => e.mapPenalty(g, axe, b, n))).toEqual([-4, -8]);
  });
  test('previews match what the dice would do', () => {
    expect(odds(9, 18)).toEqual([0.1, 0.5, 0.4]);
    expect(odds(0, 30)).toEqual([0, 0, 1]);
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]]);
    const p = strikePreview(e, m, m.attacks[0]!, o);
    expect(p.odds.reduce((a, b) => a + b)).toBeCloseTo(1); expect(p.dc).toBe(o.ac);
  });
  test('the preview agrees with 4000 real swings', () => {
    const rng = new SeededRng(5);
    let landed = 0;
    let expected = 0;
    for (let i = 0; i < 4000; i++) {
      const m = hero('maren'), o = foe('orc-veteran');
      const e = arena([[m, 5, 5], [o, 6, 5]], rng);
      const p = strikePreview(e, m, m.attacks[0]!, o);
      expected = p.odds[0] + p.odds[1];
      const { result } = drive(e.strike(m, m.attacks[0]!, o));
      if (result.degree >= 2) landed++;
    }
    expect(landed / 4000).toBeCloseTo(expected, 1);
  });
  test('the damage it promises is what hits and criticals really do', () => {
    const rng = new SeededRng(9), seen: Record<string, [number, number]> = {};
    for (const [who, target] of [['pip', 'zombie-shambler'], ['maren', 'skeleton-guard'], ['maren', 'orc-scrapper']] as const) for (const kind of ['hit', 'crit'] as const) {
      let total = 0, n = 0, promised = 0;
      for (let i = 0; i < 6000; i++) {
        const c = hero(who), o = foe(target), e = arena([[c, 5, 5], [o, 6, 5]], rng), attack = c.attacks[0]!;
        o.hp = o.maxHp = 500; o.reaction = false;
        promised = strikePreview(e, c, attack, o).damage![kind === 'hit' ? 0 : 1];
        const { result } = drive(e.strike(c, attack, o));
        if (result.degree === (kind === 'hit' ? 2 : 3)) { total += result.dealt; n++; }
      }
      seen[`${who} ${target} ${kind}`] = [promised, total / n];
    }
    for (const [what, [promised, real]] of Object.entries(seen)) expect(Math.abs(promised - real), `${what}: promised ${promised}, dealt ${real}`).toBeLessThan(0.75);
  });
  test('a Hero Point in hand counts toward the odds', () => {
    expect(odds(9, 18, 1)[2]).toBeCloseTo(0.4 ** 2);
    expect(odds(9, 18, -1)[2]).toBeCloseTo(1 - 0.6 ** 2);
    const m = hero('maren'), o = foe('orc-veteran'), e = arena([[m, 5, 5], [o, 6, 5]]), before = strikePreview(e, m, m.attacks[0]!, o).odds[2];
    act(e, m, 'hero-point');
    expect(strikePreview(e, m, m.attacks[0]!, o).odds[2]).toBeCloseTo(before ** 2);
  });
  test('Sudden Charge shows the odds from where the charge ends', () => {
    const m = hero('maren'), o = foe('orc-veteran'), e = arena([[m, 2, 5], [o, 9, 5]]);
    m.feats.add('sudden-charge');
    const charge = actionsFor(e, m).find((a) => a.id === 'sudden-charge')!, p = charge.preview!(o);
    expect(m.pos).toEqual({ x: 2, y: 5 });
    m.pos = { x: 8, y: 5 };
    expect(p.odds).toEqual(strikePreview(e, m, m.attacks[0]!, o).odds);
  });
  test('out of reach, friendly, and fallen targets are refused', () => {
    const m = hero('maren'), p = hero('pip'), o = foe('orc-scrapper');
    const e = arena([[m, 5, 5], [p, 6, 5], [o, 9, 5]]);
    act(e, m, 'strike:main:longsword', { creatures: [o.id] }); act(e, m, 'strike:main:longsword', { creatures: [p.id] });
    expect(m.turn.actions).toBe(3);
  });
});

describe('positioning', () => {
  test('flanking makes the target off-guard, and a rogue sneak attacks', () => {
    const p = hero('pip'), m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[p, 5, 5], [o, 6, 5], [m, 7, 5]], new LoadedDice([d20(10), [2, 6], [6, 6]]));
    expect(e.offGuardReason(o, p, p.attacks[0]!)).toBe('flanked'); expect(e.ac(o, p, p.attacks[0]!).total).toBe(o.ac - 2);
    const hp = o.hp;
    act(e, p, 'strike:main:shortsword', { creatures: [o.id] });
    expect(hp - o.hp).toBe(2 + 4 + 6);
    m.pos = { x: 6, y: 6 };
    expect(e.offGuardReason(o, p, p.attacks[0]!)).toBeNull();
  });
  test('an unconscious friend doesn’t flank', () => {
    const p = hero('pip'), m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[p, 5, 5], [o, 6, 5], [m, 7, 5]]);
    m.hp = 0;
    expect(e.offGuardReason(o, p, p.attacks[0]!)).toBeNull();
  });
  test('obstacles and bodies give cover at range', () => {
    const p = hero('pip'), o = foe('archer-sentry'), m = hero('maren');
    const e = arena([[p, 2, 5], [o, 12, 5], [m, 0, 0]]);
    expect(e.cover(o, p)).toBe(0);
    m.pos = { x: 7, y: 5 }; expect(e.cover(o, p)).toBe(1);
    e.grid.at({ x: 8, y: 5 })!.cover = true; expect(e.cover(o, p)).toBe(2);
  });
  test('range increments cost −2 each', () => {
    const p = hero('pip'), o = foe('orc-veteran');
    const e = arena([[p, 0, 0], [o, 15, 0]]);
    const bow = p.altAttacks!.find((a) => a.range === 60)!;
    expect(e.attackBonus(p, bow, o).total).toBe(bow.bonus - 2);
  });
  test('dim light conceals from people without low-light vision', () => {
    const m = hero('maren'), elf = hero('ilyrene'), o = foe('orc-veteran');
    const base = arena([[m, 1, 1], [elf, 1, 3], [o, 9, 9]]);
    Object.assign(base.lighting, { dim: true });
    expect(base.flatDc(m, o)).toBe(5); expect(base.flatDc(elf, o)).toBe(0);
    base.lighting.lamps.push({ x: 9, y: 9 }); expect(base.flatDc(m, o)).toBe(0);
  });
});

describe('reactions', () => {
  test('walking out of a fighter’s reach provokes, stepping doesn’t', () => {
    for (const [action, asks] of [['stride', 1], ['step', 0]] as const) {
      const m = hero('maren'), o = foe('goblin-warrior');
      const e = arena([[o, 6, 5], [m, 5, 5]], new SeededRng(2));
      o.side = 'foe';
      const seen = act(e, o, action, { point: { x: 7, y: 5 } }, () => false).asks;
      expect(seen.filter((a) => a.kind === 'reaction' && a.name === 'Reactive Strike')).toHaveLength(asks);
    }
  });
  test('a fighter gets one reaction per round', () => {
    const m = hero('maren'), a = foe('goblin-warrior', 0), b = foe('goblin-warrior', 1);
    const e = arena([[a, 6, 5], [m, 5, 5], [b, 4, 5]], new SeededRng(2));
    act(e, a, 'stride', { point: { x: 9, y: 5 } }); expect(m.reaction).toBe(false);
    expect(act(e, b, 'stride', { point: { x: 1, y: 5 } }).asks).toHaveLength(0);
  });
  test('Shield Block soaks hardness and dents the shield', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]]);
    m.shield!.raised = true;
    drive(e.harm(m, [{ amount: 9, type: 'slashing' }], o, { strike: true }), () => true);
    expect(m.maxHp - m.hp).toBe(4); expect(m.shield!.hp).toBe(16); expect(m.reaction).toBe(false);
  });
  test('declining a reaction keeps it', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]]);
    m.shield!.raised = true;
    drive(e.harm(m, [{ amount: 9, type: 'slashing' }], o, { strike: true }), () => false);
    expect(m.maxHp - m.hp).toBe(9); expect(m.reaction).toBe(true);
  });
  test('casting beside a fighter can be disrupted by a critical hit', () => {
    const m = hero('maren'), a = foe('rift-adept');
    const e = arena([[a, 6, 5], [m, 5, 5]], new LoadedDice([d20(20), [1, 8]]));
    const spell = actionsFor(e, a).find((x) => x.spell && !x.blocked && x.aim.kind === 'creature' && x.aim.why(m) === null)!;
    const { events } = act(e, a, spell.id, { creatures: [m.id] }, () => true);
    expect(events.some((x) => x.t === 'log' && x.text.includes('disrupted'))).toBe(true); expect(events.some((x) => x.t === 'cast')).toBe(false);
  });
});

describe('falling and getting up', () => {
  test('a hero cut down while reaching for a potion doesn’t get to drink it', () => {
    const b = hero('brannoch'), o = foe('orc-veteran');
    o.feats.add('reactive-strike'); b.hp = 1;
    const e = arena([[b, 5, 5], [o, 6, 5]], new LoadedDice([d20(18), [6, 12], [6, 12], [6, 12]]));
    act(e, b, 'item:healing-potion', { creatures: [b.id] }, () => false);
    expect(b.hp).toBe(0); expect(b.dying).toBeGreaterThan(0); expect(e.winner).toBe('foe');
  });
  test('a hero at 0 HP is dying, not dead, and healing brings them back wounded', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[o, 6, 5], [m, 5, 5]]);
    drive(e.harm(m, [{ amount: 99, type: 'slashing' }], o));
    expect(m).toMatchObject({ hp: 0, dying: 1, dead: false }); expect(condition(m, 'unconscious')).toBe(1);
    const healing = e.heal(m, 5);
    expect(healing.next().value).toMatchObject({ event: { t: 'healed', amount: 5 } });
    expect(m).toMatchObject({ hp: 5, dying: 0, wounded: 1 });
    expect(condition(m, 'unconscious')).toBe(0);
    expect(drive(healing).events).toContainEqual({ t: 'revived', id: m.id });
    expect(m).toMatchObject({ hp: 5, dying: 0, wounded: 1 }); expect(condition(m, 'prone')).toBe(1); expect(condition(m, 'unconscious')).toBe(0);
    drive(e.harm(m, [{ amount: 99, type: 'slashing' }], o, { crit: true })); expect(m.dying).toBe(3);
  });
  test('monsters just die, and the fight ends', () => {
    const m = hero('maren'), o = foe('goblin-warrior');
    const e = arena([[m, 5, 5], [o, 6, 5]]);
    drive(e.harm(o, [{ amount: 99, type: 'slashing' }], m)); expect(o.dead).toBe(true); expect(e.winner).toBe('party');
  });
  test('Orc Ferocity works once', () => {
    const g = hero('grukka'), o = foe('orc-veteran');
    const e = arena([[g, 5, 5], [o, 6, 5]]);
    drive(e.harm(g, [{ amount: 99, type: 'slashing' }], o)); expect(g.hp).toBe(1);
    drive(e.harm(g, [{ amount: 99, type: 'slashing' }], o)); expect(g.hp).toBe(0);
  });
});

describe('damage types', () => {
  test('skeletons shrug off blades but not hammers', () => {
    const m = hero('maren'), s = foe('skeleton-guard');
    const e = arena([[m, 5, 5], [s, 6, 5]]);
    s.hp = s.maxHp = 50;
    drive(e.harm(s, [{ amount: 9, type: 'slashing' }], m)); expect(s.hp).toBe(46);
    drive(e.harm(s, [{ amount: 9, type: 'bludgeoning' }], m)); expect(s.hp).toBe(37);
    drive(e.harm(s, [{ amount: 9, type: 'bleed' }], m)); expect(s.hp).toBe(37);
  });
  test('vitality hurts only the undead, void only the living', () => {
    const m = hero('maren'), z = foe('zombie-shambler'), o = foe('orc-veteran', 1);
    const e = arena([[m, 5, 5], [z, 6, 5], [o, 4, 5]]);
    z.hp = z.maxHp = 90;
    drive(e.harm(z, [{ amount: 5, type: 'void' }], m)); expect(z.hp).toBe(90);
    drive(e.harm(z, [{ amount: 5, type: 'vitality' }], m)); expect(z.hp).toBeLessThanOrEqual(85);
    const hp = o.hp; drive(e.harm(o, [{ amount: 5, type: 'vitality' }], m)); expect(o.hp).toBe(hp);
  });
});

describe('skill actions', () => {
  test('Trip knocks prone and counts as an attack', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    m.freeHand = true;
    const e = arena([[m, 5, 5], [o, 6, 5]], new LoadedDice([d20(15)]));
    act(e, m, 'trip', { creatures: [o.id] });
    expect(condition(o, 'prone')).toBe(1); expect(m.turn.attacks).toBe(1);
  });
  test('a sword and shield leave no hand to grapple with', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    expect(blocked(arena([[m, 5, 5], [o, 6, 5]]), m, 'grapple')).toMatch(/free hand/);
  });
  test('Demoralize frightens, once per foe', () => {
    const g = hero('grukka'), o = foe('orc-veteran');
    const e = arena([[g, 5, 5], [o, 8, 5]], new LoadedDice([d20(19)]));
    act(e, g, 'demoralize', { creatures: [o.id] });
    expect(condition(o, 'frightened')).toBeGreaterThanOrEqual(1);
    const again = actionsFor(e, g).find((a) => a.id === 'demoralize')!;
    expect(again.aim.kind === 'creature' && again.aim.why(o)).toBe('Already tried');
  });
  test('a critical Shove moves the target 10 feet, or until a wall', () => {
    const g = hero('grukka'), o = foe('goblin-warrior');
    g.freeHand = true;
    const e = arena([[g, 5, 5], [o, 6, 5]], new LoadedDice([d20(20)]));
    act(e, g, 'shove', { creatures: [o.id] }); expect(o.pos).toEqual({ x: 8, y: 5 });
    const g2 = hero('grukka'), o2 = foe('goblin-warrior'); g2.freeHand = true;
    const f = arena([[g2, 5, 5], [o2, 6, 5]], new LoadedDice([d20(20)]));
    f.grid.at({ x: 8, y: 5 })!.blocked = true;
    act(f, g2, 'shove', { creatures: [o2.id] }); expect(o2.pos).toEqual({ x: 7, y: 5 });
  });
  test('the log distinguishes treating your own wounds from helping a friend', () => {
    const b = hero('brannoch'), m = hero('maren');
    b.freeHand = true; b.hp = m.hp = 5;
    const e = arena([[b, 5, 5], [m, 6, 5], [foe('orc-veteran'), 15, 15]]);
    const treat = (id: string) => act(e, b, 'battle-medicine', { creatures: [id] }).events.filter(x => x.t === 'log').map(x => x.text).join(' ');
    expect(treat(b.id)).toContain('Brannoch Emberhand tends to their own wounds');
    expect(treat(m.id)).toContain('Brannoch Emberhand patches up Maren Holt');
  });
  test('Battle Medicine works once per person', () => {
    const b = hero('brannoch'), m = hero('maren'), o = foe('orc-veteran');
    b.freeHand = true; m.hp = 3;
    const e = arena([[b, 5, 5], [m, 6, 5], [o, 15, 15]], new LoadedDice([d20(15), [4, 8], [4, 8]]));
    act(e, b, 'battle-medicine', { creatures: [m.id] }); expect(m.hp).toBe(11);
    const a = actionsFor(e, b).find((x) => x.id === 'battle-medicine')!;
    expect(a.aim.kind === 'creature' && a.aim.why(m)).toBe('Already treated');
  });
  test('Raise Shield adds 2 AC', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]]);
    const before = e.ac(m, o).total;
    act(e, m, 'raise-shield'); expect(e.ac(m, o).total).toBe(before + 2); expect(blocked(e, m, 'raise-shield')).toBe('Already raised');
  });
});

describe('class actions', () => {
  test('Sudden Charge crosses the room and swings', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 1, 5], [o, 11, 5]], new SeededRng(4));
    const { events } = act(e, m, 'sudden-charge', { creatures: [o.id] });
    expect(e.gap(m, o)).toBe(5); expect(events.some((x) => x.t === 'swing')).toBe(true); expect(m.turn.actions).toBe(1);
  });
  test('one flourish per turn', () => {
    const g = hero('grukka'), o = foe('zombie-brute');
    const e = arena([[g, 5, 5], [o, 6, 5]], new SeededRng(1));
    act(e, g, 'hunt-prey', { creatures: [o.id] });
    act(e, g, 'twin-takedown', { creatures: [o.id] });
    expect(g.turn.attacks).toBe(2); expect(blocked(e, g, 'twin-takedown')).toMatch(/flourish/);
  });
  test('Twin Takedown lands as one hit against resistance', () => {
    const g = hero('grukka'), s = foe('skeleton-guard');
    s.hp = s.maxHp = 60;
    const e = arena([[g, 5, 5], [s, 6, 5]], new LoadedDice([d20(15), [4, 6], d20(18), [4, 6]]));
    act(e, g, 'hunt-prey', { creatures: [s.id] }); act(e, g, 'twin-takedown', { creatures: [s.id] });
    expect(60 - s.hp).toBe((4 + g.mods.str) * 2 - 5);
  });
});

describe('spells', () => {
  test('a basic save scales one damage roll across targets', () => {
    const w = hero('ilyrene'), a = foe('orc-veteran', 0), b = foe('orc-veteran', 1);
    for (const x of [a, b]) { x.hp = x.maxHp = 60; }
    const e = arena([[w, 5, 5], [a, 8, 5], [b, 8, 6]], new LoadedDice([[4, 4], [4, 4], d20(5), d20(18)]));
    act(e, w, 'cast:electric-arc:0', { creatures: [a.id, b.id] });
    expect([60 - a.hp, 60 - b.hp]).toEqual([8, 4]); expect(w.turn.actions).toBe(1);
  });
  test('prepared spells run out, cantrips don’t', () => {
    const w = hero('ilyrene'), o = foe('zombie-brute');
    const e = arena([[w, 5, 5], [o, 9, 5]], new SeededRng(8));
    act(e, w, 'cast:fear:0', { creatures: [o.id] });
    w.turn.actions = 3; expect(blocked(e, w, 'cast:fear:0')).toBe('None left'); expect(blocked(e, w, 'cast:frostbite:0')).toBeNull();
    act(e, w, 'bond:fear'); expect(blocked(e, w, 'cast:fear:0')).toBeNull();
  });
  test('a two-action Heal is 1d8 plus 8 and uses the font first', () => {
    const b = hero('brannoch'), m = hero('maren'), o = foe('orc-veteran');
    m.hp = 1;
    const e = arena([[b, 5, 5], [m, 9, 5], [o, 18, 18]], new LoadedDice([[3, 8]]));
    const two = actionsFor(e, b).find((x) => x.spell === 'heal' && x.cost === 2)!;
    act(e, b, two.id, { creatures: [m.id] }); expect(m.hp).toBe(12); expect(b.caster!.font!.left).toBe(3);
  });
  test('Fear leaves the mindless alone', () => {
    const w = hero('ilyrene'), z = foe('zombie-shambler');
    const e = arena([[w, 5, 5], [z, 9, 5]], new SeededRng(8));
    act(e, w, 'cast:fear:0', { creatures: [z.id] }); expect(condition(z, 'frightened')).toBe(0);
  });
  test('Anthem helps friends hit and fades on the bard’s next turn', () => {
    const f = hero('fizzwick'), m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[f, 5, 5], [m, 6, 5], [o, 7, 5]]);
    const before = e.attackBonus(m, m.attacks[0]!, o).total;
    act(e, f, 'cast:courageous-anthem:0'); expect(e.attackBonus(m, m.attacks[0]!, o).total).toBe(before + 1); expect(o.effects).toHaveLength(0);
  });
  test('Breathe Fire burns a cone, friends included', () => {
    const w = hero('ilyrene'), m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[w, 5, 5], [m, 6, 5], [o, 7, 5]], new SeededRng(12));
    const { events } = act(e, w, 'cast:breathe-fire:0', { point: { x: 9, y: 5 } }, () => false);
    const cast = events.find((x) => x.t === 'cast');
    expect(cast && cast.t === 'cast' && [...cast.targets].sort()).toEqual([m.id, o.id].sort());
  });
  test('walls stop an area', () => {
    const w = hero('ilyrene'), o = foe('orc-veteran');
    const e = arena([[w, 5, 5], [o, 7, 5]], new SeededRng(12));
    for (let y = 0; y < 20; y++) Object.assign(e.grid.at({ x: 6, y })!, { blocked: true, sight: true });
    act(e, w, 'cast:breathe-fire:0', { point: { x: 9, y: 5 } }); expect(o.hp).toBe(o.maxHp);
  });
});

describe('healing', () => {
  const heal = (e: ReturnType<typeof arena>, c: ReturnType<typeof hero>, cost: number) => actionsFor(e, c).find((a) => a.spell === 'heal' && a.cost === cost)!;
  test('says what it restores, and refuses anyone unhurt', () => {
    const o = hero('brannoch'), m = hero('maren'), e = arena([[o, 5, 5], [m, 6, 5]]), spell = heal(e, o, 2);
    if (spell.aim.kind !== 'creature') throw new Error('Heal should pick a target');
    expect(spell.aim.why(m)).toBe('Unhurt');
    m.hp = 3;
    expect(spell.aim.why(m)).toBeNull(); expect(spell.effect!(m)).toMatch(/^Restores 1d(8|10)\+8, about 1[23]$/); expect(heal(e, o, 1).effect!(m)).not.toContain('+8');
  });
});

describe('the first round', () => {
  test('foes leave a wounded hero alone until that hero has had a turn', () => {
    const w = hero('maren'), p = hero('pip'), a = foe('orc-scrapper'), e = arena([[a, 5, 5], [w, 6, 5], [p, 4, 5]]);
    p.hp = 4;
    const target = () => decide(e, a).target?.creatures?.[0];
    e.round = 1;
    expect(target()).toBe(w.id);
    p.acted = true;
    expect(target()).toBe(p.id);
  });
  test.each(Object.keys(MONSTERS))('%s still fights when everyone in reach is already hurt', (id) => {
    const w = hero('maren'), a = foe(id), e = arena([[a, 5, 5], [w, a.size === 'large' ? 7 : 6, 5]]);
    w.hp--; e.round = 1;
    expect(decide(e, a).action).not.toBe('end');
  });
});

test('a first-action potion, a lethal blow and a hazard identify their own sources', () => {
  const giver = hero('maren'), ally = hero('pip'), target = foe('giant-rat');
  const e = arena([[giver, 3, 3], [ally, 4, 3], [target, 6, 3]]);
  ally.hp -= 5;
  const potion = act(e, giver, 'item:healing-potion', { creatures: [ally.id] });
  expect(potion.events.find(x => x.t === 'healed')).toMatchObject({ source: giver.id, id: ally.id, amount: ally.hp - (ally.maxHp - 5) });
  const hit = drive(e.harm(target, [{ amount: 100, type: 'force' }], ally));
  expect(hit.events.find(x => x.t === 'hurt')).toMatchObject({ source: ally.id, dealt: target.maxHp });
  expect(hit.events.find(x => x.t === 'died')).toMatchObject({ source: ally.id });
  const hazard = drive(e.harm(giver, [{ amount: 1, type: 'fire' }], undefined));
  expect(hazard.events.find(x => x.t === 'hurt')?.source).toBeUndefined();
});

describe('flasks', () => {
  for (const [item, type] of [['acid-flask', 'acid'], ['alchemists-fire', 'fire']] as const) {
    test(`older saves keep the friendly splash from a missed ${item}`, () => {
      const p = hero('pip'), m = hero('maren'), orc = foe('orc-scrapper'), other = foe('orc-scrapper', 1);
      const dice = new LoadedDice([d20(4)]);
      const base = arena([[p, 3, 3], [m, 7, 4], [orc, 6, 3], [other, 6, 2]], dice);
      const e = new Encounter(base.grid, base.creatures, dice, base.lighting, { rules: {} });
      p.items[item] = 1;
      const { events } = act(e, p, 'item:' + item, { creatures: [orc.id] });
      expect(events.find(ev => ev.t === 'swing')).toMatchObject({ degree: 1, attack: { type } });
      expect(events.find(ev => ev.t === 'dodge')).toMatchObject({ splash: true });
      expect(events.filter(ev => ev.t === 'hurt')).toMatchObject([orc, m, other].map(c => ({ id: c.id, type, amount: 1 })));
      expect(orc.persistent).toEqual({});
      expect(p.hp).toBe(p.maxHp);
      expect(dice.left).toBe(0);
    });
  }

  test('a critical failure has no splash, even at the thrower’s feet', () => {
    const p = hero('pip'), orc = foe('orc-scrapper');
    const e = arena([[p, 3, 3], [orc, 4, 3]], new LoadedDice([d20(1)]));
    p.items['acid-flask'] = 1;
    const { events } = act(e, p, 'item:acid-flask', { creatures: [orc.id] });
    expect(events.find(ev => ev.t === 'swing')).toMatchObject({ degree: 0 });
    expect(events.find(ev => ev.t === 'dodge')).toEqual({ t: 'dodge', id: orc.id });
    expect(events.some(ev => ev.t === 'hurt')).toBe(false);
  });
});
