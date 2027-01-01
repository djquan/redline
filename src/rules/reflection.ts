import type { Action } from './actions';
import { type Creature, alive, canAct, condition } from './creature';
import type { Encounter } from './encounter';
import { fireRisk } from './fire-ray';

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
    effect: x => tradePreview(e, c, x),
    run: function* (t) {
      c.used.add('change-places');
      const x = e.get(t.creatures![0]!);
      yield e.log(`${c.name} trades places with ${x.name}`, 'magic');
      yield* e.swap(c, x);
    },
  };
}

function tradePreview(e: Encounter, c: Creature, x: Creature) {
  const mine = fireRisk(e, c, x.pos), theirs = fireRisk(e, x, c.pos);
  return [
    'Trade squares',
    e.burning(c, x.pos) && !e.burning(c) && 'You enter fire',
    e.burning(x, c.pos) && !e.burning(x) && 'They enter fire',
    mine && `You risk ${mine} fire at turn end`,
    theirs && `They risk ${theirs} fire at turn end`,
    e.inLane(c, x.pos) && 'You face the train',
    e.inLane(x, c.pos) && 'They face the train',
  ].filter(Boolean).join(' · ');
}

/** Both cooks move under their own power. Unlike the ticket, this needs an open lane. */
export function makeRoom(e: Encounter, c: Creature): Action | undefined {
  const partner = e.allies(c).find(x => x.id === c.cookWith && x.cookWith === c.id);
  if (!partner) return;
  const ready = (x: Creature) => canAct(x) && !condition(x, 'prone') && !condition(x, 'restrained') &&
    !condition(x, 'grabbed') && !condition(x, 'stunned') && !condition(x, 'fleeing') && e.space(x) === 1;
  const blocked = c.used.has('make-room') || partner.used.has('make-room') ? 'Used this fight'
    : !ready(c) || !ready(partner) ? 'Both cooks must be up and free to move'
    : e.gap(c, partner) > 10 ? 'Get within 10 feet of ' + partner.name
    : e.grid.trace(c.pos, partner.pos, (cell, at) => cell.sight || cell.blocked || !!cell.hazard || !!e.occupant(at) || e.burning(c, at)) ? 'Clear a path between you' : null;
  return {
    id: 'make-room', name: 'Make Room', group: 'move', cost: 1, blocked,
    desc: `Trade squares with ${partner.name} within 10 feet. No reactions. Give them +1 AC until your next turn. Once per fight between you.`,
    aim: { kind: 'creature', count: 1, why: x => x === partner ? blocked : 'Choose ' + partner.name },
    effect: x => tradePreview(e, c, x) + ' · +1 circumstance bonus to their AC',
    run: function* () {
      c.used.add('make-room');
      partner.used.add('make-room');
      e.reveal(partner);
      yield* e.swap(c, partner, true);
      if (!alive(c) || !alive(partner)) return;
      e.apply(partner, { id: 'make-room', source: c.id, name: 'Make Room', good: true,
        about: `+1 circumstance bonus to AC until ${c.name}’s next turn.`,
        mods: [{ stat: 'ac', type: 'circumstance', value: 1, label: 'Make Room' }],
        expires: { when: 'start', who: c.id, turns: 1 } });
      yield e.float(partner, 'Make Room', 'good');
    },
  };
}
