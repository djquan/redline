import { expect, test } from 'vitest';
import { TRANSFERS, ticketText, unpunched } from '../../src/story/plover';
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

test('each of the 24 orders reaches level six without fighting or repeating a line', async () => {
  expect(routes).toHaveLength(24);
  for (const [i, order] of routes.entries()) {
    const trip = await read(17 + i, { fullCampaign: true, through, lean: choose([...order, ...peaceful]), visit });
    const { tale, problems, fights } = trip;
    expect(problems, order.join(' ')).toEqual([]);
    expect(tale.flags.filter(f => f.startsWith('punch-'))).toEqual(order.map(id => 'punch-' + id));
    expect(tale.flags).toEqual(expect.arrayContaining(['first-' + order[0], 'half-note', 'blue-air', 'orange-union', 'silver-left', 'plover-knock',
      order.indexOf('blue') < order.indexOf('green') ? 'green-library' : 'green-bench-gone']));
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
