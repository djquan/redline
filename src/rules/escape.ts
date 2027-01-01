import { type Action, odds } from './actions';
import { DEGREE_NAMES, signed } from './core';
import { type Creature, type Effect, condition, fortune, has, holdsTarget, isHold } from './creature';
import type { Encounter } from './encounter';

export const isEscape = (id: string) => id === 'escape' || id.startsWith('escape:');

function escapeCheck(e: Encounter, c: Creature, holder: Creature) {
  const choices = (['athletics', 'acrobatics'] as const).map(skill => ({
    name: skill === 'athletics' ? 'Athletics' : 'Acrobatics',
    base: c.skills[skill],
    mods: e.mods(c, 'skill', { skill, target: holder, roll: true }),
    map: e.mapPenalty(c, { traits: [] }, holder),
  }));
  for (const a of c.attacks) {
    if (!a.melee || !a.traits.includes('unarmed')) continue;
    choices.push({ name: 'Unarmed', base: a.bonus, mods: e.mods(c, 'attack', { ability: a.ability, target: holder }), map: e.mapPenalty(c, a, holder) });
  }
  return choices.map(x => ({ ...x, total: x.base + x.mods.total + x.map })).sort((a, b) => b.total - a.total)[0]!;
}

/** Earlier saves record a skill roll against the original DC and an automatic Step. */
function originalEscape(e: Encounter, c: Creature, hold: Effect): Action {
  const skill = c.skills.athletics >= c.skills.acrobatics ? 'athletics' : 'acrobatics';
  const dc = Number(hold.note ?? 15);
  return {
    id: 'escape', name: 'Escape', cost: 1, group: 'move', aim: { kind: 'none' }, blocked: null,
    desc: `Break free with Athletics or Acrobatics against DC ${dc}. Counts as an attack. A critical success moves you away.`,
    *run() {
      const penalty = e.mapPenalty(c, { traits: [] });
      c.turn.attacks++;
      const r = yield* e.skillCheck(c, skill, dc, penalty ? [{ stat: 'skill', type: 'untyped', value: penalty, label: 'multiple attacks' }] : []);
      if (r.degree === 2 && has(c, 'unfettered-halfling')) r.degree = 3;
      yield e.log(`${c.name} tries to break free: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'bad', r.detail);
      if (r.degree < 2) return;
      e.drop(c, 'grabbed');
      if (r.degree === 3) {
        const holder = e.get(hold.source);
        const [away] = [...e.walks(c, 5).values()].sort((a, b) => e.gap(c, holder, b.path.at(-1)!) - e.gap(c, holder, a.path.at(-1)!));
        if (away) yield* e.walk(c, away.path, { step: true });
      }
    },
  };
}

export function escapeActions(e: Encounter, c: Creature): Action[] {
  if (!e.rules.escape) {
    const first = c.effects.find(isHold);
    return first ? [originalEscape(e, c, first)] : [];
  }
  const sources = new Map<string, Effect>();
  for (const effect of c.effects) {
    if (isHold(effect) && (!sources.has(effect.source) || effect.condition?.id === 'restrained')) sources.set(effect.source, effect);
  }
  const grips = [...sources.values()].sort((a, b) => Number(b.condition?.id === 'restrained') - Number(a.condition?.id === 'restrained'));
  return grips.map((grip, index) => {
    const holder = e.get(grip.source);
    const dc = grip.note ? Number(grip.note) : 10 + holder.skills.athletics + e.mods(holder, 'skill', { skill: 'athletics' }).total;
    const bite = holder.attacks.some(a => a.requiresHold) && holdsTarget(holder, c);
    const check = escapeCheck(e, c, holder);
    const [crit, hit] = odds(check.total, dc, fortune(c));
    const chance = Math.round(100 * (crit + hit)) + '%';
    return {
      id: index === 0 ? 'escape' : 'escape:' + holder.id, name: grips.length > 1 ? 'Escape ' + holder.name : 'Escape',
      cost: 1, group: 'move', aim: { kind: 'none' }, badge: c.turn.escapeLocked ? 'Next turn' : chance,
      desc: `${chance} to escape ${holder.name}.${bite ? ' Break free to prevent its bite.' : ''} ${check.name} ${signed(check.total)} vs DC ${dc}. Counts as an attack. Critical failure blocks Escape until next turn.`,
      blocked: c.turn.escapeLocked ? 'Critical failure. Try again next turn.' : null,
      *run() {
        const mods = yield* e.chooseGuidance(c, 'Escape · ' + check.name, check.base + check.map, check.mods, dc);
        const notes = mods.used.map(x => signed(x.value) + ' ' + x.label);
        if (check.map) notes.push(signed(check.map) + ' multiple attacks');
        c.turn.attacks++;
        const result = e.check(check.base + check.map + mods.total, dc, notes, check.base, e.luck(c));
        if (result.degree === 2 && has(c, 'unfettered-halfling')) result.degree = 3;
        if (result.degree === 0) c.turn.escapeLocked = true;
        yield e.log(`${c.name} tries to escape ${holder.name}: ${DEGREE_NAMES[result.degree]}`, result.degree >= 2 ? 'good' : 'bad', check.name + ' · ' + result.detail);
        if (result.degree < 2) {
          yield e.float(c, result.degree === 0 ? 'Escape locked' : 'Still held', 'bad');
          return;
        }
        c.effects = c.effects.filter(x => x.source !== grip.source || !isHold(x));
        const held = c.effects.some(isHold);
        if (result.degree === 3 && !held && !condition(c, 'prone') && e.walks(c, 5).size > 1) c.turn.immediateMove = 'escape-stride';
        yield e.float(c, held ? 'Grip broken' : 'Free!', 'good');
      },
    };
  });
}
