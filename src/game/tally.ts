import type { Encounter, GameEvent } from '../rules/encounter';
import { has, isHero } from '../rules/creature';
import { type Aid, rememberAid } from '../story/aid';
import { MATES } from '../story/companions';
import type { Look } from '../rules/look';

/** What one hero has done to the other side, and for their own. */
export interface Tally { damage: number; downs: number; healing: number }
export const blank = (): Tally => ({ damage: 0, downs: 0, healing: 0 });
export const plus = (a: Tally, b: Tally): Tally => ({ damage: a.damage + b.damage, downs: a.downs + b.downs, healing: a.healing + b.healing });

/** One fight, including allies under protection. Recomputed from play, never stored in the save. */
export class FightReport {
  readonly losses = new Map<string, number>();
  readonly attackers = new Map<string, Look>();
  lost = 0;
  healed = 0;
  lifted = 0;
  aid?: Aid;
  caught?: true;
  dealt = 0;
  leader = 0;
  strikes = 0;
  hits = 0;

  record(e: Encounter, ev: GameEvent) {
    if (ev.t === 'lift' && isHero(e.get(ev.id))) this.lifted += ev.silver;
    if (ev.t === 'knots' && ev.saved) this.caught = true;
    if (ev.t === 'swing' && e.get(ev.id).side === 'party') {
      this.strikes += ev.second ? 2 : 1;
      if (ev.degree >= 2) this.hits++;
      if (ev.second && ev.second.degree >= 2) this.hits++;
    }
    if (ev.t === 'healed' && ev.amount > 0 && e.get(ev.id).side === 'party') {
      this.healed += ev.amount;
      const healer = MATES.find(m => m === ev.source), patient = MATES.find(m => m === ev.id);
      if (healer && patient && healer !== patient && e.get(healer).side === 'party') {
        const target = e.get(patient);
        const method = ev.remedy ?? (has(e.get(healer), 'patchwork') ? 'quilt' : has(target, 'house-call') ? 'house-call' : 'healing');
        this.aid = rememberAid(this.aid, { healer, patient, method, raised: target.hp === ev.amount });
      }
    }
    if (ev.t !== 'hurt' || !ev.dealt) return;
    const source = ev.source ? e.get(ev.source) : undefined;
    if (e.get(ev.id).side === 'party') {
      const name = source?.name ?? 'Other damage';
      const label = ev.cause === 'playback' ? 'Playback' : ev.cause === 'express' ? 'The express' : ev.cause === 'oil' ? 'Burning oil'
        : ev.cause === 'reaction' ? name + ' · Reaction' : ev.cause === 'parting' ? name + ' · Parting blow' : name;
      this.lost += ev.dealt;
      if (source && ev.cause !== 'express' && ev.cause !== 'oil') this.attackers.set(label, source.look);
      this.losses.set(label, (this.losses.get(label) ?? 0) + ev.dealt);
    } else if (source?.side === 'party') {
      this.dealt += ev.dealt;
      if (e.goal.kind === 'leader' && e.goal.id === ev.id) this.leader += ev.dealt;
    }
  }
}
