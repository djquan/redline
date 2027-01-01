import { type Creature, type HeldShield, isHero, shieldBroken } from './creature';
import type { Encounter, Flow } from './encounter';
import { castingLevel, spellRank } from './progression';

export const shieldHardness = (level: number) => 5 * Math.ceil(spellRank(level) / 2);

interface Block {
  name: string;
  blocked: number;
  detail: string;
}
type HeldBlock = Block & { action: 'block-held'; hp: number; broken: boolean };
type SpellBlock = Block & { action: 'block-spell' };
export type BlockOption = HeldBlock | SpellBlock;

function heldBlock(shield: HeldShield, damage: number): HeldBlock {
  const blocked = Math.min(shield.hardness, damage);
  const hp = Math.max(0, shield.hp - (damage - blocked));
  const broken = shieldBroken(shield, hp);
  const risk = !hp ? ' (shatters)' : broken ? ' (breaks)' : '';
  const detail = hp === shield.hp ? 'No wear' : `${shield.hp} → ${hp} HP${risk}`;
  return { action: 'block-held', name: shield.name, blocked, hp, broken, detail };
}

function* choose(e: Encounter, bearer: Creature, target: Creature, damage: number,
  held: HeldBlock | undefined, spell: SpellBlock | undefined): Flow<BlockOption | undefined> {
  if (held && spell && e.rules.spellShield) {
    const item = { ...held, detail: `${damage - held.blocked} through · ${held.detail}` };
    const preferSpell = spell.blocked > held.blocked || (held.broken && spell.blocked === held.blocked);
    const blocks: [BlockOption, BlockOption] = preferSpell ? [spell, item] : [item, spell];
    if (!isHero(bearer)) return blocks[0];
    const answer = yield { ask: { kind: 'reaction', id: bearer.id, name: 'Shield Block', prompt: `${damage} damage incoming. Choose one shield.`, blocks } };
    if (answer === true) return blocks[0];
    return typeof answer === 'object' ? blocks.find(b => b.action === answer.action) : undefined;
  }
  // Earlier fights offered the physical shield first, then the spell if declined.
  if (held) {
    const left = damage - held.blocked, ally = target !== bearer;
    const wear = left ? `${held.name} ${held.detail}.` : `${held.name} takes no damage.`;
    const prompt = `Block ${held.blocked} of ${damage} damage${ally ? ' to ' + target.name : ''}? ${left ? left + ' damage gets through. ' : ''}${wear}`;
    if (yield* e.ask(bearer, ally ? 'Guard Ally' : 'Shield Block', prompt)) return held;
  }
  if (spell) {
    const prompt = `${damage} damage incoming. Shield spell blocks ${spell.blocked}, leaving ${damage - spell.blocked}. Spend it for the fight?`;
    if (yield* e.ask(bearer, 'Shield Block', prompt)) return spell;
  }
}

export function* blockDamage(e: Encounter, bearer: Creature, target: Creature, damage: number, source: Creature | undefined,
  shield: HeldShield | undefined, magical = false): Flow<number> {
  const held = shield && heldBlock(shield, damage);
  const hardness = e.rules.spellShield ? shieldHardness(castingLevel(bearer)) : 5;
  const blocked = Math.min(hardness, damage);
  const spell: SpellBlock | undefined = magical ? {
    action: 'block-spell', name: 'Shield spell', blocked, detail: `${damage - blocked} through · Spell spent for the fight`,
  } : undefined;
  const pick = yield* choose(e, bearer, target, damage, held, spell);
  if (!pick) return damage;
  e.spendReaction(bearer);
  const event = { t: 'block', id: bearer.id, target: target.id, amount: pick.blocked, ...(source && { source: source.id }) } as const;
  if (pick.action === 'block-spell') {
    e.drop(bearer, 'shield-spell');
    bearer.used.add('shield-spell');
    yield { event: { ...event, magic: true } };
    yield e.log(`${bearer.name}’s Shield spell absorbs ${blocked}`, 'good');
  } else if (shield) {
    shield.hp = pick.hp;
    if (pick.broken) shield.raised = false;
    yield { event };
    const wear = !pick.hp ? ', which shatters' : pick.broken ? ', which breaks' : '';
    yield e.log(`${bearer.name} blocks ${pick.blocked} with the ${pick.name.toLowerCase()}${wear}`, 'good');
  }
  return damage - pick.blocked;
}
