import { charcoal } from './charcoal';
import type { Chapter, Director, Speaker } from './director';
import { library } from './lending-library';
import { SHOE } from './eleven-past';
import { NILES } from './long-table';
import { type End, isEnding } from './letters';
import { SALT } from './mile-zero';
import { SYLVIE, here } from './number-six';
import { ADA } from './other-side';
import { TRAVELLER, VOICE, crowd, only } from './people';
import { readTogether } from './postage';
import { MILA, NICO } from './recess';
import { FOURTH_ACT, GIRL, MISS_KEENE } from './school';
import { MATES, firstName, type World } from './world';

const mother: Required<Speaker> = {
  name: 'Mila’s mother', look: { ...TRAVELLER, cloth: '#954464', hair: '#d5d1d0', features: ['glasses', 'braids'] },
};
const printer: Required<Speaker> = {
  name: 'Sid Doolan', look: { ...TRAVELLER, cloth: '#428586', hair: '#d1b78a', features: ['inked-oilskin', 'beard'] },
};
const paid = (w: World) => w.has('print-bike') || w.has('print-bell');
const canPay = (w: World) => w.has('salt-witness') && w.has('salt-debt') && !paid(w);
const parents = crowd(10, [15, 1, 3, 6], { x: 10, y: 4 }).map((p, i) => ({ ...p, id: 'extra-family-' + i }));
const keene = here(MISS_KEENE, 'keene', 4, 5, 7, 4);
const bells = [
  here({ ...NILES, look: { ...NILES.look, features: [...NILES.look.features, 'wet-hat'] } }, 'niles', 6, 1, 6, 2), here(ADA, 'ada', 5, 3, 6, 2), here(SYLVIE, 'sylvie', 8, 2, 6, 2),
];
type NoticeStage = 'waiting' | 'handoff' | 'delivery';
const neighbors = (w: World, round: NoticeStage = 'waiting') => [
  here(NICO, 'nico', 7, 7, 8, 6), ...(w.has('shoe-home') ? [here(SHOE, 'shoe', 8, 6, 7, 7)] : []),
  here(MILA, 'mila', 12, 3, 12, 2), here(mother, 'mother', 12, 2, 12, 3),
  ...(canPay(w) ? [{ ...here(printer, 'doolan', 13, 2, 13, 3),
    ...(round === 'waiting' && { holding: { off: 'paste-pail' } }),
  }] : []),
  ...(w.has('salt-witness') && !paid(w) ? [{ ...here(SALT, 'salt', 13, 3, 12, 2),
    ...(round !== 'waiting' && { holding: { off: 'paste-pail', ...(round === 'delivery' && { main: 'notices' }) } }),
  }] : []),
];

async function upstairs(d: Director, w: World) {
  await d.scene('first', 'day');
  if (paid(w)) await d.showObject(w.has('print-bike') ? 'posted-bike' : 'posted-bell', true);
  await families(d, w);
}

async function families(d: Director, w: World, round: NoticeStage = 'waiting') {
  const girl = w.has('met-niles') ? here(GIRL, 'driver', 6, 2, 6, 1) : here(GIRL, 'driver', 8, 5, 6, 1);
  await d.crowd([...bells, girl, keene, ...neighbors(w, round), ...parents]);
}

async function arrivals(d: Director, w: World) {
  await upstairs(d, w);
  await d.look({ x: 9, y: 1 }, 1.72);
  await d.say(null, 'First Station, upstairs. A whole street of front doors. The families are waiting in little knots, keys out, like people about to be let into a new house.');
  if (w.has('margin-boats') && !w.has('school-margins')) {
    await d.look({ x: 7.4, y: 3.4 }, 0.98, { acting: charcoal(w, 'school') });
    await d.say(null, 'At the top of the stairs Birdie borrows your pencil. On your wrist, just ahead of the little boat, she draws a quay, a crane and a man holding his hat.');
  }
  await d.look({ x: 7.4, y: 3.4 }, 0.98);
  await d.say(GIRL, w.has('margin-boats') ? 'Watch. When he sees me he’ll take his hat off. Just like the picture.' : 'I told you he’d be early.');
  await d.say({ ...NILES, acting: { bells: 'hat' } }, 'Sylvie?');
  await d.look({ x: 7.4, y: 3.4 }, 0.98, { acting: { bells: 'both' } });
  await d.say(null, 'Both of them look up.');
  const hand = await d.choose(null, 'Niles starts to put his hat on again. It takes him two goes.', [
    { id: 'own-intro', text: 'Give her room to introduce herself.' },
    { id: 'first-tooth', text: '“Mr. Bell, you owe this young lady some money.”' },
    ...only(w.has('two-sylvies'), { id: 'two-notes', text: '“She’d like to know if you can whistle yet.”' }),
    ...only(w.has('margin-boats'), { id: 'quay', text: 'Roll up your sleeve. Show him who’s been waiting at the quay.' }),
  ]);
  w.flag(hand.id);
  await d.walk('extra-driver', [{ x: 6, y: 3 }, { x: 6, y: 2 }]);
  await d.look({ x: 6.3, y: 1.9 }, 0.5);
  if (hand.id === 'two-notes') {
    await d.look({ x: 6.3, y: 1.9 }, 0.5, { acting: { bells: 'whistle' } });
    await d.say(null, 'He brings two fingers to his mouth. Every head on the concourse turns.');
    await d.say({ ...NILES, acting: { bells: 'joke' } }, 'A hundred and fourteen Christmases. I had to do something between courses.');
  } else if (hand.id === 'quay') {
    await d.look({ x: 6.3, y: 1.9 }, 0.5, { acting: charcoal(w, 'quay', NILES.look.skin) });
    await d.say(null, 'He puts his little finger on the drawing. The end of it fits in the boat.');
    await d.say(NILES, 'That’s my hat.');
  } else if (hand.id === 'first-tooth') await d.say({ ...NILES, acting: { bells: 'birdie' } }, 'Good heavens. Have you been playing cards with me?');
  await d.say({ ...GIRL, acting: { bells: 'birdie' } }, 'It’s Birdie now, Dad. This came out.');
  await d.look({ x: 6.3, y: 1.9 }, 0.5, { acting: { bells: 'inspect' } });
  await d.say(null, 'She holds it up. He pushes his glasses up his nose for a proper look.');
  await d.say({ ...NILES, acting: { bells: 'left' } }, 'Bottom left. You’ve done very well with that one. I make it two silver.');
  await d.say({ ...GIRL, acting: { bells: 'afford' } }, 'Can you afford it?');
  await d.say({ ...NILES, acting: { bells: 'pocket' } }, 'I’ve got two silver.');
  await d.look({ x: 6.3, y: 1.9 }, 0.5, { acting: { bells: 'count' } });
  await d.say(null, 'He counts them out onto her palm. He closes her fingers round the coins.');
  if (w.has('bell-cards')) await d.say({ ...GIRL, acting: { bells: 'careful' } }, 'I know what you’re doing. I’m counting them again later.');
  await d.say({ ...ADA, acting: { bells: 'aunt' } }, 'If you’re Mum’s sister, you’re my aunt.');
  await d.say({ ...GIRL, acting: { bells: 'duties' } }, 'What do I have to do?');
  await d.say({ ...ADA, acting: { bells: 'saturday' } }, 'You come on Saturday. You let me win things.');
  await d.look({ x: 6.6, y: 2.1 }, 0.62);
  await d.say({ ...SYLVIE, acting: { bells: 'room' } }, w.has('city-flats') ? 'We’re on Eighth now. You can have the room at the back. There’s a bus stop right under the window.'
    : 'Your room’s got all my sewing things in it. We can clear it tonight.');
  await d.say({ ...GIRL, acting: { bells: 'see' } }, 'Could I see it first?');
  await d.say({ ...SYLVIE, acting: { bells: 'yes' } }, 'Of course.');
  w.flag('met-niles');
  w.did('Niles paid Birdie two silver for her first tooth. Ada has an aunt to invite to her birthday.');
}

async function sixthSilver(d: Director, w: World) {
  const desk = { x: 12.6, y: 2.6 };
  await d.look(desk, 0.64);
  const seller = (who: Required<Speaker>) => ({ ...who, acting: { concourse: 'paste' as const } });
  const notice = (who: Required<Speaker>) => ({ ...who, acting: { concourse: 'notice' as const } });
  await d.say(seller(SALT), 'There. The fellow with the paste bucket. He lent me the last silver at the print shop.');
  await d.look(desk, 0.64, { acting: { stationPrint: 'fee' } });
  await d.say(null, 'At the foot of your receipt, in pencil. “One short. S. Doolan to make it up.”');
  await d.look({ x: 13, y: 2.2 }, 0.4);
  await d.say(seller(printer), 'My dinner money, Enoch. You said you’d do my round so I could get home for tea. I’m still carrying the bucket.');
  await d.say(seller(SALT), 'Give me the bucket, Sid. I’ll do the round.');
  await families(d, w, 'handoff');
  await d.look({ x: 13, y: 2.7 }, 0.32, { acting: { concourse: 'pocket' } });
  await d.say(null, 'Sid hands over the bucket, brush and all. He unbuttons a pocket of his yellow coat. Inside, a tiny printing press.');
  if (w.has('pica-apprentice')) {
    await d.look(desk, 0.64, { acting: 'printers-cuff' });
    await d.say(null, 'You show him the blue paw on your label. Sid turns his cuff back. The same little print, almost washed away.');
    await d.say(notice(printer), 'Pica! I was her first apprentice. Set a letter upside down and she’d sit on my thumb till I fixed it. Here. Your turn.');
  }
  await d.say(notice(printer), 'Room for one more on the sheet, miss. Every stop on the line. What do you want them to read?');
  await d.say(notice(MILA), 'He could tell them I did ring. Or could I put in for lessons?');
  const pick = await d.choose(notice(MILA), 'I can drive a train. I can’t ride a bike.', [
    { id: 'print-bell', text: '“Make him put his name to what he did.”', why: 'A public correction' },
    { id: 'print-bike', text: '“What sort of teacher do you want?”', why: 'An ad of Mila’s own' },
  ]);
  const bike = pick.id === 'print-bike';
  if (w.has('pica-apprentice')) {
    await d.look(desk, 0.64, { acting: { typeNotice: bike ? 'bike' : 'bell' } });
    await d.say(null, bike
      ? 'You set WANTED in the biggest letters in the case. Mila finds the full stop and presses it in with her little finger.'
      : 'You leave room for a signature. Salt spells his name out for you, very slowly, as you set it backwards.');
  }
  if (bike) await d.say(notice(MILA), 'A fast one. Mum lets go as soon as I get going.');
  else await d.say(notice(SALT), 'Do you want your name on it?');
  await d.say(notice(MILA), bike ? 'I’ll put my name at the bottom. Will you pin it up where the tall people look?' : 'Just yours. And pin it up where the drivers can see.');
  await d.look(desk, 0.64, { acting: { stationPrint: bike ? 'bike' : 'bell' } });
  await d.say(null, bike ? 'Wanted. Someone to teach me to ride a bicycle. Must be able to run the length of our street. Mila, Room Nine.'
    : 'Correction. The driver of Car Thirty rang for help. I had her bell disconnected. Enoch Salt, Superintendent.');
  await families(d, w, 'delivery');
  await d.look({ x: 12.5, y: 8.3 }, 1.36);
  await d.walk('extra-salt', [{ x: 13, y: 10 }, { x: 13, y: 13 }, { x: 12, y: 13 }]);
  await d.look({ x: 11.5, y: 12.8 }, 0.37);
  await d.showObject(bike ? 'posted-bike' : 'posted-bell', true);
  await d.say(null, bike ? 'Salt puts the first copy up at the station office. A dab of paste on each corner. He stands back to see how it looks from the height of a bicycle.'
    : 'Salt puts the first copy up at the station office. He brushes a little extra paste under his name.');
  w.flag(pick.id);
  w.did(bike ? 'Salt put up Mila’s ad for a bicycle teacher at every stop.' : 'Salt signed a public correction. Mila did ring for help.');
}

async function concourse(d: Director, w: World) {
  for (;;) {
    await d.look({ x: 8, y: 3.6 }, 1.4);
    const spot = await d.roam([
      { id: 'tell-mum', label: 'Mila and her mum', at: { x: 12, y: 3 }, actor: 'extra-mila', done: w.has('told-mum') },
      ...(canPay(w) && w.has('told-mum') ? [
        { id: 'sixth-silver', label: 'The sixth silver', actor: 'extra-doolan', at: { x: 13, y: 2 }, height: 3.5,
          gatherAt: [{ x: 11, y: 3 }, { x: 10, y: 4 }, { x: 11, y: 5 }, { x: 9, y: 5 }] },
      ] : []),
      w.has('staying-late')
        ? { id: 'library', label: 'Read downstairs with Miss Keene', at: keene.at, actor: keene.id, done: w.has('whale-read') }
        : { id: 'pick-up', label: 'Miss Keene · Staying late', at: keene.at, actor: keene.id },
      { id: 'pick-nico', label: w.has('shoe-home') ? 'Nico and Shoe' : 'Nico’s key', at: { x: 7, y: 7 }, actor: 'extra-nico', done: w.has('spare-room') },
      { id: 'six', label: 'Open Number Six', at: { x: 6, y: 0 }, height: 3.5, purpose: 'lead', gatherAt: [{ x: 8, y: 0 }, { x: 8, y: 1 }, { x: 9, y: 0 }, { x: 9, y: 1 }] },
    ]);
    if (spot === 'six') break;
    if (spot === 'tell-mum') {
      const family = { x: 12.4, y: 2.5 };
      await d.look(family, 0.74);
      const mum = { ...mother, acting: { concourse: 'mum' } } as const;
      const mila = { ...MILA, acting: { concourse: 'mum' } } as const;
      if (w.has('salt-witness')) {
        const admit = { concourse: 'admit' } as const;
        await d.say({ ...SALT, acting: admit }, 'Mila rang for help, ma’am. I’d had her bell disconnected. That’s why nobody came.');
        await d.say({ ...mother, acting: admit }, 'Then you’re the one who answered my letters.');
        await d.look(family, 0.74, { acting: { concourse: 'nod' } });
        await d.say(null, 'He looks at Mila. She nods. He turns back to her mother.');
        await d.say({ ...SALT, acting: admit }, 'Yes.');
      } else {
        await d.say(mila, 'I tried to stop. There was a man on the line. They let me ring the bell and nobody could hear it.');
        await d.say(mum, 'All those letters saying you were having such a lovely time.');
      }
      await d.say(mum, 'I’ve still got every one of them. Will you come and help me write back?');
      await d.say(mila, 'We’ll need the big pen.');
      await readTogether(d, w, mila, mum);
      w.flag('told-mum');
    } else if (spot === 'sixth-silver') {
      await sixthSilver(d, w);
      await families(d, w);
    } else if (spot === 'pick-up') {
      await d.look(keene.at, 0.72);
      await d.say(MISS_KEENE, 'Six of mine are coming back downstairs with me. We’ve made up beds in the library. Two more might come after supper.');
      if (w.has('home-visit')) await d.say(MISS_KEENE, 'Remember the man who was sick in the garden? Brought the boy a tent. They’re going to try a night in the garden first.');
      await d.say(MISS_KEENE, 'I’m going to have to learn to cook something besides lunch.');
      if (w.has('rescued-seed')) await d.say(null, 'You put her in touch with the woman from Low Fell who knows six ways of growing a potato.');
      if (w.has('sunday-eye')) {
        const garden = await d.choose(MISS_KEENE, 'Have you got a little garden in there?', [
          { id: 'class-sunday', text: '“Would the class like to grow an Early Sunday?”', why: 'Give them the shoot from Low Fell' },
          { id: 'keep-sunday', text: '“Just one potato. I’m looking for a window for it.”', why: 'Keep the shoot' },
        ]);
        w.flag(garden.id);
        if (garden.id === 'class-sunday') {
          await d.look(keene.at, 0.72, { acting: { earlySunday: 'carton' } });
          await d.say(null, 'Miss Keene cuts the top off a milk carton. By the time you get the shoot out of the case she’s written up a watering rota.');
          await d.say(MISS_KEENE, 'That’s today taken care of. Who wants to do Friday?');
        } else await d.say(MISS_KEENE, 'Try the dining room at the Annuity Club. There’s plenty of light in there.');
      }
      w.flag('staying-late');
    } else if (spot === 'library') {
      await library(d, w);
      await upstairs(d, w);
    } else {
      await d.look({ x: 7.4, y: 6.7 }, 0.67);
      const boy = { ...NICO, acting: { concourse: 'nico' } } as const;
      await d.say(boy, w.has('shoe-home') ? 'Mum said I could have a dog when I was thirty. I’ve shown her the date on the blackboard.'
        : 'Dad’s given me my own key. Says I can come in any time. I’ve been in and out five times.');
      await d.say(boy, 'Got a spare bed in our room. If you get stuck you can stop with us.');
      w.flag('spare-room');
      w.did('Nico offered you a bed at the Parks’ house.');
    }
  }
  const six = { x: 6.48, y: -0.15 };
  await d.look({ x: 6.13, y: 1.04 }, 0.66);
  await d.walk('extra-niles', [{ x: 5, y: 2 }]);
  await d.walk('extra-ada', [{ x: 5, y: 1 }]);
  await d.walk('extra-driver', [{ x: 6, y: 1 }]);
  await d.look(six, 0.36);
  if (w.has('salvage-strip')) await d.showObject('six-strip', true);
  if (w.has('salvage-door')) await d.showObject('six-door', true);
  if (w.has('salvage-plank')) await d.showObject('six-plank', true);
  await d.showObject('six-cat', true);
  await d.say(null, w.has('salvage-door') ? 'The same blue paint. Even the same scratch under the knob. From the other side of the door, a cat lifts the flap with his nose.'
    : w.has('salvage-strip') ? 'The strip of wood you saved has a new line on it. Ada gets Birdie to stand against the frame. Exactly the same height.'
    : w.has('salvage-plank') ? 'A squeak under Birdie’s shoe. A second squeak in reply. The green boards have found their way back under the kitchen door.'
    : 'The key turns. A little pink nose pokes out through the cat flap.');
  await d.showObject(w.has('city-flats') ? 'six-bus' : 'six-kitchen', true);
  await d.showObject('first-open', true);
  const landing = { x: 6.22, y: 0.26 };
  await d.look(landing, 0.47, { line: 1, at: landing, wide: 0.47 });
  await d.say(ADA, w.has('city-flats') ? 'It worked! There’s our bus!' : 'That’s home. Look, somebody’s left the toast down.');
  if (w.has('bunks-ready')) {
    await d.say(GIRL, 'Is that a ruler? At school I was four foot three. They measured us every September. On the train I missed an awful lot of Septembers.');
    const keep = await d.choose(GIRL, 'How will I know if I’ve started growing again?', [
      { id: 'height-door', text: 'Use Linnet’s ruler to draw a line on the door.' },
      { id: 'height-ribbon', text: 'Cut a ribbon exactly as long as Birdie is tall.', why: 'Something she can take with her' },
    ]);
    w.flag(keep.id);
    const ribbon = keep.id === 'height-ribbon';
    await d.say(null, ribbon
      ? 'Ada holds one end against Birdie’s heel. You lay the ruler flat across the top of her head and cut the ribbon just where it bends.'
      : 'You lay the ruler flat on Birdie’s head. Ada draws a line along it. Under the line she writes “Aunt Birdie, in socks.”');
    await d.say(GIRL, 'Can we do it again tomorrow?');
    await d.say(ADA, 'We can do it again after lunch.');
    w.did(ribbon ? 'Birdie took a ribbon home to see how much she grows.' : 'Ada marked Birdie’s height on the door at Number Six.');
  }
  await d.say(GIRL, 'Is the cat allowed in my room?');
  await d.say(SYLVIE, 'See if you can keep him out.');
  await d.look({ x: 6.44, y: 0.74 }, 0.57);
  await d.showObject('bells-through', true);
  await d.showObject('six-cat', false);
  await d.crowd([keene, ...neighbors(w), ...parents]);
  await d.say(null, 'The four Bells step through. A small hand reaches back and pulls the door shut.');
  await d.showObject('first-open', false);
  w.flag('bells-home');
  w.did(w.has('city-flats') ? 'Birdie went to see the new flat on Eighth.' : 'Birdie went to see her room on Plover Street.');
}

const greetings: Record<End, (w: World) => string> = {
  open: () => 'How is your wrist? Nine hundred people saw you hold that door. The eleven who got off on Tuesday asked me to thank you.',
  forward: () => 'I watched nine hundred people sign the tag on your coat. I’ve read them all. I’m sorry. I can’t tell you who you are.',
  dark: () => 'Forty-one thousand passengers in the dark. I’ve been reading them the names of the stops. Some of them have started telling me what to look for.',
  exchange: w => {
    const absent = MATES.find(m => w.has('exchanged-' + m));
    return 'I know your voice. I had to announce the name of the person who died in your place.' + (absent ? ' ' + firstName(absent) + '.' : '');
  },
  seated: () => 'I can hear the man with the flask. Your ten minutes are nearly up. Can you spare me the last one?',
  nonstop: () => 'I’ve been going down the list again. Everyone got home. You did it. The last eighteen went out very slowly.',
  relieved: w => w.full ? 'Good evening, operator. Everybody off? Then we’ve a little time before the next run.'
    : 'Good evening, operator. Your passengers are still aboard. I’ve stopped the clock at eighty-six seconds.',
  terminus: () => 'We haven’t got a train anymore. I went on announcing the stops for a week. Habit, I suppose.',
  dean: () => 'The professor’s teaching a night class in the cab. I have to time my announcements for when he stops to draw breath.',
};

export function greeting(w: World) {
  const end = w.tale.ending;
  return greetings[isEnding(end) ? end : 'open'](w);
}

async function request(d: Director, w: World) {
  await d.showObject('first-alarm', true);
  await d.cue('ringback');
  await d.look({ x: 10, y: 2 }, 0.71);
  await d.say(null, 'The red light on the call box comes on. Everyone else goes on talking.');
  await d.say(VOICE, 'Would the passenger who got off at Thornwood please come to the telephone?');
  await d.roam([{ id: 'answer-box', label: 'Answer the call', at: { x: 10, y: 2 }, height: 4, purpose: 'lead', gatherAt: [{ x: 9, y: 3 }, { x: 8, y: 3 }, { x: 9, y: 4 }, { x: 8, y: 4 }] }]);
  await d.look({ x: 10, y: 2.4 }, 0.62);
  await d.say(VOICE, greeting(w));
  if (w.has('post-help')) await d.say(VOICE, 'You sent a note asking for help with a train. I’m afraid mine got all the way to the sorting office before I remembered to put a stamp on it.');
  else if (w.has('post-sorry')) await d.say(VOICE, w.tale.ending === 'terminus' ? 'Your letter went to the end of the track. I walked out there to get it.'
    : 'Your letter went through the box in the last car. I can tell you it got there. I can’t accept an apology for anybody else.');
  else if (w.has('post-here')) await d.say(VOICE, 'You asked if I got here. Well. I’m still at work.');
  const reply = await d.choose(VOICE, 'I have a passenger to report. One. Stranded in the signal box below First Station.', [
    { id: 'call-name', text: 'What’s the passenger’s name?' },
    { id: 'call-locate', text: 'Can you see them from where you are?' },
    ...only(w.has('voice-home') || w.has('asked-voice'), { id: 'call-home', text: '“Welcome home.”', why: 'The voice at the Siding' }),
  ]);
  w.flag(reply.id);
  if (reply.id === 'call-locate') await d.say(VOICE, 'Yes. If I stand on this chair I can see her in the glass.');
  if (reply.id === 'call-home') await d.say(VOICE, 'Oh. I wish I was.');
  await d.say(VOICE, 'Esther Lane. I’m the passenger.');
  await d.say(null, 'For the first time you can hear the room she’s in. A kettle coming to the boil. Water running down a flight of stairs.');
  await d.say(VOICE, 'The river at Low Fell broke through into the tunnels. I’ve shut the flood doors. The school’s quite safe. So are the platforms.');
  await d.say(VOICE, 'I’m on the wet side.');
  w.flag('esther-called');
  w.did('Esther Lane makes the announcements. She shut the flood doors from inside the signal box. The river is coming in.');
}

export const FIRST_STATION: Chapter = {
  id: 'first-station', title: 'The Last One Waiting', place: FOURTH_ACT,
  lead: w => w.has('bells-home') ? 'Answer the red call box.' : w.has('met-niles') ? 'Open the blue door for Birdie.' : 'Find the Bells at First Station.',
  async play(d, w) {
    await arrivals(d, w);
    await concourse(d, w);
    await request(d, w);
  },
};
