import { describe, expect, test } from 'vitest';
import { type Build, abilityMods, goldSpent, problems, skillPicks, spellPicks, toCreature } from '../../src/rules/character';
import { SKILL_USES, SeededRng } from '../../src/rules/core';
import { readFileSync } from 'node:fs';
import { ANCESTRIES, BACKGROUNDS, CLASSES, GENERAL_FEATS } from '../../src/rules/data/options';
import { SPELLS } from '../../src/rules/data/spells';
import { PREMADES, randomBuild, randomParty, settle } from '../../src/rules/premades';
import { implementedSpells } from '../../src/rules/spellcasting';

const premade = (id: string): Build => structuredClone(PREMADES.find((p) => p.id === id)!);

describe('premade heroes', () => {
  test.each(PREMADES.map((p) => [p.name, p] as const))('%s is legal', (_, b) => expect(problems(b)).toEqual([]));

  test('Maren, human fighter in a breastplate', () => {
    const c = toCreature(premade('maren'));
    expect(abilityMods(premade('maren'))).toEqual({ str: 4, dex: 1, con: 2, int: 0, wis: 2, cha: 0 });
    expect(c.maxHp).toBe(8 + 10 + 2 + 1);
    expect(c.ac).toBe(10 + 1 + 3 + 4);
    expect(c.speed).toBe(25);
    expect(c.saves).toEqual({ fort: 7, ref: 6, will: 5 });
    const sword = c.attacks.find((a) => a.name === 'Longsword')!;
    expect([sword.bonus, sword.dice]).toEqual([4 + 5, '1d8+4']);
    expect(c.shield).toMatchObject({ ac: 2, hardness: 5, hp: 20 });
  });
  test('Pip, thief rogue, adds Dexterity to finesse damage', () => {
    const c = toCreature(premade('pip'));
    expect(c.mods.dex).toBe(4);
    expect(c.attacks.find((a) => a.name === 'Shortsword')).toMatchObject({ bonus: 7, dice: '1d6+4', ability: 'dex' });
    expect(c.altAttacks!.find((a) => a.name === 'Shortbow')).toMatchObject({ bonus: 7, dice: '1d6', range: 60 });
    expect(c.perception).toBe(c.mods.wis + 5);
  });
  test('Brannoch, warpriest: divine DC, four fonts, expert Fortitude', () => {
    const c = toCreature(premade('brannoch'));
    expect(c.caster).toMatchObject({ dc: 10 + c.mods.wis + 3, font: { spell: 'heal', left: 4 } });
    expect(c.saves.fort).toBe(c.mods.con + 5);
    expect(c.attacks.find((a) => a.name === 'Warhammer')!.bonus).toBe(c.mods.str + 3);
  });
  test('Ilyrene, battle wizard, gets a curriculum spell and a focus spell', () => {
    const c = toCreature(premade('ilyrene'));
    expect(c.caster!.spells).toEqual(['breathe-fire', 'fear', 'force-barrage']);
    expect(c.caster!.focusSpells).toEqual(['force-bolt']);
    expect(c.speed).toBe(35);
  });
});

describe('legality checks', () => {
  const broken = (id: string, change: (b: Build) => void) => { const b = premade(id); change(b); return problems(b).join(' '); };
  test('needs a name', () => expect(broken('maren', (b) => { b.name = ' '; })).toMatch(/name/));
  test('free boosts must differ', () => expect(broken('maren', (b) => { b.freeBoosts = ['str', 'str', 'con', 'wis']; })).toMatch(/free boosts/));
  test('ancestry boosts can’t repeat a fixed one', () => expect(broken('ilyrene', (b) => { b.ancestryBoosts = ['dex']; })).toMatch(/ancestry boost/));
  test('background boost must come from the background', () => expect(broken('maren', (b) => { b.backgroundBoosts = ['int', 'wis']; })).toMatch(/background boosts/));
  test('two-handed weapons need both hands', () => expect(broken('maren', (b) => { b.hands = { main: 'greatsword', off: 'steel-shield' }; })).toMatch(/both hands/));
  test('gold runs out', () => expect(broken('maren', (b) => { b.items = { 'healing-potion': 9 }; })).toMatch(/over budget/));
  test('spells must be on your list', () => expect(broken('ilyrene', (b) => { b.spells = ['heal', 'fear']; })).toMatch(/spells/));
  test('gated feats need their prerequisite', () => expect(broken('pip', (b) => { b.skills = b.skills.filter((s) => s !== 'intimidation').concat('nature'); b.classFeats = ['youre-next']; })).toMatch(/class feat/));
  test('deity limits the font', () => expect(broken('brannoch', (b) => { b.deity = 'ashanel'; b.font = 'harm'; })).toMatch(/font/));
});

describe('derived rules', () => {
  test('low Strength takes the armor penalties', () => {
    const b = premade('pip');
    b.armor = 'chain-shirt';
    const weak = toCreature(b), strong = toCreature({ ...b, freeBoosts: ['str', 'dex', 'con', 'wis'], ancestryBoosts: ['str'] });
    expect(weak.skills.acrobatics).toBe(weak.mods.dex + 3 - 1); expect(strong.mods.str).toBe(1); expect(strong.skills.acrobatics).toBe(strong.mods.dex + 3);
  });
  test('duplicate training becomes a free pick', () => {
    const b = premade('maren');
    const before = skillPicks(b);
    expect(skillPicks({ ...b, background: 'farmhand' })).toBe(before + 1);
  });
  test('spell blending trades a slot for two cantrips', () => expect(spellPicks({ ...premade('ilyrene'), second: 'spell-blending' })).toEqual({ cantrips: 7, spells: 1 }));
  test('staff becomes d8 in two hands', () => expect(toCreature(premade('ilyrene')).attacks[0]!.dice).toMatch(/^1d8/));
  test('a cleric’s favored simple weapon hits harder for a warpriest', () => {
    const b = { ...premade('brannoch'), hands: { main: 'mace' } };
    expect(toCreature(b).attacks[0]!.dice).toMatch(/^1d8/);
  });
});

describe('random and repaired builds', () => {
  test('every ancestry and class pairing can be rolled, and is legal and affordable', () => {
    const rng = new SeededRng(11);
    for (const ancestry of Object.keys(ANCESTRIES)) for (const cls of Object.keys(CLASSES)) for (let i = 0; i < 8; i++) {
      const b = randomBuild('x', () => rng.next(), { ancestry, cls });
      expect(problems(b)).toEqual([]);
      expect(goldSpent(b)).toBeLessThanOrEqual(15);
      const c = toCreature(b);
      expect(c.maxHp).toBeGreaterThan(8); expect(c.ac).toBeGreaterThanOrEqual(11); expect(Math.max(...Object.values(c.mods))).toBeLessThanOrEqual(4);
    }
  });
  test('changing one thing keeps your other choices', () => {
    const b = premade('maren');
    const next = settle({ ...b, background: 'gladiator' }, () => 0);
    expect(next.freeBoosts).toEqual(b.freeBoosts); expect(next.classFeats).toEqual(b.classFeats); expect(next.name).toBe(b.name);
    expect(problems(next)).toEqual([]);
  });
});

describe('content is complete', () => {
  test('every spell in the data has an effect', () => expect(Object.keys(SPELLS).filter((x) => !implementedSpells.includes(x))).toEqual([]));
  test('every option has a description', () => {
    for (const a of Object.values(ANCESTRIES)) for (const x of [a, ...a.heritages, ...a.feats]) expect(x.desc.length).toBeGreaterThan(10);
    for (const b of Object.values(BACKGROUNDS)) expect(b.feat.desc.length).toBeGreaterThan(10);
  });
});

describe('nothing in the builder is quietly broken', () => {
  const engine = ['actions', 'spellcasting', 'encounter', 'character', 'ai'].map((f) => readFileSync(`src/rules/${f}.ts`, 'utf8')).join('\n');
  const options = [
    ...Object.values(ANCESTRIES).flatMap((a) => [...a.heritages, ...a.feats]), ...Object.values(BACKGROUNDS).map((b) => b.feat), ...GENERAL_FEATS,
    ...Object.values(CLASSES).flatMap((c) => [...c.features, ...c.feats, ...(c.second?.options ?? []), ...c.subclasses.filter((s) => !s.skills && !s.grants && !s.spells && !s.focus && !s.keyAbility)]),
  ];
  /** These two live in the caster state and have their own tests. */
  const viaCaster = ['divine-font', 'drain-bonded-item'];
  test.each([...new Map(options.filter((x) => !x.narrative && !viaCaster.includes(x.id)).map((x) => [x.id, x.name])).entries()])('%s is read by the engine', (id) => {
    expect(engine.includes(id.startsWith('canny-') ? 'canny-' : `'${id}'`), `${id} has no effect; implement it or mark it narrative`).toBe(true);
  });
});

test('strangers never share a class or a name', () => {
  const rng = new SeededRng(11);
  for (let i = 0; i < 200; i++) {
    const four = randomParty(() => rng.next());
    expect([new Set(four.map((b) => b.cls)).size, new Set(four.map((b) => b.name)).size, four.flatMap(problems)]).toEqual([4, 4, []]);
  }
});

test('gaps are filled with skills that do something, and a skill the player chose stays', () => {
  for (const b of PREMADES) {
    const fresh = settle({ ...b, skills: [] });
    expect(fresh.skills.filter((s) => !SKILL_USES[s]), b.name).toEqual([]);
    const chosen = settle({ ...b, cls: 'fighter', subclass: '', background: 'gladiator', skills: ['thievery'] });
    expect(chosen.skills).toContain('thievery');
  }
});

test('a new wizard starts with a thesis that costs nothing', () => { expect(settle({ ...PREMADES[0]!, cls: 'wizard', second: '' }).second).toBe('experimental-spellshaping'); });
