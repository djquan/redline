import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Cast } from '../rules/monster';
import type { Chapter, Director, MileSignal, SaltBeat, Speaker } from './director';
import { student } from './driving';
import { here } from './number-six';
import { WORKER, as, chorus, only } from './people';
import { MILA } from './recess';
import { FOURTH_ACT, GIRL } from './school';
import type { World } from './world';

export const SALT: Required<Speaker> = {
  name: 'Enoch Salt', look: { ...WORKER, cloth: '#36536b', skin: '#b97755', hair: '#e4dfd1', accent: '#ebad3c', features: ['beard', 'glasses', 'station-coat'] },
};
const flagman = here(SALT, 'salt', 9, 1, 6, 1);
const stopping = { ...flagman, gesture: 'halt' as const };
export const footboard = { ...here(MILA, 'mila', 5, -4, 7, 3), lift: 1.49, offset: { x: -0.11, y: 0.35 }, gesture: 'salute' as const };

function cab(w: World) {
  const pupil = student(w);
  return [here(GIRL, 'driver', 6, 3, 9, 1), ...(pupil ? [here(pupil, 'pupil', 5, 3, 9, 1)] : [])];
}

const waiting = { ...footboard, gesture: undefined };
const onTrack = (who: Required<Speaker>, salt: SaltBeat) => ({ ...who, acting: { salt } });

function promise(w: World): { signal: MileSignal; text: string; reply: string } {
  if (w.has('tail-watch-ahead')) return {
    signal: 'mirror',
    text: 'Stand very still where Mila can see you in the mirror.',
    reply: 'In the little square of silver across the gap, your reflection has both feet on the ground. You put your feet where they belong.',
  };
  if (w.has('tail-wire')) return {
    signal: 'wire',
    text: 'Pick up Luz’s earpiece. “Car Thirty, we heard you.”',
    reply: 'There’s a sharp breath at the other end. Then you hear Mila turn away from the phone to tell somebody beside her.',
  };
  if (w.has('tail-answer-rope')) return {
    signal: 'rope',
    text: 'Take the slack out of the cord. Tug back.',
    reply: 'The cord goes taut. A little squeeze, a little give. You keep hold until she lets go.',
  };
  return {
    signal: 'hand',
    text: 'Put your palm against the glass. Pass it back.',
    reply: 'A hand in every window. The last hand goes up just across the gap from yours. A red mitten with a hole in the thumb.',
  };
}

async function brake(d: Director, w: World) {
  await d.look({ x: 7.5, y: 0.6 }, 1.52);
  await d.say(null, 'Halfway home the track curls round on itself. Across a strip of night you can see your own last car.');
  await d.cue('bell');
  await d.showObject('zero-clear', false);
  await d.say(null, 'One bell. The cups slide to the front of the cab.');
  await d.look({ x: 6.2, y: 2.8 }, 0.76);
  const reply = promise(w);
  const atBrake = (driving: 'hold' | 'catch') => ({ ...GIRL, acting: { driving, blocks: w.has('delivered-brannoch'), atZero: true } });
  const stop = await d.choose(atBrake('hold'), 'One bell from Mila. Brake’s on. Let her know we heard.', [
    { id: 'acknowledge', text: reply.text, why: 'Stop and answer Mila' },
    { id: 'look-first', text: 'Lean out for a better look before you answer.' },
    { id: 'reset', text: 'Reach for the bell to signal all clear.' },
  ]);
  if (stop.id === 'acknowledge') {
    w.flag('answered-first');
    await d.say(atBrake('hold'), w.has('right-of-stop') ? 'You remembered.' : 'Brake’s holding. Go on.');
  } else {
    await d.say(atBrake(stop.id === 'reset' ? 'catch' : 'hold'), stop.id === 'reset' ? 'Hands off. Only Mila can ring twice to start us up again.' : 'You can look as long as you want once she knows we’ve stopped.');
    await d.choose(null, 'Half a mile of train is waiting.', [{ id: 'acknowledge', text: reply.text }]);
  }
  await d.look({ x: 5, y: -3.2 }, 0.72, { acting: { mileSignal: reply.signal } });
  await d.say(null, reply.reply);
  w.flag('heard-mila');
  await d.crowd([...cab(w), waiting, stopping]);
  await d.look({ x: 9, y: 1 }, 0.66, { acting: { salt: 'stop' } });
  await d.say(null, 'The headlamps find an old man between the rails. His hand is up. The front of the car is a yard from his coat.');
  if (w.has('saw-flagman')) {
    await d.look({ x: 9, y: 1 }, 0.66, { acting: { salt: 'recognition' } });
    await d.say(null, 'Linn’s photograph. Same coat. Same hand. Even the two empty fingers folded across his palm.');
  }
  await d.say(onTrack(SALT, 'recognition'), 'Have I missed it?');
  await d.say(GIRL, 'Nearly.');
  await d.say(onTrack(SALT, 'recognition'), 'Oh, thank God. Ask the girl in the last car to come over, will you? She’ll think you’ve killed me again.');
  await d.cue('doors');
}

const witnesses = [here(GIRL, 'driver', 7, 4, 9, 3), here(MILA, 'mila', 9, 3, 9, 1)];

async function duplicate(d: Director, w: World) {
  await d.look({ x: 8.6, y: 2.7 }, 0.93);
  await d.crowd([...witnesses, stopping]);
  await d.say(null, 'Mila comes across the footbridge. She stops at the striped edge of the platform.');
  await d.say(onTrack(MILA, 'feet'), 'Show me your feet.');
  await d.look({ x: 8.6, y: 2.7 }, 0.93, { acting: { salt: 'boots' } });
  await d.say(null, 'He lifts one boot, then the other. Mila stoops to look underneath.');
  await d.say(onTrack(MILA, 'feet'), 'I saw you go under the wheels. The first Thursday. I thought I’d done it wrong.');
  await d.say(onTrack(SALT, 'witness'), 'You rang it right. I had them disconnect your bell up front. You heard it in your cab. The driver heard nothing.');
  await d.look({ x: 8.6, y: 2.7 }, 0.93, { acting: { salt: 'edge' } });
  await d.say(null, 'The old man turns sideways. For an instant all you see of him is a blue line.');
  await d.say(onTrack(SALT, 'witness'), 'Enoch Salt. First superintendent of this railway. Office copy.');
  await d.say(onTrack(GIRL, 'witness'), 'Somebody printed a whole man for the office?');
  await d.say(onTrack(SALT, 'witness'), 'The original wanted to get home for supper. I was meant to sign the orders that came in after five.');
  const ask = await d.choose(onTrack(SALT, 'witness'), 'One of them was for a school train.', [
    ...only(w.has('paid-omission'), { id: 'receipt', text: 'Show him the receipt from Drawer 148.', why: 'Six silver for leaving out a line' }),
    { id: 'who-signed', text: '“Which of you signed it?”' },
    { id: 'why-cut', text: '“Why hide the rule about changing drivers?”' },
    { id: 'why-track', text: '“What were you doing on the track?”' },
  ]);
  if (ask.id === 'receipt') {
    await d.look({ x: 8.6, y: 2.7 }, 0.93, { acting: { stationPrint: 'fee' } });
    await d.say(SALT, 'I remember the price. I had five in my pocket. I borrowed one from a fellow at the print shop. I still owe him.');
    w.flag('salt-debt');
  } else if (ask.id === 'who-signed') await d.say(onTrack(SALT, 'witness'), 'I did. That’s what I was for.');
  else if (ask.id === 'why-track') await d.say(onTrack(SALT, 'witness'), 'Trying to take back an order I’d signed. Same as now.');
  await d.say(onTrack(SALT, 'witness'), 'Low Fell was going under. We had thirty children on blue paper who could drive a rescue train. They could make the journey in five minutes.');
  await d.say(onTrack(SALT, 'witness'), 'I paid the printer to leave out the line that let them go off duty. I thought we might need them again. I thought they’d wait in a drawer, like me.');
  await d.say(onTrack(MILA, 'witness'), 'We did. What do you think we did in there?');
  await d.crowd([...witnesses, flagman]);
  await d.look({ x: 8.6, y: 2.7 }, 0.93, { acting: { salt: 'lower' } });
  await d.say(null, 'He puts his hand down.');
  await d.say(onTrack(SALT, 'regret'), 'Four minutes. That’s how long I lasted in my drawer before I started shouting. When the clerk let me out, I ran straight here.');
  if (w.along('brannoch')) await d.say(onTrack(as('brannoch'), 'listen'), 'You had a clerk to hear you. Who was listening at their drawer all those years?');
  w.flag('salt-signed');
}

function patrol(): Cast[] {
  return [
    { id: 'ruffian-foe', ...SALT, guest: true, hpByParty: [35, 34, 32, 30], at: { x: 6, y: 7 },
      duty: 'Undoing the order at Mile Zero. Protect him for four rounds or defeat the track clearers.' },
    { id: 'red-kite', at: { x: 12, y: 7 }, easeBy: [1, 1] },
    { id: 'ticket-hound', at: { x: 13, y: 9 } },
    { id: 'red-kite', at: { x: 11, y: 6 }, round: 2 },
    { id: 'ticket-hound', at: { x: 10, y: 9 }, round: 3 },
  ];
}

async function clearers(d: Director, w: World) {
  await d.say(onTrack(SALT, 'regret'), 'I can cancel the order now. You’ve stopped long enough for me to sign the bottom. Hold the paper flat, would you?');
  await d.say(onTrack(MILA, 'regret'), w.has('answered-first')
    ? 'You saw me straight away. Let’s try it the other way round. Put your hand up and I’ll stop every machine on the track for one turn.'
    : 'Wave if you need me. It takes a second to pick you out from Car Thirty. I can slow the machines down.');
  await d.say(null, 'You lead Salt off the main line to the service track. Birdie takes Mila back to the train.');
  await d.crowd([]);
  const cast = patrol();
  await d.meet(cast);
  await d.look({ x: 10.6, y: 7 }, 0.98, { acting: { salt: 'kite' } });
  await d.say(null, 'A strip of red paper lifts off the signal arm. The corners fold into wings. A brass hook drops out of its beak.');
  await d.say(onTrack(SALT, 'hook'), 'The track clearers. They pull people out of the way of trains. They don’t look where they drop you.');
  const response = await d.choose(null, 'The hook swings towards him. Keep Salt safe while he signs.', [
    ...only(w.has('saw-flagman') && w.has('rescued-plates'), { id: 'decoy-plate', text: 'Hold up Linn’s picture of the old man on the track.', why: 'Draw the hook with his other image' }),
    ...only(w.has('flagman-print') && !w.has('rescued-plates'), { id: 'decoy-copy', text: 'Hold up the copy you took with the Box Camera.', why: 'Let the hook take the man in the print' }),
    ...only(w.has('hound-friend'), { id: 'punch-order', text: 'Give a ticket hound the order. Let it punch the holes.', why: w.has('yellow-dot') ? 'Show the yellow dot from the depot' : 'A friend from the depot' }),
    { id: 'trick-hook', text: 'Snag the hook with a loop of signal wire.', check: { skill: 'thievery', dc: 24 }, why: 'Fight on a miss' },
    { id: 'stand-guard', text: 'Get between Salt and the hook.', why: 'Fight · Protect him for four rounds or defeat the clearers' },
  ]);
  if (response.id === 'stand-guard' || response.passed === false) {
    await d.say(SALT, response.passed === false ? 'Look out! That’s your sleeve! Get back from the edge.' : 'Get in close. It can’t reel you in if you’re standing on its toes. Paper burns, too.');
    const fight = await d.fight(cast, { kind: 'hold', rounds: 4, guard: 'foe-0', stopBell: w.has('answered-first') ? 3 : 2 });
    w.afterFight(fight);
    if (fight.signaledMila) w.flag('mila-rang');
    w.flag('held-zero');
  } else {
    if (response.id === 'decoy-plate') {
      await d.look({ x: 6, y: 7 }, 0.98, { acting: { salt: 'decoy' } });
      await d.say(null, 'The hook catches his raised hand and pulls him right out of the picture. Through the clear glass you see the same man, still writing.');
      w.flag('clear-glass');
    } else if (response.id === 'decoy-copy') {
      w.flag('empty-print');
      await d.look({ x: 10.6, y: 7 }, 0.98, { acting: { flagman: 'empty-print' } });
      await d.say(null, 'The hook lifts him clean off the paper. The train in your hand has a clear run. The man at your elbow keeps writing.');
    } else if (response.id === 'punch-order') {
      await d.crowd([here({ name: 'The depot hound', look: MONSTER_LOOKS['punch-dog']! }, 'messenger', 11, 9, 6, 7)]);
      await d.look({ x: 8.3, y: 7.7 }, 0.87);
      await d.walk('extra-messenger', [{ x: 9, y: 9 }, { x: 7, y: 7 }]);
      if (w.has('yellow-dot')) {
        await d.say(null, 'You hold out the little yellow dot. The hound sniffs it, sneezes and punches a hole straight through the word GO.');
        await d.say(SALT, 'Now you’ve got two of them. Put them in separate pockets or you’ll have a litter.');
      } else await d.say(null, 'A steel dog comes skidding round the corner. One neat hole through the little arrow marked GO. The kite settles on its head.');
      w.flag('dog-post');
    } else await d.say(null, 'The wire runs out with a hum. Up and up the kite goes until even the brass on its wings is lost in the dark.');
    await d.meet([]);
  }
  await d.crowd([...witnesses, flagman]);
  await d.look({ x: 9.6, y: 2.4 }, 0.8, { acting: { salt: 'order' } });
  await d.say(null, 'Back by the signal, Salt spreads the order out for the two girls to read.');
  if (w.has('mila-rang')) {
    await d.say(onTrack(SALT, 'order'), 'That was your bell? I felt it in the pen.');
    await d.say(onTrack(MILA, 'order'), 'You ought to. I’ve been pulling that thing for forty years.');
  }
  await d.say(onTrack(SALT, 'order'), 'There. They’ll have to let you take your pupils all the way in now.');
  await d.say(onTrack(MILA, 'order'), 'Give me that. You missed a bit.');
  await d.look({ x: 9.6, y: 2.4 }, 0.8, { acting: 'notify-cars' });
  await d.say(null, 'She guides the pen back to a little square. NOTIFY THE OTHER CARS. Thirty small claps of sound, like books closing.');
  w.flag('order-lifted');
}

export const MILE_ZERO: Chapter = {
  id: 'mile-zero', title: 'One Bell', place: FOURTH_ACT,
  lead: w => w.has('order-lifted') ? 'Wait for Mila to give the all clear.' : w.has('salt-signed') ? 'Keep the track clearers away from Salt.' : 'Answer Car Thirty. Find out why Mila stopped the train.',
  async play(d, w) {
    await d.scene('zero', 'night');
    await d.showObject('zero-clear', true, false);
    await d.crowd([...cab(w), waiting]);
    await brake(d, w);
    await duplicate(d, w);
    await clearers(d, w);
    const decision = await d.choose(onTrack(MILA, 'regret'), 'Do we have to take him with us?', [
      { id: 'salt-class', text: '“Only if you want him to come to class and explain what he did.”', why: 'Hear him at the school' },
      { id: 'salt-cabin', text: '“There’s a lamp room here. He can keep watch for the next train.”', why: 'Leave Salt at Mile Zero' },
    ]);
    w.flag(decision.id);
    await d.say(onTrack(MILA, 'regret'), decision.id === 'salt-class' ? 'He can stand at the front. I’ll sit near the door in case I want to go out.' : 'He can start by putting the bell back. I don’t like the idea of anybody else having to shout.');
    await chorus(d, w, {
      maren: w.has('delivered-maren') ? 'There’s a bell you can ring when you get back. We fixed it.' : 'I’ll wait with you outside if you like.',
      pip: w.has('delivered-pip') ? 'Try the handle I put on. Should open at a touch.' : 'I’m all for sitting near the door.',
      fizzwick: 'Whenever you’re ready. We’ll wait for the second one.',
    }, 1);
    await d.crowd([...cab(w), footboard, ...(decision.id === 'salt-class' ? [] : [here(SALT, 'salt', 18, 2, 9, 1)])]);
    await d.look({ x: 5, y: -3.2 }, 0.72, { acting: { salt: 'salute' } });
    await d.say(null, 'Mila goes back to Car Thirty. From the step she gives you a little salute.');
    await d.look({ x: 10, y: 1.5 }, 0.82);
    await d.cue('all-clear');
    await d.showObject('zero-clear', true);
    await d.say(null, 'Two bells from the same hand. The red arm lifts.');
    w.did('Mila stopped the train for Enoch Salt. He signed away the children’s right to relief and has now cancelled the order.');
    w.flag('mile-clear');
  },
};
