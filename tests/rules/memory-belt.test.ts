import { expect, test } from 'vitest';
import { validEntry } from '../../src/game/saved';
import { LESSONS } from '../../src/game/lessons';
import { storyVictory } from '../../src/game/story-fight';
import { storyItems } from '../../src/story/pack';
import { playTrial, trialPlan } from './balance';
import { read } from './reader';
import { freshTurn } from '../../src/rules/creature';
import { SeededRng } from '../../src/rules/core';
import { Encounter } from '../../src/rules/encounter';
import { actionsFor } from '../../src/rules/actions';
import { Grid } from '../../src/rules/grid';
import { act, drive, foe, hero } from './harness';

function works() {
  const a = hero('maren'), b = hero('brannoch'), rat = foe('giant-rat');
  a.pos = { x: 2, y: 3 }; b.pos = { x: 12, y: 7 }; rat.pos = { x: 18, y: 10 };
  a.turn = freshTurn(3); b.turn = freshTurn(3);
  const sites = [a.pos, b.pos] as const;
  const belt = {
    whistle: [{ x: 6, y: 3 }, { x: 8, y: 3 }],
    waltz: [{ x: 7, y: 7 }, { x: 5, y: 7 }],
  } as const;
  const e = new Encounter(new Grid(20, 12), [a, b, rat], new SeededRng(11), { dim: false, lamps: [] },
    { goal: { kind: 'signal', sites, belt } });
  return { e, a, b, rat };
}

test('two green lights still need two turns of the belt and a hero on their feet', () => {
  const { e } = works();
  const { result } = drive(e.run(), ask => ask.kind === 'turn' && e.nearbySignal(e.get(ask.id).pos)
    ? { action: 'light-signal' } : { action: 'end' });
  expect(result).toBe('party');
  expect(e.round).toBe(2);
  expect(e.belt?.rescued).toEqual([]);
});

test('one switch starts the belt, a late second switch ends it without another wait', () => {
  const { e, a, b } = works();
  const hint = () => actionsFor(e, b).find(action => action.id === 'light-signal')?.desc;
  const lesson = () => LESSONS.belt!.text(true, actionsFor(e, b), e, []);
  expect(lesson()).toContain('one at the end of each round');
  expect(hint()).toContain('Start the belt');
  drive(e.belt!.advance(e));
  expect(e.belt!.turns).toBe(0);
  act(e, a, 'light-signal');
  expect(hint()).toContain('hold out');
  expect(lesson()).toContain('Light the last signal');
  drive(e.belt!.advance(e));
  expect(e.belt!.turns).toBe(1);
  expect(e.belt!.records.map(s => s.at.x)).toEqual([8, 5]);
  drive(e.belt!.advance(e));
  expect(e.belt!.records).toEqual([]);
  expect(e.winner).toBeUndefined();
  expect(hint()).toContain('win now');
  act(e, b, 'light-signal');
  expect(e.winner).toBe('party');
});

test('a hero can save both records on different passes and a stoker cannot pick one up', () => {
  const { e, a, b, rat } = works();
  rat.pos = { x: 6, y: 3 };
  act(e, a, 'light-signal');
  a.pos = { x: 8, y: 7 };
  drive(e.belt!.advance(e));
  expect(e.belt!.rescued).toEqual(['waltz']);
  b.pos = { x: 8, y: 4 };
  drive(e.belt!.advance(e));
  expect(e.belt!.rescued).toEqual(['waltz', 'whistle']);
});

test('the blue records travel from the furnace to the depot and back to Vera, even with interrupted play', async () => {
  const priority = ['orange', 'furnace', 'call-clancy', 'pipe-orange', 'dance-out', 'pipe-silver'];
  const { tale, problems, fights } = await read(80, {
    fullCampaign: true, through: 'spillway-2', quit: 0.1,
    visit: ids => ['inspect-orange', 'inspect-silver'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('ada-ticket') ? priority.find(id => cs.some(c => c.id === id)) : undefined,
    play: (f, w) => {
      if (f.scene !== 'kiln' || f.goal?.kind !== 'signal') return;
      const result = playTrial(trialPlan(f, w.party(), 1, 'easy'));
      expect(result.win).toBe(true);
      return storyVictory(w, result.timeline, f.chapter, 0);
    },
  });
  expect(problems).toEqual([]);
  expect(fights.some(f => f.chapter === 'depot' || f.foes[0]?.id === 'night-shift')).toBe(false);
  expect(tale.flags).toEqual(expect.arrayContaining(['blue-whistle', 'blue-waltz', 'clancy-home', 'hound-friend', 'waltz-home', 'turbine']));
  const records = storyItems(tale).filter(item => item.icon === 'blue-record');
  expect(records).toHaveLength(1);
  expect(records[0]?.text).toContain('paw prints');
});

test('record entries can be empty or absent but cannot duplicate, invent, or award records for a surrender', () => {
  const entry = { k: 'fight' as const, falls: 1, living: 0, fallen: [] };
  expect(validEntry(entry)).toBe(true);
  expect(validEntry({ ...entry, records: [] })).toBe(true);
  expect(validEntry({ ...entry, records: ['whistle', 'waltz'] })).toBe(true);
  expect(validEntry({ ...entry, records: ['whistle', 'whistle'] })).toBe(false);
  expect(validEntry({ ...entry, records: ['missing' as 'waltz'] })).toBe(false);
  expect(validEntry({ ...entry, records: ['waltz'], yielded: true })).toBe(false);
});
