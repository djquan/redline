import type { Director, Speaker } from './director';
import type { Tale, World } from './world';

interface Job {
  a: string;
  b: string;
  replyA: string;
  replyB: string;
}

const jobs: Record<string, Job> = {
  fighter: {
    a: 'I guarded a windowsill full of pies. The dog knew when my shift ended.',
    b: 'I taught a washerwoman to box. By Tuesday I was paying her.',
    replyA: 'Our dog could tell time too. Only the half hours, mind.',
    replyB: 'Oh, the shoulders on those women. All that wringing out.',
  },
  rogue: {
    a: 'I got a locksmith back into his shop. He paid me extra to go round the back.',
    b: 'I caught a cheat at cards. He kept a little mirror in his soup.',
    replyA: 'And here you’ve gone and told me. I hope you left out the name of the town.',
    replyB: 'That’s a man who’ll go hungry on stew day.',
  },
  cleric: {
    a: 'I blessed a fishing boat. Had to go out in it to prove I meant it.',
    b: 'I sat up with a dying man. He lasted another winter. We got good at cards.',
    replyA: 'Fair enough. I always ride the first load up myself.',
    replyB: 'That’s how my mother taught me. She could shuffle one-handed right up to the end.',
  },
  wizard: {
    a: 'I lit the lamps in the square from my bedroom. Took me a week to put them out.',
    b: 'I taught a kettle to whistle for a deaf man. A little red bird comes out of the spout.',
    replyA: 'I bet the night watch slept well.',
    replyB: 'Oh, I’d like that one. The steam gets so thick down there I lose the whole stove.',
  },
  ranger: {
    a: 'I tracked a missing boot. There were six more in the fox’s den.',
    b: 'I walked a new road in the snow so the children would have tracks to follow.',
    replyA: 'Seven boots. I wonder who was still holding out.',
    replyB: 'I used to do that for my little brother. I’d have to take such tiny steps.',
  },
  bard: {
    a: 'I played a wedding on a borrowed fiddle. The bride asked for it back halfway through.',
    b: 'I sang a baby to sleep. Her father fell asleep too. I had to go back the next day for my pay.',
    replyA: 'Did she tuck it under her chin with the veil on? I’d have liked to see that.',
    replyB: 'Speak to me before you leave. There’s a whole night shift down here could use that song.',
  },
  courier: {
    a: 'I carried a love letter across a room. Took me three trips to get the spelling right.',
    b: 'I delivered a parcel of bees. Walked the whole way humming to them.',
    replyA: 'I hope the answer was short.',
    replyB: 'My uncle kept bees. He’d tell them every bit of news before he told his wife.',
  },
};

export function wageSlip(t: Tale) {
  const job = jobs[t.you.cls];
  const sent = t.flags.includes('penny-sent');
  if (!job || !(sent || t.flags.includes('penny-kept'))) return;
  const memory = t.flags.includes('job-a') ? job.a : job.b;
  const where = t.flags.includes('penny-found')
    ? sent ? 'Em bought tea and hot chocolate with a single copper.' : 'A copper button on your coat and a matching buttonhole in Em’s scarf.'
    : sent ? 'You let the hand under the glass take the copper. Your end of the thread is still warm.' : 'Tied to your coat for luck. Every so often you feel a little tug.';
  return { name: 'First wages', text: '“' + memory + '” ' + where };
}

export async function firstPenny(d: Director, w: World, porter: Speaker) {
  const job = jobs[w.you.cls];
  if (!job) return;
  const hands = { x: 9, y: 6.5 };
  await d.look(hands, 0.51);
  await d.say(null, 'There’s that squeak again, up here this time. The porter holds out a copper penny on a red thread. The other end goes straight through the glass.');
  await d.say(porter, 'Found this in the bottom of my cart. First wages. The name’s rubbed off, but it’s pulling hard in your direction.');
  const memory = await d.choose(porter, 'Tell me what you did to earn it.', [
    { id: 'job-a', text: '“' + job.a + '”' }, { id: 'job-b', text: '“' + job.b + '”' },
  ]);
  w.flag(memory.id);
  await d.say(porter, memory.id === 'job-a' ? job.replyA : job.replyB);
  await d.look(hands, 0.51, { acting: { penny: 'offer' } });
  await d.say(null, 'The penny lies flat in your palm. Under the glass another hand cups the thread. Same little scar. Same thumb.');
  const choice = await d.choose({ ...porter, acting: { penny: 'choose' } }, 'Oh dear. Which of you am I paying?', [
    { id: 'penny-kept', text: 'Tie the penny to your coat for luck.' },
    { id: 'penny-sent', text: 'Slide it down the thread to the other hand.' },
  ]);
  w.flag(choice.id);
  w.tell('First wages · Pack → Story');
  await d.look(hands, 0.51, { acting: { penny: choice.id === 'penny-sent' ? 'sent' : 'kept' } });
  await d.say(null, choice.id === 'penny-sent'
    ? 'A splash of copper light below your feet. The hand gives you a little wave, the penny still in its palm.'
    : 'You knot the thread twice. The hand tries the knot with a gentle tug.');
  await d.look({ x: 7.5, y: 5.7 }, 0.67);
}

export async function otherHand(d: Director, w: World, em: Speaker) {
  if (w.has('penny-sent')) {
    await d.say(em, 'That penny you sent me. I spent it. There’s a machine back here with two buttons. Tea and hot chocolate.');
    await d.say(em, 'I stood there for almost an hour. I’d seen you choose things before. I wanted to see how I did it.');
    await d.showObject('distance-cups', true, false);
    await d.say(null, 'Two cups appear on the counter. Em nudges the chocolate toward you.');
    await d.say(em, 'I pressed both.');
  } else if (w.has('penny-kept')) {
    await d.say(null, 'Em feeds the end of the scarf through the hatch. A red thread runs from a little buttonhole to the penny on your coat.');
    await d.say(em, 'Could you do me up? Just for a minute.');
    await d.say(null, 'You slip the penny through. For a minute the two of you stand there buttoned together. Then Em undoes it, very carefully.');
  } else return;
  w.flag('penny-found');
}
