import type { Action } from '../rules/actions';
import { recipients } from '../rules/courier';
import type { Creature } from '../rules/creature';
import type { Encounter } from '../rules/encounter';

/** Once the diamonds are gone, still offer free moves with an immediate use.
 * Saving a spell for later or spending a Hero Point needn't hold up every turn. */
export function freeMove(e: Encounter, c: Creature, a: Action) {
  if (a.blocked || a.cost || (a.group !== 'class' && a.group !== 'move' && a.group !== 'item')) return false;
  if (a.id === 'chain-letter') return recipients(e, c).length > 0;
  const { aim } = a;
  if (aim.kind === 'creature') return e.creatures.some(x => !x.dead && !aim.why(x));
  if (aim.kind === 'move') return [...aim.walks().values()].some(w => w.cost > 0);
  return true;
}
