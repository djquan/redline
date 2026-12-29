import { barleyWaiting, harvest, packet } from './barley';
import { enrolled, secondLesson, student } from './night-class';
import { BESIDE_SMITH, CAMP_DETAILS, type CampDetail, MORNING_MARK, SLATE, WALL } from '../world/camp';
import { bedtime, firstBed, lodgers } from './bedtime';
import { TRUNK, trunk, trunkLabel } from './bell-street';
import { invitation, studio } from './radio';
import { BOONS } from '../rules/boons';
import type { Hotspot } from '../game/explore';
import type { Chapter, Director } from './director';
import { bedStory, houseArtists, houseDrawing, type House } from './blue-house';
import { twoKnots } from './knots';
import { recipeFor } from './recipes';
import { availableRecipes, COOKS, FIRE, setSupper, supper, supperLabel } from './supper';
import { KEEPSAKES, morningFind, UNWRAP } from './gifts';
import { parcelWaiting, taxi } from './taxi';
import { FIRESIDE, lastNight } from './fireside';
import { passedOver, ready } from './hearts';
import { VELL, VOICE, as, chorus, setOut, only, spoken } from './people';
import { MATES, type Mate, type World, firstName, namesOf } from './world';

const SPOTS: Record<Mate, Required<Pick<Hotspot, 'at' | 'facing'>>> = {
  maren: { at: WALL, facing: { x: 8, y: 7 } }, brannoch: { at: { x: 9, y: 5 }, facing: { x: 9, y: 7 } }, grukka: { at: { x: 6, y: 10 }, facing: { x: 9, y: 7 } },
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
const DECLINED: Partial<Record<Mate, string>> = {
  maren: 'You left me to it. So did Hob. Put the chairs up all around me, swept the floor, and left me sitting there. I got the message.',
  brannoch: 'You were right to leave me there. He finished the broth. Asked for another bowl, clear as anything. Hob’s sitting with him now.',
  grukka: 'You said you’d rather I didn’t walk with you. I took the ridge. Lovely view of the back of your head.',
  pip: 'I came in by the third step. I’ve kept both hands in my pockets since I got here. You can ask anyone.',
};
/** The voice makes its case, and you say whether you'll take it up. */
async function voice(d: Director, w: World, night: number) {
  if (night === 0) {
    await d.say(null, (w.mates.length ? 'The talk dies down. ' : '') + 'You close your eyes. You count a hundred breaths in the dark before you realize you’ve been counting somebody else’s.');
    await d.say(VOICE, 'This train is holding. We apologize for the inconvenience.');
    await d.say(null, w.has('names-read') ? 'The same voice that thanked Tomas and the sisters for riding. Nobody else stirs.' : 'It’s a pleasant voice, from slightly above you. Nobody else stirs.');
    const { aboard } = w.tale;
    await d.say(VOICE, 'Mr. Vell’s figures are correct. When every seat is taken, this train will run through to the end of the line. All passengers may leave there.', `Anyone who dies near the line boards at once. ${aboard === 0 ? 'No one has' : aboard === 1 ? 'One passenger has' : `${spoken(aboard)} passengers have`} boarded since you arrived.`);
  }
  if (night === 1) {
    await d.say(VOICE, 'You were asleep when you boarded. You had a seat. You got up.');
    w.flag('own-seat');
    await d.say(VOICE, 'One of the empty seats is yours. It’s being held for you. There is no hurry.');
  }
  if (night === 2) await d.say(VOICE, `This is the last train. There ${w.seats === 1 ? 'is one empty seat' : `are ${w.seats} empty seats`}.`);
  const cause = w.has('cause'), needed = w.seats - Number(w.has('own-seat'));
  const asked = w.has('asked-voice');
  const question = night === 0
    ? `${spoken(w.seats)} seats are still empty. Will you ${cause ? 'keep helping' : 'help'} us fill them?`
    : w.full ? 'Will you be taking your seat?' : cause ? 'Will you still be assisting us?' : 'Would you like to assist?';
  const c = await d.choose(VOICE, question, [
    { id: 'lie', text: !asked ? 'How do I know you’re telling the truth?' : night === 1 ? 'You said you practice. Can I hear it?' : 'Who says “Welcome home” to you?', why: cause ? 'Keep your promise for now' : 'Leave your answer open' },
    ...only(!cause && needed > 0, { id: 'yes', text: `${spoken(needed)} ${needed === 1 ? 'life' : 'lives'} to let forty-one thousand go free. I’ll do it.`, why: 'Fill the train', tone: 'blood' as const }),
    ...only(cause, { id: 'out', text: 'No. I take back my promise. Nobody else dies for this.' }),
    ...only(cause, { id: 'still', text: 'I said I’d fill the train. I will.' }),
    ...only(!cause, { id: 'no', text: 'I’ll find another way to let them off.' }),
  ]);
  if (c.id === 'lie') {
    if (w.once('asked-voice')) await d.say(VOICE, 'I give the time, the destination and the side on which the doors will open. People step out into the dark on my say-so.', 'At the last stop I’m supposed to say, “Welcome home.” I practice it every night.');
    else if (night === 1) {
      await d.say(VOICE, 'Welcome ho—');
      await d.say(null, 'A click. Then the sound of someone taking a very deep breath.');
      await d.say(VOICE, 'Welcome home. Was that too loud? I’ve always had a platform full of people to talk to. I don’t get much practice at one.');
    } else {
      w.flag('voice-home');
      await d.say(VOICE, 'I beg your pardon?', 'Please stand clear. I’m going to need a minute.');
    }
  }
  if (c.id === 'yes') { w.flag('cause'); w.did('You agreed to fill the train.'); await d.say(VOICE, 'Thank you.', 'Please choose carefully. I have to say each name.'); }
  if (c.id === 'no') await d.say(VOICE, 'We hope you do. Doors are closing.');
  if (c.id === 'still') await d.say(VOICE, 'Yes. You did.');
  if (c.id === 'out') { w.unflag('cause'); w.did('You turned back from filling the train.'); await d.say(VOICE, 'I understand. A lot of people get off here.'); }
}

const PARTING: Record<Mate, CampDetail> = {
  maren: 'saved-place', brannoch: 'washed-cup', grukka: 'grukka-trail', pip: 'returned-things', fizzwick: 'verse-nine', ilyrene: 'crossed-name',
};
const MEMORIAL: Record<Mate, CampDetail | 'check-pockets'> = {
  maren: 'fallen-shield', brannoch: 'two-cups', grukka: 'burnt-stew', pip: 'check-pockets', fizzwick: 'silent-lute', ilyrene: 'method-page',
};

async function detail(d: Director, item: CampDetail, line: string) {
  const { x, y, rise, wide } = CAMP_DETAILS[item];
  // At the isometric pitch the sight line meets the floor behind a raised subject.
  await d.look({ x: x - rise * 0.455, y: y - rise * 0.455 }, wide);
  await d.say(null, line);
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
async function partings(d: Director, w: World, leaving: Mate[]) {
  for (const m of leaving) {
    await detail(d, PARTING[m], LEFT[m]);
    w.part(m, 'gone'); w.did(`${firstName(m)} left you.`);
  }
}

const EMPTY: Record<Mate, string> = {
  maren: 'There’s a shield lying face down by the fire. Nobody wants to be the one who picks it up.', brannoch: 'Somebody has put out two cups, from habit, and there’s nobody left whose habit it was.',
  grukka: 'There’s a stew on. It’s burnt. None of you knows how she did it.', pip: 'Everybody still has everything they came with. People keep checking their pockets, and looking sorry.',
  fizzwick: 'It’s quiet. You’d all asked him for that, at one time or another.', ilyrene: 'Her notes are stacked under a stone. The top page says “Method,” and there’s a coffee ring on it, still wet.',
};
/** The others have had time to think about what they saw. */
async function shadow(d: Director, w: World, night: number, paid?: Mate) {
  if (paid) {
    const item = MEMORIAL[paid];
    if (item === 'check-pockets') {
      const witness = w.mates.includes('brannoch') ? 'brannoch' : w.mates[0];
      if (witness) {
        const { x, y } = SPOTS[witness].at;
        await d.look({ x, y }, 0.25);
      } else await d.look({ x: 6.5, y: 9.5 }, 0.66);
      await d.showObject(item, true);
      await d.say(null, EMPTY[paid]);
      await d.showObject(item, false);
    } else await detail(d, item, EMPTY[paid]);
    if (item === 'burnt-stew') await d.showObject(item, false);
    await d.look({ x: 9.5, y: 7.5 }, 0.83);
    const responses: Partial<Record<Mate, string>> = {
      maren: 'I’ll take first watch. I’ll take all of them. I want to know where you are.',
      brannoch: `I said a few words for ${firstName(paid)}. I’d have liked to have had something to bury.`,
      pip: 'I’m sleeping over there. It isn’t personal. It’s a bit personal.',
      grukka: 'I’ve hidden the food. You’ll get yours. I’ll be handing it to you.',
      fizzwick: 'I’m not singing tonight. Don’t ask me.',
      ilyrene: 'I’ve been trying to work out what I’d have needed to be worth, for you to point at somebody else.',
    };
    const partner = w.knotPartner(paid);
    if (partner) delete responses[partner];
    await chorus(d, w, responses, partner ? 1 : 2, m => ({ ...as(m), acting: { companion: m, moment: 'part' } }));
  }
  if (night === 2 && (w.has('street-names') || w.has('stood-aside') || w.has('street-blood'))) await chorus(d, w, w.has('street-names')
    ? { maren: 'You asked them their names. I never did that. I don’t know if it’s better.', brannoch: w.has('miriam-read') ? 'I’ve been saying them over. I get as far as Miriam, and I keep having to start again.' : 'Stay a minute. I’m saying the names over. I’d like somebody to hear me.', grukka: 'You looked at every one. Good. If you’d looked away, I’d have gone.', pip: w.has('miriam-read') ? 'She showed you how the rake works. I keep thinking about that rake.' : 'Had to put my hands in my pockets. I kept reaching for your list.', fizzwick: w.has('carol-read') ? 'Whitlock with an H. I’ve put the H in.' : 'I’ve got the names. I don’t know what to do with the rest of the page.', ilyrene: 'We’re very close to the number. I’d like somebody to stop me finding that satisfying.' }
    : w.has('stood-aside') ? { maren: 'I watched your hands. All that time I thought you were waiting for a clear shot.', brannoch: 'I went back down after and closed their eyes. Somebody should have.', grukka: 'You don’t watch a thing like that. You’re in it or you stop it.', pip: 'I’d have liked you to do something. I don’t even mind what.', fizzwick: 'There’s no part in the song for somebody who just stood there. I’ve looked.', ilyrene: 'It’s a curious position, isn’t it. Not wanting to have an opinion.' }
      : { maren: 'I keep hearing the captain beg her to get behind the car.', brannoch: 'I’ve washed my hammer three times.', grukka: 'We hunted people who’d nowhere to go. I’ll carry it. I won’t call it anything else.', pip: 'It was a golf club. He came at us with a golf club.', fizzwick: 'I’ve tried it in a major key. It’s worse.', ilyrene: 'The figures are improving. Listen to me. The figures.' });
}

async function blueHouse(d: Director, w: World, art: House) {
  const [a, b] = art.pair, names = namesOf(art.pair), acting = { artists: art.pair };
  // The bridge confession can send Brannoch home after the slate has already appeared.
  const here = art.pair.filter(m => w.ours(m));
  const together = here.length === 2;
  if (together) {
    await d.look(SLATE, 0.48, { acting });
    await d.say(null, `While you were away, ${names} lost each other in the trees. They’ve drawn a blue house on a slate. IF WE GET SPLIT UP, MEET HERE.`);
    await d.say({ ...as(a), to: as(b), acting }, art.lines[0]);
    await d.say({ ...as(b), to: as(a), acting }, art.lines[1]);
  } else {
    await d.showObject('house-smudge', true);
    await d.look(SLATE, 0.32, { acting: 'blue-slate' });
    await d.say(null, `A blue house on a slate. IF WE GET SPLIT UP, MEET HERE. ${names} signed it with their initials. Somebody started rubbing them out and stopped at the B.`);
  }
  await d.showObject('house-request', true);
  await d.look(SLATE, 0.32, { acting: 'blue-slate' });
  await d.say(null, 'A little rake appears beside the house, one tooth at a time. In a child’s hand, “M ST. ROOM FOR US?”');
  const c = await d.choose(together ? { ...as(a), acting } : null, together ? 'Here. What shall we draw back?' : 'There’s still a little chalk.', [
    { id: 'house-path', text: 'A path to M Street.', why: 'Offer shelter to both towns' },
    { id: 'house-light', text: together ? 'A light in your window.' : 'Leave a light on for Brannoch.', why: namesOf(here) + (together ? ' will both approve' : ' will approve') },
  ]);
  w.flag(art.signature);
  const light = c.id === 'house-light';
  const mark = light ? 'house-light' : 'house-path';
  w.flag(mark);
  if (!together) {
    if (light) await d.showObject('house-smudge', false);
    else w.flag('house-smudged');
  }
  await d.showObject(mark, true);
  await d.look(SLATE, 0.32, { acting: 'blue-slate' });
  if (light) {
    for (const artist of here) w.regard(artist, 1);
    w.did(`You left a light on for ${names} in the little blue house.`);
    await d.say(null, together ? 'A square of yellow in the window. Two little blue faces appear beside it, drawn by two quite different hands.'
      : 'You put a light in the window. For good measure, you put the B back too.');
  } else {
    w.did(`${names} drew a place to meet. Find the girl with the rake on M Street to finish the path.`);
    await d.say(null, 'Your line runs off the edge. You pocket the blue chalk. Somebody on M Street will have to draw the other end.');
  }
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
}

function slateLabel(w: World, drawing: House) {
  if (!w.has('house-light')) return 'Unfinished path';
  return drawing.pair.every(m => w.ours(m)) ? 'Name the house' : 'Still lit';
}

async function lastSlate(d: Director, w: World, drawing: House) {
  const [a, b] = drawing.pair;
  const together = w.ours(a) && w.ours(b);
  const acting = { artists: drawing.pair };
  const close = () => d.look(SLATE, 0.32, { acting: 'blue-slate' });
  if (!w.has('house-light')) {
    await close();
    await d.say(null, 'You try to draw a little more road. It goes over the edge of the slate, across your palm and stops at your wrist. The chalk’s all gone.');
    w.flag('chalk-spent');
  } else if (!together) {
    const left = drawing.pair.find(m => w.ours(m));
    if (left) {
      const missing = left === a ? b : a;
      const died = w.bond(missing).standing === 'dead';
      await d.showObject(died ? 'house-curtains' : 'house-note', true);
      await close();
      if (died) {
        await d.say(null, `${firstName(left)} has drawn the curtains. Through a gap you can still see the light. Someone’s been over ${firstName(missing)}’s initial in fresh chalk.`);
      } else {
        const note = left === 'maren' && missing === 'brannoch' && w.has('bridge-told')
          ? 'Brannoch. The fire’s yours tonight. I’ll take my watch down by the tracks.'
          : `${firstName(missing)}, knock twice when you get in. I want to know you made it.`;
        await d.say(null, `${firstName(left)} leaves a note under the little door. “${note}”`);
      }
    } else {
      await close();
      await d.say(null, `The initials are still there. ${namesOf(drawing.pair)}. When you put a finger to the window, you can feel the heat of the fire inside.`);
    }
  } else {
    const [left, right] = drawing.addresses;
    await d.look(SLATE, 0.48, { acting });
    await d.say(null, `${namesOf(drawing.pair)} mean to write to each other if the train separates them. They’ve agreed on the house. They’re stuck on the address.`);
    await d.say({ ...as(a), to: as(b), acting }, left.line);
    await d.say({ ...as(b), to: as(a), acting }, right.line);
    const c = await d.choose({ ...as(a), acting }, 'You lit the window. What do we put on the brass plate?', [
      { id: 'house-left', text: left.name, why: firstName(a) + '’s suggestion' },
      { id: 'house-right', text: right.name, why: firstName(b) + '’s suggestion' },
    ]);
    const address = c.id === 'house-left' ? left.name : right.name;
    w.flag(c.id);
    w.did(`You can write to ${namesOf(drawing.pair)} at ${address}, the Siding.`);
    await d.showObject(`house-address:${address}`, true);
    await close();
    await d.say(null, `“${address}, the Siding.” You try it with an empty envelope. Halfway under the door, someone takes it from you.`);
  }
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
}

async function camp(d: Director, w: World, night: 0 | 1 | 2, title: string, late: readonly Mate[] = []) {
  await d.scene('siding', 'night', 'solo');
  const leaving = MATES.filter(m => w.fedUp(m));
  const paid = night === 1 ? MATES.find(m => w.has(`paid-${m}`)) : undefined;
  const sheltered = night === 2 && w.has('house-open');
  await d.crowd([...campers(w).filter(({ id }) => !leaving.includes(id)), ...(sheltered ? lodgers : [])]);
  if (night > 0 && !leaving.includes('brannoch') && paid !== 'brannoch') await d.showObject('camp-cups', true);
  for (const m of leaving) await d.showObject(PARTING[m], true);
  if (paid && paid !== 'pip') await d.showObject(MEMORIAL[paid], true);
  if (night === 2) {
    await d.showObject('siding-platform', true);
    if (barleyWaiting(w.tale)) await d.showObject('barley-bag', true);
    await d.departures('LAST TRAIN');
  }
  if (night === 0) await d.look({ x: 15.35, y: 7.65 }, 1.47);
  else if (night === 1) await d.look({ x: 9.5, y: 7.5 }, 0.64);
  else await d.look({ x: 12, y: 9 }, 1.14);
  await d.say(null, title);
  await d.look({ x: 9.5, y: 7.5 }, 0.83);
  for (const m of late) await d.say(as(m), (w.has('declined-' + m) ? DECLINED : LATE)[m]!);
  await partings(d, w, leaving);
  if (leaving.length && !paid) await d.look({ x: 9.5, y: 7.5 }, 0.83);
  await shadow(d, w, night, paid);
  await twoKnots(d, w, { leaving });
  if (night === 1 && w.sparks.includes('pip') && w.sparks.includes('ilyrene')) { await d.say(as('pip'), 'Can I ask you something? Did you get told you were funny, too?'); await d.say(as('ilyrene'), 'I was told I was right. At some length. I see. This is a survey.'); }
  const artists = night === 1 ? houseArtists(w) : undefined;
  const kept = night === 2 ? houseDrawing(w.tale) : undefined;
  const drawing = artists ?? kept;
  if (drawing) await d.showObject(`blue-house:${drawing.pair[0]}:${drawing.pair[1]}`, true);
  if (kept) {
    if (w.has('house-smudged')) await d.showObject('house-smudge', true);
    await d.showObject('house-request', true);
    await d.showObject(w.has('house-light') ? 'house-light' : 'house-path', true);
  }
  const talked = new Set<string>();
  const knewOnArrival = w.has('bridge-forgiven');
  for (;;) {
    const label = !talked.has('trunk') && trunkLabel(w, night);
    const pot = supperLabel(w, night, talked);
    if (pot) await setSupper(d, w, true);
    const shared = night === 1 && !knewOnArrival && w.has('bridge-forgiven') && w.ours('maren') && w.ours('brannoch');
    const place = (m: Mate) => shared && m === 'maren'
      ? { at: BESIDE_SMITH, facing: SPOTS.brannoch.at, footprint: [BESIDE_SMITH] } : SPOTS[m];
    if (shared) await d.showObject('shared-log', true);
    const picture = kept && bedStory(w.tale);
    const slate = picture ? { id: 'ruth', label: 'Ruth’s drawing', done: talked.has('ruth') }
      : { id: 'house', label: kept ? slateLabel(w, kept) : 'Blue house', done: sheltered || talked.has('house') };
    const spot = await d.roam([
      ...(night === 2 && (barleyWaiting(w.tale) || w.has('sow-siding')) ? [{ ...packet, done: w.has('sow-siding') }] : []),
      ...(sheltered ? [{ ...firstBed, done: talked.has(firstBed.id) }] : []),
      ...(drawing ? [{ ...slate, model: 'blue-house', at: SLATE, height: 2.65, footprint: [SLATE] }] : []),
      ...(label ? [{ id: 'trunk', label, at: TRUNK }] : []),
      ...(pot ? [{ id: 'supper', label: pot, at: FIRE, gatherAt: [{ x: 8, y: 9 }], footprint: [FIRE, ...COOKS], height: 3.1, purpose: 'lead' as const }] : []),
      ...w.mates.map((m) => ({ id: m, label: firstName(m), look: as(m).look, ...place(m), done: talked.has(m) })),
      ...(night === 1 && enrolled(w) ? [{ ...student, done: talked.has(student.id) }] : []),
      ...(w.has('vell-spared') && !w.dead('vell') ? [{ id: 'vell', done: talked.has('vell'), label: 'Osric Vell', at: { x: 17, y: 11 }, look: VELL.look, facing: { x: 9, y: 7 } }] : []),
      ...(w.has(`taxi-${night}`) || talked.has('taxi') ? [] : [{ id: 'taxi', label: parcelWaiting(w) ? 'A parcel in the taxi' : 'The horseless carriage', at: { x: 17, y: 6 } }]), { id: 'rest', label: 'Lie down', purpose: 'exit', at: { x: 2, y: 8 } },
    ]);
    if (shared) await d.showObject('shared-log', false);
    if (spot === 'rest') {
      const waiting = w.mates.filter((m) => !talked.has(m));
      if (!waiting.length) break;
      const cook = !talked.has('supper') && night < 2 && !recipeFor(w.tale) && availableRecipes(w).length > 0;
      const c = await d.choose(null, `${waiting.length === 1 ? `${firstName(waiting[0]!)} is` : waiting.length === 2 ? `${waiting.map(firstName).join(' and ')} are` : 'Some of the others are'} still up, and it’s a long way to morning.`, [
        { id: 'stay', text: 'Sit up a while longer.', ...(cook ? { why: pot ? 'Cook together at the fire' : 'Talk to a companion to cook together' } : {}) },
        { id: 'sleep', text: 'Lie down.', why: 'End the evening' },
      ]);
      if (c.id === 'sleep') break;
      continue;
    }
    talked.add(spot);
    if (spot === 'house' && artists) await blueHouse(d, w, artists);
    else if (spot === packet.id) await harvest(d, w, SPOTS.fizzwick.at);
    else if (spot === student.id) await secondLesson(d, w);
    else if (spot === firstBed.id) await bedtime(d, w);
    else if (spot === 'ruth') {
      await d.look(SLATE, 0.32, { acting: 'blue-slate' });
      await d.say(null, picture === 'bed-wolf'
        ? 'Ruth’s drawn the wolf at Forest Glen. You can tell how quiet he’s being by the size of the last O.'
        : 'Shady Grove. Ruth’s saving a seat for the little oak. You can see her waving it over with the rake.');
      await d.look({ x: 9.5, y: 7.5 }, 0.83);
    } else if (spot === 'house' && kept) await lastSlate(d, w, kept);
    else if (spot === 'supper') {
      await supper(d, w, night, talked);
      for (const m of recipeFor(w.tale)?.cooks ?? []) if (w.ours(m)) await d.walk(m, [place(m).at]);
      await d.look({ x: 9.5, y: 7.5 }, 0.83);
    } else if (spot === 'trunk') await trunk(d, w, night);
    else if (spot === 'taxi') {
      const gift = await taxi(d, w, night);
      if (gift) {
        const { friend, id } = gift;
        const { x, y } = place(friend).at;
        await d.look({ x: x + 0.5, y: y + 0.5 }, 0.36);
        await d.say(as(friend), UNWRAP[id][friend]!);
      }
      await d.look({ x: 11.5, y: 7.5 }, 1.18);
    } else if (spot === 'vell') await vell(d, w, night);
    else {
      const m = spot as Mate;
      await passedOver(d, w, m);
      if (night === 2 && m === 'grukka' && w.has('fed-pack') && w.once('little-onions')) {
        await d.say(as(m), 'You ever tell my sister those onions are my favourite, I’ll deny it.');
      }
      await (night === 2 && ready(w, m) ? lastNight(d, w, m, place(m).at) : FIRESIDE[m][night](d, w));
    }
  }
  await voice(d, w, night);
}

async function vell(d: Director, w: World, night: number) {
  const osric = { ...VELL, name: 'Osric Vell', acting: 'names-at-the-wall' as const };
  if (night === 0) {
    if (enrolled(w)) await d.say(osric, 'Ellis has asked what to do if he’s late for class tomorrow. He’s got a shift to finish. He hasn’t missed a day in ninety years.', 'I said we’d wait.');
    else if (w.has('names-spared')) await d.say(osric, 'Did you hear Lisbet on the stairs? Tomas kept apologizing. Holding the two of them up. She said, “We’ve got all night.”', 'Nine years I’ve been at this. I’d forgotten you could give somebody all night.');
    else if (w.has('names-read')) await d.say(osric, 'Ede and Lisbet. You said their names together, just as they asked. I thought that would be enough.', 'Now I’m lying here trying to remember if there were two seats left side by side.');
    else await d.say(osric, 'Do you know what the hardest part was? It wasn’t the nineteen. It was that I started seeing everyone as a number between one and nineteen. The baker. Children. I’d catch myself.', 'I’m glad you made me put it down. I’m not certain that I should be.');
    return;
  }
  if (night === 1) { await d.say(osric, 'So you’re one of theirs. I was reading names at a wall for nine years, and one of them had walked past me up the stairs.', 'I’d like to ask you what it’s like. But I’m seventy-one, and I can wait.');
    if (!w.ours('ilyrene')) return;
    const dean = { ...osric, acting: 'notebook' as const };
    const scholar = { ...as('ilyrene'), acting: 'notebook' as const };
    await d.look({ x: 17, y: 11 }, 0.6, { acting: 'notebook' });
    await d.say(null, 'Ilyrene has come up on the other side of him. She’s holding her notebook shut with both hands.');
    await d.say(dean, 'I signed the letter, Ilyrene. The one that said “premature.” I’d read your thesis twice by then.');
    await d.say(scholar, 'You were already using it.');
    const c = await d.choose(dean, 'Yes.', [{ id: 'aloud', text: 'Say it properly, then. Whose work was it?' }, { id: 'leave', text: 'Leave it, both of you. Not tonight.' }]);
    if (c.id === 'aloud') {
      w.flag('vell-credit'); w.regard('ilyrene', 2);
      await d.say(dean, 'Ilyrene Vash discovered the crossing. I struck her name off the paper and put mine on it.');
      await d.say({ ...scholar, acting: 'in-ink' }, 'Write that down, please. In ink. I have a student who ought to see it.');
      await d.look({ x: 17, y: 11 }, 0.6, { acting: 'signature' });
      await d.say(null, 'He signs the page. Ilyrene waits for the ink to dry before she closes the book. Neither of them moves away.');
    }
    else { w.regard('ilyrene', -1); await d.say(scholar, 'No. Quite. It’s only been eleven years.'); }
    return;
  }
  await d.say(osric, 'I’ve had an idea, and I don’t care for it. A train needs somebody to drive it. The one who does it now was never asked.');
  const c = await d.choose(osric, 'If he were relieved, the line could let them off a few at a time. It would take a good while. It would take somebody with nowhere better to be.', [{ id: 'yes', text: 'Would you do it?' }, { id: 'no', text: 'You’ve done enough with trains.' }]);
  if (c.id === 'yes') { w.flag('vell-relief'); await d.say(osric, 'I’d like to hear the names again. All of them, this time, and have them answer.'); } else await d.say(osric, 'Yes. That’s fair.');
}

async function away(d: Director, w: World, lastNight: boolean) {
  w.grow(await d.grow());
  await setOut(d, w);
  await d.gather();
  await d.look({ x: 19.31, y: 10.31 }, 0.52);
  await d.cue('doors');
  await d.departures('FARRAGUT NORTH', lastNight ? ['8:47   LAST TRAIN'] : []);
  await d.say(null, lastNight
    ? 'Two notes. You know the way to Farragut North by now. It’s the small print you stand there reading. 8:47. Last train.'
    : 'Two notes, just like the doors in the crypt. The brown post has a name on it now. Farragut North.');
}

const campLead = (night: number) => (w: World, scene: string, exploring: boolean) => {
  if (!exploring) return '';
  if (scene === 'studio' && w.has('stone-back')) return 'Take the stone straight to the microphone to read it on air, or call Mr Saye in private.';
  if (scene === 'studio') return 'Go to the microphone to answer the caller. You can check the phone and case as often as you like.';
  if (night === 1 && enrolled(w) && !w.has('sketch-pupil') && !w.has('sketch-tutor')) return 'Ellis brought a pencil. Find him by the taxi for his second lesson before you lie down.';
  const recipe = recipeFor(w.tale);
  if (night === 1 && recipe && !w.has('late-supper') && !w.has('supper-lesson')) {
    return `There’s room for one more line on the recipe for ${recipe.name.toLowerCase()}. Choose “${recipe.pan ? 'Tend the pan' : 'Tend the pot'}” at the fire.`;
  }
  if (night < 2 && !recipe && !w.has('skip-pot-' + night) && availableRecipes(w).length) return 'Talk to a companion, then check the fire to cook together. You can also visit the taxi and your trunk before you lie down.';
  if (night === 2 && barleyWaiting(w.tale)) return 'Look for An’s paper bag by the yellow line before you lie down.';
  if (night === 2 && recipe && !w.has('supper-packed') && !w.has('supper-shared')) return 'There’s one helping left by the fire. Decide who should have it before you lie down.';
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
      await d.showObject('siding-dawn', true);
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
      await d.showObject('siding-dawn', true);
      await d.departures('GEORGETOWN');
      await d.look({ x: 19.31, y: 10.31 }, 0.52);
      await d.say(null, 'In the morning the pylon has a name on it. GEORGETOWN. You remember what Denise said. “We don’t have a stop there.”');
    },
  },
  third: {
    id: 'siding-3', title: 'The Last Night', place: 'Between stops', lead: campLead(2),
    async play(d, w) {
      await camp(d, w, 2, 'It’s the same fire. There are fewer trees than there were, and more platform.');
      await d.showObject('siding-dawn', true);
      await d.look({ x: 9.6, y: 7.25 }, 0.72);
      const found: Mate[] = [];
      for (const m of w.mates.filter((x) => w.trusts(x))) {
        const keepsake = KEEPSAKES[m];
        if (!w.tale.finds[m]?.includes(keepsake)) found.push(m);
        w.find(m, keepsake, BOONS[keepsake]!.name, 'narrated');
      }
      for (let i = 0; i < found.length; i += 2) {
        const keepsakes = found.slice(i, i + 2);
        const rise = keepsakes.includes('ilyrene') ? 0.65 : 0.46;
        await d.look({ x: MORNING_MARK.x - rise, y: MORNING_MARK.y - rise }, 0.245, { keepsakes, pending: found.slice(i) });
        await d.say(null, (i === 0 ? 'At dawn the line starts giving things back. ' : '') + keepsakes.map(m => morningFind(w, m)).join(' '));
      }
      if (found.length) await d.look({ x: 9.6, y: 7.25 }, 0.72);
      if (!w.has('hands') && w.ours('ilyrene')) { w.flag('hands'); await d.say(as('ilyrene'), w.full ? 'One seat left. The train will run straight through. There won’t be time to hold the doors.' : 'Before we go. I ran the numbers twice. You can hold the doors open, but you’ll need four other people to put their hands in with yours.'); }
      await away(d, w, true);
    },
  },
};
