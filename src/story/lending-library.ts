import type { Choice, Director, Speaker } from './director';
import { here } from './number-six';
import { TRAVELLER } from './people';
import { MISS_KEENE } from './school';
import type { World } from './world';

export const WINNIE: Required<Speaker> = {
  name: 'Winnie Lau', look: { ...TRAVELLER, hair: '#301d28', cloth: '#e45436', accent: '#ffcc66', scale: 0.73, features: ['braids', 'glasses'] },
};
export const readers = [
  { ...here(WINNIE, 'reader-winnie', 7, 4, 7, 6), seated: 'reading-cushion' as const },
  ...([
    [6, 4, '#4b68cd', '#a4603e', '#231820'], [8, 4, '#00866c', '#f8b484', '#9f3c2d'],
    [5, 5, '#9f3d81', '#6d3527', '#231313'], [9, 5, '#edad31', '#ffca9d', '#cf773e'],
    [8, 5, '#396da8', '#d58962', '#412220'],
  ] as const).map(([x, y, cloth, skin, hair], i) => ({
    id: 'extra-reader-' + i, seated: 'cushion' as const, at: { x, y }, facing: { x: 7, y: 6 },
    look: { ...TRAVELLER, cloth, skin, hair, scale: 0.69 + 0.02 * i, features: i === 0 ? ['pockets' as const] : [] },
  })),
];
const desk = { x: 7.1, y: 4.8 };

const pages = {
  song: {
    text: 'Sing the letter into the water pipes.', talent: 'all-aboard', name: 'All Aboard',
    story: 'You take the low notes. Six small voices come in on “Dear”. Out in the Atlantic, Pearl hears her name sung in seven parts.',
    answer: 'I sang back. Sorry about the bathroom window.',
  },
  tram: {
    text: 'Run the book cart all the way out to sea.', talent: 'through-service', name: 'Through Service',
    story: 'The wheels rattle over the pier and keep going. Winnie leans out over the waves. “Last stop before Portugal. Any whales for the library?”',
    answer: 'I have my fare in exact change. It is mostly clams.',
  },
  sub: {
    text: 'Build a submarine out of six bedsteads.', talent: 'iron-rail', name: 'Iron Rail',
    story: 'You screw the beds together under a quilt. Down you go. Six noses press up against a porthole. A great round eye blinks back.',
    answer: 'I liked your submarine. Do your mothers know where you are?',
  },
  boat: {
    text: 'Fold the letter into a little boat.',
    story: 'The wind gets into the folds. The little boat comes in to land on the broad black beach of Pearl’s back.',
    answer: 'Your letter tickled. Please send another.',
  },
  gull: {
    text: 'Pay a seagull three chips to take it.',
    story: 'The gull eats two chips on the way and keeps one for Pearl. When she opens her mouth he wishes he’d brought the whole bag.',
    answer: 'The chip was lovely. Next time please send a potato.',
  },
};
export type Delivery = keyof typeof pages;
export type WhalePage = 'post' | Delivery | `reply-${Delivery}`;
const routes = Object.keys(pages) as Delivery[];
export const letter = (w: World) => routes.find(r => w.has('whale-' + r));

export function deliveries(w: World): Choice[] {
  const party = w.party();
  return routes.flatMap(r => {
    const page = pages[r], choice = { id: 'whale-' + r, text: page.text };
    if (!('talent' in page)) return [choice];
    const reader = party.find(b => b.learned?.includes(page.talent));
    return reader ? [{ ...choice, why: reader.name + ' · ' + page.name }] : [];
  });
}

export async function library(d: Director, w: World) {
  await d.scene('library', 'night', { marks: [{ x: 7, y: 6 }, { x: 6, y: 6 }, { x: 8, y: 7 }, { x: 5, y: 6 }] });
  await d.crowd([here(MISS_KEENE, 'keene', 5, 3, 7, 5), ...readers]);
  await d.look({ x: 7.6, y: 5.2 }, 1.46);
  await d.say(MISS_KEENE, 'It’s hours till bedtime. They want a practice run.');
  await d.look(desk, 0.65);
  await d.say(null, 'Six children sit on cushions round the rug. One has a book open on her knees. A little groove runs down the edge of the page where her thumb fits.');
  await d.say(WINNIE, 'Chapter One. Pearl lives in the sea. She’s written to everybody on land and nobody’s written back.');
  await d.look(desk, 0.66, { acting: { whale: 'post' } });
  await d.say(WINNIE, 'Miss always says we’ll do the next chapter tomorrow. Then it’s Thursday again. I think we ought to write to her ourselves.');
  const choice = await d.choose(null, 'Winnie writes a letter in the margin. How will you get it to Pearl?', deliveries(w));
  const route = routes.find(r => choice.id === 'whale-' + r)!;
  w.flag(choice.id);
  await d.look(desk, 0.66, { acting: { whale: route } });
  await d.say(null, pages[route].story);
  await d.look(desk, 0.54);
  await d.say(WINNIE, 'I’m going to put my bus ticket in here. So we’ll know where to start.');
  await d.say(null, 'Miss Keene takes the card out of the back. For the first time in forty years she has to turn the little wheel on the date stamp.');
  await d.say(MISS_KEENE, 'Due back Friday. You can renew it if you like.');
  w.flag('whale-read');
  w.did('You read with the six children in the library. Winnie took a book out overnight.');
}

export async function reply(d: Director, w: World) {
  const route = letter(w)!;
  const bench = { x: 8, y: 10 };
  await d.look(bench, 0.57);
  await d.say(WINNIE, 'Friday came. I got to turn the page. Look what was on the back.');
  await d.look(bench, 0.6, { acting: { whale: `reply-${route}` } });
  await d.say(null, 'Under Winnie’s “Dear Pearl”, in much larger writing, “Dear Winnie. ' + pages[route].answer + ' Love, Pearl.”');
  await d.look(bench, 0.57);
  w.flag('whale-reply');
  w.did('Winnie wrote back in her other hand. She let you keep the old library card.');
  await d.say(WINNIE, 'I did her writing with my other hand. Here, you can have the old card. Miss let me keep the book till Monday.');
  if (w.has('class-sunday')) {
    await d.look(bench, 0.57, { acting: { earlySunday: 'saturday' } });
    await d.say(null, 'Winnie takes a milk carton out of her lunch bag. Early Sunday has five leaves. You count again. There were four.');
    await d.say(WINNIE, route === 'gull' ? 'I’ve promised Pearl the first potato. I’m going to have to get a much bigger bird.'
      : 'It came out last night. I stayed up till six watching and then I went to the bathroom and I missed it.');
  }
}
