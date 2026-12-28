import { paySlipWaiting, signOutShift } from './room-seven';
import { MAIL_SIGNALS as sites } from '../world/yard';
import { dispatchSlip, pigeonWaiting } from './pigeon';
import type { Look } from '../rules/look';
import type { Cast } from '../rules/monster';
import type { Director } from './director';
import { TRAVELLER, WORKER, chorus, only } from './people';
import { knowsOrchard } from './orchard';
import { ARTHUR } from './window';
import type { World } from './world';

export const RITA = { name: 'Rita Bell', look: { ...TRAVELLER, cloth: '#156053', hair: '#c2b5aa', accent: '#ca8a36', features: ['post-coat', 'mail-cap'] } satisfies Look };
// Give every sorter a name so the fight record can tell us whether the whole shift got back.
const SORTERS = [
  { id: 'ruffian-foe', name: 'Mr. Louis', hp: 16, look: { ...WORKER, features: ['mail-cap'], cloth: '#204148' } },
  { id: 'archer-sentry', name: 'Miss Tilly', hp: 13, look: { ...TRAVELLER, features: ['mail-cap', 'satchel'], cloth: '#204148' } },
  { id: 'cultist', name: 'Eddie from Parcel Post', hp: 8, round: 2, look: { ...WORKER, features: ['mail-cap'], cloth: '#263c47', hair: '#805535' } },
  { id: 'cultist', name: 'The new man', hp: 8, round: 2, look: { ...WORKER, features: ['mail-cap'], cloth: '#36554b', hair: '#151917' } },
] satisfies Cast[];
const rita = { ...RITA, at: { x: 9, y: 4 }, facing: { x: 8, y: 6 } };
const atSlot = { ...RITA, at: { x: 9, y: 2 }, offset: { x: 0.56, y: 0.32 }, facing: { x: 9, y: 1 } };
const signalView = { line: 1, at: { x: 10.5, y: 6.67 }, wide: 1.19 };
const shift = SORTERS.map(({ name, look }, i) => ({
  name, look, at: { x: 12 + i, y: i % 2 ? 5 : 4 }, facing: rita.at,
}));

export async function nightMail(d: Director, w: World) {
  await d.scene('yard', 'night');
  await d.crowd([atSlot, ...shift]);
  await d.signals(sites.map(at => ({ at, lit: false })));
  await d.showObject('return-letter', true);
  await d.look({ x: 9.65, y: 2.04 }, 0.57);
  await d.say(null, 'NIGHT MAIL. A red coach, very fine and very old, steaming at the joints. A woman in a green coat is trying to get a letter into the slot in its side. It keeps spitting it back.');
  await d.showObject('return-letter', false);
  await d.say(RITA, `Are you ${w.you.name}? Oh, good. Would you mind sitting down? It’s addressed to the occupant of your seat.`);
  const hen = pigeonWaiting(w.tale);
  if (hen) await d.showObject('bird-cart', true);
  await d.showObject('cart-seat', true);
  await d.look({ x: 8.21, y: 3.29 }, 0.48);
  await d.say(null, 'You sit on the edge of a cart. The envelope goes quite still.');
  await d.look(signalView.at, signalView.wide, signalView);
  await d.say(RITA, 'Now I can take it off the car. I need two green lamps for that. Our boys see anybody cross the line before the green and they do their level best to kill them.', 'They’ve been sorting mail since 1912. They’re very good at the first part of an instruction.');
  const c = await d.choose(RITA, 'I’d take it kindly if you could get all four back to me. I’m short as it is.', [
    ...only(paySlipWaiting(w.tale), { id: 'rub-list', text: '“Have you got a pay slip? Nell showed me a trick with a pencil.”', why: 'Room 7 · No fight' }),
    ...only(hen, { id: 'bird-post', text: '“Could Sixpence take the all-clear over their heads?”', why: 'Kit’s pigeon · No fight' }),
    ...only(knowsOrchard(w), { id: 'orchard-order', text: '“I’ve got an address for you. Fourteen Orchard Place.”', why: 'Kit’s envelope · No fight' }),
    ...only(w.is('courier'), { id: 'countersign', text: '“Write out the order to stand down. Send it registered.”', why: 'Courier · No fight' }),
    ...only(w.has('minute-returned'), { id: 'show-receipt', text: 'Call Arthur. Two rings on the yard phone mean all clear.', why: 'The Night Window · No fight' }),
    { id: 'flags', text: 'Cross the tracks. Light both signals.', why: 'Fight · Spare all four to earn Rita’s help' },
    { id: 'whistle', text: 'Whistle the all-clear. If they don’t buy it, run for the signals.', check: { skill: 'performance', dc: 19 } },
    { id: 'walk-away', text: 'Let the mail go by.' },
  ]);
  await d.showObject('cart-seat', false);
  if (paySlipWaiting(w.tale)) w.flag('pay-slip-closed');
  if (hen && c.id !== 'bird-post') {
    w.flag('bird-passed');
    await d.showObject('bird-cart', false);
  }
  if (c.id === 'walk-away') {
    await d.showObject('tap-letter', true);
    await d.look({ x: 8.24, y: 2.91 }, 0.36);
    await d.say(null, 'As soon as you stand up, the corner of the envelope starts tapping on the cart.');
    return;
  }
  let all = true;
  const clear = async () => {
    await d.look({ x: 11, y: 6 }, 1.35);
    await d.signals(sites.map(at => ({ at, lit: true })));
  };
  if (c.id === 'countersign' || c.passed) await clear();
  if (c.id === 'rub-list') {
    await d.say(RITA, 'I can turn both lamps green once the whole shift’s signed out. See that last line? I’ve had my pen on it since nineteen twelve.');
    await signOutShift(d, w);
    const isaac = { ...shift[3]!, name: 'Isaac Green', at: { x: 10, y: 3 }, gesture: 'cap-off' as const };
    const pair = { line: 1, at: { x: 9.5, y: 3.51 }, wide: 0.39 };
    await d.crowd([{ ...rita, facing: isaac.at }, ...shift.slice(0, 3), isaac]);
    await d.look(pair.at, pair.wide, pair);
    await d.say({ ...RITA, to: isaac }, 'Isaac Green! Time to knock off. Take the others with you.');
    await d.look(pair.at, pair.wide, pair);
    await d.say({ ...isaac, to: RITA }, 'Am I coming back tomorrow, Mrs. Bell?');
    await clear();
    await d.look(signalView.at, signalView.wide, signalView);
    w.did(`Isaac Green went off duty at last. ${w.tale.letter!.to} signed him out.`);
    await d.say({ ...RITA, to: isaac }, 'Of course you are. Bring a sandwich. Second day you only get half an hour.');
  } else if (c.id === 'bird-post') {
    await dispatchSlip(d, w);
    const positions = [{ x: 7, y: 5 }, { x: 11, y: 9 }, { x: 12, y: 8 }, { x: 13, y: 8 }];
    const onDuty = shift.map((person, i) => ({ ...person, at: positions[i]!, facing: sites[i ? 1 : 0] }));
    await d.crowd([rita, { ...onDuty[0]!, gesture: 'salute' }, ...onDuty.slice(1)]);
    await d.look({ x: 7.56, y: 4.64 }, 0.39);
    await d.showObject('bird-near', true);
    await d.signals(sites.map((at, i) => ({ at, lit: i === 0 })));
    await d.say(null, 'The first lamp goes green. Mr. Louis salutes the pigeon.');
    await d.crowd([rita, ...onDuty.map(person => ({ ...person, gesture: 'cap-off' as const }))]);
    await d.look({ x: 10.64, y: 7.12 }, 0.84);
    await d.showObject('bird-far', true);
    await d.signals(sites.map(at => ({ at, lit: true })));
    await d.say(null, 'A beat of wings. The second lamp goes green. All four sorters take their caps off.');
    await d.showObject('bird-far', false);
    await d.look({ x: 9.7, y: 4.3 }, 0.61);
  } else if (c.id === 'orchard-order') {
    await d.say(RITA, 'Oh, bless you. We’ve got four sacks for that street. One each. What are you waiting for, boys?');
    await clear();
    await d.say(null, 'The lamps go green. Four people who’ve been waiting a hundred years for a forwarding address get to work.');
    await d.say(RITA, w.has('orchard-post-key') ? 'I gave Gran the key myself. She had to give the dog a biscuit before he’d let her open the door.'
      : 'I followed that green thread all the way to Gran’s kitchen. She’s knitting the loose end into a jumper.');
    w.flag('orchard-order');
    w.did('You put Orchard Place back on the mail route. Gran made it home.');
  } else if (c.id === 'countersign') {
    await d.say(null, 'You fold the order in four, show them the red edge of your bag and wait. A very young man comes across the line to sign for it.', 'He reads it, goes back, gets the others. Four signatures, two green lamps. The young man comes back for a receipt for the receipt.');
    await d.say(RITA, 'First day. Every day since he started.');
    w.did('You signed for the night shift.');
  } else if (c.id === 'show-receipt') {
    await d.say({ ...ARTHUR, name: 'Arthur Whitlock · on the phone', acting: 'yard-line' }, 'Eckington? Hang up. I’ll ring you back. Don’t let anybody pick up, mind.');
    await d.look({ x: 4, y: 2 }, 0.235);
    await d.showObject('yard-call', true);
    await d.cue('two-rings');
    await d.say(null, 'Two rings. The little hammer between the bells comes to rest.');
    await d.showObject('yard-call', false);
    await clear();
    await d.say(null, 'Both lamps go green. All down the track men take out their watches and give them a shake.');
  } else if (c.passed) await d.say(RITA, 'Lord, you sound just like the old Baltimore train. Even got the little wheeze at the end.');
  else {
    if (c.id === 'whistle') await d.say(RITA, 'That’s “livestock loose upon the line.” They’ll be out with the ropes. Run!');
    await d.look({ x: 10, y: 5 }, 1.35);
    await d.crowd([rita]);
    await d.meet(SORTERS);
    await d.look(signalView.at, signalView.wide, signalView);
    await d.say(RITA, 'Find the two gold lamps. Get up close and use the switch in your gear. Two greens and everybody goes home.');
    const r = await d.fight(SORTERS, { kind: 'signal', sites });
    w.afterFight(r);
    await d.crowd([rita, ...shift.filter(worker => !r.fallen.includes(worker.name))]);
    await clear();
    all = r.fallen.length === 0;
  }
  if (all) {
    w.flag('night-mail'); w.did('Rita Bell owes you a hand at the doors.');
    await d.say(RITA, 'That’s the lot. If you ever need a hand with a heavy door, you come and get me. I used to do pianos.');
  } else {
    w.did('The night mail got through short-handed.');
    await d.say(RITA, 'I’ll have to go with the car. I can still do the route myself if I don’t take my lunch.');
  }
  await d.showObject('chess-letter', true);
  await d.look({ x: 7.66, y: 3.01 }, 0.34, { acting: 'nell-envelope' });
  await d.say(null, 'The stamp’s upside down. There’s a very good drawing of a horse on the back. Inside, in pencil, with room for a reply at the bottom.',
    '“Dear Person Sitting Next to My Dad,\nWould you ask him what I do about the horse? I know where it goes but I lost it. We only have one set. He has the white ones with him.\nYours truly,\nNell, Room 7.”');
  await d.look({ x: 9, y: 3 }, 0.63);
  await d.say(RITA, 'Enclosed, one chessboard. Folded. Good lord, look at the creases on that.');
  await d.look({ x: 8, y: 5 }, 1);
  await chorus(d, w, {
    pip: 'A button. I played for a year with a button. It was a bishop, though.',
    maren: 'Mine used to let me win. Then one day he asked if I’d let him. Best day of my life.',
    grukka: 'I know this game. You’re allowed to go over the top of people if you’ve got a horse.',
    ilyrene: 'She’s got him in three. I hope he knows.',
  }, 1);
  await d.look({ x: 7.86, y: 3.06 }, 0.33);
  const replies = [
    { id: 'send-on', text: 'Forward it to the next seat. Give her father his move.' },
    { id: 'send-knight', text: 'Send Nell the little brass horse off the mail cart.', why: 'Rita offers you a screwdriver' },
    { id: 'send-button', text: 'Sew a button to the paper. “A horse is whatever you say it is.”' },
  ];
  let reply = await d.choose(null, 'There’s purple ink on the white squares. Under your thumb, the dents of a second drawing.', [
    { id: 'pencil-rubbing', text: 'Lay paper over the board. Rub it with the side of the pencil.', why: 'Look closer before you reply' },
    ...replies,
  ]);
  if (reply.id === 'pencil-rubbing') {
    w.flag('brass-catch');
    w.did('You took a rubbing of the catch on Nell’s chessboard.');
    await d.look({ x: 7.86, y: 3.06 }, 0.33, { acting: 'pencil-rubbing' });
    await d.say(null, 'First the outline of a door. A little catch with a tongue of brass. Two arrows pointing in from opposite sides.', 'On the inside, in a grown man’s hand, “ME.” On the platform side, in Nell’s best printing, “ME TOO.”');
    await d.look({ x: 9, y: 3 }, 0.63);
    await d.say(RITA, all ? 'Last car. That’s where her dad is. Keep that. If we get the doors open, show me again.'
      : 'Last car. He’s been trying to get that catch open for years. I’d go round and help, but I can’t leave the shift short.');
    await d.look({ x: 7.86, y: 3.06 }, 0.33);
    reply = await d.choose(null, 'You fold the rubbing into your pocket. Nell’s still a horse short.', replies);
  }
  if (reply.id === 'send-on') {
    await d.showObject('five-legs', true);
    w.flag('sent-on'); w.did('You left Nell’s father to make his own move.');
    await d.say(null, 'You write NEXT SEAT in the space for the address. On the paper, in purple ink, a very bad drawing of a horse takes shape. It’s got five legs.');
  } else if (reply.id === 'send-knight') {
    await d.showObject('brass-knight', true);
    w.flag('sent-knight'); w.did('You sent Nell a brass knight.');
    await d.say(null, 'Rita makes you buy a stamp for the extra weight. She takes a button.');
  } else {
    await d.showObject('four-hole-button', true);
    w.flag('sent-button'); w.did('You gave Nell a horse with four holes in it.');
    await d.look({ x: 8.81, y: 3.34 }, 0.51, { line: 1, at: { x: 8.81, y: 3.34 }, wide: 0.51 });
    await d.say(RITA, 'You know, I wish somebody’d told me that when I was seven.');
  }
  await d.look({ x: 9.58, y: 1.95 }, 0.54);
  await d.showObject('posted-letter', true);
  await d.say(null, 'Rita puts it in the slot. For a moment you hear the sound of a whole room of children moving their chairs.');
}
