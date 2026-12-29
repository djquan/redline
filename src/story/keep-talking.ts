import type { Cast } from '../rules/monster';
import type { Chapter, Director, Speaker } from './director';
import { pup, rayName } from './bell-pup';
import { chorus, only } from './people';
import { TRANSFERS } from './plover';
import { FOURTH_ACT } from './school';
import { atDesk, ESTHER, headset } from './signal-box';
import type { World } from './world';

export const EM: Speaker = { name: 'Em · on the phone' };

const eels: Cast[] = [
  { id: 'wire-eel', at: { x: 10, y: 6 }, hpByParty: [26, 34, 38, 42] },
  { id: 'wire-eel', at: { x: 14, y: 7 }, round: 2, hpByParty: [22, 30, 32, 38] },
  { id: 'wire-eel', at: { x: 12, y: 9 } },
  { id: 'wire-eel', at: { x: 14, y: 5 } },
  { id: 'wire-eel', at: { x: 11, y: 4 } },
];

async function hands(d: Director, w: World) {
  await d.look({ x: 5, y: 4 }, 0.84);
  await d.say(null, 'You borrow Esther’s headset and take the long cord back across the footway. Em is still waiting for an answer.');
  const answer = await d.choose(EM, 'Try something for me. Put your hand up.', [
    { id: 'em-free', text: 'Raise your hand. “You can leave yours down.”' },
    { id: 'em-afraid', text: '“What if I look in the mirror tomorrow and nobody’s there?”' },
    { id: 'em-ask', text: '“What would you do if you didn’t have to follow me?”' },
  ]);
  w.flag(answer.id);
  if (answer.id === 'em-free') await d.say(EM, 'I did. I left it down. All that walking you’ve been doing and I only just found out I could sit.');
  if (answer.id === 'em-afraid') await d.say(EM, 'I’ve had that one. You went off after Ada and I stood here looking at the back of the phone.');
  if (answer.id === 'em-ask') await d.say(EM, 'Learn to whistle. You’re terrible at it.');
  await d.say(EM, 'I want to try opening a door. From my side.');
  await d.say(null, 'A wet crackle. Halfway across the river the red cord jerks tight enough to pull the headset off your ear.');
  await d.meet(eels);
  await d.look({ x: 10.5, y: 6 }, 0.89);
  await d.say(ESTHER, 'Wire eels! Keep talking to Em. If the line goes quiet the Receiver will pick up.');
  await d.say(EM, 'I’d like to know what that is, please.');
  await d.say(ESTHER, 'It’s the machine that takes your message when nobody answers. You’re on the wrong side of the glass. It’ll take you, too.');
}

async function lure(d: Director, w: World) {
  await d.say(EM, 'When you speak I can hear them biting the cord. When I speak…');
  await d.say(null, 'In the sudden quiet you hear the faint, unmistakable sound of somebody trying to whistle.');
  await d.say(EM, 'They only bite on the way out. Can you give them something else to listen to?');
  if (w.has('ferry-river')) {
    await d.say(ESTHER, 'See that life ring under the phone? The boatmen left it for me. They said you’d know who tied the bell on.');
    await d.look({ x: 6.35, y: 4.25 }, 0.57);
  }
  const pick = await d.choose(null, 'The red phone has a loose mouthpiece and an old hand generator.', [
    ...only(w.has('ferry-river'), { id: 'ring-buoy', text: 'Drop the mouthpiece into the life ring. Ring May’s bell.', why: 'The boats brought you a lifeline' }),
    ...only(w.has('free-hand'), { id: 'ring-crank', text: 'Wind the generator. Ring the spare line under the river.', why: 'Brass crank' }),
    ...only(w.has('wet-wire'), { id: 'ring-twist', text: 'Run the outgoing signal down the twist of spare copper.', why: 'You traced the wire' }),
    { id: 'ring-sing', text: 'Lower the mouthpiece on its own cord. Sing into it as it goes.' },
    { id: 'ring-em', text: 'Ask Em to keep whistling while you handle the plug.' },
  ]);
  w.flag(pick.id);
  if (pick.id === 'ring-em') {
    await d.say(null, 'Em manages three clear notes. The eels don’t move an inch. The moment you say “Well done” the biggest one charges.');
    return false;
  }
  if (pick.id === 'ring-buoy') {
    await d.meet([]);
    await d.showObject('lock-buoy', false);
    await d.look({ x: 9, y: 4.2 }, 0.88);
    await d.showObject('lock-floating', true);
    await d.cue('bell');
    await d.say(null, 'The little bell rings twice into the phone. A hundred bright tails turn to follow the ring down the tunnel.');
    await d.say(EM, 'I can see them on my side. They’re going through the stars.');
  }
  if (pick.id === 'ring-crank') await d.say(null, 'The crank fits. Every turn makes a small bell ring on the riverbed. A procession of orange lights goes down after it.');
  if (pick.id === 'ring-twist') await d.say(null, 'You wind the loose copper around the outgoing terminal. The eels race one another downstream after the sound of your breathing.');
  if (pick.id === 'ring-sing') {
    await d.say(null, 'You get halfway through a song about a tinker’s wife before you run out of words. A row of little bright eyes hangs in the water, waiting.');
    await d.say(EM, 'The next bit’s filthy. Go on. They’ll love it.');
  }
  if (pick.id === 'ring-buoy') await d.showObject('lock-floating', false);
  else await d.meet([]);
  await d.say(null, 'The last tail slips under. You run the fresh cable across the footway and push the plug home.');
  return true;
}

async function connect(d: Director, w: World) {
  await d.look({ x: 10, y: 5 }, 1.53);
  await d.say(ESTHER, 'There’s a spare cable under the red phone. Bring the gold plug over to the blue socket by my desk. I’ll switch us over.');
  const friend = rayName(w.tale);
  const pick = await d.choose(null, 'Another strand parts. The line is humming in your teeth.', [
    ...only(!!friend, { id: 'call-ray', text: 'Ring once. Ask ' + friend + ' to come and play.', why: 'Fin’s silver bell · Draw the eels away' }),
    { id: 'listen-eels', text: '“Em, what can you hear on your end?”', why: 'Find a way to draw the eels off' },
    { id: 'run-cable', text: 'Grab the spare cable and run.', why: 'Fight · Plug in across the river or defeat the eels' },
  ]);
  if (pick.id === 'call-ray' && friend) {
    await d.cue('bell');
    await d.crowd([atDesk, pup(9, 5, 10, 6)]);
    await d.look({ x: 8.7, y: 4.8 }, 0.7, { acting: 'ray-flick' });
    await d.say(null, 'Two little eyes break the surface. ' + friend + ' waits until the nearest eel turns her way, then flicks it on the nose with the tip of a wing.');
    await d.walk('extra-pup', [{ x: 9, y: 3 }, { x: 10, y: 1 }]);
    await d.meet([]);
    await d.look({ x: 10, y: 1.8 }, 0.69);
    await d.say(ESTHER, 'Look at them go! I’ve never seen them chase anything without a plug on it.');
    await d.crowd([atDesk]);
    await d.look(atDesk.at, 0.73);
    await d.say(null, 'You run the fresh cable across and push the plug home. Two rings to send ' + friend + ' home. She gives you two back.');
    await d.cue('two-rings');
    w.flag('call-ray');
    w.flag('led-eels');
  } else if (pick.id === 'listen-eels' && await lure(d, w)) {
    w.flag('led-eels');
  } else {
    await d.say(EM, 'There’s another one swimming up by the desk. Watch their teeth. They can yank that plug right out of your hands.');
    await d.crowd([]);
    const report = await d.fight(eels, { kind: 'relay', sites: [{ x: 5, y: 4 }, { x: 16, y: 3 }] });
    w.afterFight(report);
    await d.crowd([atDesk]);
    w.flag('ran-cable');
    if (report.defeated === 0) w.flag('clean-run');
    await d.say(null, w.has('clean-run') ? 'The plug clicks home. The current leaves the old cord and the eels go with it. Every one still shining.'
      : 'Esther gives the new cable a tug to make sure it’ll hold. The old one comes away in two pieces.');
  }
  await d.showObject('lock-wire', false, false);
  await d.showObject('lock-live', true, false);
  w.flag('connected-em');
  w.did('You ran a fresh line to Farragut North. ' + (w.has('call-ray') ? friend + ' led the eels away.' : w.has('led-eels') ? 'Em helped you lure the eels away.' : 'You got the plug across under attack.'));
}

async function relief(d: Director, w: World) {
  await d.look({ x: 15, y: 3 }, 0.88);
  await d.say(headset, 'Market to First Station. I’ve got your board. Esther? You can go upstairs.');
  await d.say(null, 'Esther takes a step away from the desk. She goes back for the sandwich.');
  await d.walk('extra-esther', [{ x: 14, y: 6 }, { x: 9, y: 6 }, { x: 7, y: 6 }]);
  await d.say(ESTHER, w.has('answer-listen') ? 'Tell Luz I’ll come to the market. If she plays that tape I want to be sitting in the front row.'
    : w.has('answer-later') ? 'I was going to ask you again when we were both dry. Look at the state of us.'
    : 'I’d forgotten how it feels to leave work in the morning. I could eat a horse.');
  await chorus(d, w, {
    maren: 'Mind the step. Here. Let me take your elbow.',
    pip: 'One flight up and you can give your notice. I can help you with the wording.',
    brannoch: 'Take your time. It’s a long way to go on legs that have been cold that long.',
    grukka: 'Slowly now. Put a foot on either side of the line. There you go.',
    fizzwick: w.has('ring-sing') ? 'I’d forgotten the last verse of that one. Thank you for reminding me.' : 'Should you ever want a second career, I could use that voice in the back row of a choir.',
    ilyrene: 'I know somewhere you can get a hot bath. The trick is to ask for a bed first.',
  }, 1);
  await d.say(EM, 'Excuse me. Could somebody come and get me now?');
  await d.say(null, 'A click. Then the slow scrape of a chair being drawn up to the other end of the line.');
  await d.say(EM, 'The door opened. I didn’t do it.');
  w.flag('esther-out');
  w.did('Luz took over the board. Esther walked out. Something opened the door at Em’s end.');
}

export const KEEP_TALKING: Chapter = {
  id: 'keep-talking', title: 'Keep Talking', place: FOURTH_ACT,
  lead: w => w.has('connected-em') ? 'Get Esther up the stairs.' : 'Keep Em on the line. Get the spare cable to Esther’s desk.',
  async play(d, w) {
    await d.scene('lock', 'night');
    await d.showObject('lock-wire', true, false);
    if (w.has('ferry-river')) await d.showObject('lock-buoy', true, false);
    for (const line of TRANSFERS) if (w.has('cross-' + line.id)) await d.showObject(`lock-${line.id}`, true, false);
    if (w.has('signal-chest')) await d.lid({ x: 7, y: 9 }, true);
    await d.crowd([atDesk]);
    await hands(d, w);
    await connect(d, w);
    await relief(d, w);
  },
};
