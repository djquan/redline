import type { Tale } from './world';

export const loads = ['flock', 'seed', 'plates'] as const;
export type Load = typeof loads[number];

export function markedLoad(tale: Tale) {
  return loads.find(k => tale.flags.includes('high-' + k));
}

export const directions: Record<Load, string> = {
  flock: 'Three ewes, above the ridge. Good thing I brought my best whistle. It’s got a pea in it.',
  seed: 'I see where you buried the boxes. I’ve got six labels and a pencil. Tell me the names again, slowly.',
  plates: 'Linn’s loft. I know the one. What do you think she’s given me to pack the glass in? A whole box of stockings.',
};

export const hillNews: Record<Load, string> = {
  flock: 'Pella found all three ewes where you marked the map. We’ve got two lambs on the green now. One will come to a whistle.',
  seed: 'They dug up the seed boxes at Low Fell. Early Sunday won first prize at the fair. They gave me one in a paper bag.',
  plates: 'Pella found the glass safe in the loft. Linn’s hung all nine pictures of the dog in the station. He’s blurred in every one.',
};
