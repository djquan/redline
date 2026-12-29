import { houseAddress } from './blue-house';
import type { End } from './letters';
import { recipeFor } from './recipes';
import { type Mate, namesOf, type World } from './world';

export const SECTIONS = ['company', 'towns', 'post'] as const;
export type Ledger = Record<typeof SECTIONS[number], string[]>;
export const HEADINGS = { company: 'Our company', towns: 'The two towns', post: 'Letters and keepsakes' };

/** Keep the account as it was read on the night of the 8:47. The party
 * and even the people still alive can change in the following acts. */
export function kettleBook(w: World, end: End) {
  const gone = end === 'nonstop' || end === 'seated' || (end === 'terminus' && !w.sweetheart && !w.trusts('fizzwick'));
  const joined = end === 'open' || end === 'forward';
  const bard = w.ours('fizzwick') && end !== 'exchange';
  const absent = gone || end === 'relieved';
  const m = (x: Mate) => w.bond(x).standing, love = w.sweetheart, evil = w.has('street-blood') || w.has('platform-blood');
  const company: string[] = [], towns: string[] = [], post: string[] = [];
  if (m('maren') === 'dead') company.push('Maren Holt’s shield hangs over the bar, dent and all. Nobody will tell strangers how it got there.');
  else if (m('maren') === 'gone') company.push('Maren went back to the bridge. She had the gate taken off its hinges, and she stands there at night with a lamp.');
  else if (m('maren') !== 'unmet') company.push(w.has('bridge-told') || w.has('hessa-forgave')
    ? 'Maren had thirty-one names cut into the bridge, and her own at the bottom, as the one who gave the order.' + (w.has('goodbye') && w.along('maren') ? ' Wren’s is low enough for a child to reach.' : ' She sleeps now. Mostly.')
    : 'Maren got another medal for it. She keeps it in the same drawer as the first one, face down.');
  if (m('brannoch') === 'dead') company.push('The forge at Tollgate is cold. There’s a red scarf tied to the door, and it isn’t ever the same one.');
  else if (m('brannoch') === 'gone') company.push('Brannoch Emberhand still lays out two cups. Warden Tern drinks from the second one. Last week he made the tea.');
  else if (m('brannoch') !== 'unmet') {
    if (end === 'dark') company.push('Brannoch goes down to the tunnel on feast days and talks to the wall. He tells it about the goat.');
    else if (love === 'brannoch' && !absent && end !== 'forward') company.push('Brannoch still lays out two cups. They’re both in use.');
    else if (w.has('bridge-forgiven') && w.ours('maren')) company.push('Brannoch makes the tea on Thursdays. Maren brings the bread. Sometimes they talk about the bridge. Mostly they play cards.');
    else if (w.has('goodbye') || w.has('hessa-met')) company.push('Brannoch starts taking his tea out on the step of the forge. If you stop to talk, he’ll fetch another cup.');
    else company.push('Brannoch still lays out two cups. He heard that she was on that train. He says he’d only have held everybody up.');
  }
  if (m('grukka') === 'dead') {
    if (w.has('vreka-park')) company.push('Vreka sits on a bench in Rock Creek Park. She’s keeping the other half of it for her sister. Nobody has liked to tell her.');
    else if (w.has('vreka-home')) company.push('In the old man’s chair, Vreka listens to the story of how her sister died. That night she carves a fish into the arm of the chair. She gives it spots.');
    else company.push('Grukka’s people sent somebody down to ask how she died. They were told that it was quick. They could tell it was a lie from the footprints.');
  } else if (m('grukka') !== 'unmet') {
    if (w.has('vreka-home')) company.push('Grukka went home. Vreka’s sitting in the old man’s chair, her knife on the left. There isn’t a list. They’re hungry sometimes. They’re all hungry together.');
    else if (w.has('vreka-left')) company.push('Grukka goes back to the rock. There’s a pair of knife marks in the bark across the water. This time she takes off her boots.');
    else if (w.has('vreka-park')) company.push(end === 'dark' || end === 'terminus'
      ? 'In Rock Creek Park, Vreka brushes the snow off both ends of the bench. On the other side of the world Grukka clears a space beside her on a rock.'
      : 'Grukka and Vreka hunt in Rock Creek Park. They’ve got a bench. Nobody else sits on it, and nobody has ever had to be told.');
    else if (m('grukka') === 'gone') company.push('Nobody has seen Grukka. That’s how you know that she’s fine.');
    else if (w.has('creek-alone')) company.push('There’s a pair of boots drying by the fire at the Kettle. There’s river mud in them again. Hob keeps a towel by the door. He’s stopped asking where she goes.');
    else if (end === 'dark') company.push('Grukka went home the long way, on foot. She says that the woods are quieter than they were.');
    else company.push(`Grukka hunts in a place called Rock Creek Park, and has views about the deer.${gone ? ' She says there are no tracks like yours anywhere, and she always looks.' : ''}`);
  }
  if (m('pip') === 'dead') company.push('They found Pip’s hoard under the third step, the one that lies. Every single thing in it had a label with somebody’s name on.');
  else if (m('pip') === 'gone') company.push('Pip robbed the Wardens’ treasury and mailed it, a coin at a time, to the families on M Street. He says that he’s never stolen anything.');
  else if (m('pip') !== 'unmet') {
    if (!w.has('pip-and-fizz')) company.push('Pip runs the toll-house now. It’s free. He says that taking the money off people stopped being any fun, once they started handing it to him.');
    else if (m('fizzwick') === 'dead') company.push('Pip runs the toll-house. There’s a little stage in the corner. On the anniversary of the coronation he sits in the back row and starts the applause.');
    else if (m('fizzwick') === 'gone') company.push('Pip runs the toll-house. Every Friday a new song arrives by post. He goes up on the roof to read it, where nobody can see him.');
    else if (love === 'pip' || love === 'fizzwick') company.push('Pip runs the toll-house. On Fridays he and Fizzwick do a three-part song. There’s a small dispute over which of them has to do the high part. It’s in its second year.');
    else company.push('Pip runs the toll-house now, and it’s free. The bard who plays there at weekends is terribly loud, and Pip has a way of looking at him as if somebody might come and ask for him back.');
  }
  if (m('ilyrene') === 'dead') company.push(w.has('vell-credit')
    ? 'When the academy finally granted Ilyrene Vash her degree, her student Linnet went up to collect it. In place of a speech she read Vell’s confession. Including the signature.'
    : 'The academy gave Ilyrene Vash her degree. Her student Linnet collected it. She wore a hat that was slightly too good for her.');
  else if (m('ilyrene') === 'gone') company.push('Ilyrene Vash published all of it, with her own name on every mistake. It’s the only book the academy has ever burned twice.');
  else if (m('ilyrene') !== 'unmet') {
    if (w.has('linnet')) company.push((w.has('vell-credit') ? 'Ilyrene took Vell’s apology to Linnet. She delivered her own in person.' : 'Ilyrene went to see Linnet, to say she was sorry.') + ' Linnet had kept the chair next to hers empty for eleven years. She said it was for her coat.');
    else if (w.has('vell-credit')) company.push('Ilyrene sends Vell’s confession to her old student Linnet, with a letter of her own. Linnet returns the confession. She keeps the letter.');
    else company.push('Ilyrene wrote to her old student Linnet to say she was sorry. The answer was eleven pages long, and mostly shouting, and she’s had it framed.');
  }
  if (!bard && m('fizzwick') !== 'unmet') {
    if (m('fizzwick') === 'dead') company.push('There’s a tune the goblins hum at Thornwood, with a hole in it where somebody’s name would go.');
    else if (end === 'forward') company.push('Fizzwick’s ballad has a verse in it for somebody he can’t remember. He lets the audience fill it in. He’s heard some good ones.');
    else if (m('fizzwick') === 'gone') company.push('There’s a ballad about all this. You’re in it. You wouldn’t like it. It’s fair.');
    else company.push('Fizzwick has written the ballad. There’s one verse he won’t sing.');
  }
  if (bard && w.has('clan-slain')) company.push('There’s a verse about my cousins. I don’t sing it loud. I sing it every time.');

  if (w.dead('denise')) towns.push('Farragut North is closed. Every night at 8:47 somebody leaves a plate of food on the platform, with foil over it.');
  else if (w.has('marcus') && end === 'seated') towns.push('Denise takes her dinner down to the platform. Every time the 8:47 comes round, Marcus holds up a different score for it in the window. He’s never given her less than a seven.');
  else if (w.has('marcus') && end === 'dark') towns.push('Denise takes the plate out of the microwave. She sits on the kitchen floor and plays the last message on her answering machine. He’s asking how to get a stain out of a shirt.');
  else if (w.has('marcus') && (end === 'nonstop' || end === 'exchange' || (end === 'relieved' && w.full))) towns.push('Denise goes home and heats up the plate she saved for Marcus. “Too much salt,” she says, a second before he would have.');
  else if (w.has('marcus')) towns.push('Denise Okafor heated up the plate. Her brother couldn’t eat it, but he sat with her the whole time, and complained about the salt.');
  else if (end === 'dark' || end === 'terminus') towns.push('Denise Okafor still opens up Farragut North every morning. There isn’t a train. People come and sit on the bench, and she doesn’t move them along.');
  else towns.push('Denise Okafor runs Farragut North. She lets people hold the doors now. Not for long. But she lets them.');
  if (w.has('jules-stairs')) towns.push('Jules Porter takes eleven people up the stairs. The last two get talking on the middle landing. In April they ask her to come to the wedding.');
  if (w.has('may-free')) towns.push('There’s a cab rank out by the east gate now. One of the cabs takes its lunch in a nosebag. The rest are quite jealous of Miss May. She gets an hour.');
  if (w.has('aldis') && !w.has('aldis-dead')) towns.push('Aldis Marsh has the keeping of Tollgate’s gate. He’s had it welded open.');
  if (w.has('carol-read')) towns.push('Carol’s phone tree still works. When a stranger needs a bed, the first call goes to her house. Her neighbor runs across in her slippers to answer it.');
  if (w.has('carol-spared')) towns.push('Carol Whitlock puts up a sign in her front window. TWO BEDS AVAILABLE. In smaller letters underneath, NO QUESTIONS UNTIL BREAKFAST.');
  if (w.has('miriam-read')) towns.push('On M Street a little girl rakes the leaves into two heaps. One for her to jump in. Her aunt has to take her shoes off for the other one.');
  if (w.has('miriam-spared')) towns.push('Miriam and her daughter make it home by six. For years afterwards, when her sister comes round, Miriam sets the clock back five minutes.');
  if (w.has('goblin-friends') && !w.dead('nettle')) towns.push('Nettle has a stall on M Street. She sells shiny hats for the feet of carriages, and she’ll tell you what time it is, for a silver. It’s always 8:47.');
  towns.push(w.dead('vane') ? 'Warden Vane is buried on the hill, beside four empty graves. Somebody keeps all five of them tidy.' : w.has('street-peace') ? 'Vane gave up her cloak. She goes round the families of the four, one at a time, and tells them. It’s the seventh winter she’s got people through, and it’s the hardest.' : 'Vane is still Warden. Tollgate is safe, and it’s fed, and when she comes into the Kettle, people remember that they have to be somewhere.');

  if (w.has('biscuit-print')) post.push('At Farragut North you can still see a purple paw on the bench. They’ve put a little brass plaque under it. BISCUIT, LOCAL ARTIST.');
  if (w.has('biscuit-picture')) post.push(w.has('platform-blood')
    ? 'Milo draws the people who stood between him and the train. He does it from memory. He gets the little cord on Denise’s radio exactly right.'
    : w.has('biscuit-signed') ? 'Milo sets up a little table at Farragut North. Portraits, a dollar. Two dollars signed. At noon his business partner has to go for a walk.'
    : 'Milo draws everybody at the station. When he runs out of paper he finds a box of old maps. Every single one has a dog on it.');
  if (end === 'forward') {
    if (w.has('sent-on')) post.push('Nell’s father draws a horse for her class in Eckington. He gives it five legs. “See?” says Nell. “I told you it was him.”');
    else if (w.has('sent-knight')) post.push('On Thursday Nell polishes her brass horse with the corner of her shirt. Across the board her father does the same with the white one. He waits for her to move.');
    else if (w.has('sent-button')) post.push('Nell’s father brings a bag of buttons to Room 7. They play until the bell goes. He stays to do up nine little coats.');
  } else if (w.has('sent-on')) post.push('In a second-grade classroom in Eckington, Nell pins a purple horse to the wall. She gives it a sixth leg. She says the one at the back looked lonely.');
  else if (w.has('sent-knight')) post.push('In a second-grade classroom in Eckington, a brass horse stands on a folded board. Every Thursday Nell polishes it with the corner of her shirt. Every Friday it moves.');
  else if (w.has('sent-button')) post.push('In a second-grade classroom in Eckington, Nell teaches the others to play chess. By Christmas the coats in the cloakroom are held shut with string.');
  if (w.has('bed-wolf')) post.push('At her aunt’s in Silver Spring, Ruth teaches a whole apartment block to howl very softly. Miriam gets her pie dish back.');
  if (w.has('bed-trees')) post.push('Every autumn Miriam and Ruth go out to Shady Grove with two rakes. They ride home in a car knee-deep in leaves.');
  const address = houseAddress(w.tale);
  if (address) post.push(`There’s a new entry in the post office book. “${address}, the Siding. Slide letters under the blue door.” In a different hand, “Mind your fingers.”`);
  const meal = w.has('supper-shared') ? recipeFor(w.tale) : undefined;
  const order = meal && `Hob chalks a new line on the board. “Supper for two. ${namesOf(meal.cooks)}’s ${meal.name.toLowerCase()}.” People keep coming in on their own to see who sits down.`;
  if (order) post.push(order);
  else if (w.has('supper-shared')) post.push('At the Kettle you can order a bowl for two. It comes with two spoons. People keep coming in on their own to see who sits down.');
  if (w.has('supper-served') && (!w.dead('denise') || w.has('supper-marcus'))) post.push(w.has('supper-marcus')
    ? 'Someone has written STILL WARM on the underside of a seat in the last car. Beneath it, in a second hand, THANK YOU.'
    : 'On the counter at Farragut North is a small sign. BACK IN FIVE MINUTES. It has a little picture of a bowl on it.');
  if (w.has('orchard-order')) post.push('The next time Orchard Place moves, Kit’s the first to know. There’s a letter on the mat with tomorrow’s address.');
  else if (w.has('orchard-post-key')) post.push('The key reaches Gran at work. It turns in the lock of the staff room. Her own dog knocks her flat.');
  else if (w.has('orchard-tie-line')) post.push('Every Friday Gran follows a green thread home. Kit winds it in from the other end.');
  if (w.has('minute-returned')) post.push(w.has('carol-read')
    ? 'Arthur has a photograph of the kitchen now. He was right about the corner. Carol has had all the time in the world to admit it, and hasn’t yet.'
    : 'The night window’s shut. Somebody has slid a photograph under the glass. A kitchen, all done over in yellow. On the back, in green ink, “You were right about the corner.”');
  if (w.has('minute-kept')) post.push('They found a little pile of coins on the counter at Lost Property. Enough to buy a minute, every day, for eleven years.');
  if (!evil && !joined && end !== 'terminus' && end !== 'dark' && !w.has('street-names')) post.push('M Street’s got a stable on it. The permit took nine months. Carol Whitlock argued the case herself.');
  if (joined) post.push('The two towns are one town now, more or less, and there’s a lot of paperwork. You can get a cupcake in Tollgate. You can get a sword on M Street. ' + (
    w.has('dance-hob') ? 'Hob moves the tables out of the way on Tuesdays. He takes the beginners now. Carol still leads.'
    : w.has('dance-you') ? 'On Tuesdays Carol teaches the beginners at the Kettle. Nobody’s ever seen just one person miss a step.'
    : 'Nobody on either side is entirely happy, and there’s dancing on Tuesdays.'));
  return { book: { company, towns, post }, meal, order, gone, absent, bard, love, evil };
}
