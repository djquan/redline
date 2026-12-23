import type { Choice, Director } from './director';
import { as, only } from './people';
import { type Mate, type World, firstName } from './world';

/** Offered when somebody might say yes. Flirting never costs you anything but nerve. */
export const flirt = (w: World, m: Mate, text: string): Choice[] => only(w.ours(m) && w.bond(m).heart === 'none' && w.bond(m).regard >= 0, { id: 'flirt', text, tone: 'flirt' });
export const spark = (w: World, m: Mate) => { w.heart(m, 'spark'); w.regard(m, 2); };
/** Whether tonight could be the night: something has already started, and nothing since has spoiled it. */
export const ready = (w: World, m: Mate) => w.bond(m).heart === 'spark' && w.bond(m).regard >= 2;

const HURT: Record<Mate, string> = {
  maren: 'I’ve held worse positions than this. Go on. I’d rather hear it standing up.',
  brannoch: 'Ah. Well. I’d just got used to laying out two cups.',
  grukka: 'I can smell it on you. I’m not angry. I’m going to go and be not angry over there.',
  pip: 'No, no, it’s fine! You didn’t take anything. I gave it you. That’s how it works, isn’t it, when people do it properly.',
  fizzwick: 'I’ll have to change the bridge. The whole bridge was about you.',
  ilyrene: 'I had a hypothesis about us. I see that I should have asked for more data.',
};

/** Two people become one. If there was already somebody, they get told first, or this stops here. Says whether it happened. */
export async function together(d: Director, w: World, m: Mate): Promise<boolean> {
  const before = w.sweetheart;
  if (before && before !== m) {
    const c = await d.choose(null, `${firstName(before)} is awake, on the other side of the fire, not looking over here in a way that takes effort.`, [
      { id: 'tell', text: `Go and tell ${firstName(before)} it’s over.` }, { id: 'stop', text: `Stop. You’re with ${firstName(before)}.` },
    ]);
    if (c.id === 'stop') { w.heart(m, 'over'); w.regard(before, 1); await d.say(as(m), 'No. You’re right. I’d think less of you, and I’d hate that more.'); return false; }
    w.heart(before, 'over'); w.regard(before, -4); await d.say(as(before), HURT[before]); w.did(`You left ${firstName(before)} for ${firstName(m)}.`);
  }
  for (const other of w.sparks) if (other !== m) w.heart(other, 'over');
  w.heart(m, 'together'); w.regard(m, 2); w.did(`You and ${firstName(m)}.`);
  return true;
}
