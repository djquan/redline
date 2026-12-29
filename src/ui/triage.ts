import { actionsFor } from '../rules/actions';
import { type Creature, canAct, deathAt, has, isHero, recoveryDC } from '../rules/creature';
import type { Encounter } from '../rules/encounter';
import { h } from './dom';

/** Only recommend aid the current hero can actually deliver with the actions they have left. */
function firstOption(e: Encounter, patient: Creature) {
  const c = e.active;
  if (!c || !isHero(c) || !canAct(c)) return null;
  const legal = actionsFor(e, c).filter(a => !a.blocked && a.aim.kind === 'creature' && !a.aim.why(patient));
  const action = legal.find(a => a.id === 'signature' && (c.teacher ?? c.id) === 'brannoch')
    ?? legal.find(a => a.id === 'emergency-parcel')
    ?? legal.find(a => a.id === 'send-medicine' || a.id === 'share-supper')
    ?? legal.find(a => a.spell === 'heal' || a.spell === 'soothe')
    ?? legal.find(a => a.id === 'item:healing-potion' || a.id === 'item:elixir-of-life')
    ?? legal.find(a => a.id === 'battle-medicine')
    ?? legal.find(a => a.id === 'first-aid');
  if (!action) return null;
  const tab = action.spell ? 'Magic' : action.group === 'item' ? 'Gear' : action.group === 'class' ? 'Attack' : 'Skills';
  return `${c.name} can help now. ${tab} → ${action.name} (${action.cost} action${action.cost === 1 ? '' : 's'}).`;
}

export function triage(e: Encounter, patient: Creature, lamp?: HTMLButtonElement) {
  if (!isHero(patient) || patient.hp > 0) return null;
  if (patient.dead) return h('p', { class: 'bad triage' }, h('b', {}, 'Dead'), ' · Cannot be healed in this fight.');
  const check = patient.dying ? `Dying ${patient.dying} of ${deathAt(patient)} · Recovery DC ${recoveryDC(patient)}${has(patient, 'toughness') ? ' · Toughness' : ''}` : 'Stable · Unconscious';
  return h('section', { class: 'triage' },
    h('b', {}, check), lamp,
    h('p', {}, patient.dying ? `Check at the start of their turn. Wounded ${patient.wounded}. First Aid can stabilize them. Healing wakes them.` : 'No more recovery checks. Restore at least 1 HP to wake them.'),
    !lamp && h('p', {}, firstOption(e, patient) ?? 'A friend beside them can give them a healing potion if they have one.'));
}
