import type { Action, Preview } from './actions';
import type { Creature } from './creature';
import { SPELLS } from './data/spells';
import type { Encounter } from './encounter';

export const rollsAttack = (a: Action) => !!a.attack || !!a.bomb || !!a.spell && SPELLS[a.spell]!.defense === 'ac';
export const sureActive = (c: Creature) => c.effects.some(f => f.id === 'sure-strike' && f.expires);

interface Shot {
  action: Action;
  foe: Creature;
  before: number;
  after: number;
  gain: number;
}

/** Compare attacks that will still be affordable after casting. */
export function sureShot(e: Encounter, c: Creature, list: Action[]) {
  const active = sureActive(c);
  const left = c.turn.actions - (active ? 0 : 1);
  if (left < 1) return;
  let best: Shot | undefined;
  for (const action of list) {
    if (action.blocked || action.cost > left || action.aim.kind !== 'creature' || action.aim.count !== 1 ||
      !rollsAttack(action) || !action.preview || (!active && action.shaped)) continue;
    if (!active && action.spell && SPELLS[action.spell]!.rank && !SPELLS[action.spell]!.focus &&
      c.caster?.kind === 'spontaneous' && c.caster.slots < 2) continue;
    for (const foe of e.enemies(c)) {
      if (action.aim.why(foe)) continue;
      const p = action.preview(foe), odds = active ? p.odds : p.sureOdds;
      if (!odds || !p.damage || p.immuneToDamage) continue;
      const [normal, crit] = p.damage;
      const expected = ([critical, hit]: Preview['odds']) => critical * Math.min(crit, foe.hp) + hit * Math.min(normal, foe.hp);
      const gain = expected(odds) - (active ? 0 : expected(p.odds));
      if (gain > (best?.gain ?? 0)) best = { action, foe, before: 1 - p.odds[2], after: 1 - odds[2], gain };
    }
  }
  return best;
}
