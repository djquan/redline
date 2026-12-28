/** Class actions the party picks up halfway through the four transfers. */
export const TRAINING_LEVEL = 5;

export interface Training {
  id: string;
  name: string;
  tab: 'Attack' | 'Move' | 'Magic';
  cost: 0 | 1 | 2 | 3;
  text: string;
}

export const TRAINING: Record<string, Training> = {
  fighter: { id: 'drive-back', name: 'Drive Back', tab: 'Attack', cost: 1,
    text: 'Strike and push your target 10 feet on a hit. If the way is blocked, they fall prone.' },
};

export function trainingFor(b: { cls: string; level?: number }) {
  return (b.level ?? 1) >= TRAINING_LEVEL ? TRAINING[b.cls] : undefined;
}
