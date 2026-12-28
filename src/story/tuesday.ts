import type { Director, Speaker } from './director';
import type { World } from './world';

const MR_TUESDAY: Required<Speaker> = {
  name: 'Mr Tuesday',
  look: {
    body: 'Rogue', skin: '#945c3c', hair: '#ddd1b3', cloth: '#39797b', accent: '#eac47d',
    scale: 1, headgear: false, cape: false, features: ['beard'],
  },
};

export const washer = {
  id: 'tuesday', label: MR_TUESDAY.name, at: { x: 13, y: 9 }, facing: { x: 12, y: 11 },
  look: MR_TUESDAY.look, gatherAt: [{ x: 13, y: 10 }, { x: 12, y: 10 }],
};

export async function washDay(d: Director, w: World) {
  const man = MR_TUESDAY;
  await d.look({ x: 13, y: 8.45 }, 0.53);
  await d.say(man, 'Grab that end, would you? Last time I let go, a lady in Alexandria had to take her washing in with a fishing rod.');
  await d.showObject('wrung-out', true);
  await d.say(null, 'Together you wring out a pair of long white curtains. A smooth blue stone rolls out of the hem.');
  await d.say(man, 'Third week on the train, the hot water went off. Saye did the wash in the river. I stood on the other bank and caught things.',
    'My coat went missing that day. Blue stone just like this in the pocket. He’s got eighteen coats and he’s looking for a name I never put in.');
  await d.say(null, `He dries his hands before you let him see the letter. “${w.tale.letter!.to}. There’s a name I know. Last person to call me by mine.”`);
  const silas = { ...man, name: 'Silas' };
  const answer = await d.choose(silas, 'Silas. Would you ask Mr Saye to sew that on my coat? He’s very good with a needle.', [
    { id: 'inside-collar', text: '“Silas, inside the collar. Just for you.”' },
    { id: 'outside-collar', text: '“Silas, on the outside. Give people a head start.”' },
  ]);
  await d.showObject('wrung-out', false);
  w.flag(answer.id);
  await d.say(silas, answer.id === 'inside-collar'
    ? 'Then I’ll know which way round to put it on in the dark.'
    : 'That’ll save me the first five minutes of every conversation.',
    'Keep the stone. Or try it on the pool. Throw it flat. The striped ones go for miles.');
  w.did('You helped Silas catch the curtains. Tell Mr Saye to check the third week in the wash book.');
}

export const skip = {
  id: 'skip-stone', label: 'Skip the stone', at: { x: 9, y: 7 },
  gatherAt: [{ x: 9, y: 8 }, { x: 8, y: 8 }, { x: 10, y: 8 }],
  height: 0.6,
};

export function stitching(w: World) {
  if (w.has('inside-collar')) return 'inside';
  if (w.has('outside-collar')) return 'outside';
}

export async function skipStone(d: Director, w: World) {
  const to = w.tale.letter!.to;
  const bank = { x: 8.6, y: 6.3 };
  await d.look(bank, 0.67);
  await d.showObject('stone-out', true);
  await d.say(null, 'Three skips. The stone comes to rest on the far bank. A wet handprint appears beside it.');
  await d.showObject('stone-back', true);
  await d.say(null, 'Four skips coming back. It lands at your feet, still spinning.');
  await d.showObject('stone-out', false);
  await d.showObject('stone-back', false);
  await d.look(bank, 0.67, { acting: { stone: to } });
  await d.say(null, `Someone’s scratched a message through the white stripe. “Still here. ${to}.”`);
  await d.look(washer.at, 0.56);
  await d.say({ ...MR_TUESDAY, name: 'Silas' }, 'I know that hand. I held it all the way through the tunnel.', 'Tell Saye we’ve heard from the other side. Tell everybody, if you like.');
  w.flag('stone-back');
  w.did(`${to} sent the stone back. You can take it straight to the microphone in Studio B.`);
}
