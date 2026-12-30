import type { Director, Speaker } from './director';
import type { Tale, World } from './world';

const letters = {
  washer: {
    text: 'The one about the dripping tap.',
    father: 'She’ll need a wrench. I left mine in the cupboard with the good towels.',
    reply: 'A tiny drawing of a new washer. Under it, in two hands, “Put the plug in FIRST.”',
  },
  riddle: {
    text: 'Give her the awful joke.',
    father: 'She used to howl at that one. She was about three, mind.',
    reply: 'What has four wings and goes under a door? Two of these.',
  },
  blank: {
    text: 'Leave room for her to write something.',
    father: 'I could give her my pen. It’s a good pen.',
    reply: 'Tuesdays, six o’clock. Bring something for the grill. Rain or shine.',
  },
};
export type Letter = keyof typeof letters;
export type PaperBird = Letter | 'flock' | 'answer';
const types = Object.keys(letters) as Letter[];
export const carriedLetter = (t: Tale) => types.find(id => t.flags.includes('bird-' + id));
export const bellCase = { x: 11, y: 12 };

export function birdNote(t: Tale) {
  const id = carriedLetter(t);
  if (!id) return;
  if (t.flags.includes('bird-return')) return { name: 'The hundred and fifteenth bird', text: letters[id].reply };
  if (t.flags.includes('nine-today')) return { name: 'A paper bird', text: 'Sylvie kept her letter. The tip of one wing is just visible above the pocket of her apron.' };
  return { name: 'A paper bird', text: t.flags.includes('bird-open')
    ? 'Sylvie put her father’s letter in her apron pocket. Catch up with her at Ada’s birthday.'
    : 'One out of a hundred and fourteen. Niles is taking it to his daughter in the kitchen at Number Six.' };
}

export async function theCase(d: Director, w: World, niles: Speaker) {
  await d.look(bellCase, 0.63);
  await d.say(niles, 'Mind how you open it. They get out.');
  await d.look(bellCase, 0.63, { acting: { bird: 'flock' } });
  await d.say(null, 'A hundred and fourteen birds made out of paper napkins. Each one has a date under its wing. December 25th.');
  await d.look({ x: 12, y: 3 }, 0.7);
  await d.say(niles, 'A letter for my daughter every Christmas. The first one was about plumbing. After a while I was down to jokes.',
    'This year I sat with the pen in my hand till the soup went cold. Folded it up anyway.');
  const pick = await d.choose(niles, 'Help me pick one for Sylvie. I can hardly turn up on the doorstep with the whole lot.', types.map(id => ({
    id: 'bird-' + id, text: letters[id].text,
  })));
  const bird = types.find(id => pick.id === 'bird-' + id)!;
  w.flag(pick.id);
  await d.look(bellCase, 0.6, { acting: { bird } });
  await d.say(niles, letters[bird].father);
  await d.look({ x: 12, y: 3 }, 0.66);
  await d.say(null, 'He tucks the bird into his collar. A corner of white paper sticks out under his chin.');
}

export async function atBreakfast(d: Director, w: World, niles: Speaker, sylvie: Speaker) {
  const bird = carriedLetter(w.tale);
  if (!bird) return;
  const table = { x: 7, y: 3.7 };
  await d.look(table, 0.65);
  await d.say(null, 'Niles takes the bird from his collar. Sylvie knows just where to pinch the tail to make the wings go.');
  await d.look(table, 0.65, { acting: { bird } });
  if (bird === 'washer') {
    await d.say(sylvie, '“First, shut the water off.” You’ve missed a step, Dad.');
    await d.say(niles, 'Have I?');
    await d.say(sylvie, 'Put the plug in. Otherwise you lose the screw down the hole. I’ve still got your wrench.');
  } else if (bird === 'riddle') {
    await d.say(sylvie, 'What has two wings and goes under a door?');
    await d.say(null, 'She presses it flat against the table with the heel of her hand.');
    await d.say(sylvie, 'This.');
    await d.say(null, 'Neither of them can get a straight face on to explain it to Ada.');
  } else {
    await d.say(niles, 'I was hoping you might write down when you’re free.');
    await d.say(sylvie, 'I work most evenings. Have you got a pen?');
    await d.say(null, 'He unscrews the cap for her.');
  }
  w.flag('bird-open');
  await d.look(table, 0.81);
  await d.say(null, 'She puts the bird in her apron pocket, head out.');
}

export async function byReturn(d: Director, w: World, sylvie: Speaker) {
  const bird = carriedLetter(w.tale);
  if (!bird || !w.has('bird-open') || w.has('bird-return')) return;
  const picnic = { x: 12, y: 4 };
  await d.say(sylvie, 'Dad finally brought the rest round. There’s a whole row of them on the mantel. Birdie and I made one for you.');
  await d.look(picnic, 0.68, { acting: { bird: 'answer' } });
  w.flag('bird-return');
  await d.say(null, 'The hundred and fifteenth bird. ' + letters[bird].reply);
  await d.look(picnic, 0.7);
}
