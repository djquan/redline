import { SUTTER } from './composing';
import type { Bystander, Chapter, Director, DrivingShot, Speaker, YardShot } from './director';
import { SYLVIE, here } from './number-six';
import { TRAVELLER, as, only } from './people';
import { MILA, NICO } from './recess';
import { FLOWERS } from './rescue';
import { FOURTH_ACT, GIRL } from './school';
import { ARTHUR } from './window';
import type { World } from './world';

export function student(w: World) {
  return w.has('pupil-print') ? SUTTER : w.has('pupil-mother') ? SYLVIE : w.has('pupil-her-choice') ? ARTHUR : undefined;
}

type Driver = Required<Speaker>;
const volunteer = (name: string, skin: string, hair: string, cloth: string): Driver =>
  ({ name, look: { ...TRAVELLER, skin, hair, cloth } });

export const NICO_IN_WOOL: Driver = {
  ...NICO, look: { ...NICO.look, features: [...NICO.look.features, 'spare-coat'] },
};

export const THIRD: Driver = {
  name: 'Minna', look: { ...GIRL.look, skin: '#88412a', hair: '#291c20', cloth: '#933552', features: ['cap', 'driver-jacket'] },
};

export function teachers() {
  const step = (child: Driver, id: string, x: number) => ({
    ...here(child, id, x, 3, x === 8 ? 10 : x - 1, 4), lift: 1.46, offset: { x: -0.12, y: -0.67 },
  });
  return [step(GIRL, 'driver', 14), step(NICO_IN_WOOL, 'nico', 8), step(THIRD, 'third-driver', 2)];
}

/** The first six cars fit on the set. The pupils take over the same cabs on the night shift. */
export function trainCrew(w: World, lesson: boolean): { adult: Driver; child?: Driver }[] {
  const adults = [student(w) ?? w.you, FLOWERS,
    volunteer('Len', '#d8a670', '#a53621', '#284b78'), volunteer('Pat', '#74351d', '#e3d2c3', '#d25928'),
    volunteer('Ruth', '#ab7252', '#251829', '#4e6b3c'), volunteer('Flo', '#efbc91', '#543029', '#89465c')];
  const children = [GIRL, NICO_IN_WOOL, THIRD,
    volunteer('Judy', '#e0a166', '#382130', '#275960'), volunteer('Ollie', '#86442b', '#291f19', '#8f422d'),
    volunteer('Kit', '#b36b44', '#512515', '#346798')];
  return adults.map((adult, i) => lesson ? { adult, child: children[i]! } : { adult });
}

export function byCarOne(w: World) {
  return { marks: [student(w) ? { x: 12, y: 5 } : { x: 13, y: 4 },
    { x: 10, y: 6 }, { x: 11, y: 7 }, { x: 13, y: 7 }] };
}

function pupils(w: World): Bystander[] {
  const pupil = student(w);
  return [
    ...teachers(),
    ...(pupil ? [here(pupil, 'pupil', 13, 4, 14, 3)] : []),
    here(FLOWERS, 'flowers', 10, 4, 8, 3),
  ];
}

async function hands(d: Director, w: World) {
  const step = { x: 14.1, y: 3.55 };
  const beat = (driving: DrivingShot['driving']) => ({ driving, blocks: w.has('delivered-brannoch') });
  const teacher = { ...GIRL, to: student(w), acting: beat('hold') };
  await d.look(step, 0.8);
  await d.say({ ...teacher, acting: beat('press') }, 'Here’s your brake. Push down. Feel it pushing back? Now ease up, but keep your hand on it.');
  if (w.has('pupil-mother')) {
    await d.say({ ...SYLVIE, to: GIRL, acting: beat('hold') }, 'You keep your thumb out of the way in case it kicks. There’s a little scar on my hand where I learned that.');
    await d.look(step, 0.8, { acting: beat('hands') });
    await d.say(null, 'Birdie puts her hand against Sylvie’s. The two white lines meet.');
    await d.say(teacher, 'I’d forgotten I did it to both of us.');
  } else if (w.has('pupil-print')) {
    await d.look(step, 0.8, { acting: beat('raise') });
    await d.say(null, 'Amos Sutter puts up his free hand.');
    await d.say({ ...teacher, acting: beat('raised') }, 'Yes, Amos?');
    await d.say({ ...SUTTER, to: GIRL, acting: beat('hold') }, 'I’d like to say something before we start. About the children I was going to put on this train.');
    await d.say(teacher, 'I know. I told the others. If you still want to say it, come back when they can get up and walk out.');
    w.flag('sutter-invited');
  } else if (w.has('pupil-her-choice')) {
    await d.say({ ...ARTHUR, to: GIRL, acting: beat('hold') }, 'It’s the same spring as the one in my stamp. You can tell when the ink’s going to take.');
    await d.say(teacher, 'What if it doesn’t?');
    await d.say({ ...ARTHUR, to: GIRL, acting: beat('hold') }, 'I do it again. I can do it as many times as I like.');
    await d.say(teacher, 'Good. You’re the first one to get that right.');
  } else {
    await d.look(step, 0.8, { acting: beat('lift') });
    await d.say(null, 'You let up. The handle lifts your hand for you.');
    if (w.tale.ending === 'relieved') {
      await d.look(step, 0.8, { acting: beat('ready') });
      await d.say(null, 'You know this spring. For a second you can feel the pencil under your thumb in that other cab.');
    }
    await d.say({ ...teacher, acting: beat('ready') }, 'There. When you’re tired you rest your hand. The brake holds itself. I didn’t know that for the first year.');
  }
  const ready = { ...teacher, acting: beat('ready') };
  await d.say(ready, 'One bell means stop. Anyone can ring it. Two bells mean the line’s clear. Only the driver in Car Thirty can give us those.');
  const board = { x: 18.7, y: 4.5 };
  await d.look(board, 0.65, { acting: 'brake-trial' });
  await d.showObject('brake-bank', true, false);
  await d.say(null, 'Three rows of ten lights. As each driver tests the brake, a light turns green. Only Car Thirty stays dark.');
  await d.cue('bell');
  const test = await d.choose(ready, 'One bell from Car Thirty. What do you do?', [
    { id: 'brake-hold', text: 'Keep the brake on. Wait for the last driver.' },
    { id: 'check-light', text: 'Check for a burnt-out bulb.' },
    { id: 'bell-again', text: 'Give them the other bell.' },
  ]);
  if (test.id === 'brake-hold') {
    w.flag('right-of-stop');
    await d.say(ready, 'You’d be surprised how many people think the driver at the front is the one in charge.');
  } else if (test.id === 'check-light') {
    await d.look(board, 0.65, { acting: 'brake-lamps' });
    await d.say(null, 'You swap the last two bulbs. The dark spot stays where it was.');
    await d.say(ready, 'Good bulb. Now listen to the girl at the other end of it. She’s telling us to stop.');
  } else {
    await d.look(step, 0.8, { acting: beat('catch') });
    await d.say(null, 'Birdie catches your wrist before you reach the cord.');
    await d.say(ready, 'Both bells have to come from the same hand. If two people tell you to stop, you don’t add them up.');
  }
  w.flag('brake-tested');
}

async function lastCar(d: Director, w: World) {
  const mark = { x: 12.6, y: 3.8 };
  const beat = (yard: YardShot['yard']) => ({ yard });
  const mila = { ...MILA, acting: beat('birdie') };
  await d.crowd([...pupils(w), here(MILA, 'mila', 11, 4, 14, 3)]);
  await d.look(mark, 0.82);
  await d.say({ ...FLOWERS, acting: beat('arrive') }, 'Here comes Mila, all the way from Car Thirty. A red shoe in each hand. Made good time, too.');
  await d.say(mila, 'Did you stop? I used the same bell as when I saw the old man on the track.');
  await d.say({ ...GIRL, acting: beat('birdie') }, 'We stopped. Is he out there now?');
  await d.say(mila, 'No. That was the first Thursday. Today I only rang once. I wanted to see if you could hear me.');
  await d.look(mark, 0.82, { acting: beat('track') });
  await d.say(null, 'She looks back at the empty track.');
  await d.say(mila, 'That day I rang and I rang. We went right on through him.');
  await d.say({ ...NICO_IN_WOOL, acting: beat('nico') }, 'There was a little window in her cab. You could see the brakes go on up front. They painted it over.');
  if (w.has('paid-omission')) {
    await d.look(mark, 0.82, { acting: beat('nico') });
    await d.say(null, 'The receipt in Drawer 148 comes back to you. Six silver to leave a line out. How much to paint a window?');
  }
  const answer = await d.choose({ ...MILA, acting: beat('ask') }, 'How will I know you’ve heard me next time?', [
    { id: 'hand', text: '“Watch us. We’ll pass a hand signal all the way back.”', why: 'One person at each window' },
    { id: 'answer-rope', text: '“We’ll pull back on your cord. Try it.”', why: 'A tug you can feel through your glove' },
    ...only(w.has('crew-operators'), { id: 'wire', text: '“Let’s give you your own line to the front.”', why: 'Luz has a spare lead' }),
    ...only(w.has('delivered-ilyrene'), { id: 'watch-ahead', text: '“Look through this. You’ll see us stop before you ring.”', why: 'Ilyrene’s fast mirror' }),
  ]);
  w.flag('tail-' + answer.id);
  const signal = answer.id === 'answer-rope' ? 'rope' : answer.id === 'watch-ahead' ? 'mirror' : answer.id === 'wire' ? 'wire' : 'hand';
  await d.look(mark, 0.82, { acting: beat(signal) });
  if (signal === 'hand') await d.say(null, 'You put your hand up. Mila copies you. May catches on, and a hand goes up in every window, all the way round the bend.');
  else if (signal === 'rope') await d.say(null, 'Mila tugs. You tug back. For a moment the two of you are holding hands through half a mile of red cord.');
  else if (signal === 'wire') await d.say(null, 'Luz’s spare lead just reaches. Mila taps the mouthpiece with a fingernail. In your earpiece it sounds like someone knocking at the door.');
  else {
    await d.say(null, 'You fetch the fast mirror from beside the school clock. Mila turns it in her hands.');
    await d.say({ ...MILA, acting: beat('mirror') }, 'There we are. I’m still on the platform, but I’m waving at me out of the window.');
  }
  await d.say({ ...MILA, acting: beat('promise') }, 'Good. Just do it every time. Even if you think I’ve sat on the cord.');
  if (w.along('pip')) await d.say({ ...as('pip'), acting: beat('pip') }, 'Especially then. How else are we going to know to come and get you off it?');
  await d.crowd(pupils(w));
  await d.look({ x: 18.7, y: 4.5 }, 0.58, { acting: 'wait-for-bells' });
  await d.say(null, 'Mila runs back down the platform. You wait. The wind tips a paper cup onto the track.');
  await d.showObject('last-brake', true);
  await d.cue('all-clear');
  await d.look({ x: 18.7, y: 4.5 }, 0.58, { acting: 'brake-lamps' });
  await d.say(null, 'Two bells, close together. All thirty lights are green.');
  w.flag('last-driver');
}

export const DRIVING: Chapter = {
  id: 'driving', title: 'Two from the Same Hand', place: FOURTH_ACT,
  lead: w => w.has('brake-tested') ? 'Listen to the driver in Car Thirty.' : 'Meet Birdie by the red motor car and test the brakes.',
  async play(d, w) {
    await d.scene('runout', 'dusk', byCarOne(w));
    await d.showObject('brake-bank', false, false);
    if (w.has('thirty-pears')) await d.showObject('dashboard-pears', true, false);
    await d.crowd(pupils(w));
    await d.look({ x: 10, y: 3.4 }, 1.37);
    await d.say(null, 'The yard at First Station. Thirty motor cars coupled nose to tail. Every one of them has a child waiting on the step.');
    await d.say({ ...NICO_IN_WOOL, acting: 'two-coats' }, 'I got the lady with two coats. Look! She gave me the spare one.');
    await d.say({ ...FLOWERS, to: NICO_IN_WOOL, acting: 'two-coats' }, 'Two turns at the cuffs, sweetheart. You’ll want your hands for the brake.');
    if (w.has('thirty-pears')) {
      await d.look({ x: 10, y: 2 }, 0.68, { acting: 'pear-bite' });
      await d.say(null, 'A pear on every windowsill. The one by Nico has a bite out of it.');
    }
    if (w.has('delivered-brannoch')) await d.say({ ...GIRL, acting: { driving: 'blocks', blocks: true } }, 'I brought my blocks. Look, I can reach both pedals with my back against the seat.');
    await hands(d, w);
    await lastCar(d, w);
    await d.say({ ...GIRL, acting: { driving: 'ready', blocks: w.has('delivered-brannoch') } }, 'Let it up easy. There’s a lot of us to get moving.');
    await d.scene('runout', 'dusk', 'none');
    if (w.has('thirty-pears')) await d.showObject('dashboard-pears', true, false);
    await d.showObject('last-brake', true, false);
    await d.look({ x: 17.8, y: 2.2 }, 1.09);
    await d.showObject('board-lesson', true);
    await d.cue('doors');
    await d.showObject('school-run', true);
    await d.say(null, 'The red car slips past the board. The second car takes the strain. One by one the springs sing out along the length of the train.');
    w.did('Mila drives Car Thirty. One bell from any car stops the train. Two from Mila give the all clear.');
    w.flag('school-departed');
  },
};
