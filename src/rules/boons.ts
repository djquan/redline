import type { Creature } from './creature';

/** Something a hero picks up partway down the line. Most of them teach a new trick rather than add a number. */
export interface Boon { name: string; text: string; fits: (c: Creature) => boolean; grant: (c: Creature) => void }
const melee = (c: Creature) => c.attacks.some((a) => a.melee && a.hand === 'main');
const feat = (id: string, name: string, text: string, also: (c: Creature) => boolean = () => true): Boon => ({ name, text, fits: (c) => !c.feats.has(id) && also(c), grant: (c) => { c.feats.add(id); } });

const KIT_MEDICINE = 7;

export const BOONS: Record<string, Boon> = {
  whistle: feat('reactive-strike', 'Station Master’s Whistle', 'Reactive Strike: hit a foe in reach who moves, shoots, or casts.', melee),
  boots: { name: 'Express Boots', text: '+10 feet of Speed.', fits: () => true, grant: (c) => { c.speed += 10; } },
  dash: feat('sudden-charge', 'Rush Hour', 'Sudden Charge: two Strides and a Strike for two actions.', melee),
  coat: feat('nimble-dodge', 'Turnstile Coat', 'Nimble Dodge: +2 AC against one attack, as a reaction.'),
  maul: feat('vicious-swing', 'Third Rail Spike', 'Vicious Swing: two actions for a Strike with an extra weapon die.', melee),
  kit: { name: 'Conductor’s First Aid Kit', text: `Battle Medicine: patch up a friend mid-fight, with Medicine at least +${KIT_MEDICINE}.`, fits: (c) => !c.feats.has('battle-medicine'), grant: (c) => { c.feats.add('battle-medicine'); c.skills.medicine = Math.max(c.skills.medicine, KIT_MEDICINE); } },
  sneer: feat('youre-next', 'Rider’s Glare', 'You’re Next: drop a foe and Demoralize another as a reaction.'),
  token: { name: 'Lucky Token', text: '+1 to hit with weapons and spells.', fits: () => true, grant: (c) => { for (const a of [...c.attacks, ...(c.altAttacks ?? [])]) a.bonus++; if (c.caster) c.caster.attack++; } },
  spark: { name: 'Live Wire', text: 'Weapon Strikes deal 1d4 extra electricity damage.', fits: melee, grant: (c) => { for (const a of [...c.attacks, ...(c.altAttacks ?? [])]) a.extra = [...(a.extra ?? []), { dice: '1d4', type: 'electricity' }]; } },
  vest: { name: 'Safety Vest', text: '+6 Hit Points.', fits: () => true, grant: (c) => { c.maxHp += 6; c.hp += 6; } },
  transfer: { name: 'Transfer Slip', text: '+1 spell DC, so spells are harder to resist.', fits: (c) => !!c.caster && c.caster.spells.length > 0, grant: (c) => { c.caster!.dc++; } },
};
