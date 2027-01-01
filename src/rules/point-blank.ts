import type { Action } from './actions';
import { type Attack, type Creature, has, rangedWeapon } from './creature';
import type { Encounter } from './encounter';

export const inPointBlank = (c: Creature) => c.effects.some(f => f.id === 'point-blank');
export const ignoresVolley = (e: Encounter, c: Creature, attack: Attack, target: Creature) =>
  e.rules.pointBlank && attack.volley && inPointBlank(c) && e.gap(c, target) <= attack.volley;
export const swapEndsStance = (e: Encounter, c: Creature) =>
  e.rules.pointBlank && inPointBlank(c) && c.altAttacks && !c.altAttacks.some(rangedWeapon);

export function pointBlankText(attacks: Attack[]) {
  const benefits = attacks.filter(rangedWeapon).map(a => a.volley
    ? `${a.name} ignores −2 volley within ${a.volley} ft.`
    : `${a.name} gains +2 circumstance damage within ${a.range} ft.`);
  return [...new Set(benefits)].join(' ') || 'Ignore volley. Other ranged weapons gain +2 damage in the first range increment.';
}

export function pointBlankAction(e: Encounter, c: Creature): Action | null {
  const id = 'point-blank-stance', name = 'Point Blank Stance';
  if (!has(c, id)) return null;
  const entered = c.turn.free.has(id);
  if (inPointBlank(c)) return e.rules.pointBlank ? {
    id: 'dismiss-stance', name: 'Dismiss Stance', cost: 1, group: 'class', blocked: null, aim: { kind: 'none' },
    desc: 'End Point Blank Stance.' + (entered ? ' You can enter again next turn.' : ''),
    run: function* () {
      e.drop(c, 'point-blank');
      yield e.log(`${c.name} ends ${name}`, 'turn');
    },
  } : null;
  const benefit = pointBlankText(c.attacks);
  return {
    id, name, cost: 1, group: 'class', aim: { kind: 'none' },
    desc: benefit + (e.rules.pointBlank ? ' Ends on knockout or switching to melee only.' : ''),
    blocked: !c.attacks.some(rangedWeapon) ? 'Needs a ranged weapon' : entered ? 'Available next turn' : null,
    run: function* () {
      if (e.rules.pointBlank) c.turn.free.add(id);
      e.apply(c, { id: 'point-blank', name, source: c.id, good: true });
      yield e.log(`${c.name} enters ${name}`, 'turn', benefit);
    },
  };
}
