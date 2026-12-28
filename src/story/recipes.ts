import type { Mate, Tale } from './world';

export interface Recipe {
  id: 'bread' | 'stew' | 'dumplings' | 'pies' | 'trout' | 'beans' | 'eggs' | 'pears' | 'potatoes'
    | 'rice' | 'tarts' | 'cakes' | 'cress' | 'twists' | 'apples';
  pan?: true;
  name: string;
  cooks: [Mate, Mate];
  start: [string, string, string];
  next: [string, string, string];
  method: string;
  lesson: string;
  thanks: string;
}

export const RECIPES: Recipe[] = [
  {
    id: 'dumplings', name: 'Watch dumplings', cooks: ['maren', 'brannoch'],
    method: 'Rub cold fat into flour. Add a little broth. Roll six rounds and one long one for the sentry.',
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
    method: 'Brown the rabbit. Add onions, three carrots and enough water to cover. Four carrots if Pip’s on board.',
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
    id: 'bread', pan: true, name: 'Pan bread', cooks: ['ilyrene', 'fizzwick'],
    method: 'A fist of flour, a pinch of salt and as much water as the flour will take. Pat it flat. Sing.',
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
  {
    id: 'pies', pan: true, name: 'Gate pies', cooks: ['maren', 'pip'],
    method: 'Fold the beef into little parcels. Pinch the edges shut. Set the cleanest pie aside for the stamp.',
    start: [
      'That’s the seal of the South Gate. Where did you get it?',
      'Off the bottom of a pie. You could get one for a penny if you waited till they shut up for the night.',
      'I used to stamp those. You had to do it while they were soft.',
    ],
    next: [
      'I’ve tried every bit of metal on my belt. Nothing takes in the pastry.',
      'Try this. I made it out of a button. You’ll have to put your thumb over the bit where I got the S backwards.',
      'You got it right. Look at the pie.',
    ],
    lesson: 'Carve the S backwards. Press it in before the crust sets.',
    thanks: 'Maren stamps the last pie. Pip breaks it down the middle and gives her the half with the S.',
  },
  {
    id: 'trout', name: 'River trout', cooks: ['grukka', 'maren'], pan: true,
    method: 'Salt the skin. Lay the fish in hot butter, tail over the cool edge. Squeeze the lemon last.',
    start: [
      'Your fish is burning on one side.',
      'If I turn round to see to it I’ve got my back to the trees.',
      'I know. I moved my log. I can see all the way up the bank from here.',
    ],
    next: [
      'Maren. What woke you?',
      'Nothing. That’s the awful thing. I meant to spell you at midnight.',
      'You snored once and a fox barked back. I wanted to see how far that would go.',
    ],
    lesson: 'Two logs at right angles. From the far one you can see the bank.',
    thanks: 'They sit back to back. Grukka nudges Maren with one shoulder. There’s a red nose just visible under the trees.',
  },
  {
    id: 'beans', name: 'Marching beans', cooks: ['fizzwick', 'maren'],
    method: 'Soak a tin cup of beans overnight. Cook them soft with a heel of bacon. Pass the cup to the left.',
    start: [
      'I know the song about your bridge. Is this a good time?',
      'You can sing it if you put a bean in that cup for every soldier you mention.',
      'Oh, I can do that. I only need twelve.',
    ],
    next: [
      'I counted what you added. Forty. Listen to how long it takes forty beans to hit a tin cup.',
      'You’re going to do that in front of people?',
      'Every time I sing it. You’ll have to lend me the cup.',
    ],
    lesson: 'Forty to a cup. Count them in one at a time.',
    thanks: 'Fizzwick starts to hand back the cup. Maren closes his fingers round the handle. He hooks it to his belt, where it knocks against his knee.',
  },
  {
    id: 'eggs', name: 'Folded eggs', cooks: ['maren', 'ilyrene'], pan: true,
    method: 'Beat three eggs with a fork. Pour into a buttered pan. Fold the far bank over the near one.',
    start: [
      'Hand me that book a minute. I’ve got to turn these.',
      'This is the only surviving copy.',
      'Of course. Give us the second volume, then.',
    ],
    next: [
      'You’ve cut the cover off.',
      'It was a dreadful book. I kept the maps. Here, I’ve shaved the edge down so you can slide it under the egg.',
      'That’s your name on the spine.',
    ],
    lesson: 'Slip the thin edge under the egg while the middle is still wet. Keep the maps.',
    thanks: 'Ilyrene gets a fleck of yolk on the title page. She draws a neat little sun round it and signs the book for Maren.',
  },
  {
    id: 'pears', name: 'Spiced pears', cooks: ['brannoch', 'grukka'],
    method: 'Peel the pears in one long curl. Simmer in cider till the blunt end of a spoon goes in.',
    start: [
      'Would you mind cutting those up for me? There’s a tooth I’m trying to keep till we get home.',
      'Which side?',
      'You can put the knife down before I answer that.',
    ],
    next: [
      'That was a good night. First one I’ve had in a while. What was in the pear?',
      'Cloves. There’s a twist of them in your kit. One between your teeth if it starts up again.',
      'And here I’d been asking for a miracle. Thank you, lass.',
    ],
    lesson: 'One clove to a pear. Put the rest in Brannoch’s kit.',
    thanks: 'Grukka has done all the peeling. Brannoch dangles a single long curl of peel over his lip till he gets a laugh out of her.',
  },
  {
    id: 'potatoes', name: 'Coal potatoes', cooks: ['pip', 'brannoch'], pan: true,
    method: 'Bank the coals round the pan. Rub the skins with salt. Allow three extra if Pip’s about.',
    start: [
      'What do you want for these? Only I ate three while you were out.',
      'A hand with the pan, lad. Two, if you can spare them.',
      'Two. Right. I can do two.',
    ],
    next: [
      'I’ve left two potatoes in your bag. We’re square, yes?',
      'Two hands, Pip. I need you to split them while I hold the pan. I can’t do both any more.',
      'Oh. Here, give me the pan. You do the fiddly bit.',
    ],
    lesson: 'One person lifts the pan. The other splits the skins while they’re hot.',
    thanks: 'Pip scrubs the pan out with sand. Brannoch dries it. The next time round they do it the other way.',
  },
  {
    id: 'rice', name: 'Milk rice', cooks: ['brannoch', 'fizzwick'],
    method: 'One cup of rice to four of milk. Stir until the spoon leaves a little road behind it.',
    start: [
      'There’s a song my wife used to sing to keep the spoon going. Goes up a bit here. Or she did, anyway.',
      'Go on. I’ll find you the tune.',
      'I know the tune. I’m trying to remember how she sang it.',
    ],
    next: [
      'That’s it. That little hitch where you’ve to take a breath in the middle of the word. Will you show me how you wrote it down?',
      'See the little spoon? You take a breath there and scrape right round the bottom.',
      'Here. Let me draw the spoon. Hers had a bend in it.',
    ],
    lesson: 'At the bent spoon, breathe and scrape the bottom of the pot.',
    thanks: 'Fizzwick misses a note by a country mile. Brannoch shuts his eyes and smiles.',
  },
  {
    id: 'tarts', name: 'Thumbprint tarts', cooks: ['ilyrene', 'brannoch'], pan: true,
    method: 'Press a thumb into each round of short crust. Fill with bramble jam. Use the larger thumb.',
    start: [
      'The instructions say a thumbful of jam. May I borrow your thumb?',
      'Aye. What’s wrong with yours?',
      'It leaves a completely inadequate quantity of jam.',
    ],
    next: [
      'There’s been a complaint about uneven distribution. One of us has been making a second hole.',
      'Aye. What would you have me do about it?',
      'Show me how to keep the two from running together.',
    ],
    lesson: 'Make the second print at an angle. Leave a ridge of dough between.',
    thanks: 'The jam has run together after all. They hold the tart up to the fire to see the light come through it.',
  },
  {
    id: 'cakes', name: 'Hush cakes', cooks: ['grukka', 'fizzwick'], pan: true,
    method: 'Beat honey into the corn batter. Slip a spoonful at a time into hot oil. Hold the wooden handle.',
    start: [
      'Hear that? When the oil goes quiet you can take them out.',
      'I’ve got a whistle in this ear. Been there since I was little. Is it quiet yet?',
      'Here. Put two fingers on the end of the handle.',
    ],
    next: [
      'You got every one out just right.',
      'You can feel the little bubbles going. Can I try something? Put your hand on the back of my lute.',
      'Do that again. The low one. I can feel it in my teeth.',
    ],
    lesson: 'Two fingers on the wooden handle. Lift when the buzzing stops.',
    thanks: 'Grukka has a palm laid flat on the lute. Every so often she taps twice and Fizzwick plays the low note again.',
  },
  {
    id: 'cress', name: 'Spring cress soup', cooks: ['ilyrene', 'grukka'],
    method: 'Soften a leek and a potato in broth. Mash well. Drop the cress in just before you take it off the fire.',
    start: [
      'I’d like to know where you found running water. I’ve walked the length of this platform twice.',
      'Get down here. See the line of ants? Follow it the other way.',
      'I shall have to take my good stockings off.',
    ],
    next: [
      'The spring is under the third sleeper. I’ve put it on the map. What do you call it?',
      'You’re the first person I’ve taken there. You tell me.',
      'I think I’ll leave it off the map.',
    ],
    lesson: 'Pick the small leaves. Go with Grukka.',
    thanks: 'There’s a pair of very fine stockings drying on a stick. Grukka turns them a quarter turn every time she gets up for more soup.',
  },
  {
    id: 'twists', name: 'Fairground twists', cooks: ['pip', 'fizzwick'], pan: true,
    method: 'Roll the dough out as long as a fiddle bow. Double it back, twist and fry. Shake in a bag of sugar.',
    start: [
      'Did you ever play the autumn fair? By the stall that sold these, with the blue awning?',
      'Till they ran me off. Someone kept taking the money out of my hat.',
      'Ah. I think I’d better make a few more.',
    ],
    next: [
      'Look, I’ve thought about it and it was probably eight coppers. Maybe nine.',
      'It was a very good day. I was going to say seventeen.',
      'You were playing to a horse and two men asleep on a bench. I’ll give you ten.',
    ],
    lesson: 'Ten twists settle the account. Get a receipt.',
    thanks: 'Fizzwick signs a receipt in sugar on the board. Pip bends down and licks the date off it.',
  },
  {
    id: 'apples', name: 'Apple rings', cooks: ['pip', 'ilyrene'], pan: true,
    method: 'Slice the reddest apples thin. Dry them in a warm pan. Give the end pieces to the person with the knife.',
    start: [
      'If I cut this one straight through the middle you’ll see a star. Bet you half your apple.',
      'I have dissected a great many apples.',
      'Yes, but I’ve seen the way you do it. You always start at the stalk.',
    ],
    next: [
      'You can stop cutting now. I believe you.',
      'Five points in every one. I’ve gone through the whole bag. Who showed you?',
      'A girl at the market. She’d let you have the stars for free if you swept up.',
    ],
    lesson: 'Cut across the apple. Keep a star for whoever sweeps up.',
    thanks: 'Ilyrene has pressed an apple star between two clean pages. Pip has found a broom.',
  },
];

export const recipeFor = (tale: Tale) => RECIPES.find(r => tale.flags.includes('cooked-' + r.id));
