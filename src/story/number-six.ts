import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import { drawWelcome, welcome } from './welcome';
import { atBreakfast, carriedLetter } from './paper-birds';
import type { Cast } from '../rules/monster';
import { BOONS } from '../rules/boons';
import type { Bystander, Chapter, Director, Speaker } from './director';
import { NILES } from './long-table';
import { ADA } from './other-side';
import { TRAVELLER, WORKER, as, chorus, only } from './people';
import type { World } from './world';

export const CITY_ACT = 'Act III · The Unfinished City';

export const SYLVIE: Required<Speaker> = {
  name: 'Sylvie Bell', look: { ...TRAVELLER, cloth: '#318781', hair: '#33242b', accent: '#ffe497', features: ['braids', 'kettle-apron'] },
};
export const ALBA: Required<Speaker> = {
  name: 'Alba Vidal', look: { ...WORKER, skin: '#af6b44', hair: '#252438', cloth: '#384454', accent: '#ff8540', features: ['hard-hat', 'radio-vest'] },
};

export function here(person: Required<Speaker>, id: string, x: number, y: number, faceX: number, faceY: number): Bystander & { id: string } {
  return { ...person, id: 'extra-' + id, at: { x, y }, facing: { x: faceX, y: faceY } };
}

export const BLUE_DOOR: Chapter = {
  id: 'plover-street', title: 'Notice to Quit', place: CITY_ACT,
  lead: w => w.has('plover-under') ? 'Follow the little staircase to the back of Number Six.' : 'Get Ada past the survey crew and home to her mother.',
  async play(d, w) {
    await d.scene('plover', 'dusk');
    const ada = here(ADA, 'ada', 9, 2, 11, 0), boss = here(ALBA, 'alba', 11, 2, 9, 2);
    const neighbors = [here({ name: 'A night nurse', look: { ...TRAVELLER, cloth: '#638fac', features: ['glasses'] } }, 'nurse', 5, 1, 9, 1),
      here({ name: 'A neighbor', look: { ...WORKER, cloth: '#df692c', features: ['beard'] } }, 'mir', 7, 2, 11, 2)];
    const crowd = [ada, boss, ...neighbors];
    const rig = { id: 'extra-jaw', look: MONSTER_LOOKS.excavator!, at: { x: 13, y: 5 }, facing: { x: 12, y: 9 } };
    await d.crowd([...crowd, rig]);
    await d.look({ x: 10.6, y: 0.3 }, 0.79);
    await d.say(null, 'Six houses left on Plover Street. Someone’s packed everything down to the doormats. Number Six still has its bunting up.');
    const stoop = { x: 10, y: 0.9 };
    await d.look(stoop, 0.62, { acting: 'ada-calls' });
    await d.say(ADA, 'Anchovy! You rotten old thing. See the cat on the step? That’s my house.');
    await d.say({ ...ALBA, to: ADA }, 'Behind the yellow line, love. I’ve fished that cat out of the hole twice today.');
    if (w.has('green-radio')) await d.say(null, 'You know that voice from the car radio. “Send the trucks down to Plover.” This is her street too.');
    await d.say(ALBA, 'Alba Vidal, Transit Authority. I need everybody out. We’ve got a train coming up through the street.');
    const question = await d.choose(ALBA, 'Need a truck? I’ve got one left.', [
      { id: 'through', text: 'A train coming up through the street?' },
      { id: 'where', text: 'Where are you taking the tenants?' },
      ...only(w.has('plover-knock'), { id: 'tenants', text: 'Sylvie Bell asked me to call the tenants together.', why: 'Three knocks under the door' }),
      ...only(w.has('plover-under'), { id: 'under', text: 'Quietly take Ada down the steps under the street.', why: 'Pip’s brass key' }),
    ]);
    if (question.id === 'under') {
      w.flag('back-stair');
      await d.say(null, 'Down fourteen steps. Right at a row of gas meters. Up thirteen. A cat’s paw hooks the bottom of the cellar door and pulls.');
    } else {
      if (question.id === 'tenants') {
        w.flag('neighbors-called');
        await d.look({ x: 5, y: 1 }, 0.48, { acting: 'nurse-chair' });
        await d.say(null, 'The night nurse whistles through her teeth. Upstairs windows fly open. Someone sends down a chair on a rope.');
      } else if (question.id === 'where') {
        w.flag('knows-shelter');
        await d.say(ALBA, 'Union Market. I have a cot there myself. Bring a pillow if you can. We ran through those on Wednesday.');
      } else {
        await d.say(ALBA, 'Yes. Vertically. A week ago I could stand up straight in the tunnel. Now I have to crawl.');
      }
      await d.say(ALBA, 'Mrs Bell won’t go. Says her kid won’t know where to find her.');
      await d.say({ ...ADA, to: ALBA, acting: 'excuse-me' }, 'Excuse me. I’m her kid.');
      await d.look(stoop, 0.51, { photograph: [ADA.look], location: 'ada' });
      await d.say(null, 'Alba looks at Ada. Then at the school photograph clipped to her list. Then back at Ada.');
      await d.say({ ...ALBA, to: ADA, acting: 'ada-found' }, 'Oh, thank God. I’ve had four crews out looking for you.');
      await d.look(rig.at, 0.63, { acting: { rig: 'bite' } });
      await d.say(null, 'The shovel catches a kitchen beam. Six houses jump. Red clay squeezes out of the hinge.');
      const job = await d.choose({ ...ALBA, acting: { rig: 'blocked' } }, 'It’s got the foundations in its teeth. Help me get them free.', [
        ...only(w.has('hem-water'), { id: 'wash-jaw', text: 'Aim the hydrant hose at the hinge. Knock twice on the pipe.', why: 'Sylvie’s signal · save the truck' }),
        ...only(w.has('neighbors-called'), { id: 'line', text: 'Pass the emergency cable up through the windows. Pull together.' }),
        ...only(w.has('half-plan'), { id: 'brace', text: 'Brace the kitchen wall where the red pencil marks it.', why: 'Plan from the Siding' }),
        ...only(w.has('orange-union'), { id: 'break', text: 'Call Vera’s crew. They know how to stop a belt.' }),
        { id: 'key', text: 'Jam the clutch with the deed to the house.', check: { skill: 'thievery', dc: 20 } },
        { id: 'jaw', text: 'Take out the iron jaw.', why: w.party().length === 1 ? 'Fight the digging machine' : 'Fight the digging machine and its crew of bones' },
        { id: 'crane', text: 'Use the truck to pull it clear.', why: 'The neighbors will have to carry their belongings' },
      ]);
      if (job.id === 'jaw' || job.passed === false) {
        if (job.passed === false) await d.say(null, 'The clutch eats the bottom inch of the paper. Teeth break the surface of the road.');
        await d.say({ ...ALBA, acting: { rig: 'blocked' } }, 'Take my jumper cables. Hit the hinge with both clips at once. You’ve got fifteen feet of cable and that shovel reaches ten. Once the jaw goes, the whole rig stops.');
        await d.crowd([]);
        const crew: Cast[] = [
          { id: 'iron-jaw', feats: ['jumper-cables'], hpByParty: [17, 31, 40, 51] },
          { id: 'skeleton-guard', name: 'Pinion', combatOnly: true }, { id: 'archer-sentry', name: 'Rivet Gun', combatOnly: true },
          { id: 'skeleton-guard', name: 'Counterweight', round: 2 },
        ];
        await d.meet(crew);
        w.afterFight(await d.fight(crew, { kind: 'leader', id: 'foe-0' }));
        await d.crowd(crowd);
        w.flag('jaw-broken');
        await d.say(ALBA, 'Well. If the insurance man asks, that was here when we got here.');
      } else if (job.id === 'wash-jaw') {
        w.flag('washed-jaw');
        w.flag('crew-help');
        await d.cue('knock');
        await d.look(rig.at, 0.65, { acting: { rig: 'wash-jaw' } });
        await d.say(null, 'At two knocks the hose bucks. A plug of hard red clay shoots out of the hinge. The shovel springs open.');
        await d.say({ ...ALBA, acting: { rig: 'clear' } }, 'Somebody tell the driver he can keep his truck. And ask him for a towel.');
      } else if (job.id === 'crane') {
        w.flag('lost-truck');
        await d.look(rig.at, 0.65, { acting: { rig: 'crane' } });
        await d.say(null, 'The rig lets go. Somewhere down the street a rear axle snaps. The night nurse sits on her suitcase and takes off her good shoes.');
      } else {
        w.flag('crew-help');
        const method = job.id === 'break' || job.id === 'brace' || job.id === 'line' ? job.id : 'key';
        await d.look(rig.at, 0.65, { acting: { rig: method } });
        await d.say(null, job.id === 'line' ? 'The houses lean in toward each other. The cable comes taut. With a sound like a giant cork coming out, the foundations let go.'
          : job.id === 'break' ? 'Vera talks Alba through it over the radio. There’s a great clank. A small, tinny cheer.'
          : job.id === 'brace' ? 'The whole block shifts half an inch. The kitchen stays put. The teeth spring open.'
          : 'The seal catches between two gears. A yellow light blinks on the dashboard. OWNERSHIP DISPUTED.');
      }
      await d.say(w.has('jaw-broken') ? ALBA : { ...ALBA, acting: { rig: 'clear' } }, 'Go on. I’ll get the rest of the street packed. Come see me at the market after you’ve eaten.');
    }
    await d.scene('kitchen', 'night');
    const family = [here(ADA, 'ada', 6, 3, 7, 3), here(SYLVIE, 'sylvie', 7, 3, 6, 3)];
    await d.crowd(family);
    await d.look({ x: 6.6, y: 2.8 }, 0.61);
    await d.say({ ...SYLVIE, to: ADA, acting: { homecoming: 'shoes' } }, 'Take your shoes off. I just got that floor back.');
    await d.look({ x: 6.6, y: 3 }, 0.5, { acting: { homecoming: 'catch' } });
    await d.say(null, 'Ada gets one shoe off. Her mother has her by then.');
    if (w.has('half-note')) await d.say({ ...SYLVIE, acting: { homecoming: 'hold' } }, 'I got your note. I read it till the paper gave out. I’m sorry about the coffee.');
    if (w.has('back-stair')) {
      await d.look({ x: 6.6, y: 3 }, 0.5, { acting: { homecoming: 'tip' } });
      await d.say(null, 'The whole house pitches forward. A cable groans outside. The neighbors have got a line around the machine. The floor settles level again.');
    }
    await d.say({ ...SYLVIE, to: ADA, acting: { homecoming: 'hold' } }, 'I was going to be very cross with you.');
    await d.say({ ...ADA, to: SYLVIE, acting: { homecoming: 'reply' } }, 'You still can.');
    await d.say({ ...SYLVIE, to: ADA, acting: { homecoming: 'minute' } }, 'Give me a minute.');
    w.flag('ada-home');
    w.did('Ada came home to her mother. The next train is coming up through their floor.');
  },
};

const arrival = [
  here(SYLVIE, 'sylvie', 8, 3, 7, 6), here(ADA, 'ada', 10, 4, 8, 3), here(NILES, 'niles', 6, 4, 8, 3),
];

async function breakfast(d: Director, w: World) {
  await d.say(null, 'Somebody knocks. Sylvie dries her hands and goes to answer it.');
  await d.crowd(arrival);
  // Hold the two of them in the same shot until Sylvie turns to the party.
  const letter = carriedLetter(w.tale);
  const at = { x: 7, y: 3.5 };
  const family = async (who: Speaker, to: Speaker, line: string) => {
    await d.look(at, 0.56, { acting: { reunion: who === SYLVIE ? 'sylvie' : 'father', letter } });
    await d.say({ ...who, to }, line);
  };
  await family(SYLVIE, NILES, 'Dad?');
  await family(NILES, SYLVIE, 'I went the long way round.');
  await d.look(at, 0.56, { acting: { reunion: 'collar', letter } });
  await d.say(null, letter ? 'Eight years since she last saw him. A little paper beak sticks out of his collar.'
    : 'Eight years since she last saw him. He’s still got a paper napkin tucked in his collar.');
  const hand = await d.choose({ ...SYLVIE, acting: { reunion: 'sylvie', letter } }, 'Did he tell you what he did?', [
    { id: 'deed', text: 'He signed away the house for one more year of life. It’s back in the family now.' },
    { id: 'explain', text: 'Niles, she ought to hear it from you.' },
    { id: 'space', text: 'Go and help Ada make breakfast.' },
  ]);
  if (hand.id === 'deed') {
    w.flag('told-sylvie');
    await family(SYLVIE, NILES, 'I drove him to the appointment. Sat out in the car with Ada asleep in the back. I knew about the house.');
    await family(NILES, SYLVIE, 'You said you’d be all right.');
    await family(SYLVIE, NILES, 'I said we could rent.');
  } else if (hand.id === 'explain') {
    w.flag('niles-apology');
    await family(NILES, SYLVIE, 'I was scared, love. I signed the house away for one more year. I still had to show you how to fit a lock. How to get Ada to sleep.');
    await family(SYLVIE, NILES, 'I fitted the lock myself. And I walked her up and down this floor for hours. I wanted you here, Dad.');
    await family(NILES, SYLVIE, 'I know. I’m sorry.');
  } else {
    w.flag('made-breakfast');
    await d.say(ADA, 'She likes the heel. And you have to cut it on the slant. Otherwise it’s just bread.');
    if (w.has('orange-forgot')) await d.say(null, 'You can remember three different dogs. You can’t remember your first breakfast in Washington.');
    if (w.has('orange-song')) await d.say(null, 'Ada sings the low part while she waits for the toast to pop. Her mother comes in half a beat late.');
  }
  await atBreakfast(d, w, NILES, SYLVIE);
  await d.say({ ...SYLVIE, to: ADA }, 'Ada, get your granddad a cup. The heavy one, with the handles.');
  await d.crowd([
    { ...here(NILES, 'niles', 6, 5, 11, 5), seated: 'bench' },
    { ...here(SYLVIE, 'sylvie', 11, 5, 6, 5), seated: 'bench' },
    { ...here(ADA, 'ada', 8, 4, 8, 6), seated: 'bench', lift: 0.18 },
  ]);
  await d.showObject('breakfast-cup', true);
  await d.look({ x: 9, y: 5.5 }, 0.64);
  await d.say(null, 'Sylvie pulls his chair out for him. She sits at the other end of the table.');
}

async function mendCup(d: Director, w: World) {
  const at = { x: 7.1, y: 5 };
  await d.showObject('handle-broken', false);
  await d.look(at, 0.59, { acting: { bellCup: 'broken' } });
  await d.say(null, 'The little handle comes off in Ada’s fingers. She closes her fist round it and looks at her mother.');
  await d.say({ ...NILES, to: ADA }, 'Third time that ear’s come off. See the holes I drilled?');
  await d.say({ ...ADA, to: NILES }, 'How did you break your cup?');
  await d.say({ ...NILES, to: ADA }, 'Your mother threw it out of her high chair.');
  const smith = w.along('brannoch');
  if (smith) await d.say(as('brannoch'), 'I’ve got the wire. Here, little miss. Hold the ends apart for me.');
  else await d.say(null, 'Ada fishes a coil of copper wire out of the drawer under the breadboard.');
  const pick = await d.choose(ADA, 'His fingers won’t fit through the little one.', [
    { id: 'cup-ear', text: '“Will yours?” Put the old ear back for Ada.' },
    { id: 'cup-loop', text: 'Bend a bigger loop around the rolling pin for Niles.' },
  ]);
  const ear = pick.id === 'cup-ear';
  w.flag(pick.id);
  if (smith) w.regard('brannoch', 1);
  await d.showObject(ear ? 'handle-ear' : 'handle-loop', true);
  await d.look(at, 0.59, { acting: { bellCup: ear ? 'ear' : 'loop' } });
  await d.say(null, ear ? 'Two turns through each hole. Ada slips a finger through her handle. Niles takes the other.'
    : 'Ada winds red wool around the new handle. Niles tries it with his knuckles through. She takes it back and winds it twice as thick.');
  await d.say(NILES, ear ? 'On three, mind. I’ve got a good shirt on.' : 'That’s just right, love. I can feel the cup getting warm.');
  await d.say(SYLVIE, 'I wanted to see the little train go. If you rolled the cup along the floor you could make it come round the bend.');
  w.did(ear ? 'Ada and Niles share the little blue cup. She has the small handle.' : 'Ada made a big red handle for her granddad’s cup.');
}

export const HEAVY_CUP: Chapter = {
  id: 'heavy-cup', title: 'The Cup with Two Handles', place: CITY_ACT,
  lead: () => 'Have breakfast with the Bells. Find out what’s coming up through the floor.',
  async play(d, w) {
    await d.scene('kitchen', 'day');
    await d.crowd(arrival.slice(0, 2));
    await d.look({ x: 8, y: 3.7 }, 0.91);
    await d.say(null, 'The kitchen clock hasn’t moved all night. You know it’s morning because the light has changed.');
    if (w.has('hem-safe') || w.has('hem-water')) {
      const hem = w.has('hem-safe') ? 'hem-safe' : 'hem-water';
      await d.look({ x: 8, y: 3.7 }, 0.91, { acting: { hem, sewn: true } });
      await d.say(null, 'There’s a strip of green silk with gold braid sewn inside Sylvie’s apron. You recognize your handwriting.');
      await d.say(SYLVIE, hem === 'hem-safe'
        ? 'This is my best apron. I put it on every time I wanted to read it.'
        : w.has('washed-jaw') ? 'I’ve got mud on the ceiling. How did you get mud on my ceiling from all the way out there?'
        : 'Every time that cat went through the flap I had my hand on the tap.');
    }
    await breakfast(d, w);
    await chorus(d, w, {
      brannoch: 'I can mend a handle. I’ve got wire for that.',
      grukka: 'Let them argue. This is the first time in years they’ve had the chance.',
      ilyrene: 'When I was away at school I used to write my father the same letter every week. I still have all of them.',
    }, 1);
    const places = [{ x: 9, y: 6 }, { x: 8, y: 7 }, { x: 11, y: 7 }, { x: 7, y: 7 }];
    for (;;) {
      const place = await d.roam([
        { id: 'clock', label: 'Check the clock', at: { x: 13, y: 0 }, height: 3.9, done: w.has('clock-read') },
        { id: 'trunk', label: 'Open the green trunk', at: { x: 10, y: 10 }, done: w.has('plover-trunk') },
        { id: 'slate', label: 'Make a welcome sign', at: { x: 0, y: 6 }, height: 3, done: !!welcome(w.tale) || w.has('slate-blank') },
        { id: 'heights', label: 'Read the height marks', at: { x: 0, y: 9 }, height: 2.4, done: w.has('measured') },
        { id: 'loose-handle', label: 'Loose handle', at: { x: 7, y: 5 }, height: 1.7, done: w.has('cup-ear') || w.has('cup-loop') },
        { id: 'table', label: 'Sit with Sylvie', at: { x: 11, y: 5 }, actor: 'extra-sylvie', purpose: 'lead', height: 3.2, gatherAt: places },
      ]);
      if (place === 'table') break;
      if (place === 'loose-handle') {
        await mendCup(d, w);
      } else if (place === 'slate') {
        await drawWelcome(d, w, SYLVIE, ADA);
      } else if (place === 'trunk') {
        w.flag('plover-trunk');
        await d.look({ x: 10.25, y: 10.15 }, 0.48);
        await d.lid({ x: 10, y: 10 }, true);
        if (w.has('bell-front') || w.has('bell-back-stair')) await d.say(null, 'For a moment you expect a note in Bess’s handwriting. Same brass hinges. Different kitchen.');
        await d.say(SYLVIE, 'My old doorstop. I used to wedge it under my heel when the train went round a bend. Take it. You’re going to need it.');
        await d.look({ x: 10.25, y: 10.15 }, 0.48);
        const carry = await d.choose(null, 'Who gets the doorstop?', [
          { id: w.you.id, text: 'Keep it.' }, ...w.beside.map(m => ({ id: m, text: 'Give it to ' + as(m).name + '.' })),
        ]);
        w.find(carry.id, 'doorstop', BOONS.doorstop!.name);
        await d.look({ x: 10.25, y: 10.15 }, 0.48, { acting: 'sylvie-wedge' });
        await d.say(null, 'A wedge of hard green rubber. Someone has cut a little set of stairs into it with a penknife.', 'Whoever carries it can’t be pushed, even at the edge of a drop.');
      } else if (place === 'heights') {
        w.flag('measured');
        await d.look({ x: 0, y: 9 }, 0.48, { acting: 'height-rubbing' });
        await d.say(null, 'You match up your rubbing. Every mark is exactly right, except the last. There’s a newer one, much lower down.');
        await d.say({ ...ADA, acting: 'cat-shoes' }, 'That’s Anchovy. I made him take his shoes off too.');
      } else {
        w.flag('clock-read');
        await d.look({ x: 13, y: 0 }, 0.48, { acting: 'clock-roll' });
        await d.say(null, 'The hands are stuck at ten past ten. Behind the glass a strip of paper inches forward. It has a name on it. Then another. Then another.');
        if (w.has('orange-ledger')) await d.say(null, 'You’ve seen this make of clock at the Memory Works. It’s keeping track of a shift.');
      }
    }
    await d.regroup(places);
    await d.showObject('fourth-chair', true);
    await d.look({ x: 9, y: 5.5 }, 0.84);
    await d.say(SYLVIE, 'Worst part of driving? You call the next stop. You hear people getting up behind you. Then you round the bend and the station’s gone.');
    const underTable = w.has('cup-ear') ? 'ear' : w.has('cup-loop') ? 'loop' : 'broken';
    await d.look({ x: 7.1, y: 5 }, 0.59, { acting: { underTable } });
    await d.say(SYLVIE, 'See the coffee? That’s the train going under us. Some of those people have been waiting sixty years to get off.');
    if (w.tale.ending === 'dark') await d.say(SYLVIE, 'I know about the forty-one thousand. This is a different train.');
    await d.say({ ...NILES, to: SYLVIE }, 'Then let the Authority bring the train up here. Get those people out.');
    await d.say({ ...SYLVIE, to: NILES }, 'And where do we get off, Dad? They want to tear down all six houses. Where do thirty families go tonight?');
    const ask = await d.choose(SYLVIE, 'The hearing’s tonight at Union Market. By tomorrow our street could be gone.', [
      { id: 'houses', text: 'I’ll speak for the street. Let’s save the houses.' },
      { id: 'riders', text: 'The riders have waited long enough. Getting them out comes first.' },
      { id: 'count', text: 'Who’s speaking for the people on the train? I want them heard.' },
    ]);
    w.flag('pledge-' + ask.id);
    if (ask.id === 'count') await d.say(SYLVIE, 'Find the Unclaimed. If anyone can get a message on board, they can.');
    else if (ask.id === 'riders') await d.say(SYLVIE, 'Go see Alba, then. Ask her to show you the list of places we can afford.');
    else await d.say(SYLVIE, 'Look for the Free Platforms. My old crew. Tell them I’ll take a shift.');
    await d.say(ADA, 'I’ll keep a chair for you. Don’t be late. Mum’s doing something to the potatoes.');
    w.did('The Authority wants to level Plover Street to rescue a train of lost passengers. The hearing is tonight at Union Market.');
    w.flag('market-hearing');
  },
};
