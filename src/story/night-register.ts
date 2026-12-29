import type { Director, Speaker } from './director';
import { here } from './number-six';
import { as, TRAVELLER } from './people';
import type { World } from './world';

const linnet: Required<Speaker> = {
  name: 'Linnet', look: { ...TRAVELLER, skin: '#f6c9a4', hair: '#c98a3e', cloth: '#35568a', features: ['braids', 'glasses'] },
};
export const registrar = { ...here(linnet, 'linnet', 15, 9, 15, 10), holding: { main: 'chalk', off: 'toll-book' } };

export async function nightRegister(d: Director, w: World) {
  await d.look(registrar.at, 0.56);
  await d.say(null, 'Linnet, night clerk. The badge is chalked on the front of her coat. On the back, upside down, it says Professor.');
  if (w.has('alighted')) {
    await d.say(linnet, 'I know you. You held the blackboard open for the man in the wet hat.');
    await d.say(linnet, 'He got a job at the academy. Took the register at every lecture for eleven years. Always put himself down first.');
  } else if (w.has('linnet')) {
    await d.say(linnet, 'I was nineteen when you came to my lecture hall. I was under the impression that if I took good enough notes, people would believe me.');
    if (w.along('ilyrene')) await d.say(as('ilyrene'), 'I believe you. And I came to ask if I could borrow your notes.');
    await d.say(linnet, w.along('ilyrene') ? 'You can have the carbons. I teach my students to keep the originals.' : 'I’ve got a class of my own now. First thing I teach them is to keep a copy.');
  } else if (w.bond('ilyrene').standing === 'dead') {
    await d.say(linnet, 'I collected Professor Vash’s degree for her. For the first time in my life I got to stand where she stood. You can see every last thing people do under those desks.');
  } else if (w.along('ilyrene')) {
    await d.say(as('ilyrene'), 'Linnet used to be my student. We’ve been corresponding.');
    await d.say(linnet, 'She’s very good about writing back. Particularly if you number the questions.');
  } else await d.say(linnet, 'I teach at the academy. Over here the hours are better and nobody’s burnt any of my work.');
  await d.say(linnet, 'I’ve got three beds left for four people. They’ve agreed to take turns. The laundry needs an hour between sleepers, even with both irons going.');
  const hours = [
    { id: 'bed-dot', text: 'Dot sleeps from 6 am to 2 pm.' },
    { id: 'bed-kit', text: 'Kit sleeps from 9 am to 5 pm.' },
    { id: 'bed-jan', text: 'Jan sleeps from 4 pm to midnight.' },
  ];
  for (;;) {
    const answer = await d.choose(linnet, 'The baker sleeps from 10 pm to 6 am. Who can use his bed and leave an hour each way for laundry?', hours);
    if (answer.id === 'bed-kit') break;
    await d.say(linnet, answer.id === 'bed-dot' ? 'Dot would have to climb in as he climbed out. How would we change the sheets?'
      : 'Jan’s still in it until midnight. The baker would have to spend two hours on the floor.');
    hours.splice(hours.findIndex(h => h.id === answer.id), 1);
  }
  if (hours.length === 3) {
    w.flag('first-rota');
    w.earn(4);
    await d.say(linnet, 'First go. I owe you four silver. I had a bet with the laundry.');
  }
  await d.look(registrar.at, 0.56, { acting: { nightRegister: 'beds', borrowed: w.has('linnet') } });
  await d.say(null, w.has('linnet')
    ? 'Linnet writes two names on the first bed. On the ruler, in a very small hand, the initials I.V.'
    : 'Linnet writes two names on the first bed. She puts a short wooden ruler in your hand.');
  if (w.has('linnet')) {
    await d.say(linnet, 'The professor lent me this for a minute. I was halfway down the stairs before I remembered. By then you’d gone.');
    if (w.along('ilyrene')) await d.say(as('ilyrene'), 'I used to lose a dozen a term. This is the first one I’ve ever had back.');
    else await d.say(null, 'She turns it over. On the back, a pencil line the exact width of the gap in the blackboard. She closes your hand over it.');
  }
  await d.say(linnet, 'Mark the gaps. Everybody counts the people. Hardly anybody counts the spaces in between.');
  await d.say(null, 'At the linen counter she asks for three sheets. She catches herself. Four sheets, she says. And four pillowcases.');
  w.flag('bunks-ready');
  w.did('Linnet found room for four sleepers in three beds. She taught you to measure the gaps.');
}
