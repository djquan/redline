import type { Director, Speaker } from './director';
import type { Tale, World } from './world';

const menu = [
  {
    id: 'counter-soup', price: 36, text: 'Put 24 hot suppers on my bill.',
    laid: 'You carry a stack of red bowls over to the stall. Joe lifts the lid. Chicken soup with the little stars in it.',
    note: 'You paid 36 silver for 24 hot suppers at Union Market.',
    first: 'The man tries a spoonful. He goes very still. Then he reaches across you for the pepper.',
    answer: 'Do you know how long I’ve been trying to remember what a sneeze feels like?',
    after: 'The first customer went through half a pot of pepper. He sneezed eleven times.',
  },
  {
    id: 'counter-road', price: 90, text: 'Buy 60 breakfasts to take on the train.',
    laid: 'An egg roll, an apple and a twist of salt in each paper bag. Mr. Brown brings another box of apples. The top layer is all pairs.',
    note: 'You paid 90 silver for 60 breakfasts to go at Union Market.',
    first: 'The man opens a paper bag. Then he takes a second bag and holds it up to the glass.',
    answer: 'See that little boy in the window? He’s been waiting for me to get across before he tries. He says he’ll come if he can have the green apple.',
    after: 'The first customer took a second bag. A little boy came through the glass for the green apple.',
  },
  {
    id: 'counter-tea', price: 0, text: 'Give me a towel. I’ll wash up for tea.',
    laid: 'You dry the last mug on your sleeve. There’s a little sailboat on it. You put it out in front.',
    note: 'You washed every mug Joe owned for the tea stall at Union Market.',
    first: 'The man with the suitcase picks out the blue cup. He turns it round till the little boat is sailing towards him.',
    answer: 'Oh, I had one like this. You get right down to the bottom and there’s a fish.',
    after: 'The man with the suitcase knew what was at the bottom of the blue cup. A little silver fish.',
  },
] as const;

export type Counter = typeof menu[number]['id'];
export function nightCounter(t: Tale) {
  return menu.find(item => t.flags.includes(item.id));
}

export async function setCounter(d: Director, w: World, joe: Speaker) {
  const choices = menu.filter(item => item.price <= w.tale.silver);
  const pick = await d.choose(joe, 'I’ll ask Em. You know what we could use? Something for people who get here after the kitchen shuts.', [
    ...choices.map(({ id, text, price }) => ({ id, text, why: price ? price + ' silver' : 'Lend a hand' })),
    { id: 'counter-pass', text: '“I’ll leave you to it, Joe.”' },
  ]);
  const item = choices.find(option => option.id === pick.id);
  if (!item) return;
  if (item.price) w.earn(-item.price);
  w.flag(item.id);
  w.did(item.note);
  await d.showObject(item.id, true);
  await d.look({ x: 10.52, y: 1.92 }, 0.34);
  await d.say(null, item.laid);
  await d.say(joe, 'I’ll take the first night. I used to get off work at half past two. All I ever saw of a café was the chairs upside down on the tables.');
}

export async function firstCustomer(d: Director, w: World, guest: Speaker) {
  const item = nightCounter(w.tale);
  if (!item) return;
  await d.look({ x: 10.52, y: 1.92 }, 0.34);
  await d.walk('extra-traveller', [{ x: 10, y: 3 }, { x: 10, y: 2 }]);
  w.flag('counter-open');
  await d.say(null, item.first);
  await d.say(guest, item.answer);
  await d.say(null, item.id === 'counter-tea' ? 'You both look. There’s a fish.' : item.id === 'counter-soup'
    ? 'Eleven sneezes. By the sixth he’s laughing too hard to get his handkerchief out.' : 'A small hand comes through the glass. The apple goes into it. Then the rest of the boy steps through.');
}
