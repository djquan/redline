import { gloveBox, matchingPairs } from './matching-pairs';
import { charcoal } from './charcoal';
import { bake } from './bakery';
import { TRUNK } from './bell-street';
import { houseAddress } from './blue-house';
import type { Chapter, Director } from './director';
import { CITY_ACT, SYLVIE, here } from './number-six';
import { as, setOut } from './people';
import { SCALES, scales, unstick } from './postage';
import { twoKnots } from './knots';
import { campers } from './siding';
import { firstName, type Mate, type World } from './world';

interface Errand {
  business: string;
  question: string;
  accept: string;
  purpose: string;
  yes: string;
  no: string;
}

const errands: Record<Mate, Errand> = {
  maren: {
    business: 'Maren measures a length of bell rope from her boot to her knee.',
    question: 'How high can a nine-year-old reach? You could stand a whole class under most alarm bells and never hear a thing.',
    accept: 'Give it here. I’ll splice it onto the school bell.',
    purpose: 'Put the alarm within reach',
    yes: 'Use the loop at the bottom. A little one can stand in it. All they have to do is lift the other foot.',
    no: 'I’ll hang on to it. Handy length for a tow.',
  },
  brannoch: {
    business: 'Brannoch’s been making little wooden shoes. Just blocks, really, with a strap over each one.',
    question: 'I asked Sylvie how she reached the pedals. First year, she drove standing up. Take these in case we find another little driver?',
    accept: 'I’ll find a pair of feet to fit them.',
    purpose: 'Bring Brannoch’s pedal blocks to the cabs',
    yes: 'You know, I stood on a beer crate my first year at the forge. I was the only one surprised when it caught.',
    no: 'Aye. I’d sooner see them in a swing myself.',
  },
  grukka: {
    business: 'There’s white clay in the seams of Grukka’s boots.',
    question: 'Little bare footprints going up the wall of the lift. Coming out of school, I’d say. Will you find out where they went?',
    accept: 'Show me the print. I’ll follow it.',
    purpose: 'Track the barefoot pupil',
    yes: 'See where the big toe turns in? Left foot. Don’t follow the right one. They were hopping back and forth for a good long while.',
    no: 'Someone might have gone looking for me once. I’d have hated it.',
  },
  pip: {
    business: 'Pip has a brass doorknob wrapped in a handkerchief. He gives it a last polish.',
    question: 'Sylvie remembers a handle on the outside of her classroom door. Just the outside. Think you could fit this one inside?',
    accept: 'I’ll fit it. Any tricks to it?',
    purpose: 'Fit a handle inside the classroom',
    yes: 'Both hands. Turn till the square bit catches. And if anyone wants to know what you’re doing, you’re the locksmith. You’re late and it’s their fault.',
    no: 'Probably just as well. I’m quite attached to that one.',
  },
  fizzwick: {
    business: 'Fizzwick is trying to whistle through a gap in his teeth. He gets a very good imitation of a kettle running out of water.',
    question: 'Sylvie knows the speed limit round every bend in the city. Can’t remember one song from school. Ask the kids what they sing at playtime?',
    accept: 'I’ll bring you back a song. You can teach it to Sylvie.',
    purpose: 'Learn a playground song',
    yes: 'Get the rude bits right. I’ll know if you’ve improved it.',
    no: 'I’ll try her again. Sometimes you only have to get as far as the first rhyme and they’re away.',
  },
  ilyrene: {
    business: 'Ilyrene has taken the mirror off the taxi. In the glass the fire is burning down to gray ash.',
    question: 'This mirror is running about an hour fast. I’d like you to point it at a clock in the school. Preferably one with a date on it.',
    accept: 'I’ll try. What if I see myself an hour from now?',
    purpose: 'Test the mirror against the school clock',
    yes: 'Raise your hand. If you wave back, don’t tell me. I have quite enough on my plate.',
    no: 'Good. I was beginning to worry I’d be the one to explain this to the cabbie.',
  },
};

async function ask(d: Director, w: World, m: Mate) {
  const errand = errands[m], who = as(m);
  if (w.sweetheart === m) {
    await d.say(null, w.tale.ending === 'forward'
      ? 'You almost take your old place without asking. “Room for two?” A nod.'
      : 'You can tell by now when there’s a question coming. You wait.');
  }
  await d.say(null, errand.business);
  const answer = await d.choose(who, errand.question, [
    { id: 'carry-' + m, text: errand.accept, why: errand.purpose },
    { id: 'leave-' + m, text: 'I can’t promise that.' },
  ]);
  if (answer.id === 'carry-' + m) {
    w.flag('carry-' + m);
    w.did(firstName(m) + ' asked a favor. ' + errand.purpose + '.');
    const acting = m === 'grukka' || m === 'fizzwick' ? undefined : { errand: m };
    await d.say({ ...who, acting }, errand.yes);
  } else await d.say(who, errand.no);
}

export const LAYOVER: Chapter = {
  id: 'layover', title: 'Between Floors', place: CITY_ACT,
  lead: w => w.mates.length ? 'Talk by the fire, then take the lift down to school.' : 'Take the lift down to school.',
  async play(d, w) {
    await d.scene('siding', 'night', 'solo');
    await scales(d, w);
    const company = campers(w);
    await d.crowd(company);
    await d.departures('FIRST STATION', ['SCHOOL SERVICE']);
    await d.look({ x: 9.5, y: 7.5 }, 0.94);
    await d.say(null, 'The lift stops between floors. Firelight slips through the crack in the doors. You pull them apart and step out into the Siding.');
    const lift = w.has('city-brake') ? 'drop' : 'coin';
    const cab = here(SYLVIE, 'sylvie', 18, 9, 19, 10);
    await d.crowd([...company, cab]);
    await d.look(cab.at, 0.4, { acting: { lift, returning: false } });
    await d.say(null, lift === 'drop'
      ? 'Sylvie’s still holding the button. A drop of sweat hangs in the air under her chin. You count to thirty. It hasn’t fallen.'
      : 'Sylvie was tossing a coin from hand to hand. It hangs in the air between them. You count to thirty. It hasn’t moved.');
    await d.crowd(company);
    await d.look({ x: 9.5, y: 7.5 }, 0.84);
    const address = houseAddress(w.tale);
    if (address) await d.say(null, 'Someone has chalked the address on a stone beside the fire. ' + address + '. You could find this place in your sleep.');
    await twoKnots(d, w);
    const talked = new Set<string>();
    const pairs = matchingPairs(w);
    for (;;) {
      const spot = await d.roam([
        ...company.map(p => ({ id: p.id, look: p.look, facing: p.facing, label: firstName(p.id), at: p.at, height: 3, done: talked.has(p.id) })),
        { id: 'bell-street', at: TRUNK, label: 'Bell Street', height: 2.1, done: talked.has('bell-street') },
        { id: 'coals', at: { x: 9, y: 7 }, label: 'Tend the fire', done: talked.has('coals') },
        ...(w.has('found-mail') ? [] : [{ id: 'stuck-post', at: SCALES, label: 'Jammed scales', height: 2.7 }]),
        ...(pairs.length && !w.tale.pack?.some(f => f.source === 'Matching pairs') ? [{ id: 'matching-pairs', label: 'Taxi · Matching pairs', at: { x: 17, y: 6 } }] : []),
        { id: 'school-lift', at: { x: 20, y: 11 }, label: 'Back to the lift', purpose: 'lead' },
      ]);
      if (spot === 'school-lift') break;
      talked.add(spot);
      if (spot === 'bell-street') {
        await bake(d, w);
        await d.scene('siding', 'night', 'solo');
        await scales(d, w);
        await d.crowd(company);
        await d.departures('FIRST STATION', ['SCHOOL SERVICE']);
      } else if (spot === 'stuck-post') {
        await unstick(d, w);
      } else if (spot === 'matching-pairs') {
        await gloveBox(d, w, pairs);
      } else if (spot === 'coals') {
        const fuel = await d.choose(null, 'Under the ashes you find the end of a pencil. The wood is burnt away. What did you draw in the margins of your schoolbooks?', [
          { id: 'beasts', text: 'Great ugly beasts that ate the sums.' },
          { id: 'boats', text: 'Boats. I could draw a whole harbor in an inch.' },
          { id: 'own-name', text: 'I never went to school. I practiced my name in the dirt.' },
        ]);
        w.flag('margin-' + fuel.id);
        await d.look({ x: 9, y: 7 }, 0.66, { acting: charcoal(w, 'arm') });
        await d.say(null, fuel.id === 'beasts' ? 'You draw one on your wrist. It could have the better part of a long division for breakfast.'
          : fuel.id === 'boats' ? 'You draw a little boat on your wrist. Top of the tide. A good wind behind it.'
          : 'You write your name on your arm. It’s a fine hand. Every stroke of it yours.');
      } else {
        const friend = company.find(p => p.id === spot)!;
        await d.look(friend.at, 0.63);
        await ask(d, w, friend.id);
      }
      await d.look({ x: 10, y: 7 }, 1.02);
    }
    if (company.length) {
      await setOut(d, w);
      await d.gather();
    }
    await d.crowd([cab]);
    await d.cue('doors');
    await d.look(cab.at, 0.4, { acting: { lift, returning: true } });
    await d.say(null, lift === 'drop' ? 'You step back into the lift. The drop lands on Sylvie’s boot.' : 'You step back into the lift. The coin lands in Sylvie’s palm.');
    await d.look(cab.at, 0.4, { acting: 'school-names' });
    await d.say(null, 'The lift jolts. Someone has pushed a piece of paper under the doors. Thirty names in two neat columns. The bottom of the sheet is folded under.');
    await d.look(cab.at, 0.4, { acting: 'school-roll' });
    await d.say(null, 'One more name in pencil. Ada Bell. First day of service on her ninth birthday.');
    w.flag('ada-enrolled');
    w.did('First Station has added Ada Bell to the class roll.');
  },
};
