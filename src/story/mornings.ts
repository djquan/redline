import type { Sleeve } from '../rules/memory-belt';
import type { Director, Speaker } from './director';
import type { Tale, World } from './world';

const mornings = [
  {
    id: 'morning-cup', picture: 'cup',
    text: 'The woman at the coffee cart. She drew my face on my cup so I’d know which one was mine.',
    echo: 'A dozen cups of lemonade on the end of the table. Em sets one down to wave at somebody and loses it. You borrow a pencil and draw a face on the next one.',
    answer: 'That’s your face. Oh, wait. It’s mine. Do the scarf.',
    note: 'A paper cup with Em’s face on it. Two little pencil strokes for the ends of the scarf.',
  },
  {
    id: 'morning-map', picture: 'map',
    text: 'The man who folded my street map till it only showed the three blocks I had to walk.',
    echo: 'Em has a map of the whole city out on the grass. You fold it once, twice, three times. Now there’s just the ball field and the short walk home.',
    answer: 'Oh, I could do that. I thought I had to know all the streets first.',
    note: 'The smallest map in the city. Em can fit the whole walk home in one pocket.',
  },
  {
    id: 'morning-seat', picture: 'seat',
    text: 'The boy with the newspaper. He gave me the sports page to sit on. All the benches were wet.',
    echo: 'The paint on the new bench comes off on your hand. You take the sports page out of somebody’s paper and spread it for Em.',
    answer: 'Is it all right if I turn it over? I haven’t seen who won yet.',
    note: 'A bench in the sun and a perfect backwards box score in the green paint.',
  },
] as const;

export type SleeveArt = Sleeve | 'breakfast' | 'spent' | typeof mornings[number]['picture'];
export function lostMorning(t: Tale) {
  return mornings.find(m => t.flags.includes(m.id));
}

export async function giveMorning(d: Director, w: World, vera: Required<Speaker>) {
  const choice = await d.choose(vera, 'The whole morning goes in. Even the little things. What’s the first thing that comes to mind?', [
    ...mornings.map(({ id, text }) => ({ id, text, why: 'Lose this morning for good' })),
    { id: 'keep-morning', text: '“Wait. I want to keep that.”', why: 'Find another way to heat the ward' },
  ]);
  if (choice.id === 'keep-morning') return false;
  w.flag(choice.id);
  w.flag('orange-forgot');
  await d.look({ x: 9, y: 6 }, 0.64, { acting: { sleeve: 'spent' } });
  await d.say(null, 'You smell coffee. Cold metal. A train braking.',
    'Vera hands you an empty sleeve. You know the date. You have no idea what you were about to tell her.');
  return true;
}

export async function otherSide(d: Director, w: World, em: Required<Speaker>) {
  const lost = lostMorning(w.tale);
  if (!lost) return;
  const at = { x: 9, y: 6 };
  await d.look(at, 0.62);
  await d.say(null, lost.echo);
  await d.say(em, lost.answer);
  await d.say(null, 'The empty sleeve from Furnace No. 3 slips out of your pocket. Em smooths it flat on one knee.');
  await d.say(em, 'You’ve got a whole other side here. Have you got a pencil?');
  w.flag('side-b');
  await d.look(at, 0.62, { acting: { sleeve: lost.picture } });
  await d.say(null, lost.note + ' You don’t get your first morning back. You get a picture of this one.');
  w.did('Em drew on the back of your empty record sleeve.');
}
