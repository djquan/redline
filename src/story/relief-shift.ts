import { SHIFT_CREW } from '../rules/time-cards';
import type { Bystander, Director, Speaker } from './director';
import { WORKER } from './people';
import type { World } from './world';

const rosa: Required<Speaker> = {
  name: 'Rosa', look: { ...WORKER, cloth: '#14625f', skin: '#8f4c36', hair: '#29171a', accent: '#ffe2a3', features: ['braids', 'glasses', 'red-scarf'] },
};
const coats = ['#74404b', '#535471', '#196056', '#875426', '#2d4478', '#662c2c'];
const skin = ['#864531', '#dc9067', '#693427', '#f5c589', '#ce8758'];
const hair = ['#90715b', '#433227', '#342427', '#ece2ce'];
// Leave the middle aisle clear for the stove and its yard dogs.
const floor = [
  [10, 6], [11, 7], [10, 5], [11, 6], [13, 5], [14, 4],
  [10, 4], [12, 5], [13, 4], [15, 4], [16, 4], [15, 5],
  [11, 5], [13, 6], [15, 6], [16, 6], [10, 7], [13, 7],
  [14, 7], [16, 7], [12, 8], [14, 8], [15, 8],
] as const;

const rostrum = { x: 13, y: 9 };

export function workers(call: 'on-duty' | 'hands' | 'relief' | 'break'): Bystander[] {
  return SHIFT_CREW.slice(0, call === 'on-duty' || call === 'break' ? 5 : undefined).map((name, i) => {
    const [x, y] = floor[i]!;
    return {
      id: 'extra-shift-' + name.toLowerCase(), name, at: { x, y },
      facing: call === 'on-duty' ? { x, y: 1 } : call === 'relief' ? { x: 12, y: 6 } : call === 'hands' ? rostrum : { x: 9, y: 8 },
      ...(call === 'hands' && { gesture: 'vote' as const, holding: { main: 'shift-card' } }),
      look: i === 0 ? rosa.look : {
        ...WORKER, cloth: coats[i % coats.length]!, skin: skin[i % skin.length]!, hair: hair[i % hair.length]!,
        features: i % 4 === 0 ? ['hard-hat', 'beard'] : i % 4 === 1 ? ['cap', 'glasses'] : i % 4 === 2 ? ['hard-hat', 'harness'] : ['braids', 'harness'],
      },
    };
  });
}

const byTheBelt = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 8, y: 8 }, { x: 7, y: 8 }];
const middle = { x: 12, y: 5.6 };
const near = { x: 10, y: 6 };

async function maps(d: Director, w: World) {
  if (!w.once('rosa-map')) return;
  await d.say({ ...rosa, acting: 'rosas-maps' }, 'Left boot gets me down to the coal. The right boot gets me home. You can have my old pair.');
  await d.look(near, 0.65, { acting: 'shift-insoles' });
  await d.say(null, 'Two pieces of card cut to the shape of her feet. On the right heel, a drawing of the steam lift. A red arrow points to a pedal set into the floor.');
  w.did('Rosa gave you the maps she wears inside her boots.');
}

export async function handsUp(d: Director, w: World, vera: Bystander) {
  await d.regroup(byTheBelt);
  await d.walk('extra-vera', [rostrum]);
  await d.crowd([{ ...vera, at: rostrum, facing: near }, ...workers('hands')]);
  await d.look(middle, 1.24);
  await d.say(null, 'Twenty-three hands go up, each with a time card. A woman in a red scarf slips off her boot and pulls out a map.');
  await d.crowd([{ ...vera, at: rostrum, facing: near }, ...workers('break')]);
  await d.look(near, 0.72);
  await d.say({ ...rosa, acting: 'rosas-maps' }, 'I used to write the way down on my hand. First time I washed up I had to wait for somebody to come and get me.');
  await maps(d, w);
  await d.walk('extra-vera', [vera.at]);
  await d.look(vera.at, 0.78);
}

export async function relief(d: Director, w: World, vera: Bystander) {
  await d.regroup(byTheBelt);
  await d.crowd([vera, ...workers('relief')]);
  await d.look(middle, 1.24);
  await d.say(null, 'At the sound of boots on the stairs the hands set their shovels down and brush one another off.');
  await d.meet([]);
  await d.look(near, 0.79);
  await d.say(rosa, w.has('rosa-map') ? 'Still got your way home? Good. I’m here for the other half of my shift.'
    : 'Name’s Rosa. If you see two hands with a wedding ring on the wrong finger, send them this way.');
  await d.say(null, 'She takes a little pair of hands in her own. One by one the workers do the same. Twenty-three people, each holding hands with the hours they lost.');
  await d.say(rosa, 'Go on, then. Clock us out. Both of us.');
  await d.look(middle, 1.24);
  await d.cue('bell');
  await d.say(null, 'The clock strikes six. A row of shadows falls in behind the workers. Rosa wiggles her fingers. Her shadow does it back.');
  w.flag('shift-change');
  w.did('The crew at the Works took their missing hours home.');
  await maps(d, w);
}
