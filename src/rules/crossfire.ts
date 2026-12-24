import type { Action } from './actions';
import { type Creature, alive, canAct, condition, isHero } from './creature';
import type { Encounter } from './encounter';
import { opposite } from './grid';

const description = 'Call out a foe within 30 feet. Another hero gets +1 to their next Strike against it, or +3 from the opposite side. Ends after one attempt or when your next turn starts.';

function across(e: Encounter, caller: Creature, ally: Creature, foe: Creature, at = ally.pos) {
  return e.cells(caller).some(a => e.cells(ally, at).some(b => opposite(a, b, foe.pos, e.space(foe))));
}

/** Read the angle at attack time. Walking to a better square can improve a pending signal. */
export function crossfireBonus(e: Encounter, attacker: Creature, target: Creature, at = attacker.pos) {
  const mark = target.effects.find(x => x.id === 'crossfire');
  if (!mark || mark.source === attacker.id || !isHero(attacker)) return 0;
  const caller = e.get(mark.source);
  if (!alive(caller)) return 0;
  return across(e, caller, attacker, target, at) ? 3 : 1;
}

export function crossfire(e: Encounter, c: Creature): Action {
  const friends = e.allies(c).filter(x => isHero(x) && canAct(x));
  return {
    id: 'crossfire', name: 'Crossfire', group: 'strike', cost: 1, desc: description,
    blocked: c.turn.free.has('crossfire') ? 'Already called this turn' : !friends.length ? 'No ready teammate' : condition(c, 'blinded') ? 'Blinded' : null,
    aim: { kind: 'creature', count: 1, why: target => {
      if (target.side === c.side || !alive(target)) return 'Choose a standing foe';
      if (target.effects.some(x => x.id === 'crossfire')) return 'Already called';
      if (e.gap(c, target) > 30) return 'Out of range';
      if (!e.sees(c, target) || e.hiddenFrom(target, c)) return 'You can’t see them';
      return null;
    } },
    effect: target => {
      const set = friends.filter(x => across(e, c, x, target)).map(x => x.name);
      return set.length ? `+3 from here for ${set.join(', ')}. Other angles give +1.` : '+1 now. Move a teammate opposite you for +3.';
    },
    run: function* (t) {
      const target = e.get(t.creatures![0]!);
      c.turn.free.add('crossfire');
      e.apply(target, { id: 'crossfire', source: c.id, name: `Crossfire with ${c.name}`, about: description, expires: { when: 'start', who: c.id, turns: 1 } });
      yield e.log(`${c.name} calls out ${target.name} for Crossfire`, 'turn');
      yield e.float(target, 'Crossfire', 'bad');
    },
  };
}
