import type { Action } from './actions';
import { rollDice } from './core';
import { alive, canAct, has, isHero, type Creature } from './creature';
import type { Encounter, Flow } from './encounter';
import { footprint, key, type Pt } from './grid';

const plus = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];

/** The machine records the floor at the start of the round. Moving, switching
 * places or delaying never moves its marks. All the reels share a circuit. */
export class Playback {
  private readonly squares = new Set<string>();
  private cells: Pt[] = [];
  private source?: Creature;
  private wide = false;
  private returned = false;
  calls = 0;

  get recorder() { return this.marks.length ? this.source : undefined; }
  get expanded() { return this.wide; }
  get marks(): readonly Pt[] { return this.source && canAct(this.source) ? this.cells : []; }

  danger(c: Creature, at = c.pos) {
    return !!this.marks.length && footprint(at, c.size === 'large' ? 2 : 1).some(p => this.squares.has(key(p)));
  }

  *record(e: Encounter): Flow {
    this.returned = false;
    this.squares.clear();
    this.cells = [];
    const receiver = this.source = e.creatures.find(c => c.side === 'foe' && has(c, 'playback') && canAct(c));
    if (!receiver) return;
    const wide = this.wide = receiver.hp * 2 <= receiver.maxHp;
    for (const hero of e.creatures.filter(c => isHero(c) && alive(c))) {
      for (const { x, y } of wide ? plus : plus.slice(0, 1)) {
        const p = { x: hero.pos.x + x, y: hero.pos.y + y };
        if (e.grid.open(p) && !this.squares.has(key(p))) {
          this.squares.add(key(p));
          this.cells.push(p);
        }
      }
    }
    if (!this.cells.length) return;
    yield { event: { t: 'record', id: receiver.id, wide } };
    yield e.log(wide ? 'The reel splits. Get off the red crosses before the round ends.'
      : 'The Receiver records your positions. Red circles discharge at the end of this round.', 'bad');
  }

  /** The entire party shares the one return wire. Ground only the square used. */
  action(e: Encounter, c: Creature): Action | undefined {
    const source = this.recorder;
    if (!source || !isHero(c)) return;
    const ready = this.danger(c);
    const bonus = Math.max(1, c.level), free = e.round === 1 && has(source, 'slow-reel');
    return {
      id: 'return-call', group: 'item', name: 'Return call', cost: free ? 0 : 1, aim: { kind: 'none' },
      desc: `Clear the red circle under your feet and deal 1d6+${bonus} electricity damage to the Receiver. One return per round for the whole party.${free ? ' Free in round one.' : ''}`,
      blocked: this.returned ? 'Already returned this round' : !ready ? 'Stand on a red circle' : null,
      run: () => this.send(e, c, source, bonus),
    };
  }

  private *send(e: Encounter, c: Creature, source: Creature, bonus: number): Flow {
    this.returned = true;
    this.calls++;
    this.squares.delete(key(c.pos));
    this.cells = this.cells.filter(p => this.squares.has(key(p)));
    yield { event: { t: 'return-call', id: c.id, target: source.id } };
    yield e.log(c.name + ' sends the current back down the line.', 'good');
    yield* e.harm(source, [{ type: 'electricity', amount: rollDice(e.rng, '1d6') + bonus, label: 'Return call' }], c);
  }

  *discharge(e: Encounter): Flow {
    const source = this.source, cells = this.marks;
    if (!source || !cells.length) return;
    const hit = e.creatures.filter(c => alive(c) && this.danger(c));
    // Clear the forecast before yielding. The next decision may be a reaction.
    this.source = undefined;
    yield { event: { t: 'playback', id: source.id, cells } };
    if (!hit.length) { yield e.log('The recording plays to an empty floor.', 'good'); return; }
    const rolled = rollDice(e.rng, this.wide ? '3d6' : '2d6') + Math.max(0, source.level - 3);
    yield e.log('Playback catches ' + hit.map(c => c.name).join(', ') + '.', hit.some(isHero) ? 'bad' : 'good');
    // A large body on several marks is still struck only once.
    const dc = e.dc(source, 'class').total;
    for (const c of hit) {
      const save = yield* e.save(c, 'ref', dc, [], source);
      const amount = Math.floor(rolled * [2, 1, 0.5, 0][save]!);
      if (amount) yield* e.harm(c, [{ amount, type: 'electricity', label: 'Playback' }], source, { cause: 'playback' });
    }
    e.checkOver();
  }
}
