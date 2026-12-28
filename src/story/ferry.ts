import { BOAT_BENCH, FERRY_LIGHTS, RHYME } from '../world/ferry';
import { skip, skipStone, stitching, washDay, washer } from './tuesday';
import type { Director } from './director';
import { inPhoto, takePhoto } from './photograph';
import { DENISE, JUNE } from './people';
import type { World } from './world';

export const boat = { id: 'boat', label: 'Paper boat', model: 'paper-boat', at: BOAT_BENCH, height: 2.6 };

export async function takeBoat(d: Director, w: World) {
  await d.look(boat.at, 0.55, { acting: 'timetable' });
  await d.say(null, 'You unfold a ferry timetable. Someone has circled three lamps in red, beside a long pool and a white needle of stone.', 'On the back, in the same red pencil, “' + RHYME + '”');
  await d.showObject('paper-boat', false);
  w.flag('paper-boat');
  w.did('You found a paper boat at Farragut North. Look for three lamps beside a pool.');
}

/** A remembered rhyme. After a miss, the boat points out the next lamp. */
export async function crossing(d: Director, w: World) {
  const denise = { id: 'denise', label: DENISE.name, at: { x: 10, y: 10 }, look: DENISE.look, facing: { x: 4, y: 14 }, purpose: 'lead' as const };
  const june = { id: 'june', label: 'A photograph', at: { x: 7, y: 9 }, look: JUNE.look, facing: { x: 6, y: 12 } };
  const laundry = w.tale.letter?.id === 'nonstop';
  if (laundry) await d.showObject('wash-line', true);
  const visit = async (lamps: Parameters<Director['roam']>[0]) => {
    for (;;) {
      const guests = laundry ? [{ ...washer, done: !!stitching(w) }] : [];
      const stones = stitching(w) && !w.has('stone-back') ? [skip] : [];
      const id = await d.roam([denise, ...lamps, { ...june, done: w.has('mall-photo') }, ...guests, ...stones]);
      if (id === washer.id) { await washDay(d, w); continue; }
      if (id === skip.id) { await skipStone(d, w); continue; }
      if (laundry && id === denise.id) await d.showObject('wash-line', false);
      if (id !== june.id) return id;
      await d.say({ ...JUNE, acting: 'on-three' }, w.beside.length ? 'Squeeze in. I can get all of you and the pointy bit. On three. One—' : 'Stand right there. I can get you and the pointy bit. On three. One—');
      takePhoto(w);
      await d.look(june.at, 0.8, { photograph: inPhoto(w.tale).map(b => b.look) });
      await d.say(null, 'Click. Click. June fans two prints in the air. “If I get to three, people start doing things with their faces.” She hands you one.');
    }
  };
  if (!w.has('paper-boat')) {
    await visit([]);
    return;
  }
  await d.ferry(0);
  await d.look({ x: 8, y: 8 }, 0.8);
  await d.say(null, 'The wind lifts the paper boat out of your pocket. It lands on the pool, right side up. Three lamps stand on the bank.', '“' + RHYME + '” Try the lamps, or go on to Denise.');
  let lit = 0, hint = false;
  for (;;) {
    const id = await visit(FERRY_LIGHTS.map((lamp, i) => ({
      ...lamp, model: 'beacon-' + lamp.id, footprint: [lamp.at], height: 4.1, done: i < lit || (hint && i !== lit),
    })));
    if (id === denise.id) break;
    const lamp = FERRY_LIGHTS[lit]!;
    await d.look({ x: lamp.at.x, y: 7 }, 0.65);
    if (id !== lamp.id) {
      hint = true;
      await d.say(null, lit === 0 ? 'The wick stays cold. The boat swings about and points its bow at the bell. “Ring the bell to wake the gull.”'
        : 'The star stays dark. A gull cries from the other end of the pool. The boat turns to face her.');
      continue;
    }
    if (id === 'bell') await d.cue('bell');
    hint = false;
    await d.ferry(++lit);
    if (id === 'bell') await d.say(null, 'One clear note. A ripple runs the length of the pool. Down the bank, the gull opens one gold eye.');
    if (id === 'gull') await d.say(null, 'The gull lifts off. Her reflection keeps going, under the water, straight into the evening sky.');
    if (lit === FERRY_LIGHTS.length) {
      w.flag('ferry-pass');
      w.did('You lit the three lamps. The night ferry owes you and everyone in your care a free crossing.');
      await d.say(null, 'A star pricks through the water. The boat nudges the bank. Three words have been punched out of the paper. NIGHT FERRY PASS.');
      await d.showObject('pool-boat', false);
      await d.say(null, 'You fish it out. Under the fold, in very small print, “The lamplighter and all in their care cross free.” The box for the number of passengers has room for four figures.');
    }
  }
  await d.ferry(null);
  if (!w.has('ferry-pass')) {
    w.unflag('paper-boat');
    w.did('You let the paper boat go.');
    await d.say(null, 'You leave the boat to the wind. By the time you reach Denise, the lamps have gone with it.');
  } else await d.say(null, 'The lamps go out together. For a second you can still see them in the water.');
}
