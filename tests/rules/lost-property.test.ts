import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

function market(bag: string, later: string, through: string, quit: number, luck = 1) {
  const plan = ['exchange', '314', 'live', 'laundry', 'refund', 'vote', 'divide', bag, later, 'call-niles'];
  return read(52, { fullCampaign: true, through, quit, luck,
    lean: (cs, w) => w.has('market-hearing') ? plan.find(id => cs.some(c => c.id === id)) : undefined,
    visit: ids => [...(bag === 'chalk' ? ['heights'] : []), 'cord', 'luz-news', 'blue-wire', 'party-bag', 'party-cake'].find(id => ids.includes(id)) });
}

test('Car Three passes the initials along and Sylvie answers from in front of the train', async () => {
  const trip = await market('roll', 'deliver-bag', 'rescue', 0.17);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['city-divide', 'bag-home']));
  expect(trip.lines.join(' ')).toContain('S. B.');
  expect(cityPapers(trip.tale).find(p => p.name === 'Sylvie’s school bag')?.text).toContain('First Station');
});

test.each(['break', 'wait', 'live'])('May only asks Luz to list her husband after telling you about the jars · %s', async answer => {
  const plan = ['exchange', '314', answer, 'laundry', 'refund', 'vote', 'divide', 'list'];
  const trip = await read(52, { fullCampaign: true, through: 'rescue', quit: 0.17,
    lean: (cs, w) => w.has('market-hearing') ? plan.find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('bag-waiting');
  const lines = trip.lines.join(' ');
  expect(lines.includes('Put my husband on your list')).toBe(answer !== 'live');
  expect(lines.includes('Put my red case on your list')).toBe(answer === 'live');
});

test('the kitchen rubbing identifies the school bag even across interrupted journeys', async () => {
  const trip = await market('chalk', 'deliver-bag', 'rescue', 0.17);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['measured', 'city-divide', 'bag-home']));
  expect(trip.lines.join(' ')).toContain('same backward five');
  expect(trip.lines.join(' ')).toContain('Look at mine');
});

test('failed identification leaves a clue and the school bag for Luz', async () => {
  const trip = await market('search', 'deliver-bag', 'rescue', 0.1, 0);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('bag-waiting');
  expect(trip.lines.join(' ')).toContain('three people');
  expect(cityPapers(trip.tale).find(p => p.name === 'The blue school bag')?.text).toContain('Luz');
});

test.each(['deliver-bag', 'tell-bag'])('the purple letters follow the bag from Car Three to Saturday · %s', async answer => {
  const trip = await market('list', answer, 'birthday', 0.15);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining([answer, 'party-sylvie']));
  expect(trip.tale.flags).not.toContain('bag-waiting');
  expect(trip.tale.flags.includes('bag-home')).toBe(answer === 'deliver-bag');
  const papers = cityPapers(trip.tale).filter(p => p.name.includes('school bag'));
  expect(papers).toHaveLength(1);
  expect(papers[0]?.text).toContain(answer === 'deliver-bag' ? 'signature' : 'tin');
  expect((await market('list', answer, 'birthday', 0)).tale).toEqual(trip.tale);
});

test.each(['roll', 'deliver-bag', 'tell-bag'])('the Bell family only open the tin when it comes home · %s', async answer => {
  const trip = await market(answer === 'roll' ? 'roll' : 'list', answer, 'birthday', 0.13);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('party-sylvie');
  const script = trip.lines.join(' ');
  if (answer === 'tell-bag') {
    expect(script).toContain('little tin from the bottom');
    expect(script).not.toContain('one tooth. Bottom left. Two silver');
  } else {
    expect(script).toContain('one tooth. Bottom left. Two silver');
    expect(script).toContain('still in business');
    expect(script).toContain('birthday');
    expect(cityPapers(trip.tale).find(p => p.name === 'Sylvie’s school bag')?.text).toContain('tooth');
  }
});
