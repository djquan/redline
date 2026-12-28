import type { Preview } from '../rules/actions';
import type { Creature } from '../rules/creature';

export function impactOf(c: Creature, p: Preview) {
  const changes = p.adjustments?.map(x => {
    if (x.kind === 'immune') return 'Immune to ' + x.type;
    if (x.kind === 'resist') return `Resists ${x.amount} ${x.type}`;
    return `Includes +${x.amount} from ${x.type}`;
  }) ?? [];
  if (p.kind === 'attack' && c.immune.includes('critical-hits')) changes.push('No critical hits');
  return changes.join(' · ');
}

export function expectedDamage(c: Creature, p: Preview) {
  const [hit, crit] = p.damage!;
  const normal = Math.round(hit);
  if (!crit) return p.adjustments?.some(x => x.kind === 'immune') ? 'No direct damage' : 'Little or no damage';
  if (p.onSave !== undefined) return `About ${normal} damage, ${Math.round(p.onSave)} on a save`;
  if (c.immune.includes('critical-hits')) return `About ${normal} damage`;
  return `About ${normal} damage, ${Math.round(crit)} on a critical`;
}
