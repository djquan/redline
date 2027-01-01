import { chargedWeapon, surgeSummary } from './weapon-spells';
import { takingCover } from './cover';
import type { Action } from './actions';
import { signed } from './core';
import { type Attack, type Creature, alive, condition, needsReload } from './creature';
import type { Encounter, Flow } from './encounter';
import type { Pt } from './grid';

const surge = (c: Creature, weapon: Attack) => chargedWeapon(c) === weapon ? ' ' + surgeSummary(c) + '.' : '';
const within = (e: Encounter, c: Creature, weapon: Attack, target: Creature) =>
  weapon.melee ? e.inReach(c, target, weapon.reach) : e.gap(c, target) <= weapon.range! && e.sees(c, target);

/** Watch a person, including yourself. The foe still has to be within the weapon's reach when it closes. */
export function watch(e: Encounter, c: Creature, weapon: Attack): Action {
  const desc = 'Watch yourself or a friend. When a foe runs up beside them, use your reaction to Strike it in range. Your attack penalty applies. Lasts until your next turn.';
  return {
    id: 'watch', name: 'Keep Watch', cost: 1, group: 'strike', desc,
    blocked: !e.canReact(c) ? 'No reaction' : needsReload(weapon, c.loaded) ? 'Not loaded' : c.effects.some(x => x.id === 'watch') ? 'Already watching' : null,
    aim: { kind: 'creature', count: 1, why: x =>
      x.side !== c.side || !alive(x) ? 'Choose yourself or a standing friend' : within(e, c, weapon, x) ? null : 'Out of reach' },
    effect: x => `Use ${weapon.name} when a foe runs up to ${x === c ? 'you' : x.name} (within ${weapon.range ?? weapon.reach} feet of you).` + surge(c, weapon),
    run: function* (t) {
      const ward = e.get(t.creatures![0]!);
      const name = ward === c ? 'On watch' : `Watching ${ward.name}`;
      e.apply(c, { id: 'watch', name, source: ward.id, note: weapon.id, good: true, about: desc, expires: { when: 'start', who: c.id, turns: 1 } });
      yield e.log(`${c.name} watches ${c === ward ? 'the approach' : ward.name} with ${weapon.name}`, 'turn');
      yield e.float(c, 'On watch', 'good');
    },
  };
}

export function* intercept(e: Encounter, watcher: Creature, mover: Creature, from: Pt): Flow {
  const held = watcher.effects.find(x => x.id === 'watch');
  if (!held || !e.canReact(watcher) || condition(watcher, 'restrained')) return;
  const ward = e.get(held.source);
  if (!alive(ward) || e.inReach(mover, ward, 5, from) || !e.inReach(mover, ward, 5)) return;
  const weapon = watcher.attacks.find(a => a.id === held.note);
  if (!weapon || needsReload(weapon, watcher.loaded) || !within(e, watcher, weapon, mover)) return;
  if (watcher.effects.some(x => x.id === 'pacified' && x.source === mover.id)) return;
  const map = e.mapPenalty(watcher, weapon, mover);
  const question = `${mover.name} closes on ${ward === watcher ? 'you' : ward.name}. Strike with ${weapon.name}${map ? ` at ${signed(map)}` : ''}?`;
  const warning = e.rules.coverDuration && takingCover(watcher) ? ' This ends Take Cover.' : '';
  if (!(yield* e.ask(watcher, 'Keep Watch', question + surge(watcher, weapon) + warning))) return;
  e.spendReaction(watcher);
  yield e.log(`${watcher.name} intercepts ${mover.name}`, 'turn');
  yield* e.strike(watcher, weapon, mover, { reaction: true, map });
}
