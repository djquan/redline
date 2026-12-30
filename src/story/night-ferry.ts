import { FIELD_LESSONS } from '../rules/field-lessons';
import type { Cast } from '../rules/monster';
import { MOORING, RETURN_LIGHTS } from '../world/ferry';
import type { Chapter, Director } from './director';
import { here } from './number-six';
import { as, only } from './people';
import { NICO_IN_WOOL as NICO } from './driving';
import { ferryChest } from './relief-fund';
import { FLOWERS } from './rescue';
import { FOURTH_ACT } from './school';
import type { World } from './world';

const crew = [here(FLOWERS, 'flowers', 4, 1, 6, 3), here(NICO, 'nico', 4, 2, 7, 5)];
const chest = { x: 15, y: 2 };
const behindCargo = [{ x: 9, y: 4 }, { x: 9, y: 5 }, { x: 8, y: 3 }, { x: 8, y: 6 }];
const eel: Cast = { id: 'wire-eel', hpByParty: [20, 24, 24, 26], easeBy: [0, 1] };
const anchor = MOORING.at;
function mooring(lamps: number): Cast[] {
  const hp = (size: number) => 16 + 9 * size - (3 + size) * lamps;
  return [
    { id: 'mudhook', ...MOORING, hpByParty: [hp(1), hp(2), hp(3), hp(4)], easeBy: [2, 1] },
    { ...eel, at: { x: 14, y: 6 } },
    { ...eel, at: { x: 11, y: 2 }, round: 3 },
    { ...eel, at: { x: 15, y: 7 }, round: 4 },
  ];
}

async function boarding(d: Director, w: World) {
  await d.scene('saucer', 'dusk', 'none');
  await d.look({ x: 12, y: 0.8 }, 0.87);
  await d.say(null, 'The river rises level with the rails. A platform comes alongside Car Two. LOW FELL.');
  await d.say(null, 'You wait for the end of the platform to go by. It doesn’t. It’s keeping up.');
  await d.look({ x: 18.8, y: 5.6 }, 0.86);
  await d.say(null, 'At the front, an eye the size of a dinner plate opens. The platform blinks at you.');
  await d.crowd(crew);
  await d.look({ x: 4.2, y: 1.4 }, 0.86);
  await d.say(NICO, 'Saucer! That’s our night ferry. She used to sleep under the station. Must have taken the whole thing with her when the river came up.');
  if (w.has('town-ferry')) await d.say(FLOWERS, 'I heard about this one. Carried the whole of Tollgate, didn’t she? On one ticket.');
  else if (w.has('ferry-crossed')) await d.say(null, 'A notch in the edge of her shell. Exactly the shape of the bite out of your ferry pass.');
  else if (w.has('ferry-pass')) await d.say(null, 'Your paper boat paddles round and round in your pocket.');
  await d.meet(mooring(0));
  await d.showObject('mooring-chain', true);
  await d.look({ x: 12.7, y: 4 }, 0.91);
  await d.say(null, 'A great iron anchor walks across her back, winding in a chain. Every turn of the drum pulls her a little closer to the bridge.');
  await d.say(FLOWERS, 'That thing’s putting her to bed. She’s trying to get up to the village.');
  const pick = await d.choose(NICO, 'Birdie can keep the train alongside till the bend. May’s got the plank down. Coming across?', [
    { id: 'step-aboard', text: 'Cross the plank. Help Saucer cast off.', why: 'Solve the lamps or fight the anchor' },
    { id: 'next-boat', text: 'Signal the boatmen on the bank. Stay on the train.', why: 'Leave the rescue to them and go on to Low Fell' },
  ]);
  if (pick.id === 'step-aboard') return true;
  await d.say(null, 'A pair of yellow oilskins wave back. A little launch puts out, a bolt cutter as long as the boat laid across the seats.');
  w.flag('sent-launch');
  w.did('You sent a launch to help Saucer, the night ferry.');
  return false;
}

async function payBox(d: Director, w: World) {
  await d.look(chest, 0.62);
  await d.lid(chest, true);
  const item = w.openChest(ferryChest(w));
  w.earn(8);
  w.flag('ferry-box');
  await d.say(null, 'LAMPLIGHTERS’ PAY. In the top tray, eight silver in a paper roll. Under the tray, a little pool of rainwater.');
  if (item) await d.say(null, 'You fish out ' + item.name + '. ' + item.text);
  await d.say(NICO, 'We used to take turns getting the lid up for her. She likes to put her nose in and blow bubbles.');
}

async function free(d: Director, w: World) {
  await d.scene('saucer', 'dusk');
  await d.crowd(crew);
  await d.meet(mooring(0));
  await d.showObject('mooring-chain', true);
  await d.look({ x: 8.5, y: 3.2 }, 1.32);
  if (w.beside.length) await d.say(FLOWERS, 'That spark on the deck is a wire eel. Get the chain loose and it’ll follow it back into the river.');
  await d.say(NICO, 'See those two brass plates? The first two lamps knock them off. Makes it easier to break the Mudhook. Light all three in order and it’ll let go on its own.');
  await d.say(null, 'A brass plate under the clock. RETURN TRIP. Start in the sky. Wake the bird. End with a sound.');
  if (w.has('ferry-pass')) await d.say(null, 'The rhyme from the pool in Washington, read backwards.');
  w.flag('read-lamps');
  let count = 0;
  let guide = false;
  while (count < RETURN_LIGHTS.length) {
    await d.look({ x: 9, y: 4.2 }, 1.46);
    const stop = await d.roam([
      ...RETURN_LIGHTS.map(({ id, at, label }, i) => ({
        id: 'home-' + id, label, model: 'beacon-' + id, at, height: 3.9,
        done: i < count || (guide && i !== count),
      })),
      { id: 'ferry-box', label: 'Open ferry chest', at: chest, done: w.has('ferry-box') },
      { id: 'iron', label: 'Fight the Mudhook', actor: 'foe-0', at: anchor, gatherAt: behindCargo, height: 4.5 },
    ]);
    if (stop === 'ferry-box') {
      await payBox(d, w);
      continue;
    }
    if (stop === 'iron') {
      const pick = await d.choose(FLOWERS, 'Keep that crate between you and the hook. If it reels you in and the chain jams, it’ll kick its own teeth in.', [
        { id: 'fight-iron', text: 'Break the Mudhook.', why: count ? (count === 1 ? 'One plate off' : 'Both plates off') + ' · Lower HP' : 'Fight · Defeat the anchor to free Saucer' },
        { id: 'use-lamps', text: 'Go back to the lamps.', why: ['Star, gull, then bell', 'Gull, then bell', 'Just the bell left'][count]! },
      ]);
      if (pick.id === 'use-lamps') { guide = true; continue; }
      await d.crowd([]);
      await d.showObject('mooring-chain', false);
      const cast = mooring(count);
      if (count) await d.meet(cast);
      w.afterFight(await d.fight(cast, { kind: 'leader', id: 'foe-0' }));
      await d.crowd(crew);
      await d.say(null, 'The drum splits in two. Fifty yards of wet chain pour over the rail and vanish in a violent little whirlpool.');
      w.flag('broke-iron');
      return;
    }
    const next = RETURN_LIGHTS[count]!;
    const picked = RETURN_LIGHTS.find(l => 'home-' + l.id === stop)!;
    await d.look(picked.at, 0.64);
    if (picked !== next) {
      guide = true;
      await d.say(NICO, count === 0 ? 'The sky’s a bit low today. Try the other end. We start with the star.'
        : 'You’ll scare her out of her feathers! The bird before the bell.');
      continue;
    }
    guide = false;
    if (next.id === 'bell') {
      await d.cue('bell');
      await d.look({ x: 13.9, y: 7.5 }, 0.95);
    } else await d.look({ x: 12.5, y: 4.5 }, 0.7);
    await d.ferry(++count);
    if (next.id === 'star') await d.say(null, 'A little point of light. A bolt springs loose and one of the Mudhook’s brass plates goes spinning over the rail.');
    if (next.id === 'gull') await d.say(null, 'The brass gull yawns. Off comes the second plate. The chain slips back a link.');
  }
  await d.showObject('mooring-chain', false);
  await d.meet([]);
  await d.look({ x: 14.7, y: 8.9 }, 0.87);
  await d.say(null, 'One tremendous clang. The Mudhook lets out the whole chain, walks to the edge and steps off.');
  w.flag('cast-off');
}

const catchIt: Record<string, string> = {
  'close-ranks': 'You catch the clock before you look at Nico. He grins. Not a drop of ink on you.',
  'cut-through': 'One hand on the bench, both feet in the air. You come down between the clock and the river.',
  bellwire: 'A brass bell rings. Your thread holds. The clock rocks back onto its feet.',
  'round-trip': 'By the time May gets to the clock you’re back at the plank with the minute hand. You run it back to her.',
  'fold-the-map': 'You pinch the deck between two fingers. For half a second you’re at both ends of the clock and you catch it coming and going.',
  'whistle-stop': 'One sharp whistle stops the clock in its tracks. The minute hand keeps going.',
  'promised-return': 'You take the folded ticket from your cuff. When May comes up with the clock you put it in hers.',
};

async function crossing(d: Director, w: World) {
  await d.look({ x: 9.9, y: 1.9 }, 0.8);
  await d.say(null, 'The deck tilts. The station clock tips towards the river.');
  const learned = w.grown(w.you).learned;
  const lesson = FIELD_LESSONS.find(l => learned?.includes(l.id));
  await d.say(null, (lesson && catchIt[lesson.id]) || 'May catches it by the minute hand. It’s half past six all the way up the river.');
  await d.look({ x: 18.8, y: 5.6 }, 0.77);
  await d.say(NICO, 'She knows two landings. One on the hill at Low Fell, one down by the tunnels at First Station. Tell her where you need her.');
  const direction = () => d.choose(null, 'Saucer tips her head so you can speak into the little gold patch behind her eye.', [
    { id: 'ferry-hill', text: '“Up to Low Fell, please.”', why: 'Save an extra load of village belongings' },
    { id: 'ferry-river', text: '“Lead the boats to First Station.”', why: 'Send a bell and lifeline ahead to the flooded tunnels' },
    ...only(!w.has('ferry-box'), { id: 'last-pay', text: 'Open the ferry chest before you go.' }),
  ]);
  let pick = await direction();
  if (pick.id === 'last-pay') {
    await payBox(d, w);
    await d.look({ x: 18.8, y: 5.6 }, 0.77);
    pick = await direction();
  }
  w.flag(pick.id);
  const hill = pick.id === 'ferry-hill';
  await d.say(null, hill ? 'Saucer noses up against the plank until you’re all back on board. Then she overtakes you on the inside of the bend.'
    : 'May ties a brass bell to a life ring. You pass the line to the first boatman and hurry back aboard the train. Saucer turns downstream with six little boats in single file behind her.');
  if (w.along('pip')) await d.say(as('pip'), 'Just think. All these years she’s been sitting there listening to people complain about the wait.');
  w.did(hill ? 'You freed Saucer. She’s heading up to Low Fell to take a load down from the hill.'
    : 'You freed Saucer. She’s leading the boats to First Station with May’s bell and lifeline.');
}

export const NIGHT_FERRY: Chapter = {
  id: 'night-ferry', title: 'A Saucer in the River', place: FOURTH_ACT,
  lead: w => w.has('cast-off') || w.has('broke-iron') ? 'Give Saucer a destination.'
    : w.has('read-lamps') ? 'Light the lamps or break the Mudhook. Start in the sky. Wake the bird. End with a sound.'
    : 'The platform from Low Fell is keeping pace with Car Two.',
  async play(d, w) {
    if (!await boarding(d, w)) return;
    await free(d, w);
    await crossing(d, w);
  },
};
