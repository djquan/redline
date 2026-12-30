import { SPECIALTIES } from '../rules/data/training';
import type { Choice, Director, Speaker } from './director';
import { buildOf, type World } from './world';

export const SCALES = { x: 16, y: 12 };

const tricks: Record<string, [string, string]> = {
  'still-point': ['Let gravity take the weight of the brass foot.', 'The needle swings back to zero. For half a second the scales owe you money.'],
  'morning-call': ['Ring the dawn bell for the morning collection.', 'The scales stand to attention. A sleepy little voice inside calls out “Empty, sir!”'],
  counterpoint: ['Sing the missing beat in the tick of the scales.', 'The foot goes up on the offbeat. Somewhere under the bench an entire row of springs joins in.'],
  'pile-driver': ['Hit the stop at the back of the beam.', 'One sharp blow. The counterweight flies up and the scales spit out an envelope and a very old mint.'],
  'stolen-second': ['Steal a second between two ticks.', 'The scales come down on the shadow of the envelope. It takes them a moment to notice.'],
  'trip-line': ['Loop a line round the lever and pull it over.', 'The lever kicks back. The loop tightens and holds it down just long enough.'],
  'priority-mail': ['Send it through as Priority Mail.', 'A little hatch opens in the base. The letter shoots out so fast it skims the bench and comes back like a flat stone.'],
};

export function postage(w: World): Choice[] {
  const offers: Choice[] = [];
  for (const person of [w.you, ...w.mates.map(buildOf)]) {
    const skill = SPECIALTIES[person.cls];
    if (!skill || !w.grown(person).learned?.includes(skill.id)) continue;
    const id = 'post-' + skill.id;
    if (!offers.some(c => c.id === id)) offers.push({ id, text: tricks[skill.id]![0], why: person.name + ' · ' + skill.name });
  }
  if (w.tale.silver >= 2) offers.push({ id: 'post-pay', text: 'Pay the postage.', why: '2 silver · Save the stamp' });
  offers.push({ id: 'post-tear', text: 'Tear off the corner with the stamp.', why: 'The letter inside will be safe' },
    { id: 'post-wait', text: 'Leave it here for now.' });
  return offers;
}

export async function scales(d: Director, w: World) {
  await d.showObject('postal-scale', true, false);
  await d.showObject('pinned-mail', !w.has('found-mail'), false);
  if (w.has('post-tear')) await d.showObject('stamp-corner', true, false);
}

export async function unstick(d: Director, w: World) {
  await d.look(SCALES, 0.54, { acting: { mail: 'pinned' } });
  await d.say(null, 'A pair of postal scales on the bench. The brass foot has come down on a stamp. Somebody drew a red bicycle on it in crayon.');
  const pick = await d.choose(null, 'Two silver due. The scales have weighed their own foot.', postage(w));
  if (pick.id === 'post-wait') return;
  const torn = pick.id === 'post-tear';
  if (pick.id === 'post-pay') w.earn(-2);
  w.flag(pick.id);
  w.flag('found-mail');
  await d.showObject('pinned-mail', false);
  if (torn) await d.showObject('stamp-corner', true, false);
  await d.look(SCALES, 0.54, { acting: { mail: torn ? 'torn' : 'free' } });
  const freed = torn ? 'The stamp stays behind. The seal holds.'
    : pick.id === 'post-pay' ? 'The foot lifts. You catch the envelope before it slides off the bench.'
    : tricks[pick.id.slice(5)]![1];
  await d.say(null, freed + ' Addressed to Mum. Underneath, in the same red crayon, “From Mila, Room Nine.”');
  w.did('You freed a letter from Mila in Room Nine. Ask her about it at school.');
}

export async function returnMail(d: Director, w: World, mila: Speaker) {
  const torn = w.has('post-tear');
  await d.look({ x: 11, y: 9 }, 0.65, { acting: { mail: torn ? 'torn' : 'free' } });
  await d.say(null, torn ? 'Mila fits a thumb into the torn corner.' : 'Mila runs her finger round the wheels on the stamp.');
  const holding = { ...mila, acting: { yardPaper: torn ? 'torn' : 'free' } } as const;
  await d.say(holding, torn ? 'There was a bike there. I made a whole sheet of them. I thought if I put a bike on they’d get there faster.'
    : 'See the little bell? I had to sharpen the red one three times to get that in.');
  w.flag('letter-mila');
  w.did('Mila has her letter. Find her and her mum upstairs at First Station.');
  await d.say(holding, 'I used to post one every Thursday. I’ll give her this one in person.');
}

export async function readTogether(d: Director, w: World, mila: Speaker, mother: Speaker) {
  if (!w.has('found-mail') || w.has('letter-mum')) return;
  if (!w.has('letter-mila')) {
    await d.say(null, 'You take the envelope out of your pack. Mila recognizes her handwriting. She puts it straight into her mother’s hand.');
    w.flag('letter-mila');
  }
  await d.look({ x: 12.4, y: 2.5 }, 0.74, { acting: { mail: 'open' } });
  await d.say(null, 'They unfold the letter together. “Mum, could you laugh into a jar and send it? I’m getting it wrong. Love, Mila.”');
  await d.say({ ...mother, to: mila }, 'Oh, love. I don’t know if I can do it to order.');
  await d.say({ ...mila, to: mother }, w.has('post-tear') ? 'It’s all right. I can wait. My bike’s still at the post office.'
    : 'You have to do the bit at the end where it comes out of your nose.');
  await d.look({ x: 12.4, y: 2.5 }, 0.74, { acting: { concourse: 'laugh' } });
  await d.say(null, 'Her mother makes a little squeak. Then a much louder one. She takes her glasses off.');
  w.flag('letter-mum');
  w.did('Mila delivered her own letter. She got her answer on the spot.');
  await d.say({ ...mila, to: mother, acting: { concourse: 'answer' } }, 'There it is.');
}
