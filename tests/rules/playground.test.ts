import { expect, test } from 'vitest';
import { MASTERWORKS } from '../../src/rules/masterworks';
import { storyItems } from '../../src/story/pack';
import { partyGame } from '../../src/story/playground';
import { read } from './reader';

async function play(seed: number, game: string, quit = 0) {
  return read(seed, { fullCampaign: true, lootSeed: 1234 + seed, quit,
    visit: ids => ['party-show', 'party-cake', 'guest-list'].find(id => ids.includes(id)),
    lean: cs => ['show-' + game, 'show-more', 'bring-game', 'stay-minute'].find(id => cs.some(c => c.id === id)),
  });
}

test('play with every treasure, pack up the rules and bring the game to Em’s party', async () => {
  const games = new Set<string>();
  for (const [id, work] of Object.entries(MASTERWORKS)) {
    let found = false;
    for (let seed = 1; seed <= 20; seed++) {
      const a = await play(seed, id);
      if (!a.tale.pack?.some(p => p.id === id)) continue;
      expect(a.problems).toEqual([]);
      expect(a.tale.flags, work.name).toContain('ball-game-' + id);
      expect(a.tale.flags).toContain('bring-game');
      const papers = storyItems(a.tale);
      const card = papers.find(p => p.name.startsWith('Game rules · '))!;
      expect(card.text).toContain(work.name);
      const game = card.name.slice('Game rules · '.length);
      expect(papers.find(p => p.name === 'Em’s guest list')?.text).toContain(game);
      if (!a.tale.flags.some(f => f.startsWith('early-'))) {
        expect(a.lines.at(-1)).toContain(partyGame(a.tale)!.rematch);
      }
      games.add(game);
      const b = await play(seed, id, 0.21);
      expect(b.problems).toEqual([]);
      expect(b.tale).toEqual(a.tale);
      found = true;
      break;
    }
    expect(found, work.name).toBe(true);
  }
  expect(games.size).toBe(Object.keys(MASTERWORKS).length);
});
