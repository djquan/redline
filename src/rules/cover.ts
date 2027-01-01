import type { Action } from './actions';
import { type Creature, condition } from './creature';
import { SPELLS } from './data/spells';
import type { Encounter } from './encounter';
import { isEscape } from './escape';
import { type Pt, neighbors } from './grid';

export const takingCover = (c: Creature) => c.effects.find(f => f.id === 'cover');

export function nearCover(e: Encounter, at: Pt) {
  return neighbors(at).some(p => {
    const cell = e.grid.at(p);
    return cell?.cover || cell?.sight;
  });
}

export function coverAction(e: Encounter, c: Creature): Action {
  const active = takingCover(c);
  if (active && e.rules.coverDuration) return {
    id: 'leave-cover', name: 'Leave Cover', cost: 0, group: 'defend', aim: { kind: 'none' }, blocked: null,
    desc: 'End Take Cover for free without moving. Obstacles still give normal cover.' +
      (condition(c, 'hidden') ? ' Foes will spot you.' : ''),
    *run() {
      e.drop(c, 'cover');
      yield e.log(c.name + ' leaves cover', 'info');
    },
  };
  const low = e.rules.proneMovement && condition(c, 'prone');
  const terrain = nearCover(e, c.pos) || (e.rules.coverDuration && e.acrossCover(c).length > 0);
  const reflex = e.rules.areaCover ? 'Reflex against areas' : 'Reflex';
  const standing = e.rules.greaterCover ? '+2 AC and ' + reflex + ', or +4 across a low obstacle.' : '+2 AC and Reflex.';
  const prone = '+4 AC against ranged attacks. You stay off-guard.';
  const other = e.rules.areaCover ? ' +2 melee AC and Reflex against areas, or +4 across an obstacle.'
    : ' Normal cover still applies to other attacks and Reflex.';
  const cover = low ? prone + (terrain ? other : '') : standing;
  const duration = e.rules.coverDuration
    ? ' Ends when you attack, leave your square' + (low && !terrain ? ', stand' : '') + ' or fall unconscious.'
    : ' Lasts until you move or take a non-defensive action.' +
      (e.rules.seek ? ' Hide and Seek keep your cover.' : e.rules.stealth && terrain ? ' Hide keeps your cover.' : '');
  return {
    id: 'take-cover', name: 'Take Cover', cost: 1, group: 'defend', aim: { kind: 'none' }, desc: cover + duration,
    blocked: active ? 'Already in cover' : !terrain && !low ? 'Nothing to crouch behind' : null,
    *run() {
      const about = terrain && e.rules.coverDuration ? standing + ' While prone, +4 AC against ranged attacks.' : cover;
      e.apply(c, { id: 'cover', name: 'Taking cover', about: about + duration, source: c.id, good: true,
        ...(terrain ? { mods: [{ stat: e.rules.areaCover ? 'ac' : ['ac', 'ref'], type: 'circumstance', value: 2, label: 'taking cover' }] } : { note: 'prone' }) });
      yield e.log(c.name + ' takes cover. ' + cover, 'info');
    },
  };
}

/** Movement drops cover on actually leaving the square. Attacks do so on commitment. */
export function breaksCover(e: Encounter, a: Action) {
  if (e.rules.coverDuration) {
    if (a.spell) return SPELLS[a.spell]!.traits.includes('attack');
    return !!a.attack || !!a.bomb || isEscape(a.id) || ['trip', 'grapple', 'shove'].includes(a.id);
  }
  const defensive = a.group === 'defend' || (e.rules.spellShield && a.spell === 'shield');
  return !defensive && !(e.rules.stealth && (a.id === 'hide' || a.id === 'seek' || a.group === 'hero'));
}
