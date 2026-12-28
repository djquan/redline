import { SUTTER } from './composing';
import type { Bystander, Chapter, Director } from './director';
import { SYLVIE, here } from './number-six';
import { as, only } from './people';
import { MILA, NICO } from './recess';
import { FLOWERS } from './rescue';
import { FOURTH_ACT, GIRL } from './school';
import { ARTHUR } from './window';
import type { World } from './world';

export function student(w: World) {
  return w.has('pupil-print') ? SUTTER : w.has('pupil-mother') ? SYLVIE : w.has('pupil-her-choice') ? ARTHUR : undefined;
}

function pupils(w: World): Bystander[] {
  const pupil = student(w);
  return [
    here(GIRL, 'driver', 14, 3, 13, 4),
    ...(pupil ? [here(pupil, 'pupil', 13, 4, 14, 3)] : []),
    here(FLOWERS, 'flowers', 8, 3, 9, 3), here(NICO, 'nico', 9, 3, 8, 3),
  ];
}

async function hands(d: Director, w: World) {
  await d.look({ x: 14.1, y: 3.55 }, 0.8);
  await d.say(GIRL, 'Here’s your brake. Feel how it pushes back? Now see if you can stop pushing and still keep your hand on it.');
  if (w.has('pupil-mother')) {
    await d.say(SYLVIE, 'You keep your thumb out of the way in case it kicks. There’s a little scar on my hand where I learned that.');
    await d.say(null, 'Birdie puts her hand against Sylvie’s. The two white lines meet.');
    await d.say(GIRL, 'I’d forgotten I did it to both of us.');
  } else if (w.has('pupil-print')) {
    await d.say(null, 'Amos Sutter puts up his free hand.');
    await d.say(GIRL, 'Yes, Amos?');
    await d.say(SUTTER, 'I’d like to say something before we start. About the children I was going to put on this train.');
    await d.say(GIRL, 'I know. I told the others. If you still want to say it, come back when they can get up and walk out.');
    w.flag('sutter-invited');
  } else if (w.has('pupil-her-choice')) {
    await d.say(ARTHUR, 'It’s the same spring as the one in my stamp. You can tell when the ink’s going to take.');
    await d.say(GIRL, 'What if it doesn’t?');
    await d.say(ARTHUR, 'I do it again. I can do it as many times as I like.');
    await d.say(GIRL, 'Good. You’re the first one to get that right.');
  } else {
    await d.say(null, 'You let up. The handle lifts your hand for you.');
    if (w.tale.ending === 'relieved') await d.say(null, 'You know this spring. There’s a pencil under your thumb that ought to be in another cab.');
    await d.say(GIRL, 'There. When you’re tired you rest your hand. The brake holds itself. I didn’t know that for the first year.');
  }
  await d.say(GIRL, 'One bell means stop. Two means go, if it’s clear. Anybody can ring once. Only the driver in the last car can ring twice.');
  await d.look({ x: 16, y: 4.5 }, 0.65);
  await d.say(null, 'Three rows of ten lights. Each driver tests the brake and turns a light green. The very last one stays dark.');
  await d.cue('bell');
  const test = await d.choose(GIRL, 'One bell. What do you do?', [
    { id: 'brake-hold', text: 'Keep the brake on. Wait for the last driver.' },
    { id: 'check-light', text: 'Check for a burnt-out bulb.' },
    { id: 'bell-again', text: 'Give them the other bell.' },
  ]);
  if (test.id === 'brake-hold') {
    w.flag('right-of-stop');
    await d.say(GIRL, 'You’d be surprised how many people think the driver at the front is the one in charge.');
  } else if (test.id === 'check-light') {
    await d.say(null, 'You swap the last two bulbs. The dark spot stays where it was.');
    await d.say(GIRL, 'You’ll get a lot of that. Trying to fix the light when a person’s telling you to stop.');
  } else {
    await d.say(null, 'Birdie catches your wrist before you reach the cord.');
    await d.say(GIRL, 'Two from the same hand. If two different people try to stop the train, you don’t add them up.');
  }
  w.flag('brake-tested');
}

async function lastCar(d: Director, w: World) {
  await d.look({ x: 9, y: 3.6 }, 0.82);
  await d.say(FLOWERS, 'Here comes a girl with a red shoe in each hand. Made good time, too.');
  await d.crowd([...pupils(w), here(MILA, 'mila', 11, 4, 14, 3)]);
  await d.look({ x: 12.6, y: 3.8 }, 0.82);
  await d.say(MILA, 'I rang once when I saw the old man on the track. Did you stop?');
  await d.say(GIRL, 'We did. Where is he?');
  await d.say(MILA, 'Last Thursday. The first Thursday. I was trying to see if it works now.');
  await d.say(null, 'She looks behind her at the empty track.');
  await d.say(MILA, 'I rang and I rang. We went right on through him.');
  await d.say(NICO, 'She used to have a little window to see if the others stopped. They painted it over.');
  if (w.has('paid-omission')) await d.say(null, 'The receipt in Drawer 148 comes back to you. Six silver to leave a line out. How much to paint a window?');
  const answer = await d.choose(MILA, 'How will I know you’ve heard me next time?', [
    { id: 'hand', text: '“Watch us. We’ll pass a hand signal all the way back.”', why: 'One person at each window' },
    { id: 'answer-rope', text: '“We’ll pull back on your cord. Try it.”', why: 'A tug you can feel through your glove' },
    ...only(w.has('crew-operators'), { id: 'wire', text: '“Let’s give you your own line to the front.”', why: 'Luz has a spare lead' }),
    ...only(w.has('delivered-ilyrene'), { id: 'watch-ahead', text: '“Look through this. You’ll see us stop before you ring.”', why: 'Ilyrene’s fast mirror' }),
  ]);
  w.flag('tail-' + answer.id);
  if (answer.id === 'hand') await d.say(null, 'You put your palm against the glass. May puts hers up. A forest of hands goes up behind her, all the way round the bend.');
  else if (answer.id === 'answer-rope') await d.say(null, 'Mila tugs. You tug back. For a moment the two of you are holding hands through half a mile of red cord.');
  else if (answer.id === 'wire') await d.say(null, 'Luz clips two leads together and passes you the earpiece. You can hear Mila putting her shoes back on.');
  else {
    await d.say(null, 'You fetch the fast mirror from beside the school clock. Mila turns it in her hands.');
    await d.say(MILA, 'There we are. I’m still on the platform, but I’m waving at me out of the window.');
  }
  await d.say(MILA, 'Good. Just do it every time. Even if you think I’ve sat on it.');
  if (w.along('pip')) await d.say(as('pip'), 'Especially then. How else are we going to know to come and get you off it?');
  await d.crowd(pupils(w));
  await d.look({ x: 16, y: 4.5 }, 0.58);
  await d.say(null, 'Mila runs back down the platform. You wait. The wind tips a paper cup onto the track.');
  await d.showObject('last-brake', true);
  await d.cue('all-clear');
  await d.say(null, 'Two bells, close together. All thirty lights are green.');
  w.flag('last-driver');
}

export const DRIVING: Chapter = {
  id: 'driving', title: 'Two from the Same Hand', place: FOURTH_ACT,
  lead: w => w.has('brake-tested') ? 'Listen to the driver in Car Thirty.' : 'Meet Birdie by the red motor car and test the brakes.',
  async play(d, w) {
    await d.scene('runout', 'dusk');
    await d.crowd(pupils(w));
    await d.look({ x: 10, y: 3.4 }, 1.37);
    await d.say(null, 'The yard at First Station. Thirty motor cars coupled nose to tail. Every one of them has a child waiting on the step.');
    await d.say(NICO, 'I’ve got a lady with two coats. She says I can have the spare one.');
    await d.say(FLOWERS, 'It’s a bit big. Roll the sleeves up a couple of turns.');
    if (w.has('thirty-pears')) await d.say(null, 'Someone has set a pear on every dashboard. The one in front of Nico has a bite out of it.');
    if (w.has('delivered-brannoch')) await d.say(GIRL, 'I brought my blocks. Look, I can sit all the way back now.');
    await hands(d, w);
    await lastCar(d, w);
    await d.say(GIRL, 'Let it up easy. There’s a lot of us to get moving.');
    await d.scene('runout', 'dusk', 'none');
    await d.showObject('last-brake', true, false);
    await d.look({ x: 14.5, y: 2.8 }, 1.09);
    await d.cue('doors');
    await d.showObject('school-run', true);
    await d.say(null, 'The red car slips past the board. The second car takes the strain. One by one the springs sing out along the length of the train.');
    w.did('Mila drives Car Thirty. One bell from any car stops the train. Two from Mila give the all clear.');
    w.flag('school-departed');
  },
};
