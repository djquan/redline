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
  dark: () => 'You can still hear them under the floorboards. Forty-one thousand people in the dark. Tonight, above all those voices, a telephone rings.',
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
  dean: () => 'The first envelope from Osric Vell holds a pressed ivy leaf and a phone number. The phone rings. The numbers match.',
};

export function openingCall(w: World) {
  const end = w.tale.ending;
  return calls[isEnding(end) ? end : 'open'](w);
}

/** The platform can be reached from either side. A crossing grants no reprieve from the fare. */
export const OTHER_SIDE: Chapter = {
  id: 'other-side', title: 'The Other Platform', place: 'Act II · The Other Lines',
  lead: w => w.has('ada-ticket') ? 'Get Ada’s four tickets punched.' : 'Find out who called from Farragut North.',
  async play(d, w) {
    const end = w.tale.ending, lost = end === 'forward';
    if (end === 'terminus') w.flag('last-note-' + (sleeve(w) ?? 'alone'));
    const attendant = w.dead('denise') ? JOAN : DENISE;
    const phone = { ...attendant, name: attendant.name + ' · on the phone', acting: 'night-clerk' as const };
    await d.scene('metro', 'night', 'none');
    await platform(d, w);
    const booth = { ...attendant, id: 'extra-night-clerk', at: { x: 8, y: 7 }, facing: { x: 9, y: 9 } };
    await d.crowd([booth]);
    await d.look({ x: 8.5, y: 7.5 }, 0.43, { acting: 'night-clerk' });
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
    await d.say(phone, ask.id === 'cross' ? 'I tried. I come up the same stairs every time. She waves at me from across the tracks.' : 'Thank you. Would you mind telling my supervisor that?');
    await d.cue('doors');
    await d.look({ x: 9, y: 3 }, 0.84);
    const echo = { id: 'extra-reflection', name: 'Your reflection', look: w.you.look, at: { x: 10, y: 3 }, facing: { x: 11, y: 4 } };
    await d.crowd([booth, echo]);
    const doors = end === 'dark' || end === 'terminus'
      ? 'The tracks are empty. A glass door slides out over the rails. FARRAGUT NORTH reads backwards.'
      : 'A glass door slides out in front of the train. Beyond it, platform tiles stretch across the tracks.';
    await d.say(null, end === 'relieved' ? doors : `The first note of the chime comes down the phone. The second sounds beside you. ${doors}`);
    await d.look({ x: 10, y: 3 }, 0.55, { acting: 'left-at-the-phone' });
    await d.say(null, end === 'relieved' ? 'The second hand on your watch stops. You leave the cap on the controls. Your reflection stays with the phone. Eighty-six seconds to go.'
        : 'You put one foot through. Your reflection stays where it is, holding the phone.');
    await d.scene('metro', 'night', 'solo');
    await platform(d, w);
    const besideAda = { x: 9, y: 8 };
    const child = { ...ADA, id: 'extra-ada', at: { x: 8, y: 8 }, facing: { x: 9, y: 8.85 },
      seated: 'bench' as const, lift: 0.7, offset: { x: 0.1, y: 0.11 } };
    await d.crowd([child, echo]);
    const byBench = [besideAda, { x: 8, y: 9 }, { x: 7, y: 9 }, { x: 6, y: 8 }];
    await d.regroup(byBench);
    await d.look({ x: 9, y: 8.5 }, 0.39);
    const byTin = { ...ADA, acting: 'adas-bench' as const };
    await d.say(byTin, 'Before you ask, I know where I live. It’s the station that’s lost.');
    await d.look({ x: 9, y: 8.5 }, 0.39, { acting: 'adas-lunch' });
    await d.say(null, 'The girl on the bench opens her lunch tin. Half a pear and four ticket stubs. The same address on each one, in four different hands.');
    const choice = await d.choose(byTin, 'Mum built our kitchen. I held the nails. How come four different people get to charge us rent for it?', [
      { id: 'rent', text: 'Show me what they took.' },
      { id: 'mum', text: 'Where’s your mum now?' },
      { id: 'pear', text: 'That pear won’t keep. I’ll wait.' },
    ]);
    if (choice.id === 'pear') {
      w.flag('ada-pear');
      await d.look({ x: 9, y: 8.5 }, 0.39, { acting: 'pear-key' });
      await d.say(null, 'You wait beside her. She eats right down to the seeds, taking her time. Eventually she offers you the stem.');
      await d.say({ ...ADA, acting: 'pear-key' }, 'That’s the key. Hold it by the thick end or it grows.');
    } else if (choice.id === 'rent') {
      w.flag('ada-receipt');
      await d.say(byTin, 'Blue took the taps. Green took the floor. Orange took the smell of toast. Silver took the whole house. Here, you keep the receipt. There’s a funny bit about dessert.');
    } else {
      w.flag('ada-mother');
      await d.say(byTin, 'On the other side of our kitchen door. She keeps pushing little notes under it. Yesterday one came through wet.');
    }
    await d.say(byTin, 'Mum says we need a punch from each line. All four, and they have to put Plover Street back. She underlined “have to” twice.');
    w.flag('ada-ticket');
    w.did('Ada gave you four tickets for the same kitchen. Get one punched on each line to bring back Plover Street.');
    await d.look({ x: 7, y: 8 }, 1.03);
    if (w.mates.length) {
      await d.say(null, lost ? 'Footsteps on the stairs. You know every one of them. Nobody calls your name. Ada cups her hands around her mouth and shouts, “Help wanted! Bring tools!”'
        : 'Someone’s coming down the stairs two at a time. You know those footsteps. Somebody on the other side has been making calls.');
      await d.gather();
      await d.regroup(byBench);
      await d.look({ x: 8, y: 8.5 }, 0.57);
      await chorus(d, w, {
        maren: 'You there with the lunch tin. You’re in charge. Tell me what to carry.',
        pip: 'Four landlords. I know a lock that’ll give them all a very bad afternoon.',
        brannoch: choice.id === 'rent' ? 'What sort of toast? No, I’m asking. I might be able to do something about that one.'
          : 'Four tickets. Right. Have you had anything to eat besides that pear?',
        grukka: choice.id === 'pear' ? 'Show me which way you came, little one. I can follow tracks on tile.'
          : 'I know what a house smells like after a flood. We should try the water first.',
        ilyrene: 'May I see the backs? Oh, that’s clever. Each one sells the next one the right to collect.',
        fizzwick: 'I once rented a room with three walls. Every morning they took a different one.',
      }, 1);
    }
    await d.say(byTin, 'I’m Ada. We live at Number Six, Plover Street. If you see a blue door with a cat flap, knock low. Mum’s lying down so she can hear me.');
  },
};
