import { expect, test } from 'vitest';
import { TRANSFERS, ticketText, unpunched } from '../../src/story/plover';
import { cityPapers } from '../../src/story/network-notes';
import { read, type Lean } from './reader';

function orders(lines: string[]): string[][] {
  return lines.length === 0 ? [[]] : lines.flatMap(id => orders(lines.filter(x => x !== id)).map(rest => [id, ...rest]));
}

const routes = orders(TRANSFERS.map(r => r.id));
const through = 'plover-map';
const visit = (ids: string[]) => ['vent', 'bench', 'ledger'].find(id => ids.includes(id));
const choose = (plan: string[]): Lean => (choices, w) => {
  if (w.has('ada-ticket')) return plan.find(id => choices.some(c => c.id === id));
};
const peaceful = ['flap', 'water', 'lumber', 'strike', 'menu', 'walk', 'write', 'low'];

for (const back of ['hem-safe', 'hem-water', 'flap']) {
  test('the tap at Number Six answers ' + back + ' even after a break', async () => {
    const choices = ['mum', 'blue', back === 'flap' ? 'flap' : 'note', back, 'where', 'wash-jaw', 'crane', ...peaceful];
    const lean: Lean = cs => choices.find(id => cs.some(c => c.id === id));
    const plan = { fullCampaign: true, through: 'heavy-cup', visit, lean };
    const trip = await read(62, plan);
    expect(trip.problems).toEqual([]);
    const flags = trip.tale.flags;
    expect(flags).toEqual(expect.arrayContaining(['ada-mother', 'blue-air', 'ada-home']));
    const paper = cityPapers(trip.tale).find(p => p.name === 'The Queen’s hem');
    expect(flags.includes('hem-water')).toBe(back === 'hem-water');
    expect(flags.includes('hem-safe')).toBe(back === 'hem-safe');
    expect(flags.includes('washed-jaw')).toBe(back === 'hem-water');
    expect(flags.includes('lost-truck')).toBe(back !== 'hem-water');
    if (back === 'flap') expect(paper).toBeUndefined();
    else {
      expect(paper?.text).toContain(back === 'hem-safe' ? 'apron' : 'truck');
      expect(trip.lines.join(' ')).toContain(back === 'hem-safe' ? 'my best apron' : 'mud on the ceiling');
    }
    const resumed = await read(62, { ...plan, quit: 0.22 });
    expect(resumed.problems).toEqual([]);
    expect(resumed.tale).toEqual(trip.tale);
  });
}

test('the orchard radio lets first-time passengers recognize Alba before she introduces herself', async () => {
  for (const stop of ['car', 'bench']) {
    const trip = await read(28, { fullCampaign: true, through: 'plover-street', lean: choose(['green', ...peaceful]),
      visit: ids => ids.includes(stop) ? stop : visit(ids) });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).not.toContain('radio-air');
    const directions = trip.lines.findIndex(l => l.includes('Send the trucks down to Plover'));
    const recognition = trip.lines.findIndex(l => l.includes('voice from the car radio'));
    if (stop === 'car') {
      expect(directions).toBeGreaterThan(-1);
      expect(recognition).toBeGreaterThan(directions);
      expect(trip.lines[recognition]).not.toContain('Lou');
    } else expect([directions, recognition]).toEqual([-1, -1]);
  }
});

test('a story for Peaches frees the boards without losing the bench, including after interruptions', async () => {
  const plan = { fullCampaign: true, through: 'line-1', visit, lean: choose(['green', 'drawer-card', 'read-peaches', 'stand']) };
  const trip = await read(15, plan);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['porchlight', 'green-library', 'punch-green']));
  expect(trip.tale.flags).not.toContain('green-bench-gone');
  expect(trip.fights.some(f => f.scene === 'orchard')).toBe(false);
  expect(cityPapers(trip.tale).find(p => p.name === 'Porchlight tomatoes')?.text).toContain('April Flowers');
  const resumed = await read(15, { ...plan, quit: 0.23 });
  expect(resumed.tale).toEqual(trip.tale);
  expect(resumed.problems).toEqual([]);
  const other = await read(15, { ...plan, lean: choose(['green', 'drawer-card', 'stand']) });
  expect(other.tale.flags).not.toContain('porchlight');
  expect(other.fights.some(f => f.scene === 'orchard')).toBe(true);
});

test('the twelfth dinner can be solved in any order and Joe recognizes you at the market', async () => {
  const clues = ['clerk-book', 'empty-cover', 'waiter'];
  for (const order of orders(clues)) {
    const stops = [...order, 'serve-last'];
    const trip = await read(57, { fullCampaign: true, through: 'union-market', quit: 0.13,
      lean: choose(['silver', 'menu', 'last-order', 'serve-joe', ...peaceful]),
      visit: ids => ids.includes(stops[0]!) ? stops.shift() : visit(ids) });
    expect(trip.problems).toEqual([]);
    expect(stops).toEqual([]);
    expect(trip.fights.some(f => f.scene === 'annuity')).toBe(false);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['joe-dinner', 'silver-twelve', 'soup-witness']));
    expect(trip.lines.join(' ')).toContain('somebody kept my place');
    expect(cityPapers(trip.tale).find(p => p.name === 'Dinner for twelve')?.text).toContain('witness');
  }
});

test('giving Joe his dinner opens a way to buy back his kitchen in Act IV', async () => {
  const trip = await read(83, { fullCampaign: true, through: 'spillway-1', quit: 0.14,
    lean: choose(['silver', 'last-order', 'serve-joe', 'guest-roll', 'pipe-silver', 'deed-hour', ...peaceful]),
    visit: ids => ['serve-last', 'inspect-silver'].find(id => ids.includes(id)) ?? visit(ids) });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['joe-dinner', 'soup-witness', 'guest-roll', 'deed-hour', 'joe-home']));
  expect(trip.lines.join(' ')).toContain('receipt for a potato');
  expect(cityPapers(trip.tale).find(p => p.name === 'Dinner for twelve')?.text).toContain('his kitchen back');
});

test('a wrong supper restarts only the course and the guests can still leave together', async () => {
  const order = ['serve-last', 'empty-cover', 'serve-last'];
  const guests = ['serve-clock', 'serve-joe'];
  const trip = await read(18, { fullCampaign: true, through: 'line-1', quit: 0.22,
    lean: cs => cs.some(c => c.id === 'serve-joe') ? guests.shift() : ['silver', 'family', 'last-order'].find(id => cs.some(c => c.id === id)),
    visit: ids => ids.includes(order[0]!) ? order.shift() : undefined });
  expect(trip.problems).toEqual([]);
  expect(order).toEqual([]);
  expect(guests).toEqual([]);
  expect(trip.lines.join(' ')).toContain('Eleven served');
  expect(trip.tale.flags).toContain('joe-dinner');
});

test('each of the 24 orders reaches level six without fighting or repeating a line', async () => {
  expect(routes).toHaveLength(24);
  for (const [i, order] of routes.entries()) {
    const trip = await read(17 + i, { fullCampaign: true, through, lean: choose([...order, ...peaceful]), visit });
    const { tale, problems, fights } = trip;
    expect(problems, order.join(' ')).toEqual([]);
    expect(tale.flags.filter(f => f.startsWith('punch-'))).toEqual(order.map(id => 'punch-' + id));
    expect(tale.flags).toEqual(expect.arrayContaining(['first-' + order[0], 'half-note', 'blue-air', 'orange-union', 'silver-left', 'plover-knock',
      order.indexOf('blue') < order.indexOf('green') ? 'green-library' : 'green-bench-gone']));
    const last = TRANSFERS.find(route => route.id === order[3])!;
    expect(trip.lines).toContain(`You collect six silver. One ticket left to punch. The ${last.line} Line to ${last.stop}.`);
    expect(unpunched(tale)).toEqual([]);
    expect(ticketText(tale)).toContain('All four punched');
    expect(tale.level).toBe(6);
    expect(tale.learned[tale.you.id]).toHaveLength(5);
    expect(fights.filter(f => f.chapter.startsWith('line-'))).toHaveLength(0);
  }
}, 60_000);

test('all four battles work before and after a level-up, with seeded rewards and interruptions', async () => {
  for (const order of [routes[0]!, routes.at(-1)!]) {
    const plan = { fullCampaign: true, through, lean: choose([...order, 'divers', 'stand', 'furnace', 'menu', 'chimes', 'lift', 'map']), visit, lootSeed: 14 };
    const trip = await read(80, plan);
    const resumed = await read(80, { ...plan, quit: 0.13 });
    expect(trip.problems).toEqual([]);
    expect(resumed.problems).toEqual([]);
    expect(resumed.tale).toEqual(trip.tale);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['blue-air', 'green-hounds', 'orange-reversed', 'silver-broken']));
    expect(trip.fights.filter(f => f.chapter.startsWith('line-')).map(f => f.level)).toEqual([4, 4, 5, 5]);
    expect(trip.tale.level).toBe(6);
  }
}, 60_000);

for (const [note, breakfast, reply] of [
  ['washer', 'shut the water off', 'a new washer'],
  ['riddle', 'under a door', 'has four wings'],
  ['blank', 'when you’re free', 'Tuesdays'],
]) test('the paper bird brings Sylvie the ' + note + ' letter and carries her answer home', async () => {
  const trip = await read(33, { fullCampaign: true, through: 'birthday', quit: 0.11,
    lean: choose(['silver', 'last-order', 'bird-' + note, 'serve-joe', 'sit-ten', ...peaceful]),
    visit: ids => ['bell-case', 'serve-last', 'party-bag', 'party-cake'].find(id => ids.includes(id)) ?? visit(ids) });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['bird-' + note, 'bird-open', 'bird-return', 'joe-dinner']));
  expect(trip.lines.join(' ')).toContain(breakfast);
  expect(trip.lines.join(' ')).toContain(reply);
  expect(cityPapers(trip.tale).find(p => p.name === 'The hundred and fifteenth bird')?.text).toContain(reply);
});
