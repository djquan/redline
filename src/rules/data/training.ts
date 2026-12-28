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

export function trainingFor(b: { cls: string; level?: number }) {
  return (b.level ?? 1) >= TRAINING_LEVEL ? TRAINING[b.cls] : undefined;
}
