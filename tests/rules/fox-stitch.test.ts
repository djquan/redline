import { expect, test } from 'vitest';
import { BOONS, FINDS } from '../../src/rules/boons';
import { condition } from '../../src/rules/creature';
import { arena, drive, foe, hero } from './harness';
import { read } from './reader';

const school = (reply: string, quit = 0.1, name = 'Robin') => read(134, {
  letter: { id: 'open', to: name }, quit,
  visit: ids => ['receiver', 'dispatch', 'mic', 'fox-drawer', 'bell'].find(x => ids.includes(x)),
  lean: cs => [reply, 'answer', 'investigate', reply === 'private' ? 'fox-knock' : 'fox-star', 'leave'].find(x => cs.some(c => c.id === x)),
});

test('the glove in the Fox drawer remembers the other rider’s name across interruptions', async () => {
  for (const reply of ['private', 'match']) {
    const got = await school(reply);
    expect(got.problems).toEqual([]);
    expect(got.tale.flags).toContain('fox-drawer');
    expect(got.tale.flags).toContain(reply === 'private' ? 'fox-knock' : 'fox-star');
    expect(got.tale.finds[got.tale.you.id]?.filter(id => id === 'fox-stitch')).toHaveLength(1);
    expect(got.lines.some(line => line.includes('Robin') && line.includes('glove'))).toBe(true);
    expect(got.tale).toEqual((await school(reply, 0)).tale);
  }
  expect((await school('pass-window')).tale.flags).not.toContain('fox-drawer');
});

for (const helper of [true, false]) test('Fox Stitch gets the revived hero up once, whether worn by ' + (helper ? 'healer' : 'patient'), () => {
  const patient = hero('pip'), healer = hero('brannoch'), wolf = foe('wolf');
  const e = arena([[wolf, 5, 5], [patient, 6, 5], [healer, 6, 6]]);
  const wearer = helper ? healer : patient;
  expect(FINDS).not.toContain('fox-stitch');
  BOONS['fox-stitch']!.grant(wearer);
  const fall = () => drive(e.harm(patient, [{ type: 'piercing', amount: patient.hp }], wolf));
  const revive = () => drive(e.heal(patient, 3, 'Medicine', healer));
  patient.hp--;
  revive();
  expect(wearer.used.has('fox-stitch')).toBe(false);
  fall();
  expect(condition(patient, 'prone')).toBe(1);
  const first = revive();
  expect(first.events.filter(ev => ev.t === 'revived')).toHaveLength(1);
  expect(condition(patient, 'prone')).toBe(0);
  expect(patient.wounded).toBe(1);
  expect(wearer.used.has('fox-stitch')).toBe(true);
  fall(); revive();
  expect(condition(patient, 'prone')).toBe(1);
});

test('a grip cannot pull a restrained patient upright, and a shared rescue spends just one stitch', () => {
  const patient = hero('maren'), medic = hero('brannoch'), wolf = foe('wolf');
  const e = arena([[wolf, 5, 5], [patient, 6, 5], [medic, 6, 6]]);
  for (const c of [patient, medic]) BOONS['fox-stitch']!.grant(c);
  for (const held of ['grabbed', 'restrained'] as const) {
    drive(e.harm(patient, [{ type: 'piercing', amount: patient.hp }], wolf));
    e.apply(patient, { id: held, name: held, source: wolf.id, condition: { id: held, value: 1 } });
    drive(e.heal(patient, 2, '', medic));
    expect(condition(patient, 'prone')).toBe(1);
    expect([patient, medic].some(c => c.used.has('fox-stitch'))).toBe(false);
    e.drop(patient, held);
    patient.wounded = 0;
  }
  drive(e.harm(patient, [{ type: 'piercing', amount: patient.hp }], wolf));
  drive(e.heal(patient, 2, '', medic));
  expect(condition(patient, 'prone')).toBe(0);
  expect(patient.used.has('fox-stitch')).toBe(true);
  expect(medic.used.has('fox-stitch')).toBe(false);
});
