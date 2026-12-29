import { gloveBox, matchingPairs } from './matching-pairs';
import { charcoal } from './charcoal';
import { bake } from './bakery';
import { TRUNK } from './bell-street';
import { houseAddress } from './blue-house';
import type { Chapter, Director } from './director';
import { CITY_ACT } from './number-six';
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
    business: 'Maren has a piece of bell rope stretched from her boot to her knee. She holds it up for inspection.',
    question: 'How high would you say a nine-year-old can reach? Every alarm I’ve ever seen, you could have a whole crowd of children underneath it and never hear a thing.',
    accept: 'Give it here. I’ll splice it onto the school bell.',
    purpose: 'Put the alarm within reach',
    yes: 'Use the loop at the bottom. A little one can stand in it. All they have to do is lift the other foot.',
    no: 'I’ll hang on to it. Handy length for a tow.',
  },
  brannoch: {
    business: 'He’s stood two little blocks of wood on end by the fire. Each has a strap across the top.',
    question: 'I asked Sylvie how she reached the pedals. She says the first year she drove standing up. Would you take these along? In case we’ve got a small driver.',
    accept: 'I’ll see that a pair of feet finds them.',
    purpose: 'Bring Brannoch’s pedal blocks to the cabs',
    yes: 'You know, I stood on a beer crate my first year at the forge. I was the only one surprised when it caught.',
    no: 'Aye. I’d sooner see them in a swing myself.',
  },
  grukka: {
    business: 'Grukka has a boot off. A thin line of white clay runs across the sole.',
    question: 'There are little bare feet going up the wall of the lift. Coming out of school, I’d say. I want to know where they went.',
    accept: 'Show me the print. I’ll follow it.',
    purpose: 'Track the barefoot pupil',
    yes: 'See where the big toe turns in? Left foot. Don’t follow the right one. They were hopping back and forth for a good long while.',
    no: 'Someone might have gone looking for me once. I’d have hated it.',
  },
  pip: {
    business: 'Pip unrolls a cloth on his knee. A brass doorknob rolls off it into your lap.',
    question: 'I asked Sylvie about the door to her classroom. She remembers a handle on the outside. I’d like you to do a small job for me on the inside.',
    accept: 'Does it come with instructions?',
    purpose: 'Fit a handle inside the classroom',
    yes: 'Both hands. Turn till the square bit catches. And if anyone wants to know what you’re doing, you’re the locksmith. You’re late and it’s their fault.',
    no: 'Probably just as well. I’m quite attached to that one.',
  },
  fizzwick: {
    business: 'Fizzwick is trying to whistle through a gap in his teeth. He gets a very good imitation of a kettle running out of water.',
    question: 'Sylvie can tell you the speed limit round every bend in the city. Can’t remember a single song from school. Would you ask the kids what they sing at playtime?',
    accept: 'I’ll bring you back a song. You can teach it to Sylvie.',
    purpose: 'Learn a playground song',
    yes: 'Get the rude bits right. I’ll know if you’ve improved it.',
    no: 'I’ll try her again. Sometimes you only have to get as far as the first rhyme and they’re away.',
  },
  ilyrene: {
    business: 'Ilyrene has taken the mirror off the taxi. In the glass the fire is burning down to gray ash.',
    question: 'This mirror is running about an hour fast. I’d like you to point it at a clock in the school. Preferably one with a date on it.',
    accept: 'And if I see myself an hour from now?',
    purpose: 'Test the mirror against the school clock',
    yes: 'Raise your hand. If you wave back, don’t tell me. I have quite enough on my plate.',
    no: 'Good. I was beginning to worry I’d be the one to explain this to the cabbie.',
  },
};

async function ask(d: Director, w: World, m: Mate) {
  const errand = errands[m], who = as(m);
  if (w.sweetheart === m) {
    await d.say(null, w.tale.ending === 'forward'
      ? 'You start to sit in the old spot. You catch yourself and ask first. A nod. Room for two.'
      : 'For a while you sit touching shoulders. You can tell by now when there’s a question coming.');
  }
  await d.say(null, errand.business);
  const answer = await d.choose(who, errand.question, [
    { id: 'carry-' + m, text: errand.accept, why: errand.purpose },
    { id: 'leave-' + m, text: 'I can’t promise that.' },
  ]);
  if (answer.id === 'carry-' + m) {
    w.flag('carry-' + m);
    w.did(firstName(m) + ' asked a favor. ' + errand.purpose + '.');
    await d.say(who, errand.yes);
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
    await d.say(null, 'The lift stops between floors. There’s a crack of warm light in the doors. You prise them apart and step out into the Siding.');
    await d.say(null, w.has('city-brake')
      ? 'Behind you Sylvie is holding the button down. A drop of sweat hangs off her nose. You count to thirty. It hasn’t fallen.'
      : 'You can still see Sylvie through the gap. She was tossing a coin from hand to hand. It hangs in the air between them.');
    const address = houseAddress(w.tale);
    if (address) await d.say(null, 'Someone has chalked the address on a stone beside the fire. ' + address + '. You could find this place in your sleep.');
    await twoKnots(d, w);
    const talked = new Set<string>();
    const pairs = matchingPairs(w);
    let quote: number | undefined;
    for (;;) {
      const spot = await d.roam([
        ...company.map(p => ({ id: p.id, look: p.look, facing: p.facing, label: firstName(p.id), at: p.at, height: 3, done: talked.has(p.id) })),
        { id: 'bell-street', at: TRUNK, label: 'Bell Street', height: 2.1, done: talked.has('bell-street') },
        { id: 'coals', at: { x: 9, y: 7 }, label: 'Tend the fire', done: talked.has('coals') },
        ...(w.has('found-mail') ? [] : [{ id: 'stuck-post', at: SCALES, label: 'Jammed scales', height: 2.7 }]),
        ...(pairs.length && (quote === undefined || w.tale.silver > quote) ? [{ id: 'matching-pairs', label: 'Taxi · Matching pairs', at: { x: 17, y: 6 } }] : []),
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
        quote = w.tale.silver;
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
    await d.cue('doors');
    await d.say(null, w.has('city-brake') ? 'The drop lands on Sylvie’s boot.' : 'The coin lands heads up in Sylvie’s palm.');
    await d.say(null, 'The lift jolts. Someone has pushed a piece of paper under the doors. Thirty names in two neat columns. One more in pencil at the bottom.');
    await d.say(null, 'Ada Bell. First day of service on her ninth birthday.');
    w.flag('ada-enrolled');
    w.did('First Station has added Ada Bell to the class roll.');
  },
};
