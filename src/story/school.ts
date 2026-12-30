import { charcoal } from './charcoal';
import { namesOf } from './companions';
import { unfinishedFavors } from './network-notes';
import { BIRDIE, deliver } from './depot';
import type { Arrival, Chapter, Director, Speaker } from './director';
import { ADA } from './other-side';
import { SYLVIE, here } from './number-six';
import { TRAVELLER, only } from './people';
import type { World } from './world';

export const FOURTH_ACT = 'Act IV · First Station';
export const MISS_KEENE: Required<Speaker> = {
  name: 'Etta Keene',
  look: { ...TRAVELLER, body: 'Mage', cloth: '#752134', accent: '#eeac52', skin: '#a87155', hair: '#b5aea0', features: ['glasses', 'post-coat'] },
};
export const GIRL = { ...BIRDIE, name: 'Birdie Bell' };

/** Restore the work of the party on every return to Room Nine. */
export async function roomNine(d: Director, w: World, arrival: Arrival = 'party') {
  await d.scene('school', 'day', arrival);
  if (w.has('delivered-pip')) await d.showObject('inside-handle', true);
  if (w.has('delivered-maren')) await d.showObject('bell-extension', true);
  if (w.has('delivered-ilyrene') && !w.has('tail-watch-ahead')) await d.showObject('fast-mirror', true);
  if (w.has('eleven-past')) await d.showObject('school-minute', true, false);
}

const etta = { ...MISS_KEENE, acting: 'class-three' } as const;
const birdie = { ...GIRL, acting: 'class-three' } as const;
const sylvie = { ...SYLVIE, acting: 'class-three' } as const;

async function permission(d: Director, w: World) {
  await d.look({ x: 9.8, y: 2.6 }, 0.78);
  await d.say({ ...etta, acting: { classSlip: 'press' } }, 'One permission slip. A white sheet for the family, a blue one for the school. Press down here. See how the mark comes through?');
  await d.say({ ...sylvie, acting: { classSlip: 'white' } }, 'Dad signed the white one. We went on the trip. We came back in time for lunch.');
  await d.say({ ...birdie, acting: { classSlip: 'blue' } }, 'I put my hand on the blue one. We’re still on the trip.');
  await d.look({ x: 9.8, y: 2.6 }, 0.78, { acting: 'separate-copies' });
  await d.say(null, 'Etta separates the sheets. On the white sheet, a small left hand with a cut across the thumb. On the blue sheet, the same hand is making a fist.');
  const ask = await d.choose(etta, 'That blue paper copied the children, too. I counted thirty off the tram. It took me a year to think of counting the ones still on it.', [
    { id: 'family', text: 'Why not take them home?' },
    { id: 'younger', text: 'Birdie, what was your dad like?' },
    { id: 'paper', text: 'Could we tear up the blue sheet?' },
  ]);
  if (ask.id === 'paper') {
    await d.say(birdie, 'I tried. It hurt.');
    await d.say(etta, 'I got the tape. She held the edges together with her good hand. That elbow still aches when it rains.');
    w.flag('paper-hurts');
  } else if (ask.id === 'younger') {
    await d.say(birdie, 'He’s a terrible cheat at cards. When you win he makes you tell him how you did it.');
    await d.say(sylvie, 'And while you’re telling him he takes the coins back.');
    w.flag('bell-cards');
  } else {
    await d.say(etta, 'I took a boy home once. He opened the door himself. He had a beard. The little one went out into the garden to be sick.');
    w.flag('home-visit');
  }
  await d.say(etta, 'When a station disappears, one of my pupils drives the passengers to safety. We set aside five minutes for it on Thursday mornings.');
  await d.say(birdie, 'It was five minutes the first time. I’ve had the same loose tooth for six hundred trips.');
  await d.say(sylvie, 'Whose idea was it to put my daughter on that list?');
  await d.say(etta, 'Mr. Sutter. He prints the lists in the composing room. I invite him up to meet the children every year. He’s never come.');
  w.flag('carbon-class');
  w.did('The blue copy of each school form made a second child. Thirty children have driven the rescue trains ever since.');
}

async function margin(d: Director, w: World) {
  if (w.has('margin-beasts')) {
    await d.say(null, 'Birdie copies the monster on your wrist into her arithmetic book. She has it start with the fractions.');
    await d.say(GIRL, 'He’ll have to come back tomorrow. I’ve got pages.');
  } else if (w.has('margin-boats')) {
    await d.say(null, 'Birdie lines up her wrist with yours. Then she takes your pencil. A little way up your arm she draws a quay, a crane and a man with his hat in his hand.');
    await d.say(GIRL, 'That’s my dad. He’s always early.');
  } else if (w.has('margin-own-name')) {
    await d.say(null, 'Birdie reads the name on your arm. She tries it in her own hand. She puts a gold star beside each of them.');
    await d.say(GIRL, 'I’m allowed to mark the writing on Thursdays.');
  } else {
    await d.say(null, 'The margin is full of little windows. Behind each one somebody in a different hat is waiting for a train.');
  }
}

async function explore(d: Director, w: World) {
  for (;;) {
    await d.look({ x: 8, y: 3.5 }, 1);
    const target = await d.roam([
      { id: 'knob', at: { x: 3, y: 0 }, footprint: [{ x: 2, y: 0 }, { x: 3, y: 0 }], label: w.has('carry-pip') ? 'Fit Pip’s handle' : 'Check the door', height: 3, done: w.has('door-checked') },
      { id: 'rope', at: { x: 5, y: 0 }, label: w.has('carry-maren') ? 'Tie Maren’s rope' : 'Inspect the alarm', height: 5.3, done: w.has('alarm-checked') },
      { id: 'mirror', at: { x: 14, y: 0 }, label: w.has('carry-ilyrene') ? 'Test the mirror' : 'Read the clock', height: 4.5, done: w.has('clock-checked') },
      { id: 'drawing', at: { x: 6, y: 5 }, label: 'Birdie’s exercise book', done: w.has('school-margins') },
      { id: 'class', actor: 'extra-keene', at: { x: 11, y: 3 }, height: 3.1, label: 'Ask about Ada', purpose: 'lead' },
    ]);
    if (target === 'class') {
      const pending = unfinishedFavors(w.tale, 'find-nico');
      if (!pending.length) break;
      const ready = await d.choose(null, `You still have something to do here for ${namesOf(pending)}.`, [
        { id: 'wait-here', text: 'Give me a moment.', why: 'Look around Room Nine' },
        { id: 'ask-now', text: 'I need to know about Ada.', why: 'Leave those promises unfulfilled' },
      ]);
      if (ready.id === 'ask-now') break;
      continue;
    }
    if (target === 'drawing') {
      w.flag('school-margins');
      await d.look({ x: 6.4, y: 5 }, 0.5, { acting: charcoal(w, 'school') });
      await margin(d, w);
    } else if (target === 'knob') {
      w.flag('door-checked');
      await d.look({ x: 2.65, y: 0.65 }, 0.42, w.has('carry-pip') ? { acting: { classroom: 'fit' } } : undefined);
      if (w.has('carry-pip')) {
        await d.showObject('inside-handle', true);
        await d.say(null, 'Both hands. A quarter turn. The brass knob catches with a click you feel in your wrists.');
        await deliver(d, w, 'pip', 'Pip’s doorknob opens the schoolroom from the inside.', 'Try it, Birdie. Best sound in the world, a lock giving in.', { classroom: 'knob' });
        await d.say({ ...GIRL, acting: { classroom: 'turn' } }, 'Does Miss Keene know how to take it off?');
        await d.look({ x: 3, y: 1 }, 0.42, { acting: { classroom: 'catch' } });
        await d.say(null, 'You show her how to put it back. Then she does it again with her eyes shut.');
      } else await d.say(null, 'The door has no handle on this side. Through a little square hole you can see a yard full of wet leaves.');
    } else if (target === 'rope') {
      w.flag('alarm-checked');
      await d.look({ x: 5, y: 0.35 }, 0.47, w.has('carry-maren') ? { acting: { classroom: 'splice' } } : undefined);
      if (w.has('carry-maren')) {
        await d.showObject('bell-extension', true);
        await d.say(null, 'You splice in the extra rope. The loop hangs just off the boards.');
        await deliver(d, w, 'maren', 'Maren’s loop lets the smallest pupil sound the alarm.', 'At the watch house we had to be out the door by the third stroke. Give it a pull. Let’s see who comes running.', { classroom: 'loop' });
        await d.say({ ...GIRL, acting: { classroom: 'wait' } }, 'I’m saving it. When I ring this, everybody has to come outside. Even the people in the offices.');
      } else await d.say(null, 'Half a dozen little dents in the wall where someone has tried to hit the bell with a piece of chalk.');
    } else {
      w.flag('clock-checked');
      await d.look({ x: 14, y: 0.4 }, 0.48, w.has('clock-read') ? { acting: 'reversed-roll' } : undefined);
      await d.say(null, w.has('clock-read') ? 'Ten past ten. Just like the clock in the Bells’ kitchen. Here the names are coming out in reverse.' : 'Thursday. Ten past ten. The second hand quivers at the top of the dial.');
      if (w.has('carry-ilyrene')) {
        await d.showObject('fast-mirror', true);
        await d.look({ x: 14, y: 0.4 }, 0.48, { acting: 'key-in-glass' });
        await d.say(null, 'An hour from now it will still be ten past ten. Your reflection is a little out of breath. It has a brass key between its teeth.');
        await deliver(d, w, 'ilyrene', 'Ilyrene’s mirror caught a glimpse of a brass key, an hour ahead.', 'I distinctly remember saying not to tell me. Was it a big key?', { classroom: 'mirror' });
        await d.say({ ...GIRL, acting: { classroom: 'key' } }, 'That’s the key to the duplicator. Mr. Sutter sleeps with it round his neck.');
      }
    }
  }
}

export const SCHOOL: Chapter = {
  id: 'school', title: 'One for the Book', place: FOURTH_ACT,
  lead: () => 'Look around Room Nine. Ask the teacher who signed Ada up.',
  async play(d, w) {
    await roomNine(d, w);
    const pair = [here(SYLVIE, 'sylvie', 8, 3, 9, 3), here(GIRL, 'driver', 9, 3, 8, 3)];
    await d.crowd(pair);
    await d.look({ x: 8.5, y: 3 }, 0.68);
    await d.say(null, 'Thirty places. Thirty exercise books open at the same sum. The other children are out at play.');
    const child = { ...GIRL, acting: 'class-pair' } as const;
    await d.say(child, 'People call me Birdie. Too many Sylvies in this class.');
    await d.say({ ...SYLVIE, acting: 'class-pair' }, 'There were only two of us.');
    await d.say(child, 'Three now. Counting you.');
    const introduce = await d.choose(child, 'Are you my aunt?', [
      { id: 'truth', text: 'She’s you, grown up. Ada’s mum.' },
      { id: 'private', text: 'Let Sylvie tell her.' },
      ...only(w.has('delivered-brannoch'), { id: 'window', text: 'Why that window, Birdie?' }),
    ]);
    if (introduce.id === 'truth') {
      w.flag('birdie-knows');
      await d.say(child, 'Can I see a picture of Ada?');
      await d.look({ x: 8.5, y: 3 }, 0.54, { photograph: [ADA.look], location: 'ada' });
      await d.say(null, 'Sylvie unfolds a school photograph. Birdie runs a finger under the name, then stops at the eight.');
    } else if (introduce.id === 'private') {
      w.flag('two-sylvies');
      await d.look({ x: 8.5, y: 1.4 }, 0.46);
      await d.say(null, 'You study the timetable. A few minutes later you hear Birdie ask if Dad ever learned to whistle.');
    } else {
      w.flag('window-key');
      await d.say(child, 'Mr. Sutter’s got a spare key on the ledge above his door. I can see it now. I thought it was a dead bee.');
    }
    await d.crowd([...pair, here(MISS_KEENE, 'keene', 11, 3, 9, 3)]);
    await d.look({ x: 10, y: 3 }, 0.85);
    await d.say(etta, 'Birdie, who let you in here with your outside shoes on?');
    await d.look({ x: 9.5, y: 3 }, 0.52, { acting: 'recognition' });
    await d.say(null, 'Miss Keene looks from Birdie to the woman beside her. Her eyes travel all the way up.');
    await d.say(etta, 'Oh, my dear. Look how tall you got.');
    await explore(d, w);
    await permission(d, w);
    await d.say(etta, 'Upstairs at First Station they’re building homes for my class. Thirty front doors. Your four lines paid for the wood, the pipes, the heat and the time.');
    await d.say(sylvie, w.has('city-flats') ? 'They’ve already taken our houses. Now they want Ada to drive while the others walk out?'
      : 'So for one of these children to go home, my daughter has to take the wheel?');
    await d.say(etta, 'One new pupil every time a driver leaves. That’s the rule. Sutter’s printing the next class tonight.');
    await d.say(birdie, 'He’s a driver short already. Nico’s gone over the fence. Come on. I’ll show you where.');
    w.flag('find-nico');
    w.did('Nico climbed out of the schoolyard. Get to him before Mr. Sutter prints the new class.');
  },
};
