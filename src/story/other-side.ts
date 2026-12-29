import type { Chapter, Director, Speaker } from './director';
import { type End, isEnding } from './letters';
import { DENISE, TRAVELLER, WORKER, chorus } from './people';
import { MATES, firstName, type World } from './world';

export const JOAN: Required<Speaker> = { name: 'Joan Bird', look: { ...WORKER, cloth: '#445d67', features: ['glasses', 'radio-vest'] } };
export const ADA: Required<Speaker> = { name: 'Ada Bell', look: { ...TRAVELLER, scale: 0.75, hair: '#38201b', cloth: '#fed459', accent: '#164c56', features: ['satchel'] } };

// New friends can be made after the crossing. They can't reach back and change
// who was holding the passenger when the last note sounded.
export function sleeve(w: World) {
  if (w.has('last-note-alone')) return;
  return MATES.find(m => w.has('last-note-' + m)) ?? w.sweetheart ?? (w.trusts('fizzwick') ? 'fizzwick' : undefined);
}

export async function platform(d: Director, w: World) {
  if (w.tale.ending === 'terminus' || w.tale.ending === 'dark') await d.showObject('train-cars', false, false);
  await d.showObject('other-platform', true);
}

const calls: Record<End, (w: World) => string> = {
  open: () => 'Your wrist has almost healed. You’re trying to open a jar of pickles with the other hand when the phone rings.',
  forward: () => 'You’ve been introducing yourself to people you love. Some of them quite like you. This is the first time anyone’s called.',
  dark: () => 'For three weeks you’ve heard them under the floorboards. Forty-one thousand people in the dark. Tonight a telephone rings down there.',
  relieved: () => 'You tuck a folded timetable into the band of the cap. It still slips over one eye. The cab phone rings. You have ninety seconds at Farragut North.',
  seated: () => 'The man with the flask takes his ten minutes in the seat. You’re halfway through pouring his tea when the emergency phone rings.',
  nonstop: () => 'You’ve walked the length of the empty train twice. Everybody got home. At the far end of the very last car a telephone starts to ring.',
  exchange: w => {
    const absent = MATES.find(m => w.has('exchanged-' + m));
    return `The phone rings. For one lovely, stupid second you think it might be ${absent ? firstName(absent) : 'the person who took your seat'}.`;
  },
  terminus: w => sleeve(w)
    ? 'You still feel a tug at your sleeve sometimes. Today it’s the cord of a telephone. The cord goes down between two bare rails.'
    : 'You went with the last note. There’s a pay phone here, wherever here is. You’ve never seen it take a coin. It rings.',
  dean: () => 'The first envelope from Osric Vell contains a pressed ivy leaf and a phone number. You dial. At the other end somebody’s laughing.',
};

export function openingCall(w: World) {
  const end = w.tale.ending;
  return calls[isEnding(end) ? end : 'open'](w);
}

/** The platform can be reached from either side. A crossing grants no reprieve from the fare. */
export const OTHER_SIDE: Chapter = {
  id: 'other-side', title: 'The Other Platform', place: 'Act II · The Other Lines',
  lead: w => w.has('ada-ticket') ? 'Find the four stops on Ada’s ticket.' : 'Find out who called from Farragut North.',
  async play(d, w) {
    const end = w.tale.ending, lost = end === 'forward';
    if (end === 'terminus') w.flag('last-note-' + (sleeve(w) ?? 'alone'));
    const attendant = w.dead('denise') ? JOAN : DENISE;
    const phone = { ...attendant, name: attendant.name + ' · on the phone' };
    await d.scene('metro', 'night', 'none');
    await platform(d, w);
    const booth = { ...attendant, id: 'extra-night-clerk', at: { x: 8, y: 7 }, facing: { x: 6, y: 8 } };
    await d.crowd([booth]);
    await d.look(booth.at, 0.55);
    await d.say(null, `Three weeks later. ${openingCall(w)}`);
    if (attendant === JOAN) await d.say(phone, 'Joan Bird. I took over Denise Okafor’s shift. Your number’s on a piece of tape under her desk. It says “In case it happens again.”');
    else if (lost) await d.say(phone, 'Denise Okafor, Farragut North. Sorry, I don’t know who I’m calling. I found your number in my own handwriting. Three times.');
    else if (w.has('denise-held')) await d.say(phone, end === 'relieved'
      ? 'Driver, keep those doors shut. It’s Denise. The boy with the dog said I should call you. He saw you put your hands up.'
      : 'It’s Denise. I tried four numbers before yours. The boy with the dog said to try you. He saw you put your hands up.');
    else await d.say(phone, end === 'relieved' ? 'Driver? Leave the doors shut. I mean it.' : 'It’s Denise. Can you come down here?');
    const ask = await d.choose(phone, 'There’s a little girl on the other platform. She’s been there since Tuesday.', [
      { id: 'cross', text: 'Go across and get her.' },
      { id: 'platform', text: 'Farragut North has one platform.' },
    ]);
    await d.say(phone, ask.id === 'cross' ? 'I tried. Listen to me. Yesterday there wasn’t another platform.' : 'Thank you. Would you mind telling my supervisor that?');
    await d.cue('doors');
    await d.look({ x: 9, y: 3 }, 0.84);
    const echo = { id: 'extra-reflection', name: 'Your reflection', look: w.you.look, at: { x: 10, y: 3 }, facing: { x: 11, y: 4 } };
    await d.crowd([booth, echo]);
    await d.say(null, end === 'dark' || end === 'terminus'
      ? 'The tracks are empty. A glass door slides out over the rails. Through it you can see the station name, backwards.'
      : 'A glass door slides out in front of the train. On the other side the tiles go on where the tracks should be.');
    await d.look({ x: 10, y: 3 }, 0.55, { acting: 'left-at-the-phone' });
    await d.say(null, end === 'relieved' ? 'The second hand on your watch stops. You leave the cap on the controls. Your reflection stays with the phone. Eighty-six seconds to go.'
        : 'You put one foot through. Your reflection stays where it is, holding the phone.');
    await d.scene('metro', 'night', 'solo');
    await platform(d, w);
    const child = { ...ADA, id: 'extra-ada', at: { x: 8, y: 7 }, facing: { x: 5, y: 9 } };
    await d.crowd([child, echo]);
    await d.look(child.at, 0.64);
    await d.say(ADA, 'Before you ask, I know where I live. It’s the station that’s lost.');
    await d.say(null, 'She opens a lunch tin. Inside are four ticket stubs and half a pear. Each stub has the same address in a different hand.');
    const choice = await d.choose(ADA, 'My mum built our kitchen. I watched her. How can four different people come and collect rent on it?', [
      { id: 'rent', text: 'Show me what they took.' },
      { id: 'mum', text: 'Where’s your mum now?' },
      { id: 'pear', text: 'That pear won’t keep. I’ll wait.' },
    ]);
    if (choice.id === 'pear') {
      w.flag('ada-pear');
      await d.say(null, 'She eats down to the seeds, very slowly. You sit on the tile beside her. Eventually she offers you the stem.');
      await d.say(ADA, 'That’s the key. Hold it by the thick end or it grows.');
    } else if (choice.id === 'rent') {
      w.flag('ada-receipt');
      await d.say(ADA, 'Blue took the taps. Green took the floor. Orange took the smell of toast. I can’t remember what Silver took. That might’ve been Orange too.');
    } else {
      w.flag('ada-mother');
      await d.say(ADA, 'On the other side of our kitchen door. She keeps pushing little notes under it. Yesterday one came through wet.');
    }
    await d.say(ADA, 'Mum says if we get all four tickets punched they have to put our street back. She wrote that bit twice.');
    w.flag('ada-ticket');
    w.did('Ada Bell gave you four tickets for the same kitchen. Get each line to honor its share.');
    await d.look({ x: 7, y: 8 }, 1.03);
    if (w.mates.length) {
      await d.say(null, lost ? 'Across the glass you see familiar faces. Nobody waves until Ada holds up a sign. HELP WANTED. BRING TOOLS.'
        : 'Behind you, the windows fill with faces you know. Somebody on the other side has been making calls.');
      await d.gather();
      await chorus(d, w, {
        maren: 'You there with the lunch tin. You’re in charge. Tell me what to carry.',
        pip: 'Four landlords. I know a lock that’ll give them all a very bad afternoon.',
        brannoch: 'What sort of toast? No, I’m asking. I might be able to do something about that one.',
        grukka: 'I know what a house smells like after a flood. We go to the water first.',
        ilyrene: 'May I see the backs? Oh, that’s clever. Each one sells the next one the right to collect.',
        fizzwick: 'I once rented a room with three walls. Every morning they took a different one.',
      }, 1);
    }
    await d.say(ADA, 'I’m Ada. We live at Number Six, Plover Street. If you see a blue door with a cat flap, knock low. Mum’s lying down so she can hear me.');
  },
};
