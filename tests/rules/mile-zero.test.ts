import { expect, test } from 'vitest';
import { fit } from '../../src/rules/monster';
import { read } from './reader';

for (const [signal, echo] of [['answer-rope', 'cord goes taut'], ['wire', 'turn away from the phone'], ['hand', 'hand in every window'], ['watch-ahead', 'both feet on the ground']] as const) {
  test('Mila answers the signal agreed in the yard · ' + signal, async () => {
    const trip = await read(281, { fullCampaign: true, through: 'mile-zero', quit: 0.17, bring: 'ilyrene',
      visit: ids => ['ilyrene', 'mirror', 'plates', 'machine', 'under', 'under-copy', 'river-phone'].find(id => ids.includes(id)),
      lean: (cs, w) => {
        if (cs.some(c => c.id === 'carry-ilyrene')) return 'carry-ilyrene';
        if (w.has('found-clause')) return ['her-choice', 'operators', 'brake-hold', signal, 'acknowledge', 'decoy-plate', 'salt-class'].find(id => cs.some(c => c.id === id));
        return undefined;
      } });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toContain('tail-' + signal);
    expect(trip.lines.some(l => l.includes(echo))).toBe(true);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['answered-first', 'heard-mila', 'clear-glass', 'salt-class', 'mile-clear']));
    expect(trip.fights.some(f => f.chapter === 'mile-zero')).toBe(false);
  });
}

test.each([['stand-guard', 1], ['trick-hook', 0], ['trick-hook', 1], ['punch-order', 0]] as const)('the signal clears after %s, luck %i', async (choice, luck) => {
  const trip = await read(123, { fullCampaign: true, through: 'mile-zero', quit: 0.14, luck,
    lean: (cs, w) => w.has('ada-ticket') ? ['dog-test', 'blank', 'reset', choice, 'salt-cabin'].find(id => cs.some(c => c.id === id)) : undefined });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['heard-mila', 'order-lifted', 'salt-cabin', 'mile-clear']));
  expect(trip.tale.flags).not.toContain('salt-class');
  expect(trip.tale.flags).not.toContain('answered-first');
  const fight = trip.fights.find(f => f.chapter === 'mile-zero');
  const fought = choice === 'stand-guard' || (choice === 'trick-hook' && !luck);
  expect(!!fight).toBe(fought);
  expect(trip.tale.flags.includes('held-zero')).toBe(fought);
  expect(trip.tale.flags.includes('dog-post')).toBe(choice === 'punch-order');
  if (fight) {
    expect(fight.goal).toEqual({ kind: 'hold', guard: 'foe-0', rounds: 4, stopBell: 2 });
    expect([1, 2, 3, 4].map(n => fit(fight.foes, n, 9)[1]?.against)).toEqual([8, 8, 9, 9]);
    expect(fight.foes[0]).toMatchObject({ name: 'Enoch Salt', guest: true });
  }
});

test('a developed copy in the pack can draw the hook when the glass stayed on the hill', async () => {
  const journey = (quit: number, inspect: boolean) => read(8, { fullCampaign: true, through: 'mile-zero', quit, lootSeed: 0,
    // Go straight to the lift so optional camp errands can't change which fight drops the camera.
    visit: ids => (inspect ? ['school-lift', 'plates', 'cart'] : ['school-lift', 'cart']).find(id => ids.includes(id)),
    lean: (cs, w) => w.has('found-clause') ? ['riggers', 'cart-seed', 'leave-high', 'decoy-copy'].find(id => cs.some(c => c.id === id)) : undefined });
  const original = await journey(0, true), resumed = await journey(0.16, true);
  expect([original.problems, resumed.problems]).toEqual([[], []]);
  expect(resumed.tale).toEqual(original.tale);
  expect(original.tale.pack?.some(f => f.id === 'boxcamera')).toBe(true);
  expect(original.tale.flags).toEqual(expect.arrayContaining(['high-plates', 'flagman-print', 'empty-print', 'mile-clear']));
  expect(original.tale.flags).not.toContain('rescued-plates');
  expect(original.fights.some(f => f.chapter === 'mile-zero')).toBe(false);
  expect((await journey(0, false)).tale.flags).not.toContain('flagman-print');
});
