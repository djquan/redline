import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read, type Lean } from './reader';

const pick = (...ids: string[]): Lean => (choices, w) => {
  if (w.has('ada-ticket')) return ids.find(id => choices.some(c => c.id === id));
};

for (const [id, token] of [['morning-cup', 'cup'], ['morning-map', 'map'], ['morning-seat', 'bench']] as const) {
  test('the memory stays gone but the kindness survives · ' + token, async () => {
    const plan = { fullCampaign: true, through: 'birthday', lean: pick('orange', 'hear-breakfast', 'check-hours', 'memory', id, 'space'),
      visit: (ids: string[]) => ['ledger', 'party-sleeve', 'party-cake'].find(id => ids.includes(id)) };
    const trip = await read(68, plan);
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['orange-song', 'orange-ledger', 'orange-forgot', id, 'side-b']));
    expect(trip.lines.join(' ')).toContain('You can’t remember your first breakfast');
    expect(cityPapers(trip.tale).find(i => i.name === 'Side B')?.text).toContain(token);
    const resumed = await read(68, { ...plan, quit: 0.15 });
    expect(resumed.problems).toEqual([]);
    expect(resumed.tale).toEqual(trip.tale);
  }, 30_000);
}

test('hear the song, check the hours, and change your mind before handing over the record', async () => {
  const trip = await read(91, { fullCampaign: true, through: 'line-1', quit: 0.1,
    visit: ids => ids.includes('dial') ? 'dial' : undefined, lean: pick('orange', 'check-hours', 'memory', 'keep-morning', 'strike') });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['orange-song', 'orange-ledger', 'orange-union']));
  expect(trip.tale.flags).not.toContain('orange-forgot');
  expect(cityPapers(trip.tale).some(i => i.name === 'Empty record sleeve')).toBe(false);
});

test('Vera can trace the heat but the player still has the only sleeve', async () => {
  const trip = await read(80, { fullCampaign: true, through: 'spillway-1', quit: 0.1,
    lean: pick('orange', 'memory', 'morning-cup', 'pipe-orange', 'punch-out', 'ward-heat'),
    visit: ids => ids.includes('inspect-orange') ? 'inspect-orange' : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['orange-forgot', 'ward-heat']));
  expect(trip.lines.join(' ')).toContain('six minutes of hot water');
  expect(cityPapers(trip.tale).find(i => i.name === 'Empty record sleeve')?.text).toContain('blank');
});

test.each([
  ['morning-cup', 'ring of coffee'], ['morning-map', 'fold in the paper'], ['morning-seat', 'spot of newsprint'],
])('the Receiver hears the hole in the story before Em draws on side B · %s', async (morning, clue) => {
  const trip = await read(68, {
    fullCampaign: true, through: 'birthday', quit: 0.13,
    lean: pick('orange', 'memory', morning, 'twin-line', 'listen-one', 'say-truth', 'twin-rule', 'lost-town'),
    visit: ids => ['call-blue', 'talk-em', 'party-sleeve', 'party-cake'].find(id => ids.includes(id)),
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining([morning, 'lost-town', 'proved-two', 'side-b']));
  const lines = trip.lines.join(' ');
  expect(lines).toContain(clue);
  expect(lines).not.toContain('You describe the red brick');
  expect(lines).toContain('You don’t get your first morning back');
});
