import type { Director } from './director';
import type { Tale, World } from './world';

export function paySlipWaiting(tale: Tale) {
  return tale.letter?.id === 'forward' && !tale.ending && !tale.slain.includes('vane') &&
    tale.flags.some(f => f === 'radio-line' || f === 'radio-air') &&
    !tale.flags.some(f => ['pay-slip-closed', 'street-peace', 'street-blood', 'night-mail'].includes(f));
}

export const PAY_SLIP_CLUE = 'At Eckington Yard, try Nell’s pencil trick on the night shift’s pay slip.';

export async function signOutShift(d: Director, w: World) {
  const to = w.tale.letter!.to;
  const cart = { x: 7.67, y: 2.68 };
  await d.look(cart, 0.27);
  await d.say(null, 'Three signatures. Where the fourth ought to be, a groove so deep you could stand a pin in it.');
  await d.look(cart, 0.27, { acting: { paySlip: to, copy: 'pencil' } });
  await d.say(null, `Paper over the slip. A few strokes bring up Isaac Green. Signed out by ${to}.`);
  await d.look(cart, 0.27);
  const choice = await d.choose(null, 'A gust off the train takes the top off the G. Where can you put both names for safekeeping?', [
    { id: 'name-door', text: 'Punch them into the brass plate on the coach door.', why: 'The night shift will remember' },
    { id: 'name-book', text: 'Send a copy to Nell for the school register.', why: 'Room 7 will remember' },
  ]);
  w.flag(choice.id);
}

export async function secondDay(d: Director, w: World) {
  const book = w.has('name-book');
  if (!w.tale.letter || (!book && !w.has('name-door'))) return;
  const to = w.tale.letter.to;
  await d.look({ x: 7, y: 6 }, 0.6, { acting: { paySlip: to, copy: book ? 'book' : 'door' } });
  await d.say({ name: 'Nell · Room 7' }, book
    ? `We all say “Here” for Isaac Green. Yesterday when Miss called ${to}, somebody in the corridor said it.`
    : `Daddy touches the name for luck. I asked him which one. He said he has two hands.`);
  await d.look({ x: 7, y: 6 }, 0.6);
}
