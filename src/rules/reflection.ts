import type { Action } from './actions';
import { type Creature, alive } from './creature';
import type { Encounter } from './encounter';

export function speakName(e: Encounter, c: Creature, other: Creature): Action {
  return {
    id: 'speak-name', name: 'Speak your name', cost: 2, group: 'skill', blocked: null,
    desc: 'Stand beside your own double and say your name. One voice can bring everyone home.',
    aim: { kind: 'creature', count: 1, why: x => x !== other ? 'Find your own double' : e.inReach(c, x, 5) ? null : 'Stand beside your double' },
    effect: () => 'They answer. The fight ends here.',
    run: function* () {
      e.reunited = c.id;
      e.winner = 'party';
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      yield e.log(`${c.name} speaks first. The voice that answers is the same.`, 'good');
      yield e.float(other, 'I know you', 'good');
    },
  };
}

export function changePlaces(e: Encounter, c: Creature): Action {
  return {
    id: 'change-places', name: 'Change Places', cost: 1, group: 'item',
    desc: 'Trade squares with a Small or Medium foe within 20 feet. No reaction. Once per fight.',
    blocked: c.used.has('change-places') ? 'Already used' : null,
    aim: { kind: 'creature', count: 1, why: x =>
      x.side === c.side || !alive(x) ? 'Choose a foe' : x.size === 'large' ? 'Too big' :
        e.gap(c, x) > 20 ? 'Out of range' : e.sees(c, x) ? null : 'No line of sight' },
    effect: x => [
      'Trade squares',
      e.burning(c, x.pos) && !e.burning(c) && 'You enter fire',
      e.burning(x, c.pos) && !e.burning(x) && 'They enter fire',
      e.inLane(c, x.pos) && 'You face the train',
      e.inLane(x, c.pos) && 'They face the train',
    ].filter(Boolean).join(' · '),
    run: function* (t) {
      c.used.add('change-places');
      const x = e.get(t.creatures![0]!);
      yield e.log(`${c.name} trades places with ${x.name}`, 'magic');
      yield* e.swap(c, x);
    },
  };
}
