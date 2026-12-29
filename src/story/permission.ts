import type { Tale } from './world';

export type Permission = {
  kind: 'cancel' | 'glasses' | 'nico';
  signed: string;
  answered: boolean;
};

export function permission(t: Tale): Permission | undefined {
  const has = (flag: string) => t.flags.includes(flag);
  const answered = has('cake-paper') && has('nine-today');
  if (has('slip-cancel')) return { kind: 'cancel', signed: has('sutter-heard') ? 'Amos Sutter' : 'Miss Keene', answered };
  if (has('slip-glasses')) return { kind: 'glasses', signed: 'Birdie Bell', answered };
  if (has('slip-nico')) return { kind: 'nico', signed: 'Nico Park', answered };
}

export function paperText(p: Permission) {
  if (p.kind === 'cancel') return p.signed + ' cancelled the pickups for the next thirty children. Ada’s copy has a red stamp beside the time.';
  if (p.kind === 'nico') return 'Nico wrote to Ada on the back of the lunch menu. “I got off the train. You don’t have to get on.”';
  return 'Birdie copied the spectacles on either side of the B. “Dad signed for my trip. He never signed for yours.”';
}

export function paperAnswer(p: Permission) {
  if (p.kind === 'cancel') return 'Ada borrows the red pencil. Under INSTRUCTIONS FOR THE DRIVER she writes STAY FOR CAKE.';
  if (p.kind === 'nico') return 'Under Nico’s note, Ada writes, “I’ll save you a piece. Which end do you like?” She draws an arrow to the bit with the most icing.';
  return 'Ada draws a pair of her own underneath Birdie’s. Round frames. A nine in each lens.';
}
