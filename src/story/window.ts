import { foxDrawer, oldGlove } from './dot';
import { crosswordWaiting, gloveWaiting } from './pack';
import { crossword, oneDown } from './watchlight';
import { dialZero } from './lost-call';
import { BOONS } from '../rules/boons';
import type { Cast } from '../rules/monster';
import type { Chapter, Director } from './director';
import { CAROL, HOB, as, battle, chorus, only } from './people';
import { knowsOrchard, orchard, seam } from './orchard';
import type { World } from './world';

export const ARTHUR = { name: 'Arthur Whitlock', look: { ...HOB.look, features: ['beard' as const], hair: '#c6c2b8', cloth: '#306045', accent: '#d39c54' } };
const clerk = { at: { x: 9, y: 4 }, ...ARTHUR, id: 'extra-arthur', facing: { x: 9, y: 6 } };
const CLERK = { ...ARTHUR, addressParty: true };
const CLERKS: Cast[] = [
  { id: 'skeletal-champion', name: 'The Night Auditor', easeBy: [1, 0] },
  { id: 'skeleton-guard', name: 'Original' }, { id: 'skeleton-guard', name: 'Duplicate' },
  { id: 'skeleton-guard', name: 'Triplicate', round: 2 },
];
const COUNTER = { x: 9, y: 5 }, PHONE = { x: 14, y: 8 };
const customers = [{ x: 9, y: 6 }, { x: 10, y: 7 }, { x: 8, y: 7 }, { x: 9, y: 8 }];
const evidence = [
  { id: 'tin', label: 'Red lunch tin', model: 'lunch-tin', height: 2.3, at: { x: 5, y: 6 },
    line: 'A dented red tin. Under the lid, in green ink, “A. Whitlock. Night shift. Two rings when you get in, please. I don’t care how late. C.”' },
  { id: 'phone', label: 'Blue telephone', model: 'payphone', height: 4.6, at: PHONE,
    line: 'LOCAL CALLS. 10¢. LOST PROPERTY. DIAL 0. Scratched into the paint, “They can’t charge you if nobody picks up.”' },
  { id: 'file', label: 'Drawer W', model: 'drawer-w', height: 5.1, at: { x: 10, y: 0 },
    line: 'WHITLOCK, Carol. M Street. Under DESCRIPTION she’s put, “One minute. He said he’d be one minute.” Under VALUE she’s worn through the paper.' },
] as const;

async function office(d: Director, w: World) {
  const seen = new Set<string>();
  const glove = gloveWaiting(w.tale);
  if (glove) await d.showObject('fox-drawer', true);
  const pane = crosswordWaiting(w.tale);
  if (pane) await d.showObject('watch-pane', true);
  const missing = w.has('riders-saved') && !w.has('boarding-call');
  if (missing) await d.showObject('unclaimed-sneaker', true);
  const map = w.has('teach-maps') || w.has('returned-exits') || w.tale.pack?.some(f => f.id === 'exits');
  for (;;) {
    const found = !knowsOrchard(w) && (map || evidence.every(clue => seen.has(clue.id)));
    if (found) await d.showObject('orchard-seam', true);
    const id = await d.roam([
      ...(glove && !seen.has(foxDrawer.id) ? [foxDrawer] : []),
      ...(pane && !seen.has(oneDown.id) ? [oneDown] : []),
      ...(found ? [seam] : []),
      ...(missing && !seen.has('sneaker') ? [{ id: 'sneaker', label: 'Red sneaker', model: 'unclaimed-sneaker', at: { x: 9, y: 11 }, height: 2.6 }] : []),
      ...evidence.filter(s => !seen.has(s.id)),
      ...(seen.has('phone') && w.has('phone') && !w.has('called-marcus')
        ? [{ ...evidence[1], id: 'call-back', label: 'Dial zero' }] : []),
      ...(seen.has('tin') && w.has('claim-matched') && !seen.has('tray') ? [{ ...evidence[0], id: 'tray', label: 'Lift the tray' }] : []),
      { id: 'bell', label: 'Ring for service', model: 'service-bell', purpose: 'lead', height: 6.8, at: COUNTER, gatherAt: customers },
    ]);
    if (id === foxDrawer.id) {
      seen.add(id);
      await oldGlove(d, w, clerk);
      await d.look(COUNTER);
      continue;
    }
    if (id === oneDown.id) {
      seen.add(id);
      await crossword(d, w, clerk);
      await d.look(COUNTER);
      continue;
    }
    if (id === 'call-back') {
      await dialZero(d, w, CLERK);
      await d.look(PHONE);
      continue;
    }
    if (id === 'orchard') {
      await orchard(d, w);
      await d.look(COUNTER);
      continue;
    }
    if (id === 'tray') {
      seen.add(id);
      w.flag('dance-card');
      w.did('You found a ticket for two to the Yellow Room. Look for Carol Whitlock on M Street.');
      await d.look(evidence[0].at, 0.55, { acting: 'dance-card' });
      await d.say(null, 'The sandwich tray sticks. Under it, a ticket to the Tuesday dance at the Yellow Room. ADMIT TWO. Someone’s drawn a pair of shoes and written “Carol leads.”');
      continue;
    }
    if (id === 'sneaker') {
      seen.add(id);
      w.flag('red-sneaker');
      w.did('You picked up a red sneaker at Lost Property. Look for the woman in green at Farragut North.');
      await d.look({ x: 8.95, y: 11.21 }, 0.21);
      await d.say(null, 'One left shoe. The tag says FOUND, LAST CAR. You remember the woman in the green coat hopping over the yellow line at Farragut North. There’s a piece of the line on the sole.');
      await d.showObject('unclaimed-sneaker', false);
      await d.look(COUNTER);
      continue;
    }
    const clue = evidence.find(s => s.id === id);
    if (!clue) break;
    seen.add(id);
    const match = id === 'file' && w.has('claim-slip');
    const acting = match ? 'matched-claim' : id === 'file' ? 'claim-form' : id === 'phone' ? 'phone-plate' : 'lunch-note';
    await d.look({ x: clue.at.x + (id === 'file' ? 1.5 : 0.5), y: clue.at.y + 0.5 }, 0.55, { acting });
    if (match) {
      w.flag('claim-matched');
      w.did('The pink slip fits Carol Whitlock’s claim. Across the tear, in green ink, “LIFT THE TRAY.”');
    }
    await d.say(null, match ? 'The torn edge fits Carol Whitlock’s claim. Under DESCRIPTION, “One minute. He said he’d be one minute.” Across the tear, in green ink, “LIFT THE TRAY.”' : clue.line);
    if (id === 'phone' && w.along('pip')) await d.say(as('pip'), 'I like this country.');
    await d.look(clue.at);
  }
  if (glove && !seen.has(foxDrawer.id)) {
    await d.showObject('fox-drawer', false);
    w.flag('fox-passed');
  }
  if (pane && !seen.has(oneDown.id)) {
    await d.showObject('watch-pane', false);
    w.flag('pane-passed');
  }
  await d.look(COUNTER, 0.68);
  await d.cue('service');
  const owner = seen.has('file') ? 'That’s my wife’s claim.' : 'That minute belongs to my wife. Carol Whitlock, M Street.';
  await d.say(CLERK, owner + ' I told her I’d call back in a minute. Had to go see about a fellow on the tracks.', 'Well. I did see about him. He’s all right.');
  await d.say(null, 'He taps the watch beside the bell. Its second hand goes round once, backwards. He turns the pink slip over and offers you a pen.');
  await d.say(CLERK, 'I can put her through for that long. Trouble is, I work here. I can’t sign for it myself. It needs somebody who knows us both. Or after thirty days anybody can take it.', 'It’s been eleven years. I put it out in the morning and buy it back at closing.');
  await chorus(d, w, {
    grukka: 'Eleven years. How much are they paying you?',
    brannoch: 'My wife used to bang on the pipe when I was down the mine. You could hear her through a mile of rock.',
    ilyrene: 'Eleven years is quite a long time to be nearly ready.',
  }, 1);
  const c = await d.choose(CLERK, 'Would you like to have a go?', [
    { id: 'return', text: 'Sign for Carol. Try to prove you know the Whitlocks.', why: seen.has('tin') ? 'The note in the lunch tin' : 'No roll' },
    { id: 'jimmy', text: 'Free the line with a bent paper clip.', check: { skill: 'thievery', dc: 18 } },
    { id: 'break', text: 'Break the lock. Hold off the night shift while he calls.', why: 'Survive three rounds' },
    { id: 'pocket', text: 'Claim the watch for yourself. Arthur won’t get his call.', why: BOONS.minute!.text },
    { id: 'leave', text: 'Leave the watch on the counter.' },
  ]);
  if (c.id === 'leave') return;
  if (c.id === 'pocket') {
    await d.showObject('unclaimed-minute', false);
    w.find(w.you.id, 'minute', BOONS.minute!.name);
    w.flag('minute-kept'); w.did('You kept the minute Arthur owed his wife.');
    w.judged({ pip: -1, brannoch: -1, ilyrene: -1 });
    await d.say(CLERK, 'Right. It gains a bit. There’s a little screw on the back.');
    await d.say(null, 'He takes the money out of his top pocket and counts it again. He puts it in his other pocket.');
    return;
  }
  let connected = c.passed;
  if (c.id === 'return') {
    const proof = await d.choose(CLERK, 'How did I call her for free?', [
      ...only(seen.has('file'), { id: 'receipt', text: 'Here’s her signature. And yours.', why: 'Drawer W' }),
      { id: 'two-rings', text: 'Let it ring twice and hang up.' },
      { id: 'coin', text: 'Call her collect.' },
      { id: 'neighbor', text: 'Borrow the station master’s phone.' },
    ]);
    connected = proof.id === 'two-rings' || proof.id === 'receipt';
    if (proof.id === 'receipt') await d.say(CLERK, 'Well, I’ll be. Would you be interested in some part-time work?');
  }
  if (!connected && c.id !== 'break') {
    const next = await d.choose(CLERK, c.id === 'return' ? 'No. Two rings. Never cost us a dime.' : 'I’m afraid you’ve made that a very expensive paper clip.', [
      { id: 'break', text: 'Break the lock. Buy Arthur three rounds to make his call.' },
      { id: 'leave', text: 'Leave it for somebody else.' },
    ]);
    if (next.id === 'leave') return;
  }
  if (!connected) {
    await d.meet(CLERKS);
    await d.say(null, 'The lock gives. A drawer slides open. The first thing out of it is a little green eyeshade.');
    await d.say(CLERK, 'You’ve got to keep them busy for three rounds. I’ll do the rest.');
    await battle(d, w, CLERKS, { kind: 'hold', rounds: 3 });
  }
  await d.showObject('unclaimed-minute', false);
  await d.crowd([{ ...ARTHUR, id: 'extra-arthur', at: { x: 13, y: 8 }, facing: PHONE }]);
  const atPhone = { x: PHONE.x + 0.5, y: PHONE.y + 0.5 };
  await d.look(atPhone, 0.65, { acting: 'dial-home' });
  await d.cue('two-rings');
  await d.say(null, 'Arthur hangs the watch on a little hook by the phone. He dials and lets it ring twice.', 'He hangs up. For a second he looks frightened.');
  const voice = { ...CAROL, name: 'Carol Whitlock · on the phone' };
  await d.cue('ringback');
  await d.say({ ...voice, acting: 'pick-up' }, 'You absolute son of a bitch. Are you in safe?');
  await d.say({ ...ARTHUR, acting: 'yes-love' }, 'Yes, love.');
  await d.say({ ...voice, acting: 'the-kitchen' }, 'Good. Now listen. I’ve had the kitchen done.');
  await d.look(atPhone, 0.65, { acting: 'nine-seconds' });
  await d.say(null, 'She gets all the way round the kitchen, including what they did about that awful corner by the stove. He asks about the price. She lies. He knows.', 'There are nine seconds left. They spend them laughing.');
  w.flag('minute-returned'); w.did('You put Arthur Whitlock through to Carol on M Street.');
  w.judged({ pip: 1, brannoch: 1, ilyrene: 1 });
  await d.say({ ...ARTHUR, acting: 'hang-up' }, 'I did that kitchen.');
}

export const WINDOW: Chapter = {
  id: 'window', title: 'The Night Window', place: 'Lost property, under M Street',
  lead: (w, _, exploring) => w.has('minute-returned') || w.has('minute-kept') ? 'The claim is settled.'
    : !exploring ? 'Find out who lost the minute on the counter.'
    : w.has('claim-slip') && !w.has('claim-matched') ? 'Check the torn slip from the crypt against Drawer W.'
    : 'Look for the owner of a missing minute. Ring the brass bell when you’re ready.',
  async play(d, w) {
    await d.scene('window', 'night');
    await d.crowd([clerk]);
    await d.look({ x: 9.8, y: 5.5 }, 0.8);
    await d.say(null, 'LOST PROPERTY. The clock above the counter says 8:46. Beside the bell is a watch on a string, with a little card that says ONE MINUTE, UNCLAIMED.');
    const c = await d.choose(null, 'Your train’s still here. A man in a green waistcoat is trying to wind the watch with a pair of pliers.', [
      { id: 'investigate', text: 'Look around. Find out who lost a minute.', why: gloveWaiting(w.tale) ? 'Look for Dot’s glove in the Fox drawer' : crosswordWaiting(w.tale) ? 'Vic left you a crossword on a fogged window' : 'Optional stop' },
      { id: 'pass-window', text: 'Get back on the train.' },
    ]);
    if (c.id === 'investigate') await office(d, w);
    else if (gloveWaiting(w.tale)) w.flag('fox-passed');
    else if (crosswordWaiting(w.tale)) w.flag('pane-passed');
  },
};
