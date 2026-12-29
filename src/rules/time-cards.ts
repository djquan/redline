import type { Action } from './actions';
import { rollDice } from './core';
import { alive, isHero, type Creature } from './creature';
import type { Encounter, Flow } from './encounter';

export const SHIFT_CREW: readonly string[] = [
  'Rosa', 'Sid', 'Anwar', 'Della', 'Min', 'George', 'Fei', 'Paz', 'Nat', 'Bob', 'Hana', 'Alma',
  'Nico', 'Mo', 'Eli', 'Khadija', 'Tim', 'Lee', 'Gwen', 'Stan', 'June', 'Val', 'Dot',
];

export interface TimeSheet { borrowed: string[]; clocked: string[] }
interface Card { worker: string; stove: Creature }

export function validTimeSheet(sheet: TimeSheet) {
  if (!Array.isArray(sheet?.borrowed) || !Array.isArray(sheet.clocked)) return false;
  const count = sheet.borrowed.length + sheet.clocked.length;
  if (!count || count > SHIFT_CREW.length) return false;
  const names = new Set([...sheet.borrowed, ...sheet.clocked]);
  return SHIFT_CREW.slice(0, count).every(name => names.has(name));
}

export const usesTimeCard = (a: Action) => a.id === 'clock-out' || a.id === 'borrow-hour';

/** One shared card at a time. Unspent cards stay in hand across rounds. */
export class TimeCards {
  private held?: Card;
  private round = -1;
  private readonly sheet: TimeSheet = { borrowed: [], clocked: [] };

  get waiting() { return this.held && alive(this.held.stove) ? this.held.worker : undefined; }

  report(): TimeSheet | undefined {
    const { borrowed, clocked } = this.sheet;
    return borrowed.length || clocked.length ? { borrowed: [...borrowed], clocked: [...clocked] } : undefined;
  }

  *catch(e: Encounter, stove: Creature, target: Creature): Flow {
    if (!isHero(target) || this.waiting || this.round === e.round) return;
    const worker = SHIFT_CREW[this.sheet.borrowed.length + this.sheet.clocked.length];
    if (!worker) return;
    this.round = e.round;
    this.held = { worker, stove };
    yield e.log(`${worker}’s time card comes loose. Anyone can use it under Gear.`, 'good');
    yield e.float(target, 'Time card · ' + worker, 'good');
  }

  actions(e: Encounter, hero: Creature): Action[] {
    const card = this.held;
    if (!card || !this.waiting || !isHero(hero)) return [];
    const { worker } = card;
    return [
      {
        id: 'clock-out', name: 'Clock ' + worker + ' out', group: 'item', cost: 1, blocked: null, aim: { kind: 'none' },
        desc: `Send ${worker} home. The stove takes 2d6 cold damage plus its weakness and loses one action next turn. Uses the party’s card.`,
        badge: 'Cold · Slow',
        run: () => this.use(e, hero, card, false),
      },
      {
        id: 'borrow-hour', name: 'Borrow an hour', group: 'item', cost: 0, blocked: null, aim: { kind: 'none' },
        desc: `Gain one action now. ${worker} has to work an extra hour. Uses the party’s card.`,
        badge: '+1 action',
        run: () => this.use(e, hero, card, true),
      },
    ];
  }

  private *use(e: Encounter, hero: Creature, card: Card, borrow: boolean): Flow {
    if (this.held !== card || !this.waiting) return;
    const { worker, stove } = card;
    delete this.held;
    (borrow ? this.sheet.borrowed : this.sheet.clocked).push(worker);
    yield { event: { t: 'pose', id: hero.id, pose: 'interact' } };
    if (borrow) {
      hero.turn.actions++;
      yield e.log(`${hero.name} borrows an hour from ${worker}. One extra action this turn.`, 'good');
      yield e.float(hero, '+1 action', 'good');
      return;
    }
    yield e.log(`${hero.name} clocks ${worker} out. One shovel goes still.`, 'good');
    yield* e.harm(stove, [{ type: 'cold', amount: rollDice(e.rng, '2d6'), label: 'Clock out' }], hero);
    if (alive(stove)) yield* e.afflict(stove, 'slowed', 1, hero, { when: 'end', who: stove.id, turns: 1 });
  }
}
