import type { Chapter, Director, NicoLesson } from './director';
import { chooseParcel } from './relief-fund';
import { trace } from './network-notes';
import { SYLVIE, here } from './number-six';
import { chorus, only } from './people';
import { NICO } from './recess';
import { FOURTH_ACT, GIRL } from './school';
import { ARTHUR } from './window';
import type { World } from './world';

const clerk = here(ARTHUR, 'arthur', 9, 4, 9, 6);
const guests = [clerk, here(GIRL, 'driver', 9, 6, 9, 4), here(NICO, 'nico', 10, 6, 9, 4), here(SYLVIE, 'sylvie', 10, 7, 9, 4)];
const counter = { x: 9.4, y: 5.4 };
const arthur = { ...ARTHUR, acting: 'file-counter' } as const;
const birdie = { ...GIRL, acting: 'file-counter' } as const;
const sylvie = { ...SYLVIE, acting: 'file-counter' } as const;
const nico = { ...NICO, acting: 'file-nico' } as const;

const besideDrawers = [{ x: 13, y: 2 }, { x: 16, y: 1 }, { x: 12, y: 2 }, { x: 16, y: 2 }];

async function receipt(d: Director, w: World) {
  await d.look({ x: 14.1, y: 1.5 }, 0.4, { acting: 'fee-note' });
  await d.showObject('drawer-148', true);
  await d.say(null, 'The first superintendent paid six silver to leave a line out of the drivers’ rule. A note on the receipt tells you where it went. Drawer 147.');
  if (w.has('pica-proof')) {
    await d.look({ x: 14.1, y: 1.5 }, 0.4, { acting: { filedLabel: w.has('pica-apprentice') ? 'paw' : 'blank' } });
    await d.say(null, 'There’s a narrow brass frame on the front. You slip Pica’s label into it.' + (w.has('pica-apprentice') ? ' The paw print sits just above the handle.' : ''));
    await d.say(arthur, 'She’s been asking me to put her name on that drawer for six years.');
    if (!w.has('pica-apprentice')) {
      await d.look({ x: 14.1, y: 1.5 }, 0.4, { acting: { filedLabel: 'signed' } });
      await d.say(null, 'He writes PICA in the corner in his smallest hand.');
    }
  }
  w.flag('paid-omission');
  await d.showObject('drawer-148', false);
}

async function ticket(d: Director, w: World) {
  const at = { x: 4, y: 3.1 }, end = w.tale.ending;
  const item = trace(end);
  const letters = [...w.you.name.normalize().replace(/\s/g, '')];
  await d.look(at, 0.61, { acting: { luggageLock: letters.slice(0, 3) } });
  const code = letters.length > 3 ? 'The first three letters of your name.' : 'Your name.';
  await d.say(null, 'A green suitcase. The little brass wheels turn under your thumb. ' + code + ' The catch springs open.');
  await d.look(at, 0.61, { acting: { trainKeepsake: item.trainKeepsake } });
  await d.say(null, item.name + '. ' + item.note);
  const reply = await d.choose(null, 'Tucked under the lining, a stamped envelope addressed to the last car. What will you do with your find?', [
    { id: 'claim', text: 'Keep it.', why: item.name },
    { id: 'return-claim', text: 'Send it back with a note.' },
  ]);
  if (reply.id === 'claim') {
    w.flag('kept-trace');
    await d.say(null, 'You slip it into your pocket. For the first time in three weeks you remember the smell of the last car. Wet wool and coffee.');
  } else {
    const send = await d.choose(null, 'You tuck it inside and write on the back.', [
      { id: 'sorry', text: '“I’m sorry. I wish I’d asked.”' },
      { id: 'here', text: '“I got here. Did you?”' },
      { id: 'help', text: '“We’ve got another train to bring in. Can you help?”' },
    ]);
    w.flag('post-' + send.id);
    await d.say(null, end === 'terminus' ? 'The address vanishes. Then, in the same ink, a forwarding address appears. Two bare rails and a patch of sky.'
      : 'The envelope grows warm in your hand. A machine somewhere beyond the wall punches a small crescent out of the corner.');
  }
  w.flag('opened-case');
}

async function hunt(d: Director, w: World) {
  for (;;) {
    await d.look({ x: 9.4, y: 4.3 }, 1.41);
    const at = await d.roam([
      { id: 'past', at: { x: 4, y: 3 }, label: 'The green suitcase', height: 2, done: w.has('opened-case') },
      { id: 'fund', at: { x: 5, y: 6 }, label: 'Drivers’ relief fund', height: 2.3, done: w.has('fund-opened') },
      { id: 'index', at: { x: 10, y: 0 }, model: 'drawer-w', label: 'Check the W index', height: 4.9, done: w.has('index-read') },
      ...(w.has('plate-address') || w.has('index-read') || w.has('pica-proof') ? [
        { id: 'printer-fee', at: { x: 15, y: 0 }, label: 'Drawer 148 · Printer’s fees', gatherAt: besideDrawers, height: 0.95, done: w.has('paid-omission') },
      ] : []),
      { id: 'claim-order', at: { x: 14, y: 0 }, label: 'Find the missing words', gatherAt: besideDrawers, height: 4.4, purpose: 'lead' },
    ]);
    if (at === 'past') await ticket(d, w);
    else if (at === 'printer-fee') await receipt(d, w);
    else if (at === 'fund') {
      await d.look({ x: 6.4, y: 5.8 }, 0.68);
      await d.say(nico, 'We had a bring and buy. We bought each other’s stuff back. This is for anybody who comes to get us.');
      await chooseParcel(d, w);
      w.flag('fund-opened');
    } else if (at === 'index') {
      w.flag('index-read');
      await d.look({ x: 10, y: 0.5 }, 0.49, { acting: 'w-index' });
      await d.say(null, 'Watches, wedding rings, whistles. Someone’s squeezed in a fourth entry in red. Words omitted in print. Drawer 147.');
      await d.say(nico, 'He’s put the missing words in alphabetical order. How’d he know what they were?');
    } else break;
  }
  await d.look({ x: 14, y: 0.6 }, 0.56);
  if (w.has('paid-omission')) await d.say(null, 'The receipt sends you one drawer to the left. Number 147.');
  else if (w.has('plate-address') || w.has('index-read')) await d.say(null, w.has('plate-address') ? 'You follow the address on Ada’s nameplate. Drawer 147.' : 'The index sends you straight to 147.');
  else {
    await d.say(null, 'The brass pulls are numbered. Three labels stick out. Someone has filed the things people leave out when they print a book.');
    const search = await d.choose(null, 'You’re looking for the second half of a sentence.', [
      { id: 'mistakes', text: '146 · Mistakes made in good faith' },
      { id: 'omissions', text: '147 · Words omitted in print' },
      { id: 'lies', text: '148 · Things the printer was paid to leave out' },
    ]);
    if (search.id === 'mistakes') await d.say(null, 'Only one entry. A map with two towns in the same place. A slip redirects you to 147.');
    if (search.id === 'lies') {
      await receipt(d, w);
      await d.look({ x: 14, y: 0.6 }, 0.56);
    }
    if (search.id === 'omissions') await d.say(null, 'The drawer is heavier than it looks. A lot of people seem to have made the same mistake.');
  }
  await d.showObject('drawer-147', true);
  w.flag('found-clause');
  await d.look({ x: 14, y: 0.6 }, 0.56, { acting: { reliefRule: 'slip' } });
  await d.say(null, 'Inside 147, a strip of paper with seven little teeth along the torn edge. And a spot of plum jam.');
}

/** Nico learnt to move people through a train long before he was allowed to drive one. */
const practice: Record<string, [NicoLesson, string, string]> = {
  fighter: ['ink',
    '“Say you’re on the inside of the bend.” Nico balances Arthur’s inkpot on the very edge of the counter. “And the train does this.” He gives the counter a bump.',
    'You caught it! Do it again, only this time catch it before you look at me.',
  ],
  rogue: ['vault',
    'Nico bets you he can get from the counter to the brass line in one step. For a moment he’s got both feet off the floor and a hand on your shoulder.',
    'Now you try it. Mind the ink.',
  ],
  ranger: ['bell',
    'Nico sticks a pencil through each drawer pull and strings a little brass bell between them. He shuts one with his knee. The other shoots out and clips your shin.',
    'That’s for when I’m the only one in the luggage car and I have to go to sleep.',
  ],
  courier: ['race',
    'Nico offers to race you for a parcel at the end of the counter. Before you’ve taken a step he’s back, untying the string.',
    'Watch my feet when I pick it up. I’m already going the other way.',
  ],
  wizard: ['map',
    'Nico takes a map of Low Fell and puts a crease through the river. The two halves of a broken bridge meet. A tiny coach rattles across.',
    'Wait till the back wheels get there before you let go. I lost a trunk that way.',
  ],
  bard: ['glass',
    'Nico takes a sip of Arthur’s water and whistles. Every loose sheet skids to the back of the counter. He sets the tumbler down, the whistle still ringing in the glass.',
    'That’s how I get a whole platform to stand back. Go on. There’s enough left for you.',
  ],
  cleric: ['ticket',
    'Nico tears a ticket in two, folds the return half twice and tucks it into your cuff.',
    'Give them the return half before you go into the water. Then if you lose your grip, they’ve still got a way back.',
  ],
};

async function lesson(d: Director, w: World) {
  await d.look(counter, 0.92);
  await d.say(birdie, 'That’s my jam. We were eating lunch when they passed the rules round.');
  await d.look(counter, 0.92, { acting: { reliefRule: 'match' } });
  await d.say(null, 'Birdie lays the strip against the page on Arthur’s counter. All seven teeth fit. The two stains make one small thumbprint.');
  await d.look(counter, 0.92, { acting: { reliefRule: 'whole' } });
  await d.say(GIRL, '“A driver may give up the wheel to a pupil …”');
  await d.look(counter, 0.92, { acting: { reliefRule: 'whole' } });
  await d.say(SYLVIE, '“… of that driver, after one journey made together.”');
  if (w.has('paid-omission')) await d.say(sylvie, 'Six silver. Somebody paid six silver to keep us from reading the rest of that.');
  await d.say(arthur, 'All these years we’ve been looking for schoolchildren. If Birdie teaches me to drive, I’m her pupil. Even with this beard.');
  const pupil = await d.choose({ ...GIRL, acting: 'file-teacher' }, 'I’ve taught people before. I taught Nico to tie his laces.', [
    { id: 'student', text: '“Will you teach me to drive?”' },
    { id: 'mother', text: '“Sylvie, would you let Birdie teach you?”' },
    ...only(w.has('sutter-with'), { id: 'print', text: '“Sutter promised to come. Teach him.”' }),
    { id: 'her-choice', text: '“Who do you want to teach?”' },
  ]);
  w.flag('pupil-' + pupil.id);
  if (pupil.id === 'mother') {
    await d.say(sylvie, 'I was going to say I know how. Then I remembered who taught me.');
    await d.say(birdie, 'Feet on the floor. You’re going to have to move the seat back quite a long way.');
  } else if (pupil.id === 'print') {
    await d.say(birdie, 'He’ll have to put his hand up if he wants to speak.');
    await d.say(nico, 'And we’ll have a fire drill just when he gets comfortable.');
  } else if (pupil.id === 'her-choice') {
    await d.say(birdie, 'Him. Mr. Whitlock.');
    await d.say(arthur, 'My wife’s been trying to get me to take lessons since we were married. She’s been doing all the driving.');
  } else await d.say(birdie, 'Yes. You’ll need both hands free. Whatever you’ve got in your pockets, you’re going to want to leave it there.');
  await d.say(sylvie, 'Thirty drivers. Thirty adults willing to learn. We’ll need a whole train for the lesson.');
  await d.say(arthur, 'There’s a school train in the yard. Thirty little motor cars, coupled nose to tail. I’ve just had a destination in for it.');
  await d.look(counter, 0.85, { acting: 'low-fell-board' });
  await d.say(null, 'He lays down a station sign, still wet at one end. The last few letters are coming off on his hands.');
  await d.say(arthur, 'Low Fell. Sign washed up here five minutes ago. If you’re going to pick those people up, you’ll have to do it without a platform.');
  await chorus(d, w, {
    brannoch: 'My first day in the mine I went down with a man who’d been there fifty years. He held my hand all the way down.',
    maren: 'Thirty volunteers. Let’s start with the people who’ve already said yes.',
    grukka: 'If the sign’s still wet, the water’s rising. We’ll need rope.',
    pip: 'A whole train out the back and he didn’t think to mention it.',
    fizzwick: 'Low Fell. Don’t say it like that or they’ll know you’re a tourist. You want to swallow the first half of it.',
    ilyrene: 'If the station’s here, what’s holding the other end of the line up?',
  }, 1);
  w.flag('driver-lesson');
  w.did('A pupil can be any age. Each driver must teach one journey. Low Fell has lost its platform.');
  const drill = practice[w.you.cls];
  if (drill) {
    const [move, action, reply] = drill;
    await d.look({ x: 10, y: 6 }, 0.84, { acting: move === 'map' ? 'paper-bridge' : { drill: move } });
    await d.say(null, action);
    await d.say({ ...NICO, acting: { drill: move, reply: true } }, reply);
  }
  w.grow(await d.grow());
}

export const FILE_ROOM: Chapter = {
  id: 'file-room', title: 'Words Omitted in Print', place: FOURTH_ACT,
  lead: w => w.has('found-clause') ? 'Put the torn sentence back together at the counter.'
    : w.has('paid-omission') ? 'Open drawer 147.'
    : w.has('pica-proof') ? 'Look in drawer 148 for the printer’s fees, or find the missing words.'
    : w.has('index-read') || w.has('plate-address') ? 'Open drawer 147.' : 'Find the missing words in the file room. Check the W index for a clue.',
  async play(d, w) {
    await d.scene('window', 'night');
    if (w.has('minute-kept') || w.has('minute-returned')) await d.showObject('unclaimed-minute', false);
    await d.crowd(guests);
    await d.look(counter, 1.01, { acting: 'file-counter' });
    await d.say(null, 'The key turns in the door marked FILE ROOM. On the other side, a familiar brass bell. You’re back at Arthur Whitlock’s lost property counter.');
    if (w.tale.ending === 'forward') await d.say(arthur, 'I’m told we’ve met. I wrote down what to say in case you ever came back. “Hello again.”');
    else if (w.has('minute-returned')) {
      await d.look(counter, 1.01, { acting: 'kitchen-picture' });
      await d.say(ARTHUR, 'Come and see the kitchen. Well, a picture of it. See that drawer? Catches on the stove. Carol’s put the spoons back in my jar.');
    } else if (w.has('minute-kept')) await d.say(arthur, 'How’s my watch? Still gaining? Well, don’t bring it in for repair. I’m off in a minute.');
    else await d.say(arthur, 'Here for a collection?');
    await d.say(sylvie, 'We need the original rule about who can drive. Sutter’s copy says a pupil has to take over.');
    await d.say(arthur, 'Here’s the original. See that torn edge? Try the drawers behind me. That’s where we keep words that went missing in print.');
    await d.say(nico, 'You keep all the wrong letters.');
    await d.say(arthur, 'Where do you think I’d be if I only kept the right ones?');
    await hunt(d, w);
    await lesson(d, w);
  },
};
