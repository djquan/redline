import { BOONS } from '../rules/boons';
import type { Bystander, Director, Speaker } from './director';
import type { World } from './world';

/** The same child slips through the doors in the rain. */
export const DOT: Required<Speaker> = { name: 'Dot', look: {
  body: 'Rogue', skin: '#ab6a49', hair: '#301f2a', cloth: '#b92038', accent: '#e5b573',
  scale: 0.71, headgear: false, cape: false, features: ['oilskin'],
} };

export const foxDrawer = { id: 'fox-drawer', label: 'Fox drawer', at: { x: 15, y: 0 }, height: 4.6, model: 'fox-drawer' };

export async function oldGlove(d: Director, w: World, clerk: Bystander) {
  const friend = w.tale.letter!.to;
  const crowded = w.has('radio-air');
  await d.look(foxDrawer.at, 0.57, { acting: { palm: friend } });
  await d.say(null, `Under F, a drawing of a hand. A white scar hooks across the palm. On the cuff of a left glove, in red wool, the name ${friend}. A little girl peers round the drawer.`);
  await d.crowd([clerk, { ...DOT, id: 'extra-dot', at: { x: 15, y: 2 }, facing: foxDrawer.at }]);
  const child = { ...DOT, acting: 'fox-glove' as const };
  await d.say(child, crowded
    ? 'You’re the one who put me on the radio! I had a hundred and six people waving at me. I waved back at every single one.'
    : 'I know your voice. You told me where to look. I had to stand on a whole pile of lost hats to see in.',
    'That’s my friend’s hand. I know the little white river. I had a good long look at it when I was getting it out of the door.');
  const signal = await d.choose(child, 'At the crossing, how will my friend know it’s me?', [
    { id: 'fox-knock', text: '“Tap twice on the palm. I’ll show you.”' },
    { id: 'fox-star', text: '“Draw a star on the thumb. Hold it up.”' },
  ]);
  const star = signal.id === 'fox-star';
  w.flag(signal.id);
  await d.look(foxDrawer.at, 0.52, { acting: star ? 'star-reply' : 'tap-reply' });
  await d.say(null, star
    ? 'Dot colours in the last point. On the other glove, a little yellow star comes up through the wool.'
    : 'Dot taps twice. The empty glove lifts a finger and taps her back. Once. Twice.');
  w.flag('fox-drawer');
  w.did(`Dot found the glove ${friend} lost holding the door. You taught her to ${star ? 'raise a yellow star' : 'tap twice on the palm'} at the crossing.`);
  w.find(w.you.id, 'fox-stitch', BOONS['fox-stitch']!.name);
  await d.say({ ...DOT, acting: star ? 'star-reply' : 'tap-reply' }, 'It’s all right now. I can get to school.', 'Hold out your wrist. I’ve got a bit of the red wool left. If you ever fall down, give it a tug.');
  await d.crowd([clerk]);
  await d.showObject('fox-drawer', false);
}

export function handAtDoor(w: World) {
  if (!w.has('fox-drawer')) return 'A little girl with a pocketful of crayons ducks under your arm. Your left glove is caught in the door. She works your hand free, one finger at a time.';
  return (w.has('fox-star') ? 'A yellow star goes up above the crowd, right off the thumb of a glove. Dot ducks under your arm.' : 'Two taps on your palm. It’s Dot, with a pocketful of crayons.') +
    ' Your left glove is caught in the door. She works your hand free, one finger at a time. “I can do this bit,” she says.';
}
