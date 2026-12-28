import { firstName, type Mate } from './companions';
import type { Director } from './director';
import { as } from './people';
import type { Tale, World } from './world';

export function pigeonWaiting(tale: Tale) {
  const has = (flag: string) => tale.flags.includes(flag);
  return tale.letter?.id === 'exchange' && (has('radio-air') || has('radio-line')) && !tale.ending && !tale.slain.includes('vane') &&
    !['next-line', 'blank-page', 'bird-passed', 'street-peace', 'street-blood', 'night-mail'].some(has);
}

export const PIGEON_CLUE = 'Sixpence is waiting at Eckington Yard. Ask her to carry the all-clear.';

// It is possible to meet the writer again in a different life.
const RECOGNIZE: Record<Mate, string> = {
  maren: 'That’s how I sign a field order. But I’ve never put a kiss on one.',
  brannoch: 'I always get a bit of coffee on the paper. Right there, where I rest my hand.',
  grukka: 'See the little trail under my name? It’s a map. It goes all the way home.',
  pip: 'That’s my writing. I mean, I could’ve forged it. I’d have done a better job.',
  fizzwick: 'I leave a space in case I think of a better word. Then I write the same one in smaller.',
  ilyrene: 'That’s my one. Most people put a little foot on it. I never do.',
};

const ANSWER: Record<Mate, string> = {
  maren: 'Every morning I leave the fourth buckle undone. It gets me another minute in bed.',
  brannoch: 'I asked the man about the coffee. He said it was tea.',
  grukka: 'A little pair of tracks turned up beside mine today. I slowed down.',
  pip: 'Look in the other pocket.',
  fizzwick: 'I found a rhyme for train. It’s “again.” I know. It’s been a long day.',
  ilyrene: 'Someone put another one beside mine this morning.',
};

export async function dispatchSlip(d: Director, w: World) {
  const letter = w.tale.letter!, note = letter.farewell;
  const to = note?.to ?? letter.to, cart = { x: 7.67, y: 2.68 };
  await d.look(cart, 0.27);
  await d.say(null, 'Sixpence bobs her head. Rita ties two orders to her silver band. ALL CLEAR. One for each lamp.');
  await d.look(cart, 0.27, { acting: { airMail: to, from: note?.from } });
  await d.say(null, `Under the band is a tiny return envelope for ${to}. ${note ? 'Signed ' + firstName(note.from) + ', in the same hand as the note under the seat.' : 'No signature.'} “Tell me one small thing that happened after I left.”`);
  if (note && w.along(note.from)) await d.say(as(note.from), RECOGNIZE[note.from]);
  await d.look(cart, 0.27);
  const reply = await d.choose(null, 'There’s room for one more slip on her leg.', [
    { id: 'next-line', text: 'Write about this morning. Sign your own name.' },
    { id: 'blank-page', text: `Send ${to} a blank sheet. It’s their letter to write.` },
  ]);
  w.flag(reply.id);
  const written = reply.id === 'next-line';
  w.did(`You sent ${written ? 'a line about breakfast' : 'a blank page for ' + to} by pigeon post. Sixpence carried the all-clear.`);
  await d.say(null, written
    ? `“This morning the butter was so cold the knife stood up in it. Yours, ${w.you.name}.” Sixpence reads over your thumb.`
    : 'Rita folds the page down to the size of a pea. Sixpence takes a very professional interest in it.');
}

export async function pigeonReply(d: Director, w: World) {
  const letter = w.tale.letter;
  if (letter?.id !== 'exchange') return;
  const to = letter.farewell?.to ?? letter.to;
  if (w.has('blank-page')) {
    await d.say(null, `The blank sheet you sent to ${to} is covered on both sides now. Sixpence waits while you fold it back up, unread. She has one more stop.`);
  } else if (w.has('next-line')) {
    const from = letter.farewell?.from;
    await d.say(null, `On the back, in a different hand, “Dear ${w.you.name}, I read the bit about the butter out loud. Everyone wanted to know what we’d had for breakfast. P.S. ${from ? ANSWER[from] : 'We had toast.'}”`);
  }
}
