import { trace } from './network-notes';
import { otherHand } from './first-penny';
import type { Chapter, Director, Speaker } from './director';
import { EM } from './keep-talking';
import { NILES } from './long-table';
import { here } from './number-six';
import { JOAN } from './other-side';
import { DENISE, chorus, only } from './people';
import { TRANSFERS, type Line } from './plover';
import { FOURTH_ACT } from './school';
import { headset } from './signal-box';
import type { World } from './world';

export function reflection(w: World): Required<Speaker> {
  const look = w.you.look;
  const features = new Set(look.features);
  features.add('red-scarf');
  if (w.has('new-boots')) features.add('green-boots');
  return { name: 'Em', look: { ...look, features: [...features] } };
}

export const spareLine = (w: World) => TRANSFERS.find(l => w.has('spillway-' + l.id) && !w.has('cross-' + l.id))?.id;

const backWay: Record<Line, string> = {
  blue: 'Fin sends down a diving bell on the end of the hose. You can feel Em talking through the bolts in the floor. When the bell opens, you’re on dry land.',
  green: 'A white root as thick as a train slides under the cable. You step on. Between one footfall and the next it grows all the way to Farragut North.',
  orange: 'Vera sends down a lift marked LONG DISTANCE. You give the red lever a shove. The lift goes sideways. Your stomach goes up.',
  silver: 'You put Joe’s key in the slot under the phone. One minute goes by in a rush, carrying you with it along twenty miles of wire.',
};

async function inside(d: Director, w: World) {
  const route = spareLine(w);
  await d.scene('lock', 'night');
  await d.showObject('lock-live', true, false);
  for (const l of TRANSFERS) if (w.has('cross-' + l.id)) await d.showObject(`lock-${l.id}`, true, false);
  if (w.has('signal-chest')) await d.lid({ x: 7, y: 9 }, true);
  await d.look({ x: 6, y: 3 }, 0.67);
  await d.say(EM, 'It’s an office. It’s on the back of the window. There’s a little hatch here and somebody’s pushing a form through.');
  await d.say(headset, 'I’ve got your position from the spare cable. Stay by the phone. I’m sending you in on the other line you opened.');
  if (route) {
    w.flag('ride-' + route);
    if (route === 'silver') {
      w.flag('spent-key');
      await d.look({ x: 6.5, y: 3.5 }, 0.6, { acting: 'twenty-miles' });
    } else await d.look({ x: 10.5, y: 3.2 }, 0.72, { acting: { ride: route } });
  }
  await d.say(null, route ? backWay[route] : 'The wall folds into two neat halves and you pass through.');
}

async function arrive(d: Director, w: World, em: Required<Speaker>) {
  await d.scene('distance', 'night', { marks: [
    { x: 10, y: 5 }, { x: 8, y: 6 }, { x: 8, y: 7 }, { x: 9, y: 7 },
  ] });
  await d.crowd([here(em, 'em', 10, 3, 11, 6)]);
  await d.look({ x: 10.6, y: 2.8 }, 1.41);
  await d.say(null, 'Behind the glass at Farragut North. A dial as tall as a house turns one hole at a time, looking for a number.');
  await d.look({ x: 10, y: 3 }, 0.57);
  await d.say(null, 'You see yourself standing on the far side of the counter in a red scarf.');
  await d.say(em, w.has('em-ask') ? 'I got the whistle. Listen.' : w.has('em-afraid') ? 'I’m still here. Here, move to your left a little. Can you see me now?'
    : 'I got tired of sitting. When I stood up the door shut again.');
  if (w.has('em-ask')) await d.say(null, 'Two notes. The second is a bit flat. It’s a country mile better than you can do.');
  const greet = await d.choose(em, 'How do you like my scarf? I get cold a lot sooner than you.', [
    { id: 'em-scarf', text: '“It suits you.”' },
    { id: 'em-glass', text: 'Put your palm against the glass.' },
    { id: 'em-form', text: '“Let me see that form.”' },
  ]);
  w.flag(greet.id);
  if (greet.id === 'em-scarf') await d.say(em, 'Thanks. I was going to ask if you wanted one, but I like knowing which of us is me.');
  if (greet.id === 'em-glass') {
    await d.look({ x: 10, y: 4 }, 0.6, { acting: 'two-left-hands' });
    await d.say(null, 'Em puts a hand up beside yours. Two left hands, little finger to thumb.');
    await d.look({ x: 10, y: 3 }, 0.57);
  }
  await otherHand(d, w, em);
  await d.say(em, 'Look. I’ve tried filling it in three times. It keeps coming back.');
  await d.look({ x: 10, y: 3 }, 0.57, { acting: { callerSlip: w.you.name } });
  await d.say(null, 'A slip of yellow paper comes through the hatch. Under CALLER it says ' + w.you.name + '. Under MESSAGE someone has written Em. The handwriting is yours.');
  await d.say(em, 'The machine thinks I’m something you said. When that dial gets to zero it’s going to wind me onto a reel.');
  await d.say(headset, 'The dial keeps catching on two old calls. It’ll take a while to go round. See if there’s a way to get Em a separate number.');
  await chorus(d, w, {
    pip: 'Look at the wire going into that thing. I could cut it. I’d like to know who’s on the other end first.',
    maren: 'When I joined the watch I got a number, a coat, and a partner who had to swear I existed. Perhaps we can skip the coat.',
    brannoch: 'If anyone asks me to swear you’re both here, I’ll do it.',
    grukka: 'You stand on your heels. They stand on their toes. I could pick you out in the dark.',
    ilyrene: 'It took us an hour to tell two schoolgirls apart. And there were forty years between them.',
    fizzwick: 'It’s the funny little things. The way you take a breath. Em’s figured out how to breathe in the middle of a sentence.',
  }, 1);
  w.flag('saw-em');
  w.did('You met Em behind the window at Farragut North. The Receiver has filed them as a message.');
}

async function schoolBag(d: Director, w: World) {
  const niles = { ...NILES, name: NILES.name + ' · on the phone' };
  const tape = { x: 6, y: 4 };
  await d.look(tape, 0.69, { acting: 'sylvie-label' });
  await d.say(null, 'A voice on a bad recording. The label says SYLVIE BELL, AGE NINE.');
  await d.look(tape, 0.69, { acting: 'sylvie-tape' });
  await d.say({ name: 'Sylvie · recording' }, 'Daddy, I put my school bag down to do my shoe and the train took it. Don’t be cross. I’ve got my coat.');
  await d.look(tape, 0.69, { acting: 'sylvie-tape' });
  await d.say(null, 'A long pause. Then, very quietly, “I haven’t got my coat.”');
  const answer = await d.choose(null, 'The cord still reaches the Bell house.', [
    { id: 'call-niles', text: 'Put the call through to her father.' },
    { id: 'call-sylvie', text: 'Send it to Sylvie. Let her decide who hears it.' },
    ...only(w.has('bag-waiting'), { id: 'call-luz', text: '“Luz, check the school bag May left with you.”', why: 'A bag left at the market' }),
  ]);
  if (answer.id === 'call-niles') {
    await d.say(niles, 'Sylvie? Oh, this is an old one. I was outside the school looking for her. I had her coat over my arm the whole time.');
    await d.say(niles, 'Play it once more, would you? I want to hear how she said Daddy.');
  } else if (answer.id === 'call-luz') {
    await d.say(headset, 'There’s a name under the flap. Sylvia… no, Sylvie. Six Plover Street. Oh, I can walk that over myself.');
    w.unflag('bag-waiting');
    w.flag('bag-home');
    w.flag('bag-returned');
  } else {
    await d.say(null, 'You hear the whole message play again in a room full of voices. Then a grown woman saying, “I’ll have you know I found that coat.”');
  }
  await d.showObject('distance-home', true);
  await d.look(tape, 0.69, { acting: 'call-received' });
  await d.say(null, 'A brass counter rolls over. CALL RECEIVED. One hole on the big dial fills with light.');
  w.flag(answer.id);
  w.flag('heard-red');
  w.did('The message Sylvie left for her father when she was nine finally reached ' + (answer.id === 'call-luz' ? 'the market.' : 'the Bell house.'));
}

async function desk(d: Director, w: World) {
  const who = w.dead('denise') ? JOAN : DENISE;
  const clerk = { ...who, name: who.name + ' · on the phone' };
  await d.look({ x: 15, y: 4 }, 0.69);
  await d.say(null, 'It’s the platform phone. Someone is still on hold.');
  await d.look({ x: 15, y: 4 }, 0.7, { acting: 'call-platform' });
  await d.say(clerk, who === JOAN ? 'Joan Bird, Farragut North. I’m trying to reach the person Denise left me a number for.'
    : w.tale.ending === 'forward' ? 'Denise Okafor again. The number on the tape’s gone blank. Have we spoken today?'
    : 'Farragut North. It’s Denise. I’ve just watched you walk past me in two directions at once.');
  const item = trace(w.tale.ending);
  const pick = await d.choose(clerk, 'Which one of you am I speaking to?', [
    { id: 'line-name', text: '“I’m ' + w.you.name + '. The other one’s called Em.”' },
    { id: 'line-company', text: '“Could you stay with us a while? We need a witness.”' },
    ...only(w.has('kept-trace'), { id: 'line-proof', text: '“I brought something with me from the train.”', why: item.name }),
  ]);
  if (pick.id === 'line-proof') {
    await d.look({ x: 15, y: 4 }, 0.7, { acting: { trainKeepsake: item.trainKeepsake } });
    await d.say(clerk, 'Hold it up to the glass. A little higher. Now would your friend mind turning out their pockets? Well. That settles it.');
  } else if (pick.id === 'line-company') await d.say(clerk, 'I was meant to knock off at seven. It’s been six fifty-nine a long time now. I can stay.');
  else await d.say(clerk, 'I’ll write that down. You’d be surprised how often I’ve wished I’d done that.');
  await d.say(clerk, 'There’s a rule for twins on a shared account. One has to call the other. If they can both talk at once the company has to put in a second line.');
  await d.showObject('distance-platform', true);
  await d.showObject('em-backwards', true, false);
  await d.look({ x: 11, y: 4 }, 0.57, { acting: 'write-em' });
  await d.say(null, 'You hear the squeal of a marker pen. On the far side of the glass someone writes EM, backwards, in very large letters.');
  w.flag(pick.id);
  w.flag('heard-blue');
  w.did(who.name + ' told you how to prove there are two of you. Call Em and speak at the same time.');
}

async function waitForZero(d: Director, w: World, em: Required<Speaker>) {
  for (;;) {
    await d.look({ x: 10.5, y: 4.2 }, 1.54);
    const pick = await d.roam([
      { id: 'call-red', at: { x: 6, y: 4 }, label: 'A child’s voice', height: 4.48, done: w.has('heard-red') },
      { id: 'call-blue', at: { x: 15, y: 4 }, label: 'Platform on hold', height: 4.48, done: w.has('heard-blue') },
      { id: 'talk-em', at: { x: 10, y: 4 }, label: 'Em', actor: 'extra-em', height: 4.88, purpose: 'lead',
        gatherAt: [{ x: 10, y: 5 }, { x: 11, y: 5 }, { x: 10, y: 6 }, { x: 11, y: 6 }] },
    ]);
    if (pick === 'talk-em') break;
    if (pick === 'call-red') await schoolBag(d, w);
    else await desk(d, w);
  }
  await d.look({ x: 10.4, y: 4 }, 0.85);
  await d.say(em, w.has('heard-blue') ? 'Twins. That’s a good one. Do you want to be the eldest?' : 'A whole room full of telephones. Do you think you could ring me up?');
  const plan = await d.choose(em, 'Look under the counter on your side. There’s a cord with a red plug and a great big pair of shears.', [
    ...only(w.has('heard-blue'), { id: 'twin-line', text: '“We’ll talk over each other. Make them hear two voices.”', why: 'Use the rule for twins' }),
    { id: 'em-ring', text: '“Give me your number. I’ll call you.”', why: 'Try the telephone' },
    { id: 'em-cut', text: '“If the dial hits zero I’m cutting you loose.”', why: 'Prepare to fight the Receiver' },
  ]);
  w.flag(plan.id);
  await d.say(em, plan.id === 'em-cut' ? 'Mind the thin white one. That’s the one I can feel in my back teeth.'
    : 'It’s on the form. Extension zero. Oh. I know what’s going to answer.');
  await d.cue('ringback');
  await d.say(null, 'The dial comes free. Somewhere behind the wall a great many little bells begin to ring.');
  w.flag('called-zero');
  w.did('The dial reached zero. ' + (plan.id === 'em-cut' ? 'You took the shears.' : 'You called Em.'));
}

export const LONG_DISTANCE: Chapter = {
  id: 'long-distance', title: 'Long Distance', place: FOURTH_ACT,
  lead: w => !w.has('saw-em') ? 'Follow the spare cable to Farragut North.'
    : w.has('heard-blue') ? 'Take the twin rule to Em at the window.' : 'Ask the platform attendant about a second number, or go straight to Em.',
  async play(d, w) {
    const em = reflection(w);
    await inside(d, w);
    await arrive(d, w, em);
    await waitForZero(d, w, em);
  },
};
