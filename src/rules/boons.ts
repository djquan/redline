import { MASTERWORKS } from './masterworks';
import { parseDice } from './core';
import type { Creature } from './creature';
import { SPELLS, type Spell } from './data/spells';

/** Something a hero picks up partway down the line. Most of them teach a new trick rather than add a number. */
export interface Boon { storyOnly?: boolean; name: string; text: string; fits: (c: Creature) => boolean; /** Higher for whoever gets the most out of it. */ suits: (c: Creature) => number; grant: (c: Creature) => void; /** The feat it teaches, if that is all it does. */ teaches?: string }
const melee = (c: Creature) => c.attacks.some((a) => a.melee && a.hand === 'main');
const swing = (c: Creature) => Math.max(...c.attacks.filter((a) => a.melee && a.hand === 'main').map((a) => a.bonus + parseDice(a.dice).faces / 2));
const sly = (a: Creature['attacks'][number]) => a.hand !== 'body' && (a.range !== undefined || a.traits.includes('agile') || a.traits.includes('finesse'));
const feat = (id: string, name: string, text: string, suits: Boon['suits'], also: (c: Creature) => boolean = () => true): Boon => ({ name, text, suits, teaches: id, fits: (c) => !c.feats.has(id) && also(c), grant: (c) => { c.feats.add(id); } });

const casts = (ok: (s: Spell) => boolean) => (c: Creature) => !!c.caster && [...c.caster.spells, ...c.caster.cantrips, ...(c.caster.classSpells ?? []), ...(c.caster.font ? [c.caster.font.spell] : [])].some((id) => ok(SPELLS[id]!));

const KIT_MEDICINE = 7;

export const BOONS: Record<string, Boon> = {
  ...MASTERWORKS,
  skipper: { ...feat('skipper', 'Hopscotch Pin', 'Your first Stand each turn is free and safe from reactions while you still have an action.', c => -c.saves.ref), storyOnly: true },
  doorstop: { ...feat('doorstop', 'Sylvie’s Doorstop', 'You can’t be pushed or pulled, even toward pits and fires.', c => -c.saves.ref), storyOnly: true },
  'mail-tube': { ...feat('send-medicine', 'Blue Mail Tube', 'Send Medicine under Gear. Once a fight, spend one action to restore 6 HP to yourself or a friend in sight within 30 feet.', c => c.speed), storyOnly: true },
  quilt: { ...feat('patchwork', 'Patchwork Quilt', 'When you restore HP to yourself or a friend, they get +2 status to AC until your next turn.', c => c.skills.medicine), storyOnly: true },
  'green-laces': { ...feat('green-laces', 'Signal Green Laces', 'Your first Step each turn is free while you still have an action.', c => -c.speed), storyOnly: true },
  radio: { ...feat('call-ahead', 'Rosa’s Pocket Radio', 'Call Ahead under Gear. Once a fight, spend one action to give yourself or an ally one extra action next turn.', c => c.speed), storyOnly: true },
  thermos: { ...feat('hot-tea', 'Della’s Thermos', 'After each win, recover an extra 4 HP, up to full health.', c => c.maxHp), storyOnly: true },
  coil: { ...feat('spare-coil', 'Frank’s Spare Coil', 'Absorb up to 5 damage the first time you would take damage each fight.', c => -c.ac), storyOnly: true },
  compass: { name: 'Cleo’s Compass', text: '+3 initiative. Move through rubble and undergrowth at full speed.', storyOnly: true, fits: () => true, suits: c => -c.speed,
    grant: c => { c.initiative += 3; c.feats.add('rock-runner'); c.feats.add('wildwood-halfling'); } },
  'front-key': { ...feat('open-house', 'Front Door Key', 'Open House under Gear. Once a fight, give yourself or an ally within 30 feet +2 status to AC and saves until your next turn.', () => 0), storyOnly: true },
  'back-stair-key': { ...feat('out-the-back', 'Back Stair Key', 'Out the Back under Move. Once a fight, move up to 15 feet without provoking reactions.', () => 0), storyOnly: true },
  band: { name: 'Sixpence’s Band', text: 'Roll twice and keep the better die on your first Strike or spell attack each fight.', storyOnly: true, fits: () => true, suits: c => c.initiative,
    grant: c => { c.effects.push({ id: 'sure-strike', source: c.id, name: 'Sixpence’s Band', good: true, about: 'Roll the next attack twice and ignore concealment.' }); } },
  wraps: { name: 'Mae’s Wraps', text: 'Resist 2 bludgeoning, piercing and slashing damage.', storyOnly: true, fits: () => true, suits: c => -c.ac,
    grant: c => { for (const t of ['bludgeoning', 'piercing', 'slashing'] as const) c.resist[t] = Math.max(2, c.resist[t] ?? 0); } },
  tiffin: { ...feat('share-supper', 'Tomas’s Lunch Tin', 'Share Supper under Gear. Once a fight, heal yourself or an adjacent ally for 1d8+5 HP.', c => c.speed), storyOnly: true },
  'fox-stitch': { ...feat('fox-stitch', 'Fox Stitch', 'Once a fight, when you recover from 0 HP or heal an ally from 0 HP, the revived hero stands for free without provoking reactions unless held.', c => c.skills.medicine), storyOnly: true },
  'last-match': { ...feat('last-match', 'Pike’s Last Match', 'Once a fight, dazzle the first foe whose Strike damages you until the end of their turn.', c => -c.ac), storyOnly: true },
  earpiece: { name: 'Lou’s Earpiece', text: '+2 to initiative and +1 to Will saves.', storyOnly: true, fits: () => true, suits: () => 0, grant: c => { c.initiative += 2; c.saves.will++; } },
  'half-ticket': { ...feat('change-places', 'Half a Ticket', 'Change Places under Gear. Once a fight, trade squares with a Small or Medium foe within 20 feet for one action.', c => -c.speed), storyOnly: true },
  reins: { name: 'Miss May’s Bell', text: '+2 to initiative and +5 feet of Speed.', storyOnly: true, fits: () => true, suits: () => 0, grant: c => { c.initiative += 2; c.speed += 5; } },
  minute: { ...feat('borrowed-minute', 'A Minute to Spare', 'Once a fight, wind the watch under Gear with one action left. Spend a Hero Point to get a second action.', () => 0), storyOnly: true },
  whistle: feat('reactive-strike', 'Station Master’s Whistle', 'Reactive Strike: hit a foe in reach who moves, shoots, or casts.', swing, melee),
  boots: { name: 'Express Boots', text: '+10 feet of Speed.', fits: () => true, suits: (c) => -c.speed, grant: (c) => { c.speed += 10; } },
  dash: feat('sudden-charge', 'Rush Hour', 'Sudden Charge: two Strides and a Strike for two actions.', swing, melee),
  coat: feat('nimble-dodge', 'Turnstile Coat', 'Nimble Dodge: +2 AC against one attack, as a reaction.', (c) => -c.ac),
  maul: feat('vicious-swing', 'Third Rail Spike', 'Vicious Swing: two actions for a Strike with an extra weapon die.', swing, melee),
  kit: { name: 'Conductor’s First Aid Kit', text: `Battle Medicine: patch up a friend mid-fight with a free hand and at least +${KIT_MEDICINE} Medicine.`, fits: (c) => !c.feats.has('battle-medicine') && (c.freeHand || !!c.altFreeHand), suits: (c) => c.skills.medicine, grant: (c) => { c.feats.add('battle-medicine'); c.skills.medicine = Math.max(c.skills.medicine, KIT_MEDICINE); } },
  sneer: feat('youre-next', 'Rider’s Glare', 'You’re Next: drop a foe and Demoralize another as a reaction.', (c) => c.skills.intimidation),
  token: { name: 'Lucky Token', text: '+1 to hit with weapons and spells.', fits: () => true, suits: (c) => Math.max(...c.attacks.map((a) => a.bonus)), grant: (c) => { for (const a of [...c.attacks, ...(c.altAttacks ?? [])]) a.bonus++; if (c.caster) c.caster.attack++; } },
  spark: { name: 'Live Wire', text: 'Strikes deal 1d4 extra electricity damage.', fits: () => true, suits: (c) => Math.max(...c.attacks.map((a) => a.bonus)) - (c.caster ? 5 : 0), grant: (c) => { for (const a of [...c.attacks, ...(c.altAttacks ?? [])]) a.extra = [...(a.extra ?? []), { dice: '1d4', type: 'electricity' }]; } },
  vest: { name: 'Safety Vest', text: '+6 Hit Points.', fits: () => true, suits: (c) => -c.maxHp, grant: (c) => { c.maxHp += 6; c.hp += 6; } },
  transfer: { name: 'Transfer Slip', text: '+1 spell DC, so spells are harder to resist.', fits: (c) => !!c.caster && c.caster.spells.length > 0, suits: (c) => c.caster!.spells.length, grant: (c) => { c.caster!.dc++; } },
  deadman: feat('orc-ferocity', 'Dead Man’s Handle', 'Once a fight, stay up at 1 HP when a blow would drop you. It still leaves a wound.', (c) => -c.maxHp),
  scratcher: feat('halfling-luck', 'Scratch-Off Ticket', 'Once a fight, reroll a saving throw you just failed.', (c) => -(c.saves.fort + c.saves.ref + c.saves.will)),
  punch: feat('exacting-strike', 'Ticket Punch', 'Exacting Strike: a follow-up that costs you no accuracy if it misses.', swing, melee),
  shoulder: feat('tumble-behind', 'Sharp Elbows', 'Tumble Through a foe and it’s off-guard to your next attack.', (c) => c.skills.acrobatics),
  blindspot: feat('sneak-attack', 'Blind Spot Mirror', '1d6 extra damage to off-guard foes, with agile, finesse, or ranged weapons.', (c) => Math.max(...c.attacks.filter(sly).map((a) => a.bonus)), (c) => c.attacks.some(sly)),
  overhead: feat('reach-spell', 'Overhead Wire', 'Reach Spell: one action, and your next spell reaches 30 feet further.', (c) => c.caster!.cantrips.length + c.caster!.spells.length, (c) => !!c.caster),
  badge: { name: 'Transit Authority Badge', text: '+1 to every saving throw.', fits: () => true, suits: (c) => -(c.saves.fort + c.saves.ref + c.saves.will), grant: (c) => { for (const s of ['fort', 'ref', 'will'] as const) c.saves[s]++; } },
  lantern: { name: 'Track Lantern', text: 'Darkvision: you never miss for want of light.', fits: (c) => c.vision === 'normal', suits: (c) => Math.max(...c.attacks.map((a) => a.bonus)), grant: (c) => { c.vision = 'darkvision'; } },
  umbrella: feat('snagging-strike', 'Lost Umbrella', 'Snagging Strike: a hit that leaves the foe off-guard to you, if you have a hand free.', swing, (c) => melee(c) && c.freeHand),
  gloves: feat('healing-hands', 'Night Nurse’s Gloves', 'Heal spells roll d10s instead of d8s.', (c) => c.caster!.dc, casts((s) => s.id === 'heal')),
  exits: feat('widen-spell', 'Emergency Exit Map', 'Widen Spell: one action, and your next cone or large burst covers 5 more feet.', (c) => c.caster!.dc, casts((s) => s.forms.some(({ target: t }) => t.kind === 'cone' || (t.kind === 'burst' && t.radius >= 10)))),
};

/** Only these finds are dealt on a ride. Their order is part of the seed. */
export const FINDS = Object.keys(BOONS).filter(id => !BOONS[id]!.storyOnly);
