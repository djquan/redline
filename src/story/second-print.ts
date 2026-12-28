import { type Mate, firstName, MATES } from './companions';
import type { Director, Speaker } from './director';
import { DENISE, HESSA, JUNE } from './people';
import { inPhoto, photoBack } from './photograph';
import type { World } from './world';

function answer(name: string, honest: boolean) {
  return honest ? `“I paid the toll with ${name}’s life.”` : `“${name} went on ahead.”`;
}

export const paidFriend = (w: World) => MATES.find(m => w.has('paid-' + m));

export async function atTheBench(d: Director, w: World) {
  const friend = paidFriend(w);
  const june = { ...JUNE, acting: 'on-three' } as const;
  if (!friend) {
    if (!w.has('mall-photo')) return;
    await d.say(june, 'Will you put the names on the back? My gran’s got a whole drawer full of people called “Who’s This?”');
    const spared = w.beside.find(m => w.has('withdrew-' + m) && w.has('photo-' + m));
    if (spared) w.flag('photo-signed-' + spared);
    w.flag('photo-names');
    await d.look({ x: 8, y: 9 }, 0.8, { acting: { photoBack: photoBack(w.tale)! } });
    await d.say(null, spared
      ? `When you get to ${firstName(spared)}, a hand closes over yours. “I’ll write my own.” Under the names, two more words. “Still here.”`
      : 'You borrow a pen from Denise and do both copies. June checks your spelling. She puts her name down too.');
    return;
  }
  const name = firstName(friend), print = w.has('mall-photo') && w.has('photo-' + friend);
  await d.say(DENISE, 'The girl with the camera asked what happened to your friend. I told her they went on ahead.');
  // A saved platform visit from before June was on the Mall has no answer in its journal.
  if (!print && !w.has('june-witness')) {
    await d.say(june, 'I saw the door close. I was on the bench, right there.');
    return;
  }
  const choice = await d.choose(june, print ? `Where’s ${name}? I need help spelling the last name.`
    : `I saw ${name} go through that door. Is that where the train is?`, [
    { id: 'june-truth', text: answer(name, true) },
    { id: 'june-ahead', text: answer(name, false) },
    { id: 'june-quiet', text: '“I can’t talk about it.”' },
  ]);
  w.flag(choice.id);
  if (choice.id === 'june-quiet') {
    await d.say(june, print ? 'Okay. I’ll keep mine. I can put the names on later.' : 'Okay. I’ll be over by the bench.');
    return;
  }
  const honest = choice.id === 'june-truth';
  w.did(honest ? `You told June what you did to ${name}.` : `You let June think ${name} went on ahead.`);
  if (!print) {
    await d.say(june, honest ? 'I thought so. I put my camera down. My dad says there’s times you do that.' : 'There’s another way down here? I’ll watch the other stairs.');
    return;
  }
  w.flag('photo-names');
  await d.say(june, honest
    ? `You picked ${name}? But you were all standing so close. Here. Please give ${name} my copy if you see them.`
    : `Then you’ll get there first. Will you give ${name} mine? I’ve done the names on yours. You can fix the spelling.`);
}

const onSeeingIt: Record<Mate, string> = {
  maren: 'I used to stand at the edge of every picture. In case I had to go. Look at me there. I’d put my sword down.',
  brannoch: 'Hess! Come and see. That’s the sun on my face. She got the very last bit of it.',
  grukka: 'I can smell the water. How does she get the smell of the water onto a piece of paper?',
  pip: 'Look at that. For the record, and I want you to write this down, somebody gave me something.',
  fizzwick: 'I was taking a breath. Look, right there. That’s the bit before the song. Nobody’s ever asked me to play that bit.',
  ilyrene: 'I was working out how they got the stone up there. I was going to go back in the morning and ask.',
};

const onHearingIt: Record<Mate, string> = {
  maren: 'Is that how you write the letters home? I did that once. His mother made me read it back to her.',
  brannoch: 'You could have told her I was going to see my wife. That much was true.',
  grukka: 'When I go ahead I leave a trail. I always leave you a trail.',
  pip: 'I know that one. My dad went on ahead. I was twenty before I worked it out.',
  fizzwick: 'Went on ahead. Even she knows what rhymes with that.',
  ilyrene: 'Two errors in four words. Lend me a pencil.',
};

export async function deliverPrint(d: Director, w: World, m: Mate, spirit: Required<Speaker>) {
  const name = firstName(m), ahead = w.has('june-ahead');
  await d.look({ x: 15, y: 5 }, 0.64, { photograph: inPhoto(w.tale).map(b => b.look) });
  await d.say(null, `You hand ${name} the other print. You repeat exactly what you told June. ` +
    answer(name, !ahead));
  await d.say({ ...spirit, acting: { secondPrint: m } }, (ahead ? onHearingIt : onSeeingIt)[m]);
  if (m === 'brannoch') await d.say({ ...HESSA, to: spirit, acting: 'there-you-are' }, ahead
    ? 'I did want him back. I’d like you to know I didn’t ask for this.'
    : 'You know, all this time, I’ve been trying to remember which side you part your beard on. Come closer.');
  w.flag('photo-delivered');
  w.did(`You gave June’s copy to ${name}. You kept the one with the writing on it.`);
  const back = photoBack(w.tale)!;
  await d.look({ x: 15, y: 5 }, 0.64, { acting: { photoBack: back } });
  await d.say(null, `${name} keeps June’s copy. On the back of yours, in pencil, “${back.ink!.message}”`);
}
