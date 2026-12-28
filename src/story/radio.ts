import { paySlipWaiting, PAY_SLIP_CLUE, secondDay } from './room-seven';
import { stitching } from './tuesday';
import { barleyWaiting, cropReport } from './barley';
import { PIGEON_CLUE, pigeonReply, pigeonWaiting } from './pigeon';
import { lateEdition, weatherWaiting } from './thursday';
import { crosswordWaiting, gloveWaiting } from './pack';
import { BOONS } from '../rules/boons';
import type { Cast } from '../rules/monster';
import type { Director } from './director';
import type { Channel, End } from './letters';
import { CAROL, battle, only } from './people';
import type { World } from './world';

interface Call {
  caller: string;
  request: string;
  exhibit: string;
  question: string;
  answer: string;
  alternatives: [string, string];
  private: string;
  line: string;
  air: string;
  after: string;
}

/** Each dispatch pairs a detail the caller knows with something only the station has. */
export const CALLS: Record<End, Call> = {
  open: {
    caller: 'Dot, the girl with the crayons',
    request: 'My friend lost a glove holding the door for me. I drew the back of their hand for Lost Property. Now I’ve done the palm. See that little white river? Fishhook. Can you find their glove?',
    exhibit: 'Three drawings in wax crayon. A palm with a white river, a wrist with a watch, a thumb with a bandage. Underneath, in that order, FOX, HARE, WREN.',
    question: 'Which drawer holds the glove?',
    private: 'Fox drawer, did you say? Wait. If I put my hand in the other glove, will they feel me squeeze?',
    answer: 'Fox.', alternatives: ['Hare.', 'Wren.'],
    line: 'It fits. I could tell because the hand took mine and we walked all the way to school.',
    air: 'We read out the drawer names. A hundred and six people turned up with their right gloves on, waving. I had to use both hands to wave back.',
    after: 'Dot’s school photograph came in today. A hundred and six left hands tucked inside a hundred and six right ones. The photographer had to stand on a tram.',
  },
  nonstop: {
    caller: 'Mr Saye, laundry',
    request: 'Eighteen coats and one claim check. The man said he got on the Tuesday the hot water went off. That narrows it down to most Tuesdays.',
    exhibit: 'Wash book. Week 1, sheets. Week 2, boil wash. Week 3, took the curtains down and washed them in the river. Nearly lost the curtains.',
    question: 'Which week shall we call for?',
    private: 'Week three. There’s a river stone in the pocket. I’ve got one just like it on my desk.',
    answer: 'The third week.', alternatives: ['The first week.', 'The second week.'],
    line: 'Mr Tuesday came round for his coat. Wanted to know how the curtains came out. He’d been on the other bank, catching them.',
    air: 'Eighteen people turned up. Nineteen coats. Gentlemen, we are gaining on it.',
    after: 'Mr Tuesday has taken the spare coat. He’s sewn it to his own at the cuffs. He says next wash day the river can have a go at pulling him in.',
  },
  exchange: {
    caller: 'Kit, pigeon post',
    request: 'I said the answer was yes and then no. I’ve just found the third bit tied round the other leg. It’s for the one who gave up a seat. Which bird did I send?',
    exhibit: 'A racing card. Duchess took the east road. King went west. Sixpence flew up and down the same aisle until somebody got up and let her sit.',
    question: 'Which bird stayed on the train?',
    private: 'Got her. Hold still, Sixpence. It’s all right. I’m going to read this part very quietly.',
    answer: 'Sixpence.', alternatives: ['Duchess.', 'King.'],
    line: 'Here’s the rest. “If I say yes you’ll wait. If I say no you’ll know I’m lying. Have a very good life and tell me all about it afterwards.”',
    air: 'We asked the whole line to look for her. Now every pigeon in town is carrying little twists of paper. Some people have a terrible lot to say afterwards.',
    after: 'Sixpence came back with a whole roll of paper round her middle. Kit unwound it down the platform. It was a very good life. It took twenty minutes to read.',
  },
  relieved: {
    caller: 'Bea, retired driver',
    request: 'My old relief showed me the trick with the folded tickets. One in the catch will get you to the curve. It takes two after that. I’ve found a brass catch. I need the number off the window.',
    exhibit: 'A rubbing from the cab. Pane 4 opens onto the track. Pane 5 looks down the aisle. Pane 6 carries a small, perfect impression of two perforated edges.',
    question: 'Which pane gets the new catch?',
    private: 'Six. Could you stay on while I fit it? I’d like somebody else to hear it click.',
    answer: 'Pane six.', alternatives: ['Pane four.', 'Pane five.'],
    line: 'I went along for the first trip. I kept reaching for the window. They put a cup of tea in my hand to give it something to do.',
    air: 'Twenty-seven drivers rang in with the same trouble. We had a little meeting. Have you ever seen a whole railway shut its windows at once?',
    after: 'The drivers sent me a photograph. Twenty-seven cups on twenty-seven windowsills. In the last pane, very faint, you can see who’s taking the picture.',
  },
  terminus: {
    caller: 'An, dental hygienist',
    request: 'I do need those gloves. My first patient was the man who grows the barley. I can pay in barley. We’re finding it quite a versatile currency.',
    exhibit: 'Three parcels for the field. A small box marked FOR PRUNING. A long one marked FOR FENCING. A flat one marked ONE HUNDRED HANDS, NON-STERILE.',
    question: 'Which parcel goes to the surgery?',
    private: 'The flat one! Could I trouble you to say “ah”? I need him to hear how easy it is.',
    answer: 'The flat one.', alternatives: ['The small one.', 'The long one.'],
    line: 'Thank you for the gloves. The farmer paid double. He was the first man here to have a toothache and then not have one and still have the tooth.',
    air: 'We gave out the address. Three dentists and a woman with a drill came through the barley. I’m going to be able to take Wednesdays off.',
    after: 'On Wednesdays An takes the drill apart and puts it back together. She says it’s a pleasure to work on something that can’t feel it.',
  },
  dean: {
    caller: 'Sela, home from school',
    request: 'The professor went looking for a book. It was about how to find your way home. I could do with the bit about how you get back to school.',
    exhibit: 'Library returns. A blue atlas of the sea. A green walking guide, all the arrows pointing both ways. A red book of household remedies.',
    question: 'Which book will get her back for class?',
    private: 'Green, with the corners chewed off? That’s mine! Could you see if I’ve done the sums on the back?',
    answer: 'The green guide.', alternatives: ['The blue atlas.', 'The red book.'],
    line: 'I got back in time for Thursday’s lecture. He asked me to say my village again, very slowly. He wanted to come to tea.',
    air: 'They heard us all the way past the river. The library has thirty-seven new branches. The professor goes round on a bicycle.',
    after: 'Somebody’s put a little brass bell over the river. Ring twice and the professor will pedal out with a book. Ring once and he’ll bring his own cup.',
  },
  seated: {
    caller: 'Len, weather desk',
    request: 'We go to press in a minute. We’ve been going to press in a minute for eight days. Give us the weather for Thursday, would you?',
    exhibit: 'A damp strip of paper. Wednesday, clear. Thursday, ink running down the page onto Friday. Saturday, dry again.',
    question: 'What should the readers take out on Thursday?',
    private: 'Rain. Let me get that down in ink before it changes its mind.',
    answer: 'An umbrella.', alternatives: ['A sunshade.', 'A sledge.'],
    line: 'I had the umbrella up here in the car. It makes quite a good little roof. I’ve been waiting a long time to hear the rain on something.',
    air: 'They all opened their umbrellas. I looked down the carriage and it was a street, with shops and a bus going by. We missed the first edition.',
    after: 'Len found the shop again. It sells umbrellas. I asked how business was. He said they’d had nothing but fine weather since we got the roof on.',
  },
  dark: {
    caller: 'Vic, maintenance',
    request: 'They’ve done the crossword. My torch is going. Somebody on the other side is trying to tell me which way to walk. Two short flashes and a long one.',
    exhibit: 'Torch code scratched into the case. One long, stay put. Two short, turn back. Two short and a long, take the steps. There’s a muddy footprint on the lid.',
    question: 'What does the light say?',
    private: 'Steps. Right. Talk to me until I get to the top. Tell me what you had for breakfast.',
    answer: 'Take the steps.', alternatives: ['Stay put.', 'Turn back.'],
    line: 'There’s a kitchen at the top of the steps. I’m doing the crossword from this side tonight. You can leave the light off.',
    air: 'We put the code out. The whole dark line lit up in little bits. Two short and a long. Everybody got a turn at bringing somebody up.',
    after: 'Vic’s finished the crossword. One down was five letters, a way out of a dark place. He had STEPS. The woman in the kitchen had LIGHT. They’ve sent both in.',
  },
  forward: {
    caller: 'Nell, Room 7',
    request: 'I rubbed the envelope too hard. Daddy’s still there but the person who brought him back has gone. I can feel the first letter with my fingernail.',
    exhibit: 'Three things from a school desk. A rubber, a bottle of blue ink and a soft pencil, worn flat on one side. A note says NO INK ON THE ORIGINAL.',
    question: 'What will bring up a name without writing on the letter?',
    private: 'Sideways. Wait a minute. There’s a name under Daddy’s. And another one under that.',
    answer: 'The side of the pencil.', alternatives: ['The rubber.', 'The blue ink.'],
    line: 'I put paper over it first this time. You came up too. I’ve folded it so the two of you can see each other.',
    air: 'We told the other classes how. The lists all fit end to end. We’ve had to go out the window and along the fence and the big children hold it up where the gate is.',
    after: 'Nell’s class took the list down for winter. They folded the names in pairs so nobody would have to spend the holidays looking at a blank piece of paper.',
  },
};

export const LOU = { name: 'Lou Finch', look: { ...CAROL.look, hair: '#342432', cloth: '#883b45', accent: '#f5b55e' } };
const host = { ...LOU, at: { x: 9, y: 4 }, facing: { x: 9, y: 6 } };
const HISS: Cast[] = [
  { id: 'skeletal-champion', name: 'Dead Air' },
  { id: 'skeleton-guard', name: 'First Echo' },
  { id: 'skeleton-guard', name: 'Second Echo', round: 2 },
  { id: 'skeletal-champion', name: 'Feedback', round: 2 },
];

export async function invitation(d: Director, w: World) {
  const letter = w.tale.letter;
  if (!letter) return;
  await d.showObject('taxi-radio', true);
  await d.look({ x: 18.5, y: 6.5 }, 0.65);
  await d.say(null, 'There’s a little red radio on the hood of the taxi. A woman is halfway through reading a list of birthdays.');
  await d.say({ name: 'Lou Finch · on the radio' }, `And a message for whoever’s carrying a letter for ${letter.to}. I’ve got ${CALLS[letter.id].caller} holding on the other line.`,
    'Come by Studio B tomorrow night. Just below the eight on your dial. Give the knob a good pull.');
  if (letter.id === 'nonstop') await d.say({ name: 'Lou Finch · on the radio' }, 'Mr Saye, your curtains have turned up by the Reflecting Pool. There’s a gentleman on the bank hanging them out.');
  w.flag('radio-invited');
  w.did('Lou Finch has a caller for you in Studio B on your second night at the Siding.');
}

export async function studio(d: Director, w: World) {
  const letter = w.tale.letter;
  if (!letter) return;
  const call = CALLS[letter.id];
  const side = stitching(w);
  const caller = { name: `${call.caller} · on the phone` };
  await d.showObject('taxi-radio', true);
  await d.look({ x: 18.5, y: 6.5 }, 0.65);
  await d.say(null, 'Back at the taxi, you turn the dial to just below eight and pull. The knob comes off in your hand. You can hear Lou counting down from three.');
  await d.scene('studio', 'night');
  await d.crowd([host]);
  await d.look({ x: 9, y: 5 }, 1.15);
  await d.say(LOU, 'You’re on Below the Dial. I’m Lou Finch. If you can hear me, you’re within walking distance of home.',
    w.has('stone-back') ? 'Is that writing on a stone? Take it straight to the microphone if you want to read it out. Or pick up the blue phone for Mr Saye.' : 'That last bit’s a station policy. I’ve put in for a change. Your caller’s on the blue phone. Their things came in the red case.');
  const seen = new Set<string>();
  let reply: Channel;
  for (;;) {
    const spot = await d.roam([
      { id: 'receiver', label: 'Blue telephone', model: 'payphone', at: { x: 3, y: 2 }, done: seen.has('receiver'), height: 4.6 },
      { id: 'dispatch', label: 'Dispatch case', model: 'dispatch-case', height: 2.5, at: { x: 17, y: 11 }, done: seen.has('dispatch') },
      { id: 'mic', label: 'Open microphone', model: 'mixing-desk', purpose: 'exit', at: { x: 9, y: 5 }, height: 4.2 },
    ]);
    if (spot === 'receiver') {
      seen.add(spot);
      w.flag('radio-heard');
      await d.look({ x: 3.5, y: 2.5 }, 0.75);
      await d.say(caller, call.request);
      continue;
    }
    if (spot === 'dispatch') {
      seen.add(spot);
      w.flag('radio-read');
      await d.look({ x: 17.5, y: 11.5 }, 0.75);
      await d.say(null, call.exhibit);
      continue;
    }
    const answer = await d.choose(LOU, w.has('stone-back')
      ? 'You’ve got a voice from the other side. That’ll keep the dead quiet. You can read it out, or I can leave you alone with Mr Saye.'
      : 'I can put you through in private. On air, the dead come looking for the sound. Give me the answer from the phone and the case, or keep them off me while I read.', [
      ...only(w.has('stone-back'), { id: 'read-stone', text: 'Read the message from the far bank on air.', why: 'River stone · No fight · Lou helps at the doors' }),
      { id: 'private', text: 'Put me through to the caller alone.', why: 'Keep Lou’s earpiece. +2 initiative, +1 Will' },
      ...only(w.has('radio-heard') && w.has('radio-read'), { id: 'match', text: 'I’ve got both halves. Let’s go on the air.', why: 'Solve the caller’s problem. Lou will help at the doors' }),
      { id: 'defend', text: 'Read it. We’ll hold the studio.', why: 'Survive three rounds. Lou will help at the doors' },
      { id: 'listen', text: 'Give me another minute with the phone and the case.' },
    ]);
    if (answer.id === 'listen') {
      // Reopen both props without forgetting what the party already knows.
      seen.clear();
      continue;
    }
    if (answer.id === 'private') {
      await d.showObject('on-air', false);
      await d.look({ x: 9, y: 0.5 }, 0.95);
      if (!w.has('radio-heard')) await d.say(caller, call.request);
      await d.say(null, `The sign changes to PRIVATE. Lou slides the open case toward you. Between you, you work out the answer and whisper it down the line. “${call.answer}”`);
      await d.say(caller, call.private);
      await d.say(LOU, 'Keep the brass earpiece. You’ll hear trouble coming a second or two before the rest of us.');
      w.find(w.you.id, 'earpiece', BOONS.earpiece!.name);
      reply = 'line';
      break;
    }
    if (answer.id === 'read-stone') {
      await d.look({ x: 9, y: 5 }, 0.88, { acting: { stone: letter.to } });
      await d.say(null, `You tell them about the pool. Three skips out. Four back. You read the words. “Still here. ${letter.to}.”`);
      await d.look({ x: 9, y: 5 }, 0.88);
      await d.say(caller, 'Oh, thank God. There’s eighteen of us been ringing up to ask what became of the person who sat down last.');
      w.flag('stone-air');
    } else if (answer.id === 'match') {
      const options = call.alternatives.map((text, i) => ({ id: 'guess-' + i, text }));
      options.splice(Object.keys(CALLS).indexOf(letter.id) % 3, 0, { id: 'answer', text: call.answer });
      const detail = await d.choose(caller, call.question, options);
      if (detail.id !== 'answer') {
        await d.say(LOU, 'All I got was the hiss. Try that again. Here’s what came in.');
        await d.say(null, call.exhibit);
        await d.say(caller, call.request);
        continue;
      }
      await d.say(null, 'For half a second the whole train hears you swallow. Then the words go through, clear as a bell.');
    } else {
      await d.meet(HISS);
      await d.say(LOU, 'There they are. Every time I leave a gap between words they get a little further in. Give me three rounds.');
      await battle(d, w, HISS, { kind: 'hold', rounds: 3 });
      await d.crowd([host]);
    }
    await d.say(LOU, 'We’ve got callers on every line. And one more hand for you when you come to those doors. Mine. I can manage the desk with the other one.');
    reply = 'air';
    break;
  }
  w.flag('radio-' + reply);
  if (side) {
    await d.showObject('on-air', false);
    await d.look({ x: 9, y: 0.5 }, 0.95);
    await d.say(null, `You tell Mr Saye on the private line. Third week. Blue stone in the pocket. SILAS, on the ${side} of the collar.`);
    await d.say(caller, side === 'inside' ? 'I can do that. I’ll put a bit of silk over the knots. You don’t want a name that scratches.'
      : 'I’ll use the yellow thread we do the car numbers in. He’ll get a wave from the length of the platform.');
  }
  if (letter.id === 'terminus') await d.say(LOU, 'An’s sending your pay in a paper bag. Look for it by the yellow line on your last night at the Siding.');
  if (letter.id === 'forward') await d.say(LOU, 'Nell says to keep the pencil. Take the local to Eckington Yard and ask Rita Bell for the last pay slip.');
  if (letter.id === 'exchange') await d.say(LOU, 'Kit says to take the local to Eckington Yard. Sixpence will meet you by the mail cart. Keep an eye on your sandwiches.');
  w.did(reply === 'line' ? `You answered ${call.caller} in private at Studio B.` : `You put ${call.caller} on the air at Studio B. Lou promised a hand.`);
  await d.scene('siding', 'night', 'solo');
}

export function radioNotes(w: World): string[] {
  const letter = w.tale.letter;
  if (!letter) return [];
  const to = `A letter addressed to ${letter.to}.`;
  const call = CALLS[letter.id];
  if (w.has('radio-air') || w.has('radio-line')) return [to, w.has('radio-air')
    ? `You put ${call.caller} on the air. Lou will help hold the doors.`
    : `You answered ${call.caller} in private. You kept Lou’s earpiece.`,
    ...(barleyWaiting(w.tale) ? ['An left a paper bag by the yellow line. Look for it on your last night at the Siding.'] : []),
    ...(paySlipWaiting(w.tale) ? [PAY_SLIP_CLUE] : []),
    ...(pigeonWaiting(w.tale) ? [PIGEON_CLUE] : []),
    ...(weatherWaiting(w) ? ['Look for Thursday’s paper on the platform at Farragut North before boarding the last train.'] : []),
    ...(gloveWaiting(w.tale) ? ['Look in the Fox drawer at Lost Property. Dot is still waiting for her friend.'] : []),
    ...(crosswordWaiting(w.tale)
      ? ['Vic left you a crossword on a fogged pane at Lost Property.'] : []),
    'Finish this story to file the reply in Dead Letters.'];
  if (w.has('stone-back')) return [to, 'Take the stone straight to the microphone in Studio B to read the message on air, or call Mr Saye in private.'];
  if (w.has('radio-invited')) return [to, `${call.caller} is waiting at Studio B. Check the phone and the dispatch case before opening the microphone.`,
    ...(w.has('radio-heard') ? [`On the phone · ${call.request}`] : []),
    ...(w.has('radio-read') ? [`In the case · ${call.exhibit}`] : [])];
  if (letter.id === 'dean' && !w.has('vell-spared') && !w.dead('vell')) return [to,
    'In the crypt, ask the Conductor why he needs a full train. He might recognize the handwriting on your letter.'];
  return [to, 'Listen for a voice in the taxi on your first night at the Siding.'];
}

export async function postscript(d: Director, w: World) {
  const letter = w.tale.letter;
  if (!letter || !(w.has('radio-air') || w.has('radio-line'))) return;
  const call = CALLS[letter.id];
  await d.say(null, w.tale.ending === 'forward'
    ? `A pigeon drops a reply for ${letter.to} in your lap. After CARE OF, the paper’s rubbed nearly through. The pigeon found you anyway.`
    : `A pigeon has come in through the chimney. Under its wing, a reply for ${letter.to}, care of ${w.you.name}.`);
  await d.say({ name: `${call.caller} · in the reply` }, w.has('radio-air') ? call.air : call.line);
  const side = stitching(w);
  if (side) {
    await d.look({ x: 7, y: 6 }, 0.6, { acting: { nameTape: side } });
    await d.say({ name: 'Mr Saye · P.S.' }, side === 'inside'
      ? 'Silas has worn the stitching out already. I thought it was the thread until I saw him on the platform, running his thumb over his name.'
      : 'A woman called “Morning, Silas!” across the tracks. “Morning,” he said. “I can’t see yours.” Now I’ve got another coat to do.');
    await d.look({ x: 7, y: 6 }, 0.6);
  }
  if (w.has('sketch-pupil') || w.has('sketch-tutor')) {
    const pupil = w.has('sketch-pupil');
    await d.look({ x: 7, y: 6 }, 0.6, { acting: { rollBook: pupil ? 'pupil' : 'tutor' } });
    await d.say({ name: 'Sela · in the margin' }, pupil
      ? 'Ellis has been helping the professor with the vowels. You wouldn’t think a fellow with no lips would be so good at them.'
      : !w.ours('ilyrene') ? 'Ellis gave me the front desk. He says the woman in the pointed hat taught him everything he knows. He can write her name with his eyes shut.'
      : 'I’m in the class with the woman in the pointed hat. First day she asked us to mark everything the professor got wrong. We’re on page six.');
    await d.look({ x: 7, y: 6 }, 0.6);
  }
  await cropReport(d, w);
  await secondDay(d, w);
  await pigeonReply(d, w);
  if (w.has('fox-drawer')) await d.say(null, w.has('fox-star')
    ? 'A yellow star is drawn beside the stamp. There’s another one on your thumb. It won’t wash off.'
    : 'The envelope taps twice against your palm. You tap back. It goes still.');
  const latePaper = lateEdition(w);
  if (latePaper) {
    await d.look({ x: 7, y: 6 }, 0.6, { acting: { latePaper } });
    await d.say(null, `Late edition of The Passenger. “${latePaper.join('. ')}.” Two names under the weather now. Len and Violet Reed.`);
  }
}
