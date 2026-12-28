import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

function route(choices: string[], calls: string[], quit = 0) {
  const visit = [...calls, 'talk-em'];
  return read(83, { fullCampaign: true, through: 'receiver', quit,
    visit: ids => visit.find(id => ids.includes(id)),
    lean: (cs, w) => w.has('saw-em') ? choices.find(id => cs.some(c => c.id === id)) : undefined });
}

test.each(['lost-wood', 'lost-town', 'lost-train'])('a second line through two stories · %s', async lost => {
  const trip = await route(['twin-line', 'listen-one', 'say-truth', 'twin-rule', lost], ['call-blue'], 0.15);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['quiet-line', 'heard-blue', 'say-truth', 'proved-two', 'em-out', lost]));
  expect(trip.fights.filter(f => f.chapter === 'receiver')).toHaveLength(0);
});

test.each([
  { picks: ['em-cut', 'cut-first'], calls: ['call-red'], fight: true },
  { picks: ['em-ring', 'ask-message', 'say-sorry', 'call-back', 'wait-own'], calls: [], fight: true },
  { picks: ['em-ring', 'listen-one', 'say-truth', 'cut-reel'], calls: ['call-blue'], fight: true },
  { picks: ['em-ring', 'listen-one', 'say-sorry', 'call-back', 'answer-own'], calls: [], fight: false },
])('pressing $picks survives interruption and Em walks free', async ({ picks, calls, fight }) => {
  const a = await route(picks, calls), b = await route(picks, calls, 0.15);
  expect(a.problems).toEqual([]);
  expect(b.problems).toEqual([]);
  expect(a.tale).toEqual(b.tale);
  expect(a.tale.flags).toEqual(expect.arrayContaining(['em-out', fight ? 'cut-tape' : 'em-dialled']));
  expect(a.tale.flags.includes('quiet-line')).toBe(!fight);
  expect(cityPapers(a.tale).some(item => item.text.includes('a way out of the glass'))).toBe(true);
  const boss = a.fights.find(f => f.chapter === 'receiver');
  if (!fight) expect(boss).toBeUndefined();
  else {
    expect(boss?.goal).toEqual({ kind: 'leader', id: 'foe-0' });
    expect(boss?.foes[0]?.id).toBe('receiver');
    expect(boss?.foes[0]?.feats?.includes('slow-reel')).toBe(calls.includes('call-red'));
  }
});
