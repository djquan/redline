import { SeededRng } from '../rules/core';
import type { Look } from '../rules/look';

export type Answer = 'keep' | 'return';
export interface Claim { item: string; answer?: Answer }
interface Owner {
  name: string;
  look: Look;
  property: string[];
  gift: string;
  tag: string;
  offer: string;
  reply: Record<Answer, string>;
  after: Record<Answer, string>;
}

export const owners: Owner[] = [
  {
    name: 'Della Moss', gift: 'thermos', property: ['kit', 'gloves', 'coat', 'umbrella', 'vest', 'boots'],
    look: { body: 'Rogue', skin: '#7f513b', hair: '#e0cdc3', cloth: '#4a887e', accent: '#f5ce83', scale: 1, headgear: false, cape: false, features: ['satchel'] },
    tag: 'Ward 6. Please ask for Della at the end of visiting hours.',
    offer: '“See that crooked red cross? My little girl puts one on all my things. I can take it back now, if you like. I’ll trade you my flask. The tea’s still hot.”',
    reply: {
      return: 'Della traces the little cross with her thumb. “She can stitch a perfectly good one now. I won’t let her fix this one.”',
      keep: '“Wear it out, then.” Della makes you hold still while she puts one last stitch in the tag.',
    },
    after: {
      return: 'At Fort Totten a woman in scrubs tops up your flask. She has Della’s eyes. “Mum says you take two sugars.”',
      keep: 'A woman in scrubs spots the crooked cross. “I was five,” she says, and shows you a perfect one on her sleeve.',
    },
  },
  {
    name: 'Frank Calder', gift: 'coil', property: ['spark', 'maul', 'lantern', 'overhead', 'deadman', 'punch', 'whistle'],
    look: { body: 'Knight', skin: '#c48558', hair: '#462c26', cloth: '#454e74', accent: '#dd8838', scale: 1, headgear: false, cape: false, features: ['beard'] },
    tag: 'If found, try the man fixing the clock. He’ll be there a while.',
    offer: '“My boy’s on his first night shift. I told him I’d leave this in his locker. He’ll manage without it, but if you can spare it, this coil’s saved my hide twice.”',
    reply: {
      return: 'Frank slips it into locker 17. He tries to write a note on the back of a receipt. In the end he draws a little fist with its thumb up.',
      keep: '“Fair enough. I’ll go with him.” He gets down off the ladder. The clock immediately loses a minute.',
    },
    after: {
      return: 'Frank’s boy meets you at the gate. He’s drawn a little thumbs-up on the back of his glove.',
      keep: 'Frank and his boy are at the gate. “All I did was hold the ladder,” says Frank. His boy gives you a long look.',
    },
  },
  {
    name: 'Cleo Park', gift: 'compass', property: ['badge', 'blindspot', 'exits', 'token', 'transfer', 'scratcher'],
    look: { body: 'Rogue', skin: '#eaba91', hair: '#28202c', cloth: '#8b405d', accent: '#eabf62', scale: 1, headgear: false, cape: false, features: [] },
    tag: 'Cleo Park, map desk. There’s another station on the back.',
    offer: '“Turn it over. See the little house? That’s where our street used to be. I’m making a map for the kids who grew up there. Could I have it for the exhibit? You can have my compass.”',
    reply: {
      return: 'Cleo pins it to a strip of blue felt. A woman halfway up the escalator sees it and starts coming back down against the steps.',
      keep: 'Cleo takes a rubbing with a purple crayon. “I’ll put you down as a travelling exhibit.”',
    },
    after: {
      return: 'A little girl at the gate has a map folded into a paper house. “Cleo says this is where my dad lived. He says he used to sleep in the chimney.”',
      keep: 'You turn it over for a stranger at the gate. He points to a window. “I painted that shut forty years ago. My mother still blames the landlord.”',
    },
  },
];

export const claimant = (item: string) => owners.find(owner => owner.property.includes(item));

/** Choose the tag after the box is dealt so old seeds still draw the same finds. */
export function taggedFind(seed: number, offered: string[]) {
  const items = offered.filter(id => claimant(id));
  return items[Math.floor(new SeededRng(seed ^ 0xc1a17).next() * items.length)];
}

export function validClaim(claim: Claim | undefined, finds: string[], cleared: number, union: number, pending?: string | null) {
  if (claim === undefined) return true;
  if (!claim || typeof claim.item !== 'string') return false;
  const owner = claimant(claim.item);
  if (!owner) return false;
  if (claim.answer === undefined) return cleared <= union && (finds.includes(claim.item) || (!cleared && pending === claim.item));
  if (cleared < union) return false;
  if (claim.answer === 'keep') return finds.includes(claim.item) && !finds.includes(owner.gift);
  return claim.answer === 'return' && finds.includes(owner.gift) && !finds.includes(claim.item);
}
