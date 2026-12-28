import { BOONS } from '../rules/boons';
import { toCreature } from '../rules/character';
import type { Pt } from '../rules/grid';
import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Director } from './director';
import type { Find } from './pack';
import { VELL, as } from './people';
import type { World } from './world';

const porter = { name: 'The collector', look: MONSTER_LOOKS['skeleton-champion']! };
const desk = { x: 10.4, y: 4.45 };

export async function nightClass(d: Director, w: World, stairs: Pt) {
  const pupil = { ...porter, id: 'extra-collector', at: { x: 11, y: 5 }, facing: { x: 9, y: 5 } };
  const dean = { ...VELL, id: 'extra-dean', at: { x: 11, y: 3 }, facing: pupil.at };
  const ily = as('ilyrene');
  const teacher = { ...ily, id: 'ilyrene', at: { x: 9, y: 5 }, facing: pupil.at };
  await d.say(VELL, `I have never written to ${w.tale.letter!.to}. I have never signed myself “visiting faculty.” And that is my handwriting.`);
  await d.say({ ...ily, to: VELL }, 'Look at the i in “visiting.” You always go back and dot it in pencil. In case you decide it’s a different word.');
  await d.say(VELL, 'Forty-one thousand students. Diminished by one. Sela of Low Fell.', 'She got home. I taught somebody how to get home.');
  await d.meet([]);
  await d.look({ x: 10, y: 6 }, 0.82);
  await d.walk('ilyrene', [teacher.at]);
  await d.crowd([dean, teacher, pupil]);
  await d.look(desk, 0.53);
  await d.say(null, 'He stops the chant. From the pit, a collector in old armor climbs onto the landing.');
  await d.say(porter, 'Fares, please.');
  await d.say({ ...ily, to: porter }, 'On a school visit? Look again. It’s in the small print.');
  await d.say(porter, 'I can’t.');
  await d.look(desk, 0.53, { acting: { rollBook: 'faces' } });
  await d.say(null, 'He turns the book round. Neat little columns of strokes. Down the left side, instead of names, a drawing of each face.');
  await d.look(desk, 0.53);
  await d.say({ ...VELL, to: porter }, 'Do you know, I’ve got an opening.');
  await d.say({ ...porter, to: VELL }, 'School visits go free? I could stay for a lesson. Make sure it really is one.');
  const course = await d.choose({ ...ily, acting: 'first-class' }, 'I’ll take the first class, Osric. Where shall we start?', [
    { id: 'teach-maps', text: '“Draw the way home.”', why: 'Find a hidden door at Lost Property' },
    { id: 'teach-sums', text: '“How long since your last payday?”', why: 'Earn 50 silver in teaching fees' },
  ]);
  w.flag('vell-spared');
  w.flag(course.id);
  w.regard('ilyrene', 1);
  w.judged({ maren: 1, brannoch: 1, pip: 1 });
  if (course.id === 'teach-maps') {
    w.flag('knows-map');
    await d.say({ ...ily, to: porter, acting: 'map-lesson' }, 'Glenmont to Shady Grove. Here’s the turn by Lost Property. What’s that little red seam you’ve drawn?');
    await d.say(porter, 'Door. I used to deliver the post through there. Lovely apples.');
    w.did('Ilyrene taught the collector to draw a map. Look for a red seam at Lost Property.');
  } else {
    await d.say(porter, 'The money’s in the box. I’m paid a silver a day. I’ve been waiting for somebody who can count that high.');
    await d.say({ ...ily, to: porter, acting: 'sum-lesson' }, 'I’ll start a fresh sheet. We’re going to need the back.');
    w.earn(50);
    await d.say(null, 'When you finish, he puts fifty silver in your hand for the lesson. He still has enough to buy the toll house.');
    w.did('You helped the collector count his back pay. He paid you 50 silver for the lesson.');
  }
  await d.say({ ...VELL, to: porter }, 'May I have your name for the register?');
  await d.say(porter, 'Ellis. Will there be another class?');
  await d.look(desk, 0.53, { acting: { rollBook: course.id === 'teach-maps' ? 'maps' : 'sums' } });
  await d.say(null, 'Vell writes ELLIS on the first line. The collector touches each letter in turn, twice for the two tall ones.');
  await d.look(desk, 0.53);
  await d.say({ ...ily, to: porter }, 'Tomorrow. Bring a pencil. We’ll do your name.');
  await d.say(porter, 'I’ll be there. Your parcel’s in the fare chest, by the doors. Tell them I said you could go.');
  w.did('Meet Ellis at the Siding on your second night. Bring a pencil.');
  await d.walk('ilyrene', [stairs]);
}

export function enrolled(w: World) {
  return w.has('teach-maps') || w.has('teach-sums');
}

/** No battle roll on the school route. Ellis sets aside a stamped parcel in the subject taught. */
export function schoolParcel(w: World): Find | undefined {
  if (!enrolled(w)) return;
  const charts = w.has('teach-maps');
  const stock = [charts ? 'exits' : 'scratcher', 'badge', 'token', 'vest', 'spark'];
  const heroes = w.party().map(b => toCreature(b));
  const taken = new Set([...(w.tale.pack ?? []).map(f => f.id), ...Object.values(w.tale.finds).flat()]);
  const id = stock.find(key => !taken.has(key) && !w.has('returned-' + key) && heroes.some(c => BOONS[key]!.fits(c)));
  return id ? { id, stamp: charts ? 'sprint' : 'porter', source: 'Crypt chest' } : undefined;
}

const ellis = { ...porter, name: 'Ellis' };
export const student = {
  id: 'ellis', label: 'Ellis · Night school', look: ellis.look,
  at: { x: 15, y: 7 }, facing: { x: 16, y: 5 },
};

export async function secondLesson(d: Director, w: World) {
  const here = w.ours('ilyrene');
  const tutor = as('ilyrene');
  await d.look(student.at, 0.54);
  await d.say(ellis, 'They don’t make pencils for fingers like these. I got a bit of string and tied it on.');
  if (here) await d.say({ ...tutor, to: ellis }, 'You’ve got your name. Now shut the book and do it again.');
  else await d.say(ellis, 'Ilyrene said we’d do my name today. I kept a place for her. Would you mind?');
  await d.say(null, 'He writes ELLIS in the dark earth. Then again, a little faster.');
  const pick = await d.choose(ellis, 'I’ve a whole page for the new school. Whose face goes in the margin?', [
    { id: 'sketch-pupil', text: '“The first pupil. With the helmet on.”' },
    { id: 'sketch-tutor', text: '“The teacher. Get the hat in.”' },
  ]);
  const pupil = pick.id === 'sketch-pupil';
  w.flag(pick.id);
  await d.look(student.at, 0.54, { acting: { rollBook: pupil ? 'pupil' : 'tutor' } });
  await d.say(null, pupil ? 'He starts with the horns. For the first time in the book, there’s a name beside a face.'
    : 'He gives the hat a little star. On the facing page, very slowly, he copies ILYRENE VASH.');
  await d.look(student.at, 0.54);
  if (here) await d.say({ ...tutor, to: ellis }, pupil ? 'You’ve drawn yourself smiling.' : 'That’s Professor Vash. You can put it in the space on the left.');
  await d.say(ellis, pupil ? (here ? 'I am.' : 'I’ve drawn myself smiling. I am, you know.') : 'I’ll need a bigger book.');
  w.did(pupil ? 'Ellis signed his own portrait in the night school register.' : 'Ellis drew Professor Vash beside her name.');
}
