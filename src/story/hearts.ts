import type { Choice, Director } from './director';
import { as, only } from './people';
import { type Mate, type World, firstName } from './world';

/** Offered when somebody might say yes. Flirting never costs you anything but nerve. */
export const flirt = (w: World, m: Mate, text: string): Choice[] => only(w.ours(m) && w.bond(m).heart === 'none' && w.bond(m).regard >= 0, { id: 'flirt', text, tone: 'flirt' });
export const spark = (w: World, m: Mate) => { w.heart(m, 'spark'); w.regard(m, 1); };
/** Whether tonight could be the night: something has already started, and nothing since has spoiled it. */
export const ready = (w: World, m: Mate) => w.bond(m).heart === 'spark' && w.bond(m).regard >= 3;

const HURT: Record<Mate, string> = {
  maren: 'I’ve held worse positions than this. Go on. I’d rather hear it standing up.',
  brannoch: 'Ah. I’ll put the kettle on, then. Give me something to do with my hands.',
  grukka: 'I can smell it on you. I’m not angry. I’m going to go and be not angry over there.',
  pip: 'No, no, it’s fine! You didn’t take anything. I gave it you. That’s how it works, isn’t it, when people do it properly.',
  fizzwick: 'I’ll have to change the bridge. The whole bridge was about you.',
  ilyrene: 'Did you know yesterday? I keep going back over yesterday.',
};

const STOPPED: Record<Mate, string> = {
  maren: 'Right. You gave your word. I know what that’s worth to you now.',
  brannoch: 'Aye. Leave me a bit of room, would you? I’ll come and sit with you both in a little while.',
  grukka: 'I’d have said yes. I want you to know that before you go.',
  pip: 'Look at us. Two perfectly good hands each and neither of us taking what isn’t ours.',
  fizzwick: 'That was a very good place to stop. I’d have gone on for another verse and ruined everything.',
  ilyrene: 'Thank you for saying it plainly. I’d have spent the whole night looking for a second meaning.',
};

/** What somebody you'd been flirting with says the first time you sit down with them after choosing someone else. */
const PASSED_OVER: Record<Mate, string> = {
  maren: 'I heard. It’s fine. I’d only undone the one buckle.',
  brannoch: 'I’m glad for you. Take your tea with us all the same, will you? I’ve got fond of the company.',
  grukka: 'You’ve got somebody else’s smoke on you. Good. You were cold.',
  pip: 'I heard laughing. I’m glad. I’m practicing being glad.',
  fizzwick: 'I’d a whole verse about your eyes. It’s all right. I’ve changed it to a horse.',
  ilyrene: 'I’d started a page about you. I’ve used the back of it for something else.',
};
export async function passedOver(d: Director, w: World, m: Mate) {
  if (!w.has(`passed-over-${m}`)) return;
  w.unflag(`passed-over-${m}`);
  if (w.bond(m).regard < 3 || !w.sweetheart) { await d.say(as(m), PASSED_OVER[m]); return; }
  const c = await d.choose(as(m), PASSED_OVER[m], [{ id: 'sorry', text: 'I should have told you myself. I’m sorry.' }, { id: 'flirt', text: 'What if I chose too fast?', tone: 'flirt' }]);
  if (c.id === 'sorry') { w.regard(m, 1); return; }
  w.heart(m, 'spark');
  await d.say(null, `${firstName(m)} looks past you, across the fire, to where ${firstName(w.sweetheart)} is pretending to be busy with a strap. Neither of you says the name.`);
}

/** Two people become one. If there was already somebody, they get told first, or this stops here. Says whether it happened. */
export async function together(d: Director, w: World, m: Mate): Promise<boolean> {
  const before = w.sweetheart;
  if (before && before !== m) {
    const c = await d.choose(null, `${firstName(before)} is awake, on the other side of the fire, not looking over here in a way that takes effort.`, [
      { id: 'tell', text: `Go and tell ${firstName(before)} it’s over.` }, { id: 'stop', text: `Stop. You’re with ${firstName(before)}.` },
    ]);
    if (c.id === 'stop') { w.heart(m, 'over'); w.regard(before, 1); await d.say({ ...as(m), acting: { companion: m, moment: 'part' } }, STOPPED[m]); return false; }
    w.heart(before, 'over'); w.regard(before, -4); await d.say({ ...as(before), acting: { companion: before, moment: 'part' } }, HURT[before]); w.did(`You left ${firstName(before)} for ${firstName(m)}.`);
  }
  for (const other of w.sparks) if (other !== m) { w.heart(other, 'over'); w.flag(`passed-over-${other}`); }
  w.heart(m, 'together'); w.regard(m, 2); w.did(`You and ${firstName(m)}.`);
  return true;
}
