import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { BOONS, FINDS } from '../../src/rules/boons';
import { condition, freshTurn } from '../../src/rules/creature';
import { HOPS, STONES } from '../../src/world/recess';
import { SCENES, buildGrid } from '../../src/world/scenes';
import { act, arena, drive, foe, hero } from './harness';
import { read } from './reader';

test('the hopscotch pin makes just the first Stand safe and free, and will not escape a grab', () => {
  const c = hero('pip'), rider = foe('wight');
  rider.feats.add('reactive-strike');
  const e = arena([[c, 4, 4], [rider, 5, 4]]);
  BOONS.skipper!.grant(c);
  const fall = () => drive(e.afflict(c, 'prone', 1, rider));
  const stand = () => actionsFor(e, c).find(a => a.id === 'stand');
  fall();
  expect(stand()).toMatchObject({ cost: 0, provokes: false, blocked: null });
  act(e, c, 'stand');
  expect(c.turn.actions).toBe(3);
  expect(rider.reaction).toBe(true);
  expect(condition(c, 'prone')).toBe(0);
  fall();
  expect(stand()).toMatchObject({ cost: 1, provokes: true });
  c.turn = freshTurn(0);
  expect(stand()?.blocked).toBeTruthy();
  c.turn = freshTurn(3);
  drive(e.afflict(c, 'grabbed', 1, rider));
  expect(stand()?.blocked).toBeTruthy();
  e.drop(c, 'grabbed');
  expect(stand()).toMatchObject({ cost: 0, provokes: false, blocked: null });
  expect(FINDS).not.toContain('skipper');
});

test('the chalk railway can be interrupted after each stop without awarding a second pin', async () => {
  for (const s of STONES) expect(buildGrid(SCENES.recess!).open(s.at)).toBe(true);
  const trip = await read(327, { fullCampaign: true, through: 'recess', quit: 0.24,
    visit: ids => ['feet', 'rhyme', 'play-train', ...HOPS.map(h => 'hop-' + h.answer)].find(id => ids.includes(id)),
    lean: cs => cs.find(c => c.id === 'show-pin')?.id });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['found-sole', 'playground-song', 'won-recess', 'nico-star', 'beyond-fence']));
  expect(trip.tale.flags.some(f => f.startsWith('want-'))).toBe(false);
  expect(Object.values(trip.tale.finds).flat().filter(id => id === 'skipper')).toHaveLength(1);
});

test('leaving the chalk game early clears the clue and lets you continue the story', async () => {
  const trip = await read(3, { fullCampaign: true, through: 'recess', quit: 0.15,
    visit: ids => ['play-train', 'skip-game'].find(id => ids.includes(id)) });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('beyond-fence');
  expect(trip.tale.flags.some(f => f.startsWith('want-'))).toBe(false);
  expect(Object.values(trip.tale.finds).flat()).not.toContain('skipper');
});
