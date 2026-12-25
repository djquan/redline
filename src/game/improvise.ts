import { BOONS } from '../rules/boons';
import type { Passage } from './aboard';
import type { Rider } from './run';

type Way = Passage['ways'][number];
type Benefit = 'find' | 'flask' | 'rest' | 'hope' | 'memory';

const rewards = {
  find: { find: true },
  flask: { by: { potions: 1 } },
  rest: { all: { hp: 4 } },
  hope: { all: { heroPoints: 1 } },
  memory: { all: { spells: 1 } },
} as const;

interface Use { item: string; action: string; reply: string; benefit: Benefit }
const use = (item: string, action: string, reply: string, benefit: Benefit): Use => ({ item, action, reply, benefit });

/** The item stays with its owner. A use never changes the order or the dice of the ordinary choices. */
const USES: Record<string, Use[]> = {
  inspector: [
    use('mail-tube', 'Hold the tube up for inspection.', 'It spots 14 Orchard Place on the label. Out comes a stack of envelopes, all marked UNDELIVERABLE. It lets you keep the rubber band. There’s something caught in it.', 'find'),
    use('badge', 'Offer to check its fare for a change.', 'It fishes a ticket out of its ribs. On the back, in pencil, somebody has written PLEASE LET MY DAD RIDE HOME FREE. You sign it.', 'hope'),
    use('punch', 'Punch the last square on its time card.', 'It rubs the little hole with a thumb bone. The clipboard goes on the seat. You can keep whatever’s clipped to it. It’s going dancing.', 'find'),
    use('transfer', 'Point out the line for connecting services.', 'The inspector unfolds the slip. Then it unfolds it again. The last connection is a ferry. It draws you a careful little boat in the margin.', 'memory'),
  ],
  cabinet: [
    use('green-laces', 'Loop a lace through the vent and lift the latch.', 'You pull. A row of little green lights runs up the cabinet. The latch lifts. The bottle inside has a matching bow around its neck.', 'flask'),
    use('maul', 'Knock the pin out of the hinge.', 'The whole door comes out in your hands. You take a flask and put the door back. The pin goes in your pocket until somebody points out what you’ve done.', 'flask'),
    use('umbrella', 'Fish around through the slot with the crooked handle.', 'You catch a strap. It takes three of you to squeeze the bag through. The last thing out is a set of keys.', 'find'),
    use('coil', 'Give the current a way around the latch.', 'There’s a little blue spark and a click. Behind the door is a stack of inspection cards. Frank has checked every box except LOCK WORKS.', 'find'),
  ],
  nurse: [
    use('quilt', 'Tuck the quilt under her chin.', 'She catches a corner of it in her sleep. “I did that bit,” she says. There’s a whole skyline in green thread, right down to the light in her kitchen. You stay until the light goes out.', 'rest'),
    use('thermos', 'Pour her some of Della’s tea.', 'She wakes to the smell of cloves. “My mother used to do that.” She saves the last inch for the walk home and makes you all put your feet up.', 'rest'),
    use('gloves', 'Take the next round for her.', 'She names four patients without opening her eyes. You know them all. One of them needs to change the dressing on that arm more often.', 'rest'),
    use('coat', 'Fold your coat into a pillow and keep watch.', 'She sleeps for nine minutes. When she wakes she straightens the collar, hands it back and leaves a little bottle in the inside pocket.', 'flask'),
  ],
  tourist: [
    use('mail-tube', 'Post his map to the rest of the family.', 'The map comes back with a red crayon line down the middle. You follow it to the next car. His daughter looks up from her drawing. “You’re here,” she says, adding a dot.', 'hope'),
    use('exits', 'Find the accessible way out on your map.', 'His wife’s been trying to get the stroller up the stairs. You meet her at the elevator. A small, sticky hand presses a prize into yours.', 'find'),
    use('compass', 'See which way the needle points when he says “home.”', 'Due south, for half a second. Then straight at the door. His children spill through it in matching shirts, each with a different story.', 'hope'),
    use('dash', 'Race down the cars looking for another shirt like his.', 'Two cars down, a little boy in the same shirt is running toward you just as fast. You walk back with him. He’d like to tell his dad he found you.', 'hope'),
  ],
  circle: [
    use('green-laces', 'Lay a lace across the gap.', 'The book flips open to How to Tie a Bow. There are eleven steps. Halfway through you remember something you had quite forgotten how to do.', 'memory'),
    use('spark', 'Bridge the gap with the live end.', 'The paperback slams shut. For a second the lights go out and every letter in the book hangs in the air. You get a good look.', 'memory'),
    use('token', 'Stand the token on its edge between the two ends.', 'It rolls around the circle three times and comes back to you. A second object, considerably less round, follows with some difficulty.', 'find'),
  ],
  rats: [
    use('green-laces', 'Make them a tow rope.', 'Two rats haul on the lace. The third has appointed itself foreman. It pays you from a little change purse when the bag goes over the lip.', 'find'),
    use('boots', 'Plant a boot below the step so they can climb down.', 'One, two, three. The last runs back up your trouser leg and tucks the delivery fee into your belt.', 'find'),
    use('whistle', 'Give them a count to lift on.', 'All three heave on the third short blast. They get it over the step. From the next car comes an answering whistle, impossibly small.', 'hope'),
    use('shoulder', 'Clear a path through the crowd.', 'For a whole car you are the advance guard of the smallest parade in town. At the far door a rat in a paper hat tips you a bottle.', 'flask'),
  ],
  speaker: [
    use('mail-tube', 'Put an ear to the tube.', '“Do not lean on the doors,” says a voice beside your ear. “You’ve got a minute. Take the weight off.” You sit on the floor with your back against a seat.', 'rest'),
    use('overhead', 'Run a clean connection to the speaker.', '“Do not lean on the doors.” A pause. “I thought you’d all gone deaf. How long have I been talking to myself?” You stay on the line a while.', 'hope'),
    use('deadman', 'Hold the handle down and ask the operator to repeat that.', '“Oh, thank heaven. I can get a drink of water.” You take turns holding it. By the time the operator comes back, everyone’s had a drink.', 'rest'),
  ],
  monte: [
    use('quilt', 'Spread the quilt and ask him to deal on it.', 'The queen sticks to a loose thread halfway up his sleeve. He pays up without a word. Then he borrows your needle.', 'find'),
    use('scratcher', 'Ask him to pick a square on your ticket first.', 'He won’t touch it. “I know the fellow who prints those.” He takes a flask out of his jacket. “For your trouble.”', 'flask'),
    use('blindspot', 'Watch his cuffs in the mirror.', 'A queen goes up one sleeve and a ten comes down the other. He sees you looking and winks. For the price of your silence you get the pot.', 'find'),
  ],
  child: [
    use('quilt', 'Build a fort across two seats.', 'A hand emerges from under the quilt and holds out a bag of pretzels. She was checking first in case you had something better. It’s a good fort.', 'hope'),
    use('vest', 'Make her the crossing guard for the snack cart.', 'She takes charge at once. The cart hasn’t run in fifty years. It comes rattling out of the dark at the first firm wave of her arm.', 'rest'),
    use('punch', 'Punch stars into a paper bag for a lantern.', 'She puts the reading light inside. A dozen little stars run up the wall and over the ceiling. “I suppose you can still see them from in here,” she says.', 'hope'),
  ],
  mirror: [
    use('green-laces', 'Tie a double knot and watch the other pair of shoes.', 'A little green bow appears in the glass. You try three loops. So does the other you. By the fifth loop you’re both laughing.', 'hope'),
    use('half-ticket', 'Hold up your half of the ticket.', 'The other passenger holds up the missing half. The torn edges match. You stand there a long time, keeping the two pieces together against the glass.', 'hope'),
    use('sneer', 'Give the reflection your best rush-hour stare.', 'It puts its bag on the floor to make room. So does the empty seat beside you. Only one of the bags disappears when the lights come up.', 'find'),
    use('lantern', 'Shine the light along the glass.', 'There’s writing in the steam, backward. A list of things you meant to do today. The last one, in a different hand, is GET HOME.', 'memory'),
  ],
  mechanic: [
    use('quilt', 'Hold the quilt open below the coupling.', 'A baby griffin drops into it, still chewing. The worker gets a thumb into the corner of its beak and pries out a bottle. The cap is almost flat.', 'flask'),
    use('maul', 'Give it something tougher to chew on.', 'The spike rings like a bell. Something spits out a mouthful of luggage and retreats under the tracks. She lets you pick through the remains.', 'find'),
    use('lantern', 'Hang a light over the coupling.', 'A very small dragon has got its collar caught. The worker cuts it free and lets you hold it while she ties the loose end. It’s warm as a loaf of bread.', 'rest'),
    use('coil', 'Wire up the spare and sound the horn.', 'The thing drops straight off. “That’s Frank’s soldering,” she says. “Tell him I still want my cutters back.” She hands you a bottle for the trip.', 'flask'),
  ],
  knight: [
    use('mail-tube', 'Send a letter to the Tollgate watch for him.', 'He dictates three sentences about a loose hinge on the east gate. The reply comes back on the very bottom of the page. “I fixed it, Dad. Come home.” He lets you dress the wound.', 'rest'),
    use('kit', 'Bind his side with a pressure dressing.', '“You tie that knot just like my daughter.” He makes you promise to teach him before you get off, and pays for the lesson in advance.', 'find'),
    use('badge', 'Show him your badge and offer to stand his watch.', 'He tries to rise for the change of guard. You salute him where he sits. His hand goes to his brow, steady as a stone.', 'hope'),
    use('thermos', 'Sit down beside him and share the tea.', '“I know that smell. There used to be a woman at the stair with a kettle.” He tells you about the markets at Thornwood until the tea is gone.', 'rest'),
  ],
};

export function improvise(scene: Passage, riders: Rider[]): Passage {
  const extra: Way[] = [];
  for (const { item, action, reply, benefit } of USES[scene.id] ?? []) {
    const holder = riders.find(r => r.boons.includes(item));
    if (!holder) continue;
    const why = holder.build.name + ' · ' + BOONS[item]!.name;
    extra.push({ id: 'use-' + item, tool: { item, holder: holder.build.id }, text: action, why, won: { text: reply, ...rewards[benefit] } });
  }
  return extra.length ? { ...scene, ways: [...scene.ways, ...extra] } : scene;
}
