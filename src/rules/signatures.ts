import { type Aim, odds } from './actions';
import { rollDice } from './core';
import { type Creature, alive, condition, fortune } from './creature';
import type { Encounter, Flow } from './encounter';

/** What a companion will do once a fight, and only for somebody they trust. */
export interface Signature {
  name: string; text: string;
  aim: (e: Encounter, c: Creature) => Aim;
  effect?: (e: Encounter, c: Creature, x: Creature) => string;
  /** What it's worth to somebody who thinks for themselves, on the scale of damage dealt. `x` is whoever it's used on, or the one using it. */
  worth: (e: Encounter, c: Creature, x: Creature) => number;
  run: (e: Encounter, c: Creature, x: Creature) => Flow;
}

const at = (ok: (e: Encounter, c: Creature, x: Creature) => string | null): Signature['aim'] => (e, c) => ({ kind: 'creature', count: 1, why: (x) => ok(e, c, x) });
const seen = (range: number) => (e: Encounter, c: Creature, x: Creature) => (e.gap(c, x) > range ? 'Out of range' : e.sees(c, x) ? null : 'No line of sight');
const foe = (e: Encounter, c: Creature, x: Creature) => (x.side === c.side || !alive(x) ? 'Not a foe' : seen(60)(e, c, x));
const pressed = (e: Encounter, x: Creature) => e.enemies(x).filter((f) => e.gap(f, x) <= 5).length;
const HOLD = 10, POUR = '1d8+4';
/** How often somebody fails to keep their feet, out of 100. */
const taken = (e: Encounter, c: Creature, x: Creature) => {
  const bonus = x.saves.ref + e.saveMods(x, 'ref', []).total;
  return Math.round(100 * odds(bonus, e.dc(c, 'class').total, fortune(x))[2]);
};

export const SIGNATURES: Record<string, Signature> = {
  maren: {
    name: 'Hold the Gate', text: `You and every friend within ${HOLD} feet get +2 AC and saves until your next turn.`,
    aim: () => ({ kind: 'emanation', radius: HOLD }),
    worth: (e, c) => [c, ...e.allies(c)].filter((x) => alive(x) && e.gap(c, x) <= HOLD).reduce((s, x) => s + pressed(e, x), 0) * 1.5,
    *run(e, c) {
      const protectedAllies = [c, ...e.allies(c)].filter(x => e.gap(c, x) <= HOLD);
      yield { event: { t: 'signature', id: c.id, move: 'gate', targets: protectedAllies.map(x => x.id) } };
      for (const x of protectedAllies) {
        e.apply(x, { id: 'gate', name: 'Behind the gate', source: c.id, good: true, mods: [{ stat: ['ac', 'fort', 'ref', 'will'], type: 'status', value: 2, label: 'behind the gate' }], expires: { when: 'start', who: c.id, turns: 1 } });
        yield e.float(x, '+2 AC', 'good');
      }
    },
  },
  brannoch: {
    name: 'Two Cups', text: `You and a friend within 30 feet both get back ${POUR} HP. It wakes them if they’re down.`,
    aim: at((e, c, x) => (x.side !== c.side || x === c || x.dead ? 'Not a friend' : seen(30)(e, c, x))),
    effect: () => `Both of you get back ${POUR} HP`,
    worth: (_, c, x) => Math.min(8, x.maxHp - x.hp) + Math.min(8, c.maxHp - c.hp) + (x.hp === 0 ? 10 : 0) - 6,
    *run(e, c, x) {
      yield { event: { t: 'signature', id: c.id, move: 'cups', targets: [c.id, x.id] } };
      for (const y of [x, c]) yield* e.heal(y, rollDice(e.rng, POUR), 'Two Cups', c);
    },
  },
  grukka: {
    name: 'Nobody Gets Away', text: 'A foe within 60 feet is off-guard to everyone until your next turn.',
    aim: at((e, c, x) => foe(e, c, x) ?? (condition(x, 'off-guard') ? 'Already off-guard' : null)),
    effect: () => 'Off-guard to everyone until your next turn: -2 AC',
    worth: (e, c, x) => 2 * [c, ...e.allies(c)].filter((y) => alive(y) && e.gap(y, x) <= 30).length,
    *run(e, c, x) {
      yield { event: { t: 'signature', id: c.id, move: 'cornered', targets: [x.id] } };
      e.apply(x, { id: 'cornered', name: 'Nowhere to go', source: c.id, condition: { id: 'off-guard', value: 1 }, expires: { when: 'start', who: c.id, turns: 1 } });
      yield e.float(x, 'Off-guard', 'good');
    },
  },
  pip: {
    name: 'Change Places', text: 'You swap squares with anybody within 30 feet. A foe gets a Reflex save. Nobody gets a swing at either of you.',
    aim: at((e, c, x) => (x === c || x.dead || (x.side !== c.side && !alive(x)) ? 'Nobody to swap with' : x.size === 'large' ? 'Too big' : seen(30)(e, c, x))),
    effect: (e, c, x) => (x.side === c.side ? 'You swap squares' : `${taken(e, c, x)}% to swap squares`),
    worth: (e, c, x) => (x.side === c.side && x.hp < x.maxHp / 2 && c.hp > x.hp ? 8 * (pressed(e, x) - pressed(e, c)) : 0),
    *run(e, c, x) {
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      if (x.side !== c.side && (yield* e.save(x, 'ref', e.dc(c, 'class').total, [])) >= 2) return;
      yield* e.swap(c, x);
    },
  },
  fizzwick: {
    name: 'Encore', text: 'A friend within 30 feet gets one more action on their next turn.',
    aim: at((e, c, x) => (x.side !== c.side || x === c || !alive(x) ? 'Not a friend' : seen(30)(e, c, x))),
    effect: (_, __, x) => x.effects.some(q => q.id === 'encore') ? 'An extra action is already waiting. They won’t get a second one.' : 'One extra action on their next turn',
    worth: (e, c, x) => (e.enemies(c).some((f) => e.gap(f, x) <= 30) ? 6 : 0),
    *run(e, c, x) {
      yield { event: { t: 'signature', id: c.id, move: 'encore', targets: [x.id] } };
      e.apply(x, { id: 'encore', name: 'Encore', about: 'One more action on the next turn.', source: c.id, good: true });
      yield e.float(x, 'Encore', 'good');
    },
  },
  ilyrene: {
    name: 'I’ve Read Ahead', text: 'You know how this goes. The next roll a foe within 60 feet makes is rolled twice, and it keeps the worse one.',
    aim: at(foe),
    effect: () => 'Its next attack, check, or save rolls twice and keeps the worse',
    worth: (_, __, x) => 3 + Math.max(0, x.level) * 1.5,
    *run(e, c, x) {
      yield { event: { t: 'signature', id: c.id, move: 'foretold', targets: [x.id] } };
      e.apply(x, { id: 'foretold', name: 'Foretold', about: 'The next roll is made twice, and the worse one counts.', source: c.id });
      yield e.float(x, 'Foretold', 'good');
    },
  },
};
