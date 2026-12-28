import { kind, read } from './reader';
import { SIDING } from '../../src/story/siding';
import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { MATES, World, newTale } from '../../src/story/world';
import { availableRecipes, supperLabel, supperMenu } from '../../src/story/supper';
import { RECIPES } from '../../src/story/recipes';
import { storyItems } from '../../src/story/pack';

test('every camp pairing can suggest supper without hiding an old journal choice', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  for (const m of MATES) w.join(m);
  for (const meal of RECIPES) {
    const [a, b] = meal.cooks;
    const earlier = MATES.find(m => !meal.cooks.includes(m))!;
    const { special, menu } = supperMenu(w, new Set([earlier, b, 'taxi', a, 'supper']));
    expect(special).toBe(meal);
    expect([special?.id, ...menu.map(r => r.id)]).toEqual(expect.arrayContaining(['stew', 'bread', 'dumplings']));
    expect(menu).not.toContain(special);
    expect(storyItems({ ...w.tale, flags: ['cooked-' + meal.id] })[0]?.dish?.id).toBe(meal.id);
  }
});

test('one conversation suggests a road companion, or the friend who rescued you', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  for (const m of MATES) w.join(m);
  const withMaren = () => supperMenu(w, new Set(['maren', 'supper'])).special?.id;
  expect(withMaren()).toBe('trout');
  w.tale.aid = { healer: 'pip', patient: 'maren', method: 'mail-tube', raised: true };
  w.flag('two-knots');
  expect(withMaren()).toBe('pies');
  w.part('pip', 'gone');
  expect(withMaren()).toBe('trout');
  w.part('grukka', 'gone');
  w.part('fizzwick', 'gone');
  const { special, menu } = supperMenu(w, new Set(['maren']));
  expect(special).toBeUndefined();
  expect(menu).toEqual(availableRecipes(w));
});

for (const r of RECIPES) test(r.name + ' needs both cooks to start and survives losing either of them', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  const [a, b] = r.cooks, talked = new Set<string>([a]);
  w.join(a);
  expect(supperLabel(w, 0, talked)).toBeUndefined();
  w.join(b);
  expect(supperLabel(w, 0, new Set())).toBeUndefined();
  expect(supperLabel(w, 0, talked)).toBe('Cook together');
  expect(supperLabel(w, 2, talked)).toBeUndefined();
  w.flag('cooked-' + r.id);
  w.part(a, 'dead');
  expect(supperLabel(w, 1, new Set())).toBe(r.pan ? 'Tend the pan' : 'Tend the pot');
  const slip = () => storyItems(w.tale)[0]!.dish;
  expect(slip()?.method).toBe(r.method);
  expect(slip()?.improvement).toBeUndefined();
  expect(JSON.stringify(slip())).not.toContain(r.lesson);
  w.flag('supper-lesson');
  w.part(b, 'gone');
  expect(supperLabel(w, 2, new Set())).toBe('The last helping');
  expect(supperLabel(w, 2, new Set(['supper']))).toBeUndefined();
  expect(slip()?.improvement).toBe(r.lesson);
  w.flag('supper-packed');
  expect(supperLabel(w, 2, new Set())).toBeUndefined();
  expect(storyItems(w.tale)[1]!.name).toBe('A plate for Denise');
  w.flag('supper-marcus');
  expect(storyItems(w.tale)[1]!.name).toBe('A plate for Marcus');
  expect(slip()?.dedication).toBeUndefined();
  w.flag('supper-served');
  expect(slip()?.dedication).toContain('Marcus');
  expect(storyItems(w.tale).map(x => x.name)).toEqual([r.name]);
});

test('every pair has one dish, even when they are the last two people at camp', () => {
  expect(new Set(RECIPES.map(r => r.id)).size).toBe(RECIPES.length);
  for (const [i, first] of MATES.entries()) for (const second of MATES.slice(i + 1)) {
    const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
    w.join(first); w.join(second);
    const available = availableRecipes(w);
    expect(available, first + ' and ' + second).toHaveLength(1);
    expect(new Set(available[0]!.cooks)).toEqual(new Set([first, second]));
  }
});

test('the journal points back to the right cookware on the second evening only if a lesson is waiting', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  const lead = () => SIDING.second.lead!(w, 'siding', true);
  w.join('maren'); w.join('pip');
  w.flag('cooked-pies');
  expect(lead()).toContain('Tend the pan');
  w.flag('late-supper');
  expect(lead()).not.toContain('Tend the pan');
  w.unflag('late-supper');
  w.flag('supper-lesson');
  expect(lead()).not.toContain('Tend the pan');
  expect(SIDING.third.lead!(w, 'siding', true)).toContain('one helping');
});

test('Hob serves the dish shared at the fire, including on a journey interrupted along the way', async () => {
  for (const last of ['share', 'platform']) {
    const run = await read(7, {
      luck: 1, quit: 0.17,
      lean: (cs, w) => cs.find(c => c.id === 'stew')?.id ??
        (cs.some(c => c.id === 'platform') && cs.some(c => c.id === 'share') ? last : kind(cs, w)),
      visit: ids => ids.find(id => id === 'supper') ?? ids.find(id => id === 'maren'),
    });
    expect(run.problems).toEqual([]);
    expect(run.tale.flags).toContain('cooked-stew');
    expect(run.tale.flags).toContain(last === 'share' ? 'supper-shared' : 'supper-packed');
    const menu = run.lines.filter(line => line.includes('Supper for two'));
    expect(menu).toHaveLength(last === 'share' ? 1 : 0);
    if (last === 'share') expect(menu[0]).toContain('Grukka and Pip’s rabbit stew');
  }
});
