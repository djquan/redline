import type { Build, Hands } from '../rules/character';
import { type Attack, type Creature, type HeldShield, attackLimit } from '../rules/creature';
import { ARMORS, CONSUMABLES } from '../rules/data/gear';
import { h, signed } from './dom';
import { gearArt } from './gearArt';
import { pairedCopy } from './words';

const piece = (id: string, name: string, ...details: string[]) =>
  h('div', { class: 'kit-piece', 'data-piece': id }, gearArt(id),
    h('div', { class: 'pack-info' }, h('b', {}, name), details.map(text => h('p', {}, text))));

/** Read both sets from the equipped creature. Its dice, accuracy and extra
 * damage already include training, two-handed grips and the party's finds. */
function handSet(hands: Hands, attacks: Attack[], shield: HeldShield | undefined, hunts: boolean) {
  const weapon = (id: string, hand: Attack['hand'], pair = false) => {
    const strike = attacks.find(a => a.id === hand + ':' + id)!;
    const thrown = attacks.find(a => a.id === strike.id + ':thrown');
    const details = [signed(strike.bonus) + ' to hit', strike.dice + ' ' + strike.type];
    if (strike.range) details.push('up to ' + attackLimit(strike) + ' ft');
    else if (strike.reach > 5) details.push(strike.reach + ' ft reach');
    const lines = [details.join(' · ')];
    if (thrown) {
      const damage = thrown.dice === strike.dice ? '' : ' · ' + thrown.dice + ' ' + thrown.type;
      lines.push(`Throw ${signed(thrown.bonus)}${damage} · up to ${attackLimit(thrown)} ft`);
    }
    const range = strike.range ?? thrown?.range;
    if (range) {
      const prey = !hunts ? '' : thrown ? ' · none against your prey' : ` · ${range * 2} ft against your prey`;
      lines.push('Range penalty beyond ' + range + ' ft' + prey);
    }
    if (strike.extra?.length) lines.push('Also deals ' + strike.extra.map(x => x.dice + ' ' + x.type).join(' and '));
    if (strike.reload) lines.push(`Reload · ${strike.reload} action`);
    if (strike.volley) lines.push(`−2 to hit within ${strike.volley} ft`);
    return piece(id, strike.name + (pair ? ' ×2' : ''), ...lines);
  };
  const paired = hands.off === hands.main && attacks.some(a => !a.id.endsWith(':thrown') && pairedCopy(a, attacks));
  const row = weapon(hands.main, hands.main === 'fist' ? 'body' : 'main', paired);
  const second = shield
    ? piece(shield.id, shield.name, `+${shield.ac} AC when raised · Hardness ${shield.hardness} · ${shield.maxHp} HP`)
    : hands.off && !paired ? weapon(hands.off, 'off') : null;
  return h('div', { class: 'kit-set' }, row, second);
}

export function fieldKit(b: Build, c: Creature, supplies: Creature['items']) {
  const armor = ARMORS[b.armor]!, hunts = c.feats.has('hunt-prey');
  const kit = Object.entries(supplies).flatMap(([id, count]) => {
    const item = CONSUMABLES[id]!;
    return count > 0 ? [piece(id, item.name + ' ×' + count, item.desc)] : [];
  });
  return h('div', { class: 'field-kit' },
    h('h3', {}, 'Carried gear'),
    piece(armor.id, armor.name, `+${armor.ac} AC · Dexterity up to +${armor.dexCap}`),
    h('h4', {}, 'In hand'), handSet(b.hands, c.attacks, c.shield, hunts),
    b.altHands && c.altAttacks && [
      h('h4', {}, 'Second set', h('small', {}, 'Gear → Swap Weapons · 1 action')),
      handSet(b.altHands, c.altAttacks, c.altShield, hunts),
    ],
    h('h3', {}, 'Supplies for each fight'),
    kit.length ? kit : h('p', {}, 'No consumables.'));
}
