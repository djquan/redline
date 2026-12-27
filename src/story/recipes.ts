import type { Mate, Tale } from './world';

export interface Recipe {
  id: 'bread' | 'stew' | 'dumplings';
  name: string;
  cooks: [Mate, Mate];
  start: [string, string, string];
  next: [string, string, string];
  lesson: string;
  thanks: string;
}

export const RECIPES: Recipe[] = [
  {
    id: 'dumplings', name: 'Watch dumplings', cooks: ['maren', 'brannoch'],
    start: [
      'You make a long one for whoever’s on watch. Slide it onto a knife and you can eat it with your gloves on.',
      'Whoever’s on watch gets the round ones. A round dumpling stays hot in your pocket.',
      'You’ve never had a uniform inspected. I can tell.',
    ],
    next: [
      'I did try it. There’s a fair bit of gravy in my pocket.',
      'Aye. I found your sewing kit. I’ve put a little lining in. It comes out for the wash.',
      'You patched the other pocket too.',
    ],
    lesson: 'For a cold watch, line one pocket with waxed cloth.',
    thanks: 'Maren has cut a hole for a thumb in the cloth around your bowl. You can carry it and still have a hand free.',
  },
  {
    id: 'stew', name: 'Rabbit stew', cooks: ['grukka', 'pip'],
    start: [
      'Three carrots. I left three carrots on that board. Pip.',
      'Look at the bottom of the pot. You put them in first so the onions don’t stick. I did know how to do a few things before I got arrested.',
      'I was going to ask you for a fourth.',
    ],
    next: [
      'Tried your trick. Clean as a whistle. I’m going to teach it to my sisters.',
      'Will you tell them it was mine? You can leave off the bit about getting arrested.',
      'I’ll call it Pip’s. They’ll ask about the rest. You can tell them yourself.',
    ],
    lesson: 'Pip’s trick. Put a layer of sliced carrots under the onions.',
    thanks: 'Pip holds the board out to Grukka. She counts four carrots, takes three, and gives him the biggest one.',
  },
  {
    id: 'bread', name: 'Pan bread', cooks: ['ilyrene', 'fizzwick'],
    start: [
      'He says to turn it after two verses. I have just watched him sing the second one twice as fast.',
      'Well, it’s a hot fire. I’m hardly going to stand there and let the bread burn.',
      'I see. The bread is conducting.',
    ],
    next: [
      'I tried it on a colder fire. By the third line I had slowed to a crawl.',
      'How was the bread?',
      'Perfect. I’ve put a little loaf in the margin where the tempo usually goes.',
    ],
    lesson: 'Two verses on each side. Let the bread set the tempo.',
    thanks: 'Ilyrene has ink on the end of her nose. Fizzwick has flour on his. Neither has seen fit to tell the other.',
  },
];

export const recipeFor = (tale: Tale) => RECIPES.find(r => tale.flags.includes('cooked-' + r.id));
