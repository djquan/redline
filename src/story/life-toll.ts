import type { Director, KnotsShot } from './director';
import { DENISE, KEEPER, as, chorus } from './people';
import { lastChance } from './toll';
import { type Mate, type World, buildOf, firstName } from './world';

const hold = (friend: Mate, named: Mate): KnotsShot => ({ knots: [friend, named], moment: 'hold' });

const protest: Record<Mate, (name: string) => string> = {
  maren: name => `You can give that order to somebody else. I’ve got ${name} by the wrist and I’m holding on.`,
  brannoch: name => `No. Come here, ${name}. Let the man with the book tell us how he means to get past me.`,
  pip: name => `I’ve got hold of ${name}. If you want me to let go you’re going to have to ask me. Out loud.`,
  grukka: name => `I tied this so I’d know where ${name} was. I know where the danger is now, too.`,
  fizzwick: name => `You’ve got the wrong ending. Look at me, ${name}. We’re doing that bit again.`,
  ilyrene: name => `You left something out of your calculation. I’m holding on to ${name}.`,
};

const emptyHand: Record<Mate, string> = {
  maren: 'I had hold of that wrist. The door shut and I had hold of my own.',
  brannoch: 'I’ve still got my hand shut. I’m afraid to see what’s in it.',
  pip: 'There’s a trick where you slip a knot without anybody seeing. I hate that I know how it’s done.',
  grukka: 'I can still feel a pulse through the thread. It’s mine. I know it’s mine.',
  fizzwick: 'That’s where the other voice comes in.',
  ilyrene: 'I looked down for less than a second. How do you lose a whole person in less than a second?',
};

export async function nameFare(d: Director, w: World): Promise<Mate | 'fight' | 'pay' | 'ferry'> {
  const answer = await d.choose(KEEPER, 'One life for the others. Whose name goes in the book?', [
    ...w.beside.map(m => {
      const friend = w.knotPartner(m, 'along');
      return { id: m, text: buildOf(m).name, ...(!friend && { tone: 'blood' as const }),
        why: friend ? `${firstName(friend)} will object · Your companions lose trust` : `${firstName(m)} dies · The rest cross free` };
    }),
    { id: 'none', text: 'No. Forget I said it.', why: 'Fight the Tollkeeper · Your companions lose trust' },
  ]);
  const named = w.beside.find(m => m === answer.id);
  if (!named) {
    for (const m of w.beside) w.regard(m, -2);
    await d.say(null, 'Nobody says anything. You find yourself standing a little apart from the others.');
    return 'fight';
  }
  const friend = w.knotPartner(named, 'along');
  if (!friend) return named;
  const name = firstName(named);
  const choice = await d.choose({ ...as(friend), acting: hold(friend, named) },
    protest[friend](name), lastChance(w, named));
  if (choice.id === 'give') return named;

  for (const m of w.beside) w.regard(m, -2);
  w.flag('withdrew-' + named);
  w.did(`${firstName(friend)} stood up for ${name} at the pool. You took back the order.`);
  await d.say({ ...as(named), to: as(friend), acting: hold(friend, named) },
    'Don’t let go yet.');
  return choice.id === 'cross' ? 'ferry' : choice.id === 'spend' ? 'pay' : 'fight';
}

export async function handOver(d: Director, w: World, m: Mate) {
  const friend = w.knotPartner(m, 'along');
  const love = w.bond(m).heart === 'together';
  const speaker = friend && !love ? { ...as(m), to: as(friend), acting: hold(friend, m) } : as(m);
  await d.say(speaker, love ? 'Oh. It’s me. Look at me while you do it, then. You owe me that.' : { maren: 'I see. Somebody has to be on the wrong side of the gate. I do see.', brannoch: 'If it gets me to her, I’ll not even argue. But you didn’t ask me that, did you. You just pointed.', grukka: 'You’d better hope it takes.', pip: 'That’s a joke. It’s a joke, isn’t it? Tell him it’s a joke.', fizzwick: 'Who’s going to do the last verse?', ilyrene: 'I’d like it noted that I’d have found another way.' }[m]);
  await d.look({ x: 10.1, y: 7.65 }, 0.62);
  await d.say(null, `The Tollkeeper offers ${firstName(m)} his arm, quite courteously. The door at the water’s edge closes behind the two of them. For a moment you can still hear the keys.`);
  w.flag('june-witness');
  w.bury(m); w.part(m, 'dead'); w.flag(`paid-${m}`); w.board(1); w.did(`You paid the toll with ${firstName(m)}.`);
  for (const x of w.mates) w.regard(x, w.along(x) ? -4 : -3);
  await d.meet([]);
  await d.showObject('toll-door', false);
  await d.gather();
  if (friend) await d.say(as(friend), emptyHand[friend]);
  else await chorus(d, w, { maren: 'I’ve given that order. I never pointed.', pip: 'Which of us were you going to say second?', brannoch: 'You’ll tell me why. Not now. I’d not hear it.', ilyrene: 'One seat. I notice that I’ve already subtracted it.', fizzwick: 'I had a rhyme for that name. I’ve got it right here. What do I do with it?', grukka: 'You don’t feed the pack to the river. You turn round.' });
  await d.say(DENISE, 'That was your friend. That was your friend, and you did it like exact change.');
}
