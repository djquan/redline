import type { Encounter, GameEvent } from '../rules/encounter';

/** What one hero has done to the other side, and for their own. */
export interface Tally { damage: number; downs: number; healing: number }
export const blank = (): Tally => ({ damage: 0, downs: 0, healing: 0 });
export const plus = (a: Tally, b: Tally): Tally => ({ damage: a.damage + b.damage, downs: a.downs + b.downs, healing: a.healing + b.healing });

/** One fight, including allies under protection. Recomputed from play, never stored in the save. */
export class FightReport {
  readonly losses = new Map<string, number>();
  lost = 0;
  healed = 0;
  dealt = 0;
  leader = 0;
  strikes = 0;
  hits = 0;

  record(e: Encounter, ev: GameEvent) {
    if (ev.t === 'swing' && e.get(ev.id).side === 'party') {
      this.strikes++;
      if (ev.degree >= 2) this.hits++;
    }
    if (ev.t === 'healed' && e.get(ev.id).side === 'party') this.healed += ev.amount;
    if (ev.t !== 'hurt' || !ev.dealt) return;
    const source = ev.source ? e.get(ev.source) : undefined;
    if (e.get(ev.id).side === 'party') {
      const name = source?.name ?? 'Other damage';
      const label = ev.cause === 'express' ? 'The express' : ev.cause === 'oil' ? 'Burning oil'
        : ev.cause === 'reaction' ? name + ' · Reaction' : ev.cause === 'parting' ? name + ' · Parting blow' : name;
      this.lost += ev.dealt;
      this.losses.set(label, (this.losses.get(label) ?? 0) + ev.dealt);
    } else if (source?.side === 'party') {
      this.dealt += ev.dealt;
      if (e.goal.kind === 'leader' && e.goal.id === ev.id) this.leader += ev.dealt;
    }
  }
}
