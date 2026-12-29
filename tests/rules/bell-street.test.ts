import { expect, test } from 'vitest';
import { BACKGROUNDS } from '../../src/rules/data/options';
import { invitation } from '../../src/story/guest-list';
import { storyItems } from '../../src/story/pack';
import { BOONS, FINDS } from '../../src/rules/boons';
import { actionsFor } from '../../src/rules/actions';
import { act, arena, foe, hero } from './harness';
import { read } from './reader';

for (const origin of ['lodger', 'partner', 'thief']) {
  for (const door of ['front', 'back-stair']) {
    test(`Bell Street remembers the ${origin} and the ${door} key through interruptions`, async () => {
      const { tale, problems, lines } = await read(187, {
        quit: 0.23,
        visit: ids => ids.includes('trunk') ? 'trunk' : undefined,
        lean: cs => cs.find(c => [origin, 'table', door].includes(c.id))?.id,
      });
      expect(problems).toEqual([]);
      expect(tale.flags.filter(f => f.startsWith('bell-'))).toEqual([`bell-${origin}`, 'bell-table', `bell-${door}`]);
      expect(tale.deeds.filter(s => s.includes('Bell Street'))).toHaveLength(3);
      const keys = tale.finds[tale.you.id]?.filter(x => x.endsWith('-key'));
      expect(keys).toEqual([door + '-key']);
      expect(FINDS).not.toContain(door + '-key');
      expect(lines.some(s => s.includes('two trestles'))).toBe(true);
      expect(lines.some(s => s.includes('The sign on Bell Street'))).toBe(true);
    });
  }
}

test('a trunk left shut adds no obligations and no free key', async () => {
  const { tale } = await read(34, { visit: ids => ids.includes('rest') ? 'rest' : undefined });
  expect(tale.flags.some(f => f.startsWith('bell-'))).toBe(false);
  expect(tale.finds[tale.you.id]?.some(f => f.endsWith('-key'))).toBeFalsy();
});

test('Open House protects a single friend in range or yourself for one round', () => {
  const me = hero('pip'), friend = hero('maren'), enemy = foe('wight'), far = hero('brannoch');
  const e = arena([[me, 2, 2], [friend, 8, 2], [enemy, 2, 3], [far, 9, 2]]);
  BOONS['front-key']!.grant(me);
  const use = (id: string) => act(e, me, 'open-house', { creatures: [id] });
  use(enemy.id);
  use(far.id);
  expect(me.turn.actions).toBe(3);
  const base = e.ac(friend).total;
  use(friend.id);
  expect(e.ac(friend).total).toBe(base + 2);
  for (const save of ['ref', 'fort', 'will'] as const) expect(e.mods(friend, save).total).toBe(2);
  expect(friend.effects.find(f => f.id === 'open-house')?.expires).toEqual({ when: 'start', who: me.id, turns: 1 });
  use(me.id);
  expect(me.turn.actions).toBe(2);
  expect(me.effects.some(f => f.id === 'open-house')).toBe(false);
  const solo = hero('pip'), alone = arena([[solo, 2, 2]]);
  BOONS['front-key']!.grant(solo);
  act(alone, solo, 'open-house', { creatures: [solo.id] });
  expect(alone.ac(solo).total).toBe(solo.ac + 2);
});

test('Out the Back slips past a guard once, pays for terrain and respects immobilization', () => {
  const me = hero('pip'), guard = hero('maren');
  guard.side = 'foe';
  guard.feats.add('reactive-strike');
  guard.reaction = true;
  const e = arena([[me, 2, 2], [guard, 2, 3]]);
  BOONS['back-stair-key']!.grant(me);
  const move = () => actionsFor(e, me).find(a => a.id === 'out-the-back')!;
  e.apply(me, { id: 'grabbed', name: 'Held', source: guard.id, condition: { id: 'grabbed', value: 1 } });
  expect(move().blocked).toBeTruthy();
  e.drop(me, 'grabbed');
  expect(move().blocked).toBeNull();
  const go = (x: number) => act(e, me, 'out-the-back', { point: { x, y: 2 } });
  go(6);
  expect(me.pos.x).toBe(2);
  const end = e.grid.at({ x: 5, y: 2 })!;
  end.difficult = 'rubble';
  go(5);
  expect(me.pos.x).toBe(2);
  delete end.difficult;
  expect(go(5).asks).toEqual([]);
  expect(me.pos.x).toBe(5);
  expect(guard.reaction).toBe(true);
  expect(me.turn.actions).toBe(2);
  go(8);
  expect(me.pos.x).toBe(5);
});

for (const [bun, plan, reply] of [
  ['jam', ['bake-glass'], 'cherry stones'],
  ['butter', [], 'right to the edges'],
  ['salt', ['bake-bench'], 'coarse salt'],
  ['both', ['bake-bench', 'bake-glass'], 'one sweet and one salt'],
] as const) test('a thirteenth roll crosses the window with ' + bun, async () => {
  const trip = await read(187, {
    fullCampaign: true, through: 'saturday', quit: 0.15,
    visit: ids => ['trunk', 'bell-street', ...plan, 'bake-order', 'school-lift', 'bread-bag', 'guest-list'].find(id => ids.includes(id)),
    lean: cs => ['lodger', 'table', 'front', 'trade', 'bun-' + bun].find(id => cs.some(c => c.id === id)),
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['bell-lodger', 'bell-table', 'bell-front', 'bakery-shift', 'bun-' + bun, 'bess-invited']));
  expect(trip.lines.join(' ')).toContain(reply);
  expect(invitation(trip.tale)).toContain('Bess brings thirteen rolls');
  expect(storyItems(trip.tale).find(item => item.name === 'The thirteenth roll')?.text).toContain('Em ate');
});

test('every background has its own paid shift even if you left your trunk shut in Act I', async () => {
  const shifts = new Map<string, string>();
  for (let seed = 1; seed <= 120 && shifts.size < Object.keys(BACKGROUNDS).length; seed++) {
    let wage = 0, task = '';
    const trip = await read(seed, {
      fullCampaign: true, through: 'layover',
      visit: ids => ['rest', 'bell-street', 'bake-order', 'school-lift'].find(id => ids.includes(id)),
      lean: (choices, w) => {
        const work = choices.find(c => c.id === 'trade' && c.why?.startsWith(BACKGROUNDS[w.you.background]!.name));
        if (work) {
          wage = w.tale.silver;
          task = work.text;
          return work.id;
        }
        if (choices.some(c => c.id === 'bun-butter')) {
          expect(w.tale.silver).toBe(wage + 6);
          return 'bun-butter';
        }
      },
    });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toContain('bakery-shift');
    expect(trip.tale.flags).not.toContain('bell-front');
    expect(task).toBeTruthy();
    shifts.set(trip.tale.you.background, task);
  }
  expect(new Set(shifts.values()).size).toBe(Object.keys(BACKGROUNDS).length);
});
