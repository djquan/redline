import type { Bystander, Director } from './director';
import { ALDIS, GIRL, MOTHER } from './people';
import type { World } from './world';

const ruth = { ...GIRL, name: 'Ruth' };
const miriam = { ...MOTHER, name: 'Miriam' };
const bed = { x: 4, y: 9 };
export const lodgers: Bystander[] = [
  { ...ALDIS, id: 'extra-aldis', at: bed, facing: { x: 4, y: 12 }, seated: 'timetable', lift: 0.15, offset: { x: 0.02, y: -0.13 } },
  { ...ruth, id: 'extra-rake', at: { x: 4, y: 10 }, facing: { x: 6, y: 9 }, offset: { x: -0.18, y: -0.2 } },
  { ...miriam, id: 'extra-miriam', at: { x: 5, y: 9 }, facing: { x: 4, y: 10 }, offset: { x: 0.31, y: -0.41 } },
];
export const firstBed = { id: 'first-bed', label: 'First bed', actor: 'extra-aldis', at: bed, footprint: lodgers.map(p => p.at), height: 2.8 };

export async function bedtime(d: Director, w: World) {
  const acting = 'first-bed';
  const at = { x: 4.56, y: 8.91 };
  await d.look(at, 0.29, { acting });
  const who = w.has('aldis') ? 'Aldis, the boy you pushed under the gate' : 'Aldis Marsh, the young archer from M Street';
  await d.say(null, `Miriam kept her word. ${who}, has the first bed. Her daughter Ruth wants a story. All he’s got is a timetable.`);
  await d.say({ ...ALDIS, acting, to: ruth }, 'And at eleven minutes past six they came to the kingdom of Silver Spring.');
  await d.say({ ...ruth, acting, to: miriam }, 'Does anybody live there?');
  await d.say({ ...miriam, acting, to: ruth }, 'Your aunt. She’s still got my pie dish.');
  const c = await d.choose({ ...ALDIS, acting }, 'Help me out. Where shall we go?', [
    { id: 'bed-wolf', text: 'Forest Glen. There’s a wolf on the platform.' },
    { id: 'bed-trees', text: 'Shady Grove. All the trees get on.' },
  ]);
  const wolf = c.id === 'bed-wolf';
  await d.say({ ...ALDIS, acting, to: ruth }, wolf
    ? 'At Forest Glen a wolf missed the last train. He tipped back his head and… I can’t do this bit. People are trying to sleep.'
    : 'At Shady Grove the trees got on, two by two. By the time the last little oak had found a seat, it was autumn.');
  await d.say({ ...ruth, acting, to: ALDIS }, wolf
    ? 'You can do a little one. Like this. Awooo.'
    : 'Oh, all those leaves. Here, I’ll go with them. I’ve got my rake.');
  w.flag(c.id);
  w.did(`You and Aldis made up a bedtime story about ${wolf ? 'the wolf at Forest Glen' : 'the trees at Shady Grove'}.`);
  await d.look(at, 0.29, { acting: 'bed-asleep' });
  await d.say(null, 'Aldis’s chin sinks to his chest. “See, Mum?” she whispers. “I told you I could get him to sleep.”');
  await d.showObject('sleeping-archer', true);
  await d.showObject(wolf ? 'bed-wolf' : 'bed-trees', true);
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
}
