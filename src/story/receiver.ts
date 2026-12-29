import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Cast } from '../rules/monster';
import type { Chapter, Director, Speaker } from './director';
import { reflection } from './long-distance';
import { lostMorning } from './mornings';
import { here } from './number-six';
import { chorus, only } from './people';
import { FOURTH_ACT } from './school';
import { PORTER_NUMBER } from './services';
import { headset } from './signal-box';
import type { World } from './world';

const operator: Required<Speaker> = { name: 'The Receiver', look: MONSTER_LOOKS.receiver! };
const windowSeat = (em: Required<Speaker>) => [here(em, 'em', 10, 3, 10, 6)];

function arrivals(w: World): Cast[] {
  return [
    { id: 'receiver', ...operator, at: { x: 8, y: 1 }, facing: { x: 10, y: 3 }, hpByParty: [25, 48, 65, 79], feats: w.has('heard-red') ? ['slow-reel'] : [] },
    { id: 'wire-eel', at: { x: 11, y: 10 }, round: 2 },
    { id: 'wire-eel', at: { x: 15, y: 5 } },
    { id: 'wire-eel', at: { x: 12, y: 8 }, round: 3 },
  ];
}

async function collect(d: Director, w: World, em: Required<Speaker>, cast: Cast[]) {
  await d.scene('distance', 'night');
  if (w.has('heard-blue')) {
    await d.showObject('distance-platform', true);
    await d.showObject('em-backwards', true, false);
  }
  if (w.has('heard-red')) await d.showObject('distance-home', true);
  await d.crowd(windowSeat(em));
  await d.look({ x: 6.3, y: 4.2 }, 0.79, { acting: w.has('em-cut') ? 'cut-ready' : 'call-twins' });
  await d.say(null, w.has('em-cut') ? 'You carry the shears back to the red phone. The blades are vibrating in your hand.'
    : 'You pick up the red phone. On the other side of the glass Em lifts a matching one. Something heavy bumps against the counter.');
  await d.meet(cast);
  await d.look({ x: 8.5, y: 1.5 }, 0.68);
  await d.say(null, 'First the bells. Then the great horned head. Two reels of brown tape spin behind its ears. In the hiss you can hear thousands of people saying hello.');
  await d.say({ ...operator, to: em }, 'Your call is important to us. Please remain where you are.');
  await d.say(null, 'It says each word in a different voice. “Important” is Esther’s.');
  await d.say(operator, 'One message to collect. To hear it again, press one.');
  const play = await d.choose(null, 'Em is turning the little handle on the inside of the hatch. It spins freely.', [
    { id: 'listen-one', text: 'Press one.' },
    { id: 'ask-message', text: '“Em, what did you say when I left?”' },
    ...only(w.has('em-cut'), { id: 'cut-first', text: 'Cut the brown tape now.', why: 'Fight the Receiver' }),
  ]);
  if (play.id === 'cut-first') return false;
  if (play.id === 'listen-one') {
    await d.say(operator, '“Wait. You’ve left me on the wrong side.”');
    await d.say(null, 'The voice coming out of its mouth is yours. Then you hear a noise like a boot sliding against a door.');
  } else await d.say(em, 'I said you’d left me on the wrong side. Then I saw what was coming up behind you.');
  await d.say(em, 'I got my foot in the door before it shut. Ada’s coat was caught. You didn’t see. You were looking at the tickets.');
  await d.say(em, 'I wanted you to turn round.');
  const turn = await d.choose(em, 'What did you think I was doing all this time?', [
    { id: 'say-sorry', text: '“I thought you could hear me. I’m sorry I never listened.”' },
    { id: 'say-truth', text: '“I didn’t think of you at all.”' },
    ...only(w.has('hand-help'), { id: 'say-gate', text: '“I knew there was someone at the gate. I came looking for you.”' }),
  ]);
  w.flag(turn.id);
  if (turn.id === 'say-truth') await d.say(em, 'No. I suppose you had your hands full. I was pretty sore about it for a while.');
  else await d.say(em, 'You’re looking now.');
  await d.say(operator, 'To save this message, press two. To delete it, press three.');
  await d.say(em, 'I’d like to get off the menu.');
  return true;
}

async function call(d: Director, w: World, em: Required<Speaker>) {
  const twins = w.has('heard-blue');
  const plan = await d.choose(null, 'The tape is slipping through the hatch, inch by inch.', [
    ...only(twins, { id: 'twin-rule', text: 'Ask for two lines on the same account.', why: 'The rule for twins' }),
    { id: 'call-back', text: 'Turn the phone around. Let Em make the call.', why: 'Try to settle it without a fight' },
    { id: 'cut-reel', text: 'Keep the white wire clear. Cut the tape.', why: 'Fight · Defeat the Receiver' },
  ]);
  if (plan.id === 'cut-reel') return false;
  if (plan.id === 'twin-rule') {
    await d.say(operator, 'For two lines we require evidence of two separate callers. Please speak after the tone.');
    await d.say(em, 'I’ll tell it about the time I got lost. You do the same.');
    await d.cue('ringback');
    const lost = lostMorning(w.tale);
    const story = await d.choose(null, 'The red light comes on. Where did you lose your way?', [
      { id: 'lost-wood', text: 'Talk about the dog that walked you home.' },
      { id: 'lost-town', text: lost ? 'Try to tell Em about the morning you sold.' : 'Talk about the first time you saw the city.' },
      { id: 'lost-train', text: 'Tell the story of the eight forty-seven.' },
    ]);
    w.flag(story.id);
    if (story.id === 'lost-town' && lost) {
      await d.look({ x: 10, y: 3 }, 0.7, { acting: { sleeve: `spent-${lost.picture}` } });
      await d.say(null, lost.trace);
    } else await d.say(null, story.id === 'lost-wood' ? 'You’re little again, in a wood at dusk. Halfway through telling Em how the old yellow dog found you, you hear their voice.'
      : story.id === 'lost-town' ? 'You describe the red brick and all those wonderful signs. Through the glass Em is pointing at a door.'
      : 'You begin at Thornwood. Until Em starts speaking you’d forgotten the sound your boots made on the stairs.');
    await d.say(em, 'I was on a platform. There was a girl in a yellow coat. I held the door for her and by the time I got my foot out I was on my own.');
    await d.say(null, 'Your two voices crowd each other on the little speaker. For a moment neither of you can make out a word. The Receiver listens to every bit of it.');
    await d.say(operator, 'Separate callers confirmed. We regret the inconvenience.');
    w.flag('proved-two');
  } else {
    await d.say(em, 'I’ve got a dial tone. What’s your number?');
    await d.say(null, 'You read it out one digit at a time. The red phone rings in your hand.');
    const pick = await d.choose(null, 'The Receiver has stopped winding.', [
      { id: 'answer-own', text: 'Pick up. “Hello, Em.”' },
      { id: 'wait-own', text: 'Wait to hear the message.', why: 'The Receiver will answer · Fight' },
    ]);
    if (pick.id === 'wait-own') {
      await d.say(operator, 'Thank you for waiting. Two messages to collect.');
      return false;
    }
    await d.say(em, 'Hello, ' + w.name + '. I want to come over. When’s good for you?');
    await d.say(operator, 'Call answered. No message.');
    await d.say(null, 'A brass arm comes down to snip the tape. The machine waits for you to hang up. So you don’t.');
    w.flag('em-dialled');
  }
  await d.meet([]);
  await d.say(null, 'The great horns fold up neatly and disappear under the counter. A length of brown tape lies curled around your ankle.');
  return true;
}

const announcements = {
  'pa-doors': 'Please look back before the doors close. Somebody might be trying to catch your eye.',
  'pa-seat': 'Please check under your seat. Things roll.',
};

export function announcement(w: World) {
  if (w.has('pa-seat')) return announcements['pa-seat'];
  if (w.has('pa-doors')) return announcements['pa-doors'];
}

async function record(d: Director, w: World, em: Required<Speaker>, cast: Cast[]) {
  await d.meet(cast.slice(0, 1));
  await d.look({ x: 9, y: 2.3 }, 0.74);
  await d.say(null, 'The two ends of the tape knit themselves together. Through the glass you see Em waving both arms.');
  await d.regroup([{ x: 12, y: 7 }, { x: 11, y: 7 }, { x: 10, y: 7 }, { x: 11, y: 8 }]);
  await d.say(em, 'Wait! You want a voice for the trains? You can have mine. One announcement. In return we both walk out of here.');
  await d.say({ ...operator, to: em }, 'Selected recordings may be played at all stations. Indefinitely.');
  await d.say(em, 'Indefinitely. Right. Better give me something we can stand to hear every morning.');
  await d.look({ x: 10.2, y: 3.6 }, 0.51);
  await d.showObject('distance-mic', true);
  const line = await d.choose(null, 'A small silver microphone comes out of the counter.', [
    { id: 'pa-doors', text: '“Tell them to look back.”' },
    { id: 'pa-seat', text: '“People are always losing things.”' },
  ]);
  w.flag(line.id);
  await d.showObject('distance-live', true);
  await d.cue('ringback');
  await d.say(em, line.id === 'pa-doors' ? announcements['pa-doors'] : announcements['pa-seat']);
  await d.showObject('distance-live', false);
  await d.say(null, 'Em lets out a little snort of laughter. The red light goes out.');
  await d.say(em, 'Did it get that last bit?');
  await d.look({ x: 9, y: 2.3 }, 0.74);
  await d.say({ ...operator, to: em }, 'Your message has been saved.');
  await d.meet([]);
}

async function fight(d: Director, w: World, em: Required<Speaker>, cast: Cast[]) {
  await d.say(null, 'The tape parts. The two ends whip into the air, spraying sparks. The Receiver wheels round.');
  await d.say(em, 'Use the white wire! One of you can send the shock back each round. Get everyone else off those red circles. I’m pulling down the blind.');
  if (w.has('heard-red')) await d.say(headset, 'There’s a gap on the reel where the little girl’s message was. Your first Return call is free if you use it this round.');
  await d.crowd([]);
  const result = await d.fight(cast, { kind: 'leader', id: 'foe-0' }, undefined, 'microphone');
  w.afterFight(result);
  await d.crowd(windowSeat(em));
  if (result.yielded) return record(d, w, em, cast);
  w.flag('cut-tape');
  await d.say(null, 'The blind rolls up. Two hands come under the glass and feel along the ledge until they find the white wire.');
  await d.say(em, 'Still got all my teeth.');
}

async function numbers(d: Director, w: World, em: Required<Speaker>) {
  await d.look({ x: 10, y: 3 }, 0.69, { acting: 'two-lines' });
  await d.say(null, 'Two slips of paper slide out of the hatch. Each has a number. There’s a little strip of glue at the top for sticking it to your phone.');
  await d.look({ x: 10, y: 3 }, 0.69, { acting: 'picked-line' });
  await d.say(em, 'I want this one. ' + PORTER_NUMBER + '. It ends in three.');
  await chorus(d, w, {
    brannoch: 'Three’s a fine number. You can always spare one and you’ve still got company.',
    ilyrene: 'Put the number in your pocket. I’ll write a copy on the inside of my sleeve.',
    maren: 'I’ll take a copy too, if you don’t mind. You’d be amazed how much of the watch is finding people.',
    fizzwick: 'If you’d like your own tune for when someone rings you, I know a fellow.',
    pip: 'First thing I did with mine was get it taken out of the book.',
    grukka: 'I’ll call when we get back. Just to see if it works.',
  }, 1);
  await d.say(null, 'The handle catches. Em opens the little door at the end of the counter. You both jump at the sound it makes.');
  await d.walk('extra-em', [{ x: 8, y: 3 }, { x: 8, y: 5 }, { x: 10, y: 6 }]);
  await d.say(em, 'There. Now will somebody please show me how to get home?');
  w.flag('em-out');
  w.did(w.has('proved-two') ? 'The Receiver heard two voices. You and Em have separate numbers.'
    : w.has('em-dialled') ? 'Em called and you answered. The Receiver had no message to collect.'
    : announcement(w) ? 'Em recorded a station announcement in exchange for two numbers and a way out.'
    : 'You cut the tape and defeated the Receiver. Em opened the door from the inside.');
}

export const RECEIVER: Chapter = {
  id: 'receiver', title: 'Please Hold', place: FOURTH_ACT,
  lead: w => w.has('cut-tape') || announcement(w) ? 'Help Em out of the booth.' : 'Answer Em’s call or defeat the Receiver before it records them.',
  async play(d, w) {
    const em = reflection(w), cast = arrivals(w);
    if (await collect(d, w, em, cast) && await call(d, w, em)) w.flag('quiet-line');
    else await fight(d, w, em, cast);
    await numbers(d, w, em);
  },
};
