import { SPELLS } from './spells';

/** Class actions the party picks up halfway through the four transfers. */
export const TRAINING_LEVEL = 5;

export interface Training {
  id: string;
  name: string;
  tab: 'Attack' | 'Move' | 'Magic';
  cost: 0 | 1 | 2 | 3;
  text: string;
}

function magic(id: string): Training {
  const spell = SPELLS[id]!;
  return { id, name: spell.name, tab: 'Magic', cost: spell.forms[0]!.actions, text: spell.desc };
}

export const TRAINING: Record<string, Training> = {
  wizard: magic('gravity-well'),
  cleric: magic('dawn-bell'),
  bard: magic('miss-a-beat'),
  courier: { id: 'chain-letter', name: 'Chain Letter', tab: 'Attack', cost: 0,
    text: 'Build Momentum, then double your bonus and send the original die to each friend you can see within 15 feet. Each delivery lasts for one hit.' },
  ranger: { id: 'reel-in', name: 'Reel In', tab: 'Attack', cost: 1,
    text: 'Use Hunt Prey first. Pull your prey up to 15 feet from within 30. They’re grabbed until they Escape, you move or your next turn starts.' },
  rogue: { id: 'light-fingers', name: 'Light Fingers', tab: 'Attack', cost: 1,
    text: 'Take a fare from an adjacent foe. They lose their reaction and stay off-guard until your next turn. Keep 1–4 silver if you win in Story.' },
  fighter: { id: 'drive-back', name: 'Drive Back', tab: 'Attack', cost: 1,
    text: 'Strike and push your target 10 feet on a hit. If the way is blocked, they fall prone.' },
};

/** Optional seventh-level refinements of a move the player already knows. */
export const SPECIALTIES: Record<string, { id: string; name: string; text: string }> = {
  fighter: { id: 'pile-driver', name: 'Pile Driver', text: 'When a wall or another creature stops Drive Back short, the target takes 12 bludgeoning damage.' },
  rogue: { id: 'stolen-second', name: 'Stolen Second', text: 'Light Fingers costs no actions. Your victim also loses one action next turn.' },
  ranger: { id: 'trip-line', name: 'Trip Line', text: 'Reel In knocks your prey prone. They stay down even if you let go.' },
  courier: { id: 'priority-mail', name: 'Priority Mail', text: 'Chain Letter gives you and each recipient +2 status to hit while holding that Momentum.' },
};

export function technique(cls: string, feats: ReadonlySet<string>): Training {
  const base = TRAINING[cls]!, extra = SPECIALTIES[cls];
  if (!extra || !feats.has(extra.id)) return base;
  return { ...base, cost: extra.id === 'stolen-second' ? 0 : base.cost, text: base.text + ' ' + extra.text };
}

export function trainingFor(b: { cls: string; level?: number; learned?: string[] }) {
  if ((b.level ?? 1) < TRAINING_LEVEL) return;
  return b.learned?.length ? technique(b.cls, new Set(b.learned)) : TRAINING[b.cls];
}
