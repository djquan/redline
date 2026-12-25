import { TRUNK, trunk, trunkLabel } from './bell-street';
import { invitation, studio } from './radio';
import { BOONS } from '../rules/boons';
import { toCreature } from '../rules/character';
import type { Hotspot } from '../game/explore';
import type { Chapter, Director } from './director';
import { recipeFor } from './recipes';
import { availableRecipes, COOKS, FIRE, setSupper, supper, supperLabel } from './supper';
import { lastFare } from './meter';
import { FIRESIDE, lastNight } from './fireside';
import { passedOver, ready } from './hearts';
import { VELL, VOICE, as, chorus, setOut, only, spoken } from './people';
import { MATES, type Mate, type World, firstName } from './world';

const SPOTS: Record<Mate, Required<Pick<Hotspot, 'at' | 'facing'>>> = {
  maren: { at: { x: 3, y: 4 }, facing: { x: 8, y: 7 } }, brannoch: { at: { x: 9, y: 5 }, facing: { x: 9, y: 7 } }, grukka: { at: { x: 6, y: 10 }, facing: { x: 9, y: 7 } },
  pip: { at: { x: 13, y: 9 }, facing: { x: 9, y: 7 } }, fizzwick: { at: { x: 12, y: 6 }, facing: { x: 9, y: 7 } }, ilyrene: { at: { x: 16, y: 5 }, facing: { x: 18, y: 5 } },
};
export const campers = (w: World) => w.mates.map(m => ({ id: m, ...as(m), ...SPOTS[m] }));

/** What the people you didn't ask have to say for themselves. */
const LATE: Partial<Record<Mate, string>> = {
  maren: 'Before you ask, nobody sent me. I finished my drink, and the chair across from me had a shield in it, and I thought, well, that’s no way to live. I followed the lanterns.',
  brannoch: 'You left before I’d finished with the broth. Hob’s got the lad. I walked through a wall to get here, and I’m not a young dwarf, so I’d be obliged if nobody sent me home.',
  grukka: 'You’ll not have noticed me. I’ve been behind you since the tavern. I was very quiet about it.',
  pip: 'Oh, good, you made it! I’ve been here for ages. I know a way in through the third step. I’d have told you, only you’d gone.',
};
const TAXI = 25;
/** What the taxi hands over, a different three each night. */
const FOUND = [['token', 'boots', 'vest'], ['badge', 'spark', 'scratcher'], ['deadman', 'coat', 'whistle']];
/** What each companion picks up once they've decided to stay. */
export const KEEPSAKES: Record<Mate, string> = { maren: 'deadman', brannoch: 'vest', grukka: 'spark', pip: 'shoulder', fizzwick: 'token', ilyrene: 'transfer' };

async function taxi(d: Director, w: World, night: 0 | 1 | 2) {
  await d.look({ x: 18.5, y: 6 }, 0.86);
  const you = toCreature(w.grown(w.you)), fits = FOUND[night]!.filter((id) => BOONS[id]!.fits(you) && !(w.tale.finds[w.you.id] ?? []).includes(id) && !w.tale.pack?.some(f => f.id === id));
  const first = w.once('taxi');
  let offer = !w.has(`fare-${night}`);
  let greeting = first && offer
    ? 'No horse. A slot for silver. Inside, little red numbers tick up. $214.75. $215.00.'
    : 'The taxi has kept its engine running for you. The slot is waiting.';
  for (;;) {
    const pay = await d.choose(null, greeting, [
      ...only(fits.length > 0 && w.tale.silver >= TAXI, { id: 'pay', text: `Browse keepsakes. ${TAXI} silver each. You have ${w.tale.silver}.` }),
      ...only(offer, { id: 'meter', text: 'Play Last Fare for free. Win 10 silver.' }),
      ...only(!w.has('carrot'), { id: 'carrot', text: 'Offer it a carrot.', check: { skill: 'nature' as const, dc: 13 } }),
      { id: 'no', text: 'Leave it to its counting.', ...(w.tale.silver < TAXI && { why: `You have ${w.tale.silver} of ${TAXI} silver for a keepsake` }) },
    ]);
    greeting = 'The meter ticks over. The back seat is still warm.';
    if (pay.id === 'meter') {
      await lastFare(d, w, night);
      offer = false;
      continue;
    }
    if (pay.id === 'carrot') { w.flag('carrot'); await d.say(null, pay.passed ? 'The carrot is accepted, somewhere under the hood. The box goes down by a quarter. You both pretend that didn’t happen.' : 'It looks at the carrot. The box reads $215.25.'); return; }
    if (pay.id === 'no') return;
    await d.say(null, 'The back door swings open by itself. The seat is covered in things that people have left behind. It seems to be offering.');
    const pick = await d.choose(null, `Choose one for ${TAXI} silver. A keepsake stays with you and takes no pack slot.`, [
      ...fits.map((id) => ({ id, text: `${BOONS[id]!.name}. ${BOONS[id]!.text}` })),
      { id: 'back', text: 'Close the door. Keep your silver.' },
    ]);
    if (pick.id === 'back') continue;
    w.earn(-TAXI); w.flag(`taxi-${night}`); w.flag(`bought-${pick.id}`);
    w.find(w.you.id, pick.id, BOONS[pick.id]!.name);
    w.did(`You bought ${BOONS[pick.id]!.name} from the taxi for ${TAXI} silver.`);
    return;
  }
}

/** The voice makes its case, and you say whether you'll take it up. */
async function voice(d: Director, w: World, night: number) {
  if (night === 0) {
    await d.say(null, 'Everyone else sleeps. You lie down, and shut your eyes, and wait, and after a while you understand that nothing is going to happen.');
    await d.say(VOICE, 'This train is holding. We apologize for the inconvenience.');
    await d.say(null, 'It’s a pleasant voice, from slightly above you. Nobody else stirs.');
    const { aboard } = w.tale;
    await d.say(VOICE, 'Mister Vell was correct in all particulars. When every seat is taken, this train runs through to the end of the line, and everyone may leave it.', `Passengers who die near the line are seated at once. ${aboard === 0 ? 'Nobody has' : aboard === 1 ? 'One has' : `${aboard} have`} boarded since you arrived.`);
  }
  if (night === 1) {
    await d.say(VOICE, 'You were asleep when you boarded. You had a seat. You got up.');
    w.flag('own-seat');
    await d.say(VOICE, 'One of the empty seats is yours. It’s being held for you. There is no hurry.');
  }
  if (night === 2) await d.say(VOICE, `This is the last train. There ${w.seats === 1 ? 'is one empty seat' : `are ${w.seats} empty seats`}.`);
  const cause = w.has('cause'), needed = w.seats - Number(w.has('own-seat'));
  const c = await d.choose(VOICE, night === 0 ? 'Do you have a question about your trip?' : cause ? 'Will you still be assisting us?' : 'Would you like to assist?', [
    { id: 'lie', text: 'How do I know you’re telling the truth?' },
    ...only(!cause && needed > 0, { id: 'yes', text: `${spoken(needed)} ${needed === 1 ? 'person' : 'people'}, so that forty-one thousand can sit down. I’ll do it.`, why: 'Fill the train', tone: 'blood' as const }),
    ...only(cause, { id: 'out', text: 'No. I’m finished with this. Find another way.' }), ...only(cause, { id: 'still', text: 'I said I would.' }), ...only(!cause, { id: 'no', text: 'I’ll find another way to let them off.' }),
  ]);
  if (c.id === 'lie') await d.say(VOICE, 'I give the time, the destination, and which side the doors will open. I have never been asked to do anything else.', 'I would like them to get home. I say it every night.');
  if (c.id === 'yes') { w.flag('cause'); w.did('You agreed to fill the train.'); await d.say(VOICE, 'Thank you.', 'Please choose carefully. I have to say each name.'); }
  if (c.id === 'no') await d.say(VOICE, 'We hope you do. Doors are closing.');
  if (c.id === 'still') await d.say(VOICE, 'Yes. You did.');
  if (c.id === 'out') { w.unflag('cause'); w.did('You turned back from filling the train.'); await d.say(VOICE, 'I understand. A lot of people get off here.'); }
}

const LEFT: Record<Mate, string> = {
  maren: 'Maren’s gone. The shield is still here. It’s propped up in your place by the fire, so that nobody will sit in it.',
  brannoch: 'Brannoch’s gone. There’s one cup by the fire. It’s been washed.',
  grukka: 'Grukka’s gone, and for once she’s left tracks. She wanted you to see which way.',
  pip: 'Pip’s gone. Everything he ever took from you is laid out on a cloth. It’s more than you thought.',
  fizzwick: 'Fizzwick’s gone. There’s a page under a stone. It says “Verse nine,” and under that, “no.”',
  ilyrene: 'Ilyrene’s gone. She’s left her workings, with your name crossed out of them.',
};
/** Whoever has had enough of you goes. */
async function partings(d: Director, w: World) {
  for (const m of MATES.filter((x) => w.fedUp(x))) {
    await d.say(null, LEFT[m]);
    w.part(m, 'gone'); w.did(`${firstName(m)} left you.`);
  }
}

const EMPTY: Record<Mate, string> = {
  maren: 'There’s a shield lying face down by the fire. Nobody wants to be the one who picks it up.', brannoch: 'Somebody has put out two cups, from habit, and there’s nobody left whose habit it was.',
  grukka: 'There’s a stew on. It’s burnt. None of you knows how she did it.', pip: 'Everybody still has everything they came with. People keep checking their pockets, and looking sorry.',
  fizzwick: 'It’s quiet. You’d all asked him for that, at one time or another.', ilyrene: 'Her notes are stacked under a stone. The top page says “Method,” and there’s a coffee ring on it, still wet.',
};
/** The others have had time to think about what they saw. */
async function shadow(d: Director, w: World, night: number) {
  const paid = MATES.find((m) => w.has(`paid-${m}`));
  if (night === 1 && paid) {
    await d.say(null, EMPTY[paid]);
    await chorus(d, w, { maren: 'I’ll take first watch. I’ll take all of them. I want to know where you are.', brannoch: `I said a few words for ${firstName(paid)}. I’d have liked to have had something to bury.`, pip: 'I’m sleeping over there. It isn’t personal. It’s a bit personal.', grukka: 'I’ve hidden the food. You’ll get yours. I’ll be handing it to you.', fizzwick: 'I’m not singing tonight. Don’t ask me.', ilyrene: 'I’ve been trying to work out what I’d have needed to be worth, for you to point at somebody else.' });
  }
  if (night === 2 && (w.has('street-names') || w.has('stood-aside') || w.has('street-blood'))) await chorus(d, w, w.has('street-names')
    ? { maren: 'You asked them their names. I never did that. I don’t know if it’s better.', brannoch: 'I’ve been saying them over. I’ve got as far as Rosa, and I keep having to start again.', grukka: 'You looked at every one. Good. If you’d looked away, I’d have gone.', pip: 'She showed you how the rake works. I keep thinking about that rake.', fizzwick: 'Whitlock with an H. I’ve put the H in.', ilyrene: 'We’re very close to the number. I’d like somebody to stop me finding that satisfying.' }
    : w.has('stood-aside') ? { maren: 'You had your sword on. You stood there with your sword on.', brannoch: 'I went back down after and closed their eyes. Somebody should have.', grukka: 'You don’t watch a thing like that. You’re in it or you stop it.', pip: 'I’d have liked you to do something. I don’t even mind what.', fizzwick: 'There’s no part in the song for somebody who just stood there. I’ve looked.', ilyrene: 'It’s a curious position, isn’t it. Not wanting to have an opinion.' }
      : { maren: 'I keep hearing her tell the captain to get behind the car.', brannoch: 'I’ve washed my hammer three times.', grukka: 'We hunted people who’d nowhere to go. I’ll carry it. I won’t call it anything else.', pip: 'It was a golf club. He came at us with a golf club.', fizzwick: 'I’ve tried it in a major key. It’s worse.', ilyrene: 'The figures are improving. Listen to me. The figures.' });
}

async function camp(d: Director, w: World, night: 0 | 1 | 2, title: string, late: readonly Mate[] = []) {
  await d.scene('siding', 'night', 'solo');
  await d.crowd(campers(w).filter(({ id }) => !w.fedUp(id)));
  if (night === 2) await d.departures('LAST TRAIN');
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
  await d.say(null, title);
  for (const m of late) await d.say(as(m), LATE[m]!);
  await partings(d, w);
  await shadow(d, w, night);
  if (night === 1 && w.sparks.includes('pip') && w.sparks.includes('ilyrene')) { await d.say(as('pip'), 'Can I ask you something? Did you get told you were funny, too?'); await d.say(as('ilyrene'), 'I was told I was right. At some length. I see. This is a survey.'); }
  const talked = new Set<string>();
  for (;;) {
    const label = !talked.has('trunk') && trunkLabel(w, night);
    const pot = supperLabel(w, night, talked);
    if (pot) await setSupper(d, w, true);
    const spot = await d.roam([
      ...(label ? [{ id: 'trunk', label, at: TRUNK }] : []),
      ...(pot ? [{ id: 'supper', label: pot, at: FIRE, footprint: [FIRE, ...COOKS], height: 3.1 }] : []),
      ...w.mates.map((m) => ({ id: m, label: firstName(m), look: as(m).look, ...SPOTS[m], done: talked.has(m) })),
      ...(w.has('vell-spared') && !w.dead('vell') ? [{ id: 'vell', done: talked.has('vell'), label: 'Osric Vell', at: { x: 17, y: 11 }, look: VELL.look, facing: { x: 9, y: 7 } }] : []),
      ...(w.has(`taxi-${night}`) || talked.has('taxi') ? [] : [{ id: 'taxi', label: 'The horseless carriage', at: { x: 17, y: 6 } }]), { id: 'rest', label: 'Lie down', purpose: 'exit', at: { x: 2, y: 8 } },
    ]);
    if (spot === 'rest') {
      const waiting = w.mates.filter((m) => !talked.has(m));
      if (!waiting.length) break;
      const c = await d.choose(null, `${waiting.length === 1 ? `${firstName(waiting[0]!)} is` : waiting.length === 2 ? `${waiting.map(firstName).join(' and ')} are` : 'Some of the others are'} still up, and it’s a long way to morning.`, [{ id: 'stay', text: 'Sit up a while longer.' }, { id: 'sleep', text: 'Lie down.' }]);
      if (c.id === 'sleep') break;
      continue;
    }
    talked.add(spot);
    if (spot === 'supper') {
      await supper(d, w, night);
      for (const m of recipeFor(w.tale)?.cooks ?? []) if (w.ours(m)) await d.walk(m, [SPOTS[m].at]);
      await d.look({ x: 9.5, y: 7.5 }, 0.83);
    } else if (spot === 'trunk') await trunk(d, w, night);
    else if (spot === 'taxi') await taxi(d, w, night);
    else if (spot === 'vell') await vell(d, w, night);
    else {
      const m = spot as Mate;
      await passedOver(d, w, m);
      await (night === 2 && ready(w, m) ? lastNight(d, w, m) : FIRESIDE[m][night](d, w));
    }
  }
  await voice(d, w, night);
}

async function vell(d: Director, w: World, night: number) {
  if (night === 0) { await d.say({ ...VELL, name: 'Osric Vell' }, 'Do you know what the hardest part was? It wasn’t the nineteen. It was that I started seeing everyone as a number between one and nineteen. The baker. Children. I’d catch myself.', w.has('cause') ? 'Look out for that. When it stops bothering you, stop.' : 'I’m glad you made me put it down. I’m not certain that I should be.'); return; }
  if (night === 1) { await d.say({ ...VELL, name: 'Osric Vell' }, 'So you’re one of theirs. I was reading names at a wall for nine years, and one of them had walked past me up the stairs.', 'What’s it like? No. Don’t tell me. I’ll know soon enough, I’m seventy-one.');
    if (!w.ours('ilyrene')) return;
    await d.say(null, 'Ilyrene has come up on the other side of him. She’s holding her notebook shut with both hands.');
    await d.say({ ...VELL, name: 'Osric Vell' }, 'I signed the letter, Ilyrene. The one that said “premature.” I’d read your thesis twice by then.');
    await d.say(as('ilyrene'), 'You were already using it.');
    const c = await d.choose({ ...VELL, name: 'Osric Vell' }, 'Yes.', [{ id: 'aloud', text: 'Say it properly, then. Whose work was it?' }, { id: 'leave', text: 'Leave it, both of you. Not tonight.' }]);
    if (c.id === 'aloud') { w.regard('ilyrene', 2); await d.say({ ...VELL, name: 'Osric Vell' }, 'It was hers. The road, the names, the count. All I ever added was the nineteen.'); await d.say(as('ilyrene'), 'Thank you. I’m going to go and stand over there and be furious for a while. It’s much better than the other thing.'); }
    else { w.regard('ilyrene', -1); await d.say(as('ilyrene'), 'No. Quite. It’s only been eleven years.'); }
    return;
  }
  await d.say({ ...VELL, name: 'Osric Vell' }, 'I’ve had an idea, and I don’t care for it. A train needs somebody to drive it. The one who does it now was never asked.');
  const c = await d.choose({ ...VELL, name: 'Osric Vell' }, 'If he were relieved, the line could let them off a few at a time. It would take a good while. It would take somebody with nowhere better to be.', [{ id: 'yes', text: 'Would you do it?' }, { id: 'no', text: 'You’ve done enough with trains.' }]);
  if (c.id === 'yes') { w.flag('vell-relief'); await d.say({ ...VELL, name: 'Osric Vell' }, 'I’d like to hear the names again. All of them, this time, and have them answer.'); } else await d.say({ ...VELL, name: 'Osric Vell' }, 'Yes. That’s fair.');
}

async function away(d: Director, w: World, lastNight: boolean) {
  w.grow(await d.grow());
  await setOut(d, w);
  await d.gather();
  await d.look({ x: 19.5, y: 10.5 }, 0.75);
  await d.cue('doors');
  await d.departures('FARRAGUT NORTH', lastNight ? ['8:47   LAST TRAIN'] : []);
  await d.say(null, lastNight
    ? 'Two notes. You know the way to Farragut North by now. It’s the small print you stand there reading. 8:47. Last train.'
    : 'Two notes, just like the doors in the crypt. The brown post has a name on it now. Farragut North.');
}

const campLead = (night: number) => (w: World, scene: string, exploring: boolean) => {
  if (!exploring) return '';
  if (scene === 'studio') return 'Go to the microphone to answer the caller. You can check the phone and case as often as you like.';
  if (night < 2 && !recipeFor(w.tale) && !w.has('skip-pot-' + night) && availableRecipes(w).length) return 'Talk to a companion, then check the fire to cook together. You can also visit the taxi and your trunk before you lie down.';
  if (night === 2 && recipeFor(w.tale) && !w.has('supper-packed') && !w.has('supper-shared')) return 'There’s one helping left by the fire. Decide who should have it before you lie down.';
  return 'Talk to your companions, check your trunk or visit the taxi. Lie down when you’re ready to leave camp.';
};

export const SIDING: Record<'first' | 'second' | 'third', Chapter> = {
  first: {
    id: 'siding', title: 'The Siding', place: 'Between stops', lead: campLead(0),
    async play(d, w) {
      const late = (['maren', 'brannoch', 'grukka', 'pip'] as const).filter((m) => w.bond(m).standing === 'unmet');
      for (const m of late) w.bond(m).standing = 'camp';
      await camp(d, w, 0, 'Past the doors there isn’t a city yet. There’s forest floor, and a strip of yellow paint, and a brown pylon with nothing to say. Somebody has left a fire burning in a brazier. Somebody has left a taxi.', late);
      await invitation(d, w);
      await chorus(d, w, { grukka: 'You didn’t sleep.', pip: 'Did you sleep? You didn’t sleep. I notice who sleeps, it’s professional.', maren: 'You were up all night. Next time, wake me. We’ll split it.' }, 1);
      await away(d, w, false);
    },
  },
  second: {
    id: 'siding-2', title: 'What You Are', place: 'Between stops', lead: campLead(1),
    async play(d, w) {
      await camp(d, w, 1, 'The fire’s still going. It burns the same three logs. You’ve been told tonight that you’re dead, and everybody is being very careful about where they put their cups down.');
      w.grow(await d.grow());
      await studio(d, w);
      await d.departures('GEORGETOWN');
      await d.look({ x: 19.5, y: 10.5 }, 0.75);
      await d.say(null, 'In the morning the pylon has a name on it. GEORGETOWN. Denise’s map says there isn’t a station at Georgetown.');
    },
  },
  third: {
    id: 'siding-3', title: 'The Last Night', place: 'Between stops', lead: campLead(2),
    async play(d, w) {
      await camp(d, w, 2, 'It’s the same fire. There are fewer trees than there were, and more platform.');
      for (const m of w.mates.filter((x) => w.trusts(x))) w.find(m, KEEPSAKES[m], BOONS[KEEPSAKES[m]]!.name);
      if (w.mates.some((x) => w.trusts(x))) await d.say(null, 'In the morning some of them have hold of a thing they didn’t have last night, and won’t say where it was. The line keeps what people leave. Tonight it seems to be giving some of it back.');
      if (!w.has('hands') && w.ours('ilyrene')) { w.flag('hands'); await d.say(as('ilyrene'), 'One thing, before we go. The line only carries people nobody is holding on to. If somebody puts a hand in the door, and means it, it can’t close. It’ll want more than one hand. It’s a heavy door.'); }
      await away(d, w, true);
    },
  },
};
