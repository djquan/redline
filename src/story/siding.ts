import { BOONS } from '../rules/boons';
import { toCreature } from '../rules/character';
import type { Hotspot } from '../game/explore';
import type { Chapter, Director } from './director';
import { FIRESIDE, lastNight } from './fireside';
import { ready } from './hearts';
import { VELL, VOICE, as, chorus, only } from './people';
import { MATES, type Mate, type World, firstName } from './world';

const SPOTS: Record<Mate, Pick<Hotspot, 'at' | 'facing'>> = {
  maren: { at: { x: 3, y: 4 }, facing: { x: 8, y: 7 } }, brannoch: { at: { x: 9, y: 5 }, facing: { x: 9, y: 7 } }, grukka: { at: { x: 6, y: 10 }, facing: { x: 9, y: 7 } },
  pip: { at: { x: 13, y: 9 }, facing: { x: 9, y: 7 } }, fizzwick: { at: { x: 12, y: 6 }, facing: { x: 9, y: 7 } }, ilyrene: { at: { x: 16, y: 5 }, facing: { x: 18, y: 5 } },
};
/** What the people you didn't ask have to say for themselves. */
const LATE: Partial<Record<Mate, string>> = {
  maren: 'Before you ask, nobody sent me. I finished my drink, and the chair across from me had a shield in it, and I thought, well, that’s no way to live. I followed the lanterns.',
  brannoch: 'You left before I’d finished with the broth. Hob’s got the lad. I walked through a wall to get here, and I’m not a young dwarf, so I’d be obliged if nobody sent me home.',
  grukka: 'I said that I’d be going where you were going. I was very quiet about it.',
  pip: 'Oh, good, you made it! I’ve been here for ages. I know a way in through the third step. I’d have told you, only you’d gone.',
};
const TAXI = 25;
/** What the taxi hands over, a different three each night. */
const FOUND = [['token', 'boots', 'vest'], ['badge', 'spark', 'scratcher'], ['deadman', 'coat', 'whistle']];
/** What each companion picks up once they've decided to stay. */
export const KEEPSAKES: Record<Mate, string> = { maren: 'deadman', brannoch: 'vest', grukka: 'spark', pip: 'shoulder', fizzwick: 'token', ilyrene: 'transfer' };

async function taxi(d: Director, w: World, night: number) {
  const you = toCreature(w.grown(w.you)), fits = FOUND[night]!.filter((id) => BOONS[id]!.fits(you) && !(w.tale.finds[w.you.id] ?? []).includes(id));
  if (w.tale.silver < TAXI) { await d.say(null, 'The box inside is still counting. You haven’t got enough silver to interest it.'); return; }
  const pay = await d.choose(null, w.once('taxi') ? 'A yellow carriage with no horse. The small box inside it is counting upward in red numerals. $214.75. $215.00. There’s a slot under it about the size of a coin.' : 'The taxi has kept its engine running for you. The slot is waiting.', [{ id: 'pay', text: `Feed it ${TAXI} silver.` }, ...only(!w.has('carrot'), { id: 'carrot', text: 'Offer it a carrot.', check: { skill: 'nature', dc: 13 } }), { id: 'no', text: 'Leave it to its counting.' }]);
  if (pay.id === 'carrot') { w.flag('carrot'); await d.say(null, pay.passed ? 'The carrot is accepted, somewhere under the hood. The box goes down by a quarter. You both pretend that didn’t happen.' : 'It looks at the carrot. The box reads $215.25.'); return; }
  if (pay.id === 'no') return;
  w.earn(-TAXI); w.flag(`taxi-${night}`);
  await d.say(null, 'The back door swings open by itself. The seat is covered in things that people have left behind. It seems to be offering.');
  const pick = await d.choose(null, 'You can carry one.', fits.map((id) => ({ id, text: `${BOONS[id]!.name}. ${BOONS[id]!.text}` })));
  w.find(w.you.id, pick.id, BOONS[pick.id]!.name);
}

const CASE = ['There are forty-one thousand passengers aboard. The longest has been standing for ninety years.', 'This train runs through to the end of the line when all seats are taken. At the end of the line, everyone may leave the train.'];

/** The voice makes its case, and you say whether you'll take it up. */
async function voice(d: Director, w: World, night: number) {
  if (night === 0) {
    await d.say(null, 'Everyone else sleeps. You lie down, and shut your eyes, and wait, and after a while you understand that nothing is going to happen.');
    await d.say(VOICE, 'This train is holding. We apologize for the inconvenience.');
    await d.say(null, 'It’s a pleasant voice, from slightly above you. Nobody else stirs.');
    if (!w.has('seats')) { w.flag('seats'); await d.say(VOICE, ...CASE); } else await d.say(VOICE, 'Mister Vell was correct in all particulars.');
  }
  if (night === 1) {
    await d.say(VOICE, 'You were asleep when you boarded. You had a seat. You got up.');
    w.flag('own-seat');
    await d.say(VOICE, 'One of the empty seats is yours. It’s being held for you. There is no hurry.');
  }
  if (night === 2) await d.say(VOICE, `This is the last train. There ${w.seats === 1 ? 'is one empty seat' : `are ${w.seats} empty seats`}.`);
  const cause = w.has('cause');
  const c = await d.choose(VOICE, night === 0 ? 'Do you have a question about your trip?' : cause ? 'Will you still be assisting us?' : 'Would you like to assist?', [
    { id: 'lie', text: 'How do I know you’re telling the truth?' },
    ...only(!cause, { id: 'yes', text: w.has('seats') ? 'Nineteen people so that forty-one thousand can sit down. I’ll do it.' : 'I’ll do it.', why: 'Fill the train', tone: 'blood' as const }),
    ...only(cause, { id: 'out', text: 'No. I’m finished with this. Find another way.' }), ...only(cause, { id: 'still', text: 'I said I would.' }), ...only(!cause, { id: 'no', text: 'I’ll find another way to let them off.' }),
  ]);
  if (c.id === 'lie') await d.say(VOICE, 'I give the time, the destination, and which side the doors will open. I have never been asked to do anything else.', 'I would like them to get home. I say it every night.');
  if (c.id === 'yes') { w.flag('cause'); w.did('You agreed to fill the train.'); await d.say(VOICE, 'Thank you.', 'Please choose carefully. I have to say each name.'); }
  if (c.id === 'no') await d.say(VOICE, 'We hope you do. Doors are closing.');
  if (c.id === 'still') await d.say(VOICE, 'Yes. You did.');
  if (c.id === 'out') { w.tale.flags = w.tale.flags.filter((f) => f !== 'cause'); w.did('You turned back from filling the train.'); await d.say(VOICE, 'I understand. A lot of people get off here.'); }
}

/** Whoever has had enough of you goes. */
async function partings(d: Director, w: World) {
  for (const m of MATES.filter((x) => w.fedUp(x))) {
    await d.say(null, `${firstName(m)}’s things are gone from beside the fire. The blanket has been folded.`);
    w.part(m, 'gone'); w.did(`${firstName(m)} left you.`);
  }
}

async function camp(d: Director, w: World, night: 0 | 1 | 2, title: string, late: readonly Mate[] = []) {
  await d.scene('siding', 'night', true);
  await d.say(null, title);
  for (const m of late) await d.say(as(m), LATE[m]!);
  await partings(d, w);
  const talked = new Set<string>();
  for (;;) {
    const spot = await d.roam([
      ...w.mates.filter((m) => !talked.has(m)).map((m) => ({ id: m, label: firstName(m), look: as(m).look, ...SPOTS[m] })),
      ...(w.has('vell-spared') && !w.dead('vell') && !talked.has('vell') ? [{ id: 'vell', label: 'Osric Vell', at: { x: 17, y: 11 }, look: VELL.look, facing: { x: 9, y: 7 } }] : []),
      ...(w.has(`taxi-${night}`) || talked.has('taxi') ? [] : [{ id: 'taxi', label: 'The horseless carriage', at: { x: 17, y: 6 } }]), { id: 'rest', label: 'Lie down', at: { x: 5, y: 7 } },
    ]);
    if (spot === 'rest') break;
    talked.add(spot);
    if (spot === 'taxi') await taxi(d, w, night);
    else if (spot === 'vell') await vell(d, w, night);
    else if (night === 2 && ready(w, spot as Mate)) await lastNight(d, w, spot as Mate);
    else await FIRESIDE[spot as Mate][night](d, w);
  }
  await voice(d, w, night);
}

async function vell(d: Director, w: World, night: number) {
  if (night === 0) { await d.say({ ...VELL, name: 'Osric Vell' }, 'Do you know what the hardest part was? It wasn’t the nineteen. It was that I started seeing everyone as a number between one and nineteen. The baker. Children. I’d catch myself.', w.has('cause') ? 'Look out for that. When it stops bothering you, stop.' : 'I’m glad you made me put it down. I’m not certain that I should be.'); return; }
  if (night === 1) { await d.say({ ...VELL, name: 'Osric Vell' }, 'So you’re one of theirs. I was reading names at a wall for nine years, and one of them had walked past me up the stairs.', 'What’s it like? No. Don’t tell me. I’ll know soon enough, I’m seventy-one.'); return; }
  await d.say({ ...VELL, name: 'Osric Vell' }, 'I’ve had an idea, and I don’t care for it. A train needs somebody to drive it. The one who does it now was never asked.');
  const c = await d.choose({ ...VELL, name: 'Osric Vell' }, 'If he were relieved, the line could let them off a few at a time. It would take a good while. It would take somebody with nowhere better to be.', [{ id: 'yes', text: 'Would you do it?' }, { id: 'no', text: 'You’ve done enough with trains.' }]);
  if (c.id === 'yes') { w.flag('vell-relief'); await d.say({ ...VELL, name: 'Osric Vell' }, 'I’d like to hear the names again. All of them, this time, and have them answer.'); } else await d.say({ ...VELL, name: 'Osric Vell' }, 'Yes. That’s fair.');
}

async function away(d: Director, w: World, line: string) {
  w.grow(await d.grow());
  w.muster(await d.muster());
  await d.gather();
  await d.say(null, line);
}

export const SIDING: Record<'first' | 'second' | 'third', Chapter> = {
  first: {
    id: 'siding', title: 'The Siding', place: 'Between stops',
    async play(d, w) {
      const late = (['maren', 'brannoch', 'grukka', 'pip'] as const).filter((m) => w.bond(m).standing === 'unmet');
      for (const m of late) w.bond(m).standing = 'camp';
      await camp(d, w, 0, 'Past the doors there isn’t a city yet. There’s forest floor, and a strip of yellow paint, and a brown pylon with nothing to say. Somebody has left a fire burning in a brazier. Somebody has left a taxi.', late);
      await chorus(d, w, { grukka: 'You didn’t sleep.', pip: 'Did you sleep? You didn’t sleep. I notice who sleeps, it’s professional.', maren: 'You were up all night. Next time, wake me. We’ll split it.' }, 1);
      await away(d, w, 'The chime again. Two notes. The far edge of the forest slides open on a bright, tiled room.');
    },
  },
  second: {
    id: 'siding-2', title: 'What You Are', place: 'Between stops',
    async play(d, w) {
      await camp(d, w, 1, 'The fire’s still going. It burns the same three logs. You’ve been told tonight that you’re dead, and everybody is being very careful about where they put their cups down.');
      await away(d, w, 'In the morning the pylon has a name on it. GEORGETOWN. Denise’s map says there isn’t a station at Georgetown.');
    },
  },
  third: {
    id: 'siding-3', title: 'The Last Night', place: 'Between stops',
    async play(d, w) {
      await camp(d, w, 2, 'It’s the same fire. There are fewer trees than there were, and more platform.');
      for (const m of w.mates.filter((x) => w.trusts(x))) w.find(m, KEEPSAKES[m], BOONS[KEEPSAKES[m]]!.name);
      await away(d, w, w.mates.length ? 'You hear it a long way off. Everyone stands up at the same time, and nobody has said anything.' : 'You hear it a long way off. You stand up. The fire goes out on its own.');
    },
  },
};
