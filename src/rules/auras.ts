import type { Action } from './actions';
import { alive, type Creature } from './creature';
import type { Encounter, Flow } from './encounter';
import { distance, type Pt } from './grid';
import { SPELLS } from './data/spells';

export type AuraId = 'bless' | 'bane';
export interface Aura {
  radius: number;
  lastRound: number;
  failed: string[];
  saved: string[];
}

export const auraOf = (source: Creature, id: AuraId) => source.effects.find(f => f.id === id && f.aura);
export const roundsLeft = (n: number) => n + (n === 1 ? ' round' : ' rounds') + ' left';

function inside(e: Encounter, source: Creature, target: Creature, radius: number, at = target.pos, from = source.pos) {
  return source === target || e.cells(source, from).some(p => e.cells(target, at).some(q => distance(p, q) <= radius && e.grid.sees(p, q)));
}

export function auraTargets(e: Encounter, source: Creature, id: AuraId, radius: number) {
  return e.creatures.filter(x => alive(x) && (x.side === source.side) === (id === 'bless') && inside(e, source, x, radius));
}

export function auraSource(e: Encounter, target: Creature, id: AuraId, walk?: { who: Creature; to: Pt }) {
  if (!e.rules.auras || e.immuneTo(target, 'mental')) return;
  return e.creatures.find(source => {
    if ((source.side === target.side) !== (id === 'bless')) return false;
    const aura = auraOf(source, id)?.aura;
    return aura && (id === 'bless' || aura.failed.includes(target.id)) && inside(e, source, target, aura.radius,
      walk?.who === target ? walk.to : target.pos, walk?.who === source ? walk.to : source.pos);
  });
}

export function auraChanges(e: Encounter, who: Creature, path: Pt[]) {
  const gained: Creature[] = [], lost: Creature[] = [], saves: Creature[] = [];
  const to = path.at(-1), bane = auraOf(who, 'bane')?.aura;
  if (to && e.rules.auras) {
    const bless = auraOf(who, 'bless');
    for (const x of e.creatures) {
      if (!alive(x) || e.immuneTo(x, 'mental')) continue;
      if (x.side === who.side) {
        if (x !== who && !bless) continue;
        const before = auraSource(e, x, 'bless'), after = auraSource(e, x, 'bless', { who, to });
        if (!before && after) gained.push(x);
        if (before && !after) lost.push(x);
      } else if (bane && !bane.failed.includes(x.id) && !bane.saved.includes(x.id) &&
        path.some(p => inside(e, who, x, bane.radius, x.pos, p))) saves.push(x);
    }
  }
  return { gained, lost, saves };
}

/** Track each save on its caster. Walking back and forth cannot force another roll. */
function* testBane(e: Encounter, source: Creature, aura: Aura): Flow {
  for (const target of auraTargets(e, source, 'bane', aura.radius)) {
    if (aura.failed.includes(target.id) || aura.saved.includes(target.id)) continue;
    if (e.immuneTo(target, 'mental')) {
      aura.saved.push(target.id);
      yield e.log(`${target.name} is immune to Bane`);
      continue;
    }
    yield e.log(`${target.name} is in ${source.name}’s Bane`, 'magic');
    if ((yield* e.save(target, 'will', e.dc(source, 'spell').total, [...SPELLS.bane!.traits, 'magical'], source)) >= 2) {
      aura.saved.push(target.id);
    } else {
      aura.failed.push(target.id);
      yield e.float(target, 'Bane −1', 'bad');
    }
  }
}

export function* checkBane(e: Encounter): Flow {
  if (!e.rules.auras) return;
  for (const source of e.creatures) {
    const aura = auraOf(source, 'bane')?.aura;
    if (aura) yield* testBane(e, source, aura);
  }
}

export function* startAura(e: Encounter, source: Creature, id: AuraId, radius: number): Flow {
  const aura: Aura = { radius, lastRound: e.round, failed: [], saved: [] };
  e.apply(source, { id, name: SPELLS[id]!.name, source: source.id, good: true, aura,
    expires: { when: 'start', who: source.id, turns: 10 } });
  if (id === 'bane') yield* testBane(e, source, aura);
}

export function sustain(e: Encounter, c: Creature, id: AuraId, preview: Action['preview']): Action | undefined {
  const effect = auraOf(c, id), aura = effect?.aura;
  if (!aura || !effect?.expires) return;
  const name = SPELLS[id]!.name, radius = aura.radius + 10;
  const desc = id === 'bless' ? '+1 status to attack rolls for you and allies inside.' : 'Foes without the penalty save again or take −1 status to attack rolls.';
  return {
    id: 'sustain:' + id, name: 'Sustain ' + name, group: 'spell', cost: 1, aim: { kind: 'emanation', radius },
    aura: id, ...(preview && { preview }), badge: radius + ' ft',
    desc: `${aura.radius} → ${radius} feet. ${desc} ${roundsLeft(effect.expires.turns)}. No spell slot.`,
    blocked: aura.lastRound === e.round ? 'Available next turn' : null,
    *run() {
      aura.lastRound = e.round;
      aura.radius = radius;
      const targets = auraTargets(e, c, id, radius).map(x => x.id);
      yield { event: { t: 'cast', id: c.id, spell: id, targets, cells: [] } };
      yield e.log(`${c.name} sustains ${name}`, 'magic', `${radius}-foot aura · ${roundsLeft(effect.expires!.turns)}`);
      if (id === 'bane') {
        aura.saved = aura.saved.filter(id => !targets.includes(id));
        yield* testBane(e, c, aura);
      }
    },
  };
}
