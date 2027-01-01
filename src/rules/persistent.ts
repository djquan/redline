import type { Action } from './actions';
import { type DamageType, flatChance, parseDice, rollDice, rollDie } from './core';
import { type Creature, alive, has } from './creature';
import type { Encounter, Flow } from './encounter';
import { fireRisk } from './fire-ray';

export const recoveryNames = { fire: 'Smother Flames', acid: 'Wipe Off Acid' } as const;
type Treatable = keyof typeof recoveryNames;

const effectsOf = (c: Creature) => Object.entries(c.persistent) as [DamageType, string][];

function damageRange(e: Encounter, c: Creature, rolls: [DamageType, string][], [low, high]: [number, number] = [0, 0]) {
  for (const [type, dice] of rolls) {
    const { count, bonus, faces } = parseDice(dice);
    const damage = (face: number) => e.soak(c, [{ amount: count * face + bonus, type }]).total;
    low += damage(1);
    high += damage(faces);
  }
  return high === 0 ? null : low === high ? String(low) : `${low}–${high}`;
}

export function persistentRisk(e: Encounter, c: Creature, only?: DamageType) {
  const effects = effectsOf(c);
  return damageRange(e, c, only ? effects.filter(([type]) => type === only) : effects);
}

export function turnEndRisk(e: Encounter, c: Creature) {
  const fire = fireRisk(e, c);
  const effects = e.rules.assistedRecovery ? effectsOf(c) : [];
  const oil = e.rules.assistedRecovery && e.burning(c) ? e.burnRange(c) : undefined;
  if (fire && !oil && !effects.length) return fire + ' fire';
  if (fire) effects.push(['fire', fire]);
  const range = damageRange(e, c, effects, oil);
  return range && range + ' damage';
}

export function persistentDC(c: Creature, type: string) {
  return type === 'fire' && has(c, 'charhide-goblin') ? 10 : 15;
}

export function assistedDC(e: Encounter, helper: Creature, patient: Creature, type: Treatable) {
  const dc = persistentDC(patient, type);
  if (!e.wading(helper) && !e.wading(patient)) return dc;
  return dc === 10 && helper === patient ? dc : dc - 5;
}

function* recover(e: Encounter, patient: Creature, type: DamageType, dc: number, immediate = false): Flow {
  const roll = rollDie(e.rng, 20);
  const success = roll >= dc;
  const result = success ? 'shakes off the ' + (type === 'bleed' ? 'bleeding' : type) : 'still has persistent ' + type;
  if (success) delete patient.persistent[type];
  if (success || e.rules.assistedRecovery) {
    yield e.log(patient.name + ' ' + result, success ? 'good' : 'info', `flat check ${roll} vs ${dc}`);
  }
  if (immediate) {
    const message = type === 'fire' ? (success ? 'Fire out' : 'Still burning') : (success ? 'Acid off' : 'Acid remains');
    yield e.float(patient, message, success ? 'good' : 'bad');
  }
}

export function* persistentDamage(e: Encounter, c: Creature): Flow {
  const effects = effectsOf(c);
  if (!effects.length || !alive(c)) return;
  const roll = ([type, dice]: [DamageType, string]) => ({ amount: rollDice(e.rng, dice), type, label: 'persistent ' + type });
  if (e.rules.assistedRecovery) {
    yield* e.harm(c, effects.map(roll), undefined);
    if (c.dead) return;
    for (const [type] of effects) yield* recover(e, c, type, persistentDC(c, type));
    return;
  }
  // Earlier fights alternated damage dice and recovery rolls.
  for (const effect of effects) {
    if (!alive(c)) break;
    yield* e.harm(c, [roll(effect)], undefined);
    yield* recover(e, c, effect[0], persistentDC(c, effect[0]));
  }
}

export function recoveryActions(e: Encounter, c: Creature): Action[] {
  if (!e.rules.assistedRecovery || c.traits.includes('mindless')) return [];
  const actions: Action[] = [];
  for (const type of ['fire', 'acid'] as const) {
    const patients = e.creatures.filter(x => x.side === c.side && !x.dead && x.persistent[type]);
    if (!patients.length) continue;
    const tried = (x: Creature) => x.assisted?.[type] === e.round;
    const why = (x: Creature) => !patients.includes(x) ? 'Choose someone with persistent ' + type
      : tried(x) ? 'Already tried this round' : e.inReach(c, x, 5) ? null : 'Stand beside them';
    const dc = (x: Creature) => assistedDC(e, c, x, type);
    const chance = (x: Creature) => Math.round(flatChance(dc(x)) * 100) + '%';
    const ready = patients.filter(x => !why(x));
    actions.push({
      id: 'assist:' + type, assist: type, name: recoveryNames[type], cost: 2, group: 'item',
      desc: `Try to end persistent ${type} on yourself or a friend beside you. One extra check per person each round. Water helps.`,
      manipulate: type === 'fire' ? 'smothers flames' : 'wipes off acid',
      blocked: patients.every(tried) ? 'Already tried this round' : !ready.length ? 'Stand beside them' : null,
      ...(ready.length === 1 && { badge: chance(ready[0]!) }),
      aim: { kind: 'creature', count: 1, why },
      effect: x => {
        const damage = persistentRisk(e, x, type);
        return `${chance(x)} to end ${type} now · DC ${dc(x)} flat check.` +
          (dc(x) < persistentDC(x, type) ? ' Water helps.' : '') +
          (damage ? ` On failure, ${damage} damage at turn end before the next check.` : ' Fully resisted.') +
          (e.burning(x) ? ' The floor still burns.' : '');
      },
      *run(target) {
        const patient = e.get(target.creatures![0]!);
        (patient.assisted ??= {})[type] = e.round;
        yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
        yield e.log(c.name + ' uses ' + recoveryNames[type] + (patient === c ? '' : ' on ' + patient.name));
        yield* recover(e, patient, type, dc(patient), true);
      },
    });
  }
  return actions;
}
