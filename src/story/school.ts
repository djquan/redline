import { charcoal } from './charcoal';
import { namesOf } from './companions';
import { unfinishedFavors } from './network-notes';
import { BIRDIE, deliver } from './depot';
import type { Arrival, Chapter, Director, Speaker } from './director';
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

async function permission(d: Director, w: World) {
  await d.look({ x: 9.8, y: 2.6 }, 0.78);
  await d.say(MISS_KEENE, 'Here. A white sheet for the family. A blue sheet underneath for the school. Whatever you put on the top comes through on the bottom.');
  await d.say(SYLVIE, 'Dad signed the white one. We went on the trip. We came back in time for lunch.');
  await d.say(GIRL, 'I signed the blue one. We’re still on the trip.');
  await d.look({ x: 9.8, y: 2.6 }, 0.78, { acting: 'separate-copies' });
  await d.say(null, 'Etta separates the sheets. You can see the print of a small left hand on both. The white one has a cut across the thumb. The blue one is making a fist.');
  const ask = await d.choose(MISS_KEENE, 'It took me a year to work out there were two of each child. By then I knew this lot rather well.', [
    { id: 'family', text: 'Why haven’t you taken them home?' },
    { id: 'younger', text: 'Birdie, what do you remember about your dad?' },
    { id: 'paper', text: 'What would happen if we tore up the blue sheet?' },
  ]);
  if (ask.id === 'paper') {
    await d.say(GIRL, 'I tried. It hurt.');
    await d.say(MISS_KEENE, 'We taped it back up. Now she gets a little ache in her elbow when it rains.');
    w.flag('paper-hurts');
  } else if (ask.id === 'younger') {
    await d.say(GIRL, 'He’s a terrible cheat at cards. When you win he makes you tell him how you did it.');
    await d.say(SYLVIE, 'And while you’re telling him he takes the coins back.');
    w.flag('bell-cards');
  } else {
    await d.say(MISS_KEENE, 'I did once. The little boy upstairs had grown a beard. He had to go into the garden to be sick.');
    w.flag('home-visit');
  }
  await d.say(MISS_KEENE, 'Every time a town loses a station, one of these children gets into a cab and takes the passengers somewhere safe. For them it’s five minutes out of a Thursday morning.');
  await d.say(GIRL, 'It was five minutes the first time. I’ve had the same loose tooth for six hundred trips.');
  await d.say(SYLVIE, 'Whose idea was it to put my daughter on that list?');
  await d.say(MISS_KEENE, 'The man who prints it. Mr. Sutter, in the composing room. He’s never been in here. I’ve invited him every year.');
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
      await d.look({ x: 2.65, y: 0.65 }, 0.42);
      if (w.has('carry-pip')) {
        await d.showObject('inside-handle', true);
        await d.say(null, 'Both hands. A quarter turn. The brass knob catches with a click you feel in your wrists.');
        await deliver(d, w, 'pip', 'Pip’s doorknob opens the schoolroom from the inside.', 'That’s it. Go on then. Try it.');
        await d.say(GIRL, 'Does Miss Keene know how to take it off?');
        await d.say(null, 'You show her how to put it back.');
      } else await d.say(null, 'The door has no handle on this side. Through a little square hole you can see a yard full of wet leaves.');
    } else if (target === 'rope') {
      w.flag('alarm-checked');
      await d.look({ x: 5, y: 0.35 }, 0.47);
      if (w.has('carry-maren')) {
        await d.showObject('bell-extension', true);
        await d.say(null, 'You splice in the extra rope. The loop hangs just off the boards.');
        await deliver(d, w, 'maren', 'Maren’s loop lets the smallest pupil sound the alarm.', 'Have a go. I’ve always wanted to know who comes running.');
        await d.say(GIRL, 'I’m saving it. When I ring this everybody has to come outside. Even the people in the offices.');
      } else await d.say(null, 'Half a dozen little dents in the wall where someone has tried to hit the bell with a piece of chalk.');
    } else {
      w.flag('clock-checked');
      await d.look({ x: 14, y: 0.4 }, 0.48, w.has('clock-read') ? { acting: 'reversed-roll' } : undefined);
      await d.say(null, w.has('clock-read') ? 'Ten past ten. Just like the clock in the Bells’ kitchen. Here the names are coming out in reverse.' : 'Thursday. Ten past ten. The second hand quivers at the top of the dial.');
      if (w.has('carry-ilyrene')) {
        if (w.has('clock-read')) await d.look({ x: 14, y: 0.4 }, 0.48);
        await d.showObject('fast-mirror', true);
        await d.say(null, 'An hour from now it will still be ten past ten. Your reflection is a little out of breath. It has a brass key between its teeth.');
        await deliver(d, w, 'ilyrene', 'Ilyrene’s mirror caught a glimpse of a brass key, an hour ahead.', 'I distinctly remember saying not to tell me.');
        await d.say(GIRL, 'That’s the key to the duplicator. Mr. Sutter sleeps with it round his neck.');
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
    await d.say(GIRL, 'People call me Birdie. It saves a lot of putting up the wrong hand. There are three Sylvies in my class.');
    await d.say(SYLVIE, 'There were two.');
    await d.say(GIRL, 'There are three now.');
    const introduce = await d.choose(GIRL, 'Are you my aunt?', [
      { id: 'truth', text: 'This is Sylvie Bell. She grew up. She’s got a little girl of her own.' },
      { id: 'private', text: 'Let Sylvie decide what to tell her.' },
      ...only(w.has('delivered-brannoch'), { id: 'window', text: 'You wanted to look out of a window. Why that one?' }),
    ]);
    if (introduce.id === 'truth') {
      w.flag('birdie-knows');
      await d.say(GIRL, 'Can I see a picture?');
      await d.say(null, 'Sylvie unfolds a school photograph. Birdie touches the gap in Ada’s smile with the tip of her finger.');
    } else if (introduce.id === 'private') {
      w.flag('two-sylvies');
      await d.say(null, 'You study the timetable. A few minutes later you hear Birdie ask if Dad ever learned to whistle.');
    } else {
      w.flag('window-key');
      await d.say(GIRL, 'Mr. Sutter’s got a spare key on the ledge above his door. I can see it now. I thought it was a dead bee.');
    }
    await d.crowd([...pair, here(MISS_KEENE, 'keene', 11, 3, 9, 3)]);
    await d.look({ x: 10, y: 3 }, 0.85);
    await d.say(MISS_KEENE, 'Birdie, who let you in here with your outside shoes on?');
    await d.say(null, 'The teacher sees Sylvie. She takes her glasses off. She puts them on again.');
    await d.say(MISS_KEENE, 'Oh, my dear. Look how tall you got.');
    await explore(d, w);
    await permission(d, w);
    await d.say(MISS_KEENE, 'They’re building a way out above our heads. First Station. Thirty front doors, one for each child. The four lines bought the wood, the pipes, the heat and the time.');
    await d.say(SYLVIE, w.has('city-flats') ? 'They’ve already taken our houses. Now they want Ada to drive while the others walk out?'
      : 'You’re telling me my daughter has to take a shift so her mother can go home?');
    await d.say(MISS_KEENE, 'One new pupil every time a driver leaves. That’s the rule. Sutter’s printing the next class tonight.');
    await d.say(GIRL, 'He’s a driver short already. Nico’s gone over the fence.');
    w.flag('find-nico');
    w.did('Nico climbed out of the schoolyard. Get to him before Mr. Sutter prints the new class.');
  },
};
