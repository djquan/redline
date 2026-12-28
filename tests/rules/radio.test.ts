import { expect, test } from 'vitest';
import { fresh, importSave } from '../../src/game/saved';
import { BOONS, FINDS } from '../../src/rules/boons';
import { toCreature } from '../../src/rules/character';
import { willing } from '../../src/story/doors';
import { isEnding, LETTERS, markEnding } from '../../src/story/letters';
import { World } from '../../src/story/world';
import { CALLS } from '../../src/story/radio';
import { read } from './reader';

const ends = Object.keys(LETTERS).filter(isEnding);
for (const [i, id] of ends.entries()) {
  for (const mode of ['private', 'match', 'defend'] as const) {
    test(`${id} can be answered by ${mode}, even across interruptions`, async () => {
      const { tale, problems, fights, lines } = await read(127 + i, {
        letter: { id, to: 'North Star' }, quit: 0.12,
        visit: ids => ['receiver', 'dispatch', 'mic'].find(x => ids.includes(x)),
        lean: cs => cs.find(c => c.id === mode || (mode === 'match' && c.id === 'answer'))?.id,
      });
      expect(problems).toEqual([]);
      expect(lines.some(l => l.includes('North Star'))).toBe(true);
      expect(tale.deeds.some(d => d.includes('Studio B'))).toBe(true);
      expect(lines.some(line => line.includes(CALLS[id].private))).toBe(mode === 'private');
      expect(tale.flags.filter(f => f === 'radio-air' || f === 'radio-line')).toEqual([mode === 'private' ? 'radio-line' : 'radio-air']);
      expect(willing(new World(tale)).some(x => x.name === 'Lou Finch')).toBe(mode !== 'private');
      expect(tale.finds[tale.you.id]?.includes('earpiece') ?? false).toBe(mode === 'private');
      const studio = fights.filter(f => f.scene === 'studio');
      expect(studio.length).toBe(Number(mode === 'defend'));
      if (studio[0]) expect(studio[0].goal).toEqual({ kind: 'hold', rounds: 3 });
    });
  }
}

test('the private earpiece improves initiative and Will without altering the Last Train pool', async () => {
  const { tale } = await read(191);
  expect(tale.flags.some(f => f.startsWith('radio-'))).toBe(false);
  expect(FINDS).not.toContain('earpiece');
  const hero = toCreature(tale.you), { initiative, saves: { will } } = hero;
  BOONS.earpiece!.grant(hero);
  expect(hero.initiative).toBe(initiative + 2);
  expect(hero.saves.will).toBe(will + 1);
});

test('one postbox keeps both replies to all nine letters across new heroes and save transfers', async () => {
  let book = fresh();
  for (const id of ends) {
    book.endings.push(id);
    book.post[id] = 'Morgan';
  }
  const signatures: typeof book.replies = {};
  for (const [i, id] of ends.entries()) {
    for (const channel of ['line', 'air'] as const) {
      const seed = 320 + 2 * i + Number(channel === 'air');
      const mode = channel === 'line' ? 'private' : 'match';
      const { tale, problems } = await read(seed, {
        letter: { id, to: book.post[id]! }, quit: 0.14, lootSeed: seed,
        visit: ids => ['receiver', 'dispatch', 'mic'].find(x => ids.includes(x)),
        lean: cs => [mode, 'answer'].find(want => cs.some(c => c.id === want)),
      });
      expect(problems).toEqual([]);
      expect(markEnding(book, tale)?.reply).toEqual({ id, channel });
      (signatures[id] ??= {})[channel] = tale.you.name;
      book = importSave(JSON.stringify(book));
      expect(book.replies).toEqual(signatures);
      expect(book.post[id]).toBe('Morgan');
      expect(markEnding(book, tale)?.reply).toBeUndefined();
    }
  }
});
