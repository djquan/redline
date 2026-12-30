import type { Cast } from '../rules/monster';
import type { Chapter, Director, Speaker } from './director';
import { SYLVIE, here } from './number-six';
import { WORKER, chorus, only } from './people';
import { MILA, NICO } from './recess';
import { FOURTH_ACT, GIRL, roomNine } from './school';
import type { World } from './world';

export const SUTTER: Required<Speaker> = {
  name: 'Amos Sutter', look: { ...WORKER, body: 'Mage', skin: '#88442b', hair: '#aca597', cloth: '#1e4f5a', accent: '#e69a58', features: ['glasses', 'inked-oilskin'] },
};
const atBay = [here(NICO, 'nico', 4, 5, 7, 6), here(SYLVIE, 'sylvie', 5, 4, 7, 6), here(GIRL, 'driver', 5, 5, 7, 6)];
const byPress = [here(SUTTER, 'sutter', 11, 3, 10, 4), here(SYLVIE, 'sylvie', 10, 4, 11, 3),
  here(GIRL, 'driver', 9, 3, 11, 3), here(NICO, 'nico', 8, 4, 11, 3)];

async function bay(d: Director, w: World) {
  await d.showObject('ink-gate', true);
  await d.crowd(atBay);
  await d.look({ x: 7.8, y: 6.5 }, 0.68);
  await d.say(null, 'The loading bay smells like Nico’s sleeve. Beyond the chain, a dozen blue eyes blink in a pool of ink.');
  await d.say({ ...NICO, acting: 'ink-warning' }, 'Don’t let the ink see you without a pass. It blinds you while the little devils pick your pockets.');
  if (w.has('paper-hurts')) {
    await d.look({ x: 6.7, y: 5 }, 0.98, { acting: { proof: 'front' } });
    await d.say(GIRL, 'Look, no handprint. This one’s just to check the spelling. You could tear it up and Ada wouldn’t feel a thing.');
  }
  const way = await d.choose({ ...SYLVIE, acting: 'ink-warning' }, 'That red box takes stolen papers. Do we give up Nico’s proof?', [
    ...only(w.has('nico-star'), { id: 'pass', text: 'Show the Hopscotch Pin.', why: 'Nico’s shortcut' }),
    ...only(w.has('window-key'), { id: 'ledge', text: 'Use the spare key on the ledge.' }),
    ...only(w.has('delivered-maren'), { id: 'fire', text: 'Have Mila ring the alarm.', why: 'Maren’s bell rope' }),
    { id: 'pay-paper', text: 'Return the proof.', why: 'Safe passage. Lose the print.' },
    { id: 'copy-pass', text: 'Forge a driver’s pass.', check: { skill: 'crafting', dc: 23 }, why: 'Fight on failure' },
    { id: 'spill', text: 'Step over the chain.', why: 'Fight the ink and the devils' },
  ]);
  await d.showObject('ink-gate', false);
  if (way.id === 'pay-paper') {
    w.flag('proof-returned');
    await d.look({ x: 7, y: 6 }, 0.64, { acting: 'return-proof' });
    await d.say(null, 'The slot swallows the proof and spits it out in a neat, wet ball. All twelve eyes shut.');
    if (w.has('nico-teacher')) {
      await d.look({ x: 6.7, y: 5 }, 0.98, { acting: { proof: 'rubbing' } });
      await d.say(NICO, 'I made two rubbings. One for Miss Keene and one for you. Just the signature and the glasses. I left her nose out of it.');
      w.flag('rubbing');
    } else await d.say({ ...NICO, acting: 'ink-warning' }, 'I’ll draw it again. I’m very good at his B now.');
  } else if (way.id === 'spill' || way.passed === false) {
    if (way.passed === false) await d.say(NICO, 'You got it exactly right. It’s just that it’s Thursday on this side of the fence.');
    await d.say({ ...GIRL, acting: 'ink-warning' }, 'Get behind the type cases. The ink can go fast in the puddles. We can’t.');
    await d.crowd([]);
    const foes: Cast[] = [
      { id: 'printers-ink', name: 'Indigo', hpByParty: [19, 29, 34, 38] },
      { id: 'imp', name: 'Comma' }, { id: 'printers-ink', name: 'Violet', hp: 24 },
      { id: 'imp', name: 'Full Stop', round: 2 },
    ];
    await d.meet(foes);
    w.afterFight(await d.fight(foes, { kind: 'slay' }));
    w.flag('spilled-ink');
    await d.crowd(atBay);
    await d.say(NICO, 'Stand still a second. You’ve got a little bit of Wednesday on your collar.');
  } else {
    if (way.id === 'fire') {
      await d.say({ ...GIRL, acting: 'ink-warning' }, 'Mila! Pull the rope. If anyone asks, you smelled toast.');
      await roomNine(d, w, 'none');
      await d.crowd([{ ...here(MILA, 'mila', 5, 1, 5, 0), gesture: 'track' }]);
      await d.look({ x: 5, y: 0.7 }, 0.56);
      await d.say({ ...MILA, acting: 'bell-ready' }, 'Toast! I can smell toast!');
      await d.cue('bell');
      await d.look({ x: 5, y: 0.7 }, 0.56, { acting: 'bell-pull' });
      await d.say(null, 'Mila hangs from Maren’s loop. Both red sneakers clear the floor. The windows rattle.');
      await d.scene('composing', 'night');
      await d.crowd(atBay);
      await d.look({ x: 6.7, y: 5 }, 0.98);
      await d.say(null, 'From the yard comes the clatter of tin buckets. The chain is down. Not an eye in the ink. Sutter’s outside counting heads.');
    } else if (way.id === 'ledge') {
      await d.look({ x: 2.6, y: 0.8 }, 0.56, { acting: 'spare-key' });
      await d.say(null, 'You lift Birdie to the ledge. Her dead bee turns out to be a steel key on a striped ribbon. It fits the side door.');
    } else if (way.id === 'pass') {
      await d.look({ x: 7, y: 6 }, 0.67, { acting: 'tram-pass' });
      await d.say(null, 'Nico angles the little tram toward the light. The eyes close one by one. The chain sinks into the floor.');
    } else await d.say(null, 'A blue tongue tastes the date on your ticket. It hands it back with a hole punched in Thursday.');
    w.flag('bay-' + way.id);
  }
  if (!w.has('proof-returned')) w.flag('kept-proof');
  w.flag('behind-chain');
}

const mouseHole = { x: 13, y: 1 };

async function matchbox(d: Director, w: World) {
  w.flag('met-pica');
  await d.look(mouseHole, 0.55, { acting: { pica: 'type' } });
  await d.say(null, 'The crumbs lead to a matchbox under the skirting board. Somebody’s fitted it with a lever and three pieces of type.');
  await d.say({ ...SUTTER, acting: { pica: 'type' } }, 'That’s Pica’s press. She sets the labels for the file room. She did the menus till Miss Keene put in an order for thirty magnifying glasses.');
  const answer = await d.choose({ ...NICO, acting: { pica: 'type' } }, 'I see eight, four, one. What’ll it say on the paper?', [
    { id: 'pica-841', text: '841' },
    { id: 'pica-148', text: '148' },
    { id: 'pica-184', text: '184' },
    { id: 'pica-leave', text: 'Let her eat in peace.' },
  ]);
  if (answer.id === 'pica-leave') {
    await d.say({ ...SUTTER, acting: { pica: 'type' } }, 'Quite right. She’s already into overtime.');
    return;
  }
  const right = answer.id === 'pica-148';
  w.flag('pica-proof');
  if (right) w.flag('pica-apprentice');
  await d.look(mouseHole, 0.55, { acting: { pica: right ? 'apprentice' : 'proof' } });
  await d.say(null, 'You press the lever twice. One for the drawer, one for your pocket. DRAWER 148. PRINTER’S FEES.' + (right
    ? ' Pica signs both with a blue paw. You’re her apprentice now.'
    : ' Nico holds one up to the light. From the back the eight comes first again.'));
  await d.say({ ...GIRL, acting: 'press-children' }, 'Keep that one. If somebody paid to put us on that list, I want their name.');
  w.did('You printed a label for Drawer 148. Look for the printer’s fees in the file room.');
}

const printer = { ...SUTTER, acting: 'press-class' } as const;
const sylvie = { ...SYLVIE, acting: 'press-class' } as const;
const birdie = { ...GIRL, acting: 'press-class' } as const;
const nico = { ...NICO, acting: 'press-children' } as const;

async function cases(d: Director, w: World) {
  await d.crowd(byPress);
  await d.look({ x: 10, y: 2.5 }, 0.94, { acting: { pica: 'heel' } });
  await d.say(null, w.has('bay-fire') ? 'Sutter comes back in, checks the floor for scorch marks and starts up the press. With every stroke he raises one foot. A mouse is eating crumbs under his heel.'
    : 'There’s a man feeding the press a sheet at a time. With every stroke he raises one foot. A mouse is eating crumbs under his heel.');
  await d.say(sylvie, 'Sutter. Take your hands off that machine.');
  await d.say(printer, 'I’m still printing the lunch menus. You’ve got twenty minutes before I put the new class through.');
  for (;;) {
    await d.look({ x: 9, y: 3.7 }, 1.03);
    const at = await d.roam([
      { id: 'letters', at: { x: 6, y: 5 }, footprint: [{ x: 6, y: 5 }, { x: 7, y: 5 }], label: 'Read the type backwards', done: w.has('read-type') },
      { id: 'tray', at: { x: 12, y: 5 }, footprint: [{ x: 11, y: 5 }, { x: 12, y: 5 }], label: 'Lift the blue sheet', done: w.has('under-copy') },
      { id: 'machine', at: { x: 8, y: 2 }, label: 'Inspect the press', height: 5, done: w.has('press-lock') },
      { id: 'crumbs', at: mouseHole, label: 'Follow the crumbs', done: w.has('met-pica') },
      { id: 'sutter', at: byPress[0]!.at, actor: 'extra-sutter', label: 'Confront Sutter', height: 3.3, purpose: 'lead' },
    ]);
    if (at === 'sutter') break;
    if (at === 'crumbs') await matchbox(d, w);
    else if (at === 'letters') {
      w.flag('read-type');
      await d.look({ x: 6.5, y: 5 }, 0.54, { acting: 'type-case' });
      await d.say(null, 'Thirty brass strips, one for each new pupil. The names are backwards. One is easy to read either way. ADA.');
      if (w.has('nico-heel')) {
        await d.say(nico, 'Now read the back. Go on. Press it into the clay like I did.');
        await d.look({ x: 6.5, y: 5 }, 0.54, { acting: 'plate-address' });
        await d.say(null, 'The clay takes the shape of a signature. NILES BELL. Beneath it, a return address. File room, drawer 147.');
        w.flag('plate-address');
      }
      const showCopy = !w.has('plate-address') && (w.has('kept-proof') || w.has('rubbing'));
      if (showCopy) await d.look({ x: 6.5, y: 5 }, 0.54, { acting: { proof: w.has('rubbing') ? 'rubbing' : 'back' } });
      await d.say(showCopy ? SYLVIE : sylvie, 'That signature on Ada’s form… Dad hasn’t signed like that since I was ten. He broke his right hand. He’s used his left ever since.');
    } else if (at === 'tray') {
      w.flag('under-copy');
      await d.look({ x: 11.6, y: 5 }, 0.55, { acting: 'lunch-tray' });
      await d.say(null, 'Under the lunch menu, a blue list of allergies. The children have filled in an extra line under each name.');
      await d.say({ ...GIRL, acting: 'press-children' }, 'That’s for our first supper back home. I put fresh pears. I don’t like the ones in syrup.');
      await d.say(nico, 'I put a dog. Nobody told me it was meant to be food.');
    } else {
      w.flag('press-lock');
      await d.look({ x: 10.5, y: 1.7 }, 0.73, { acting: 'press-locks' });
      await d.say(null, 'Two keyholes. One opens the lid. The other frees the wheel. A brass strip above the handle reads KEEP BOTH HANDS ON THE BRAKE.');
      await d.say({ ...GIRL, acting: 'press-children' }, 'It’s like a tram. Take one hand off and it starts up again.');
    }
  }
}

async function stop(d: Director, w: World) {
  await d.look({ x: 10, y: 3.2 }, 0.83);
  await d.say(printer, 'Miss Bell. Blue front door, is that right? Your father’s to meet you on the platform.');
  await d.say(sylvie, 'My father’s at home with my daughter.');
  await d.say({ ...SUTTER, acting: 'press-turn' }, 'I was talking to the little one.');
  const evidence = w.has('kept-proof') || w.has('plate-address');
  const answer = await d.choose(printer, 'I print thirty new names tonight, and these children finally get to go home.', [
    ...only(evidence, { id: 'proof', text: w.has('kept-proof') ? 'Show Nico’s proof. “Who signed?”' : 'Show him the back of Ada’s plate.' }),
    ...only(w.has('rubbing'), { id: 'rubbing', text: 'Show the rubbing. “Who signed for Ada?”' }),
    ...only(w.has('under-copy'), { id: 'pears', text: '“What does Birdie want for supper?”' }),
    { id: 'listen', text: '“What if the next thirty families say no?”' },
    { id: 'tell-birdie', text: 'Let Birdie tell him who’s taking her place.' },
  ]);
  if (answer.id === 'pears') {
    await d.say({ ...SUTTER, acting: 'press-shoe' }, 'Fresh pears. No syrup. And I found you a dog, Nico. He’s in my office eating a shoe.');
    await d.say({ ...NICO, acting: 'press-shoe' }, 'My other shoe?');
    w.flag('parks-dog');
  } else if (answer.id === 'proof' || answer.id === 'rubbing') {
    if (answer.id === 'rubbing' || w.has('kept-proof')) {
      await d.look({ x: 10, y: 3.2 }, 0.83, { acting: { proof: answer.id === 'rubbing' ? 'rubbing' : 'back' } });
    } else await d.look({ x: 10, y: 3.2 }, 0.83, { acting: 'plate-address' });
    await d.say(SUTTER, 'Niles Bell. I cut it myself. Took three tries to get the glasses right. I forged all thirty.');
    w.flag('admission');
  } else if (answer.id === 'tell-birdie') {
    await d.say(birdie, 'She’s called Ada. She’s my daughter. I’ve only just found out.');
    await d.look({ x: 10, y: 3.2 }, 0.83, { acting: { pica: 'land' } });
    await d.say(null, 'Sutter looks from one Bell to the other. His raised foot comes down very slowly, beside the mouse.');
    w.flag('birdie-spoke');
  } else await d.say(printer, 'They did. All thirty. So I copied the signatures from the first trip.');
  await d.say(printer, 'When our station fell in, a little girl drove a train down the main street and got us out. My brother was in the bath. She let him bring it.');
  await d.say(birdie, 'You were the one who held the plug in.');
  await d.say({ ...SUTTER, acting: 'press-years' }, 'That was forty years ago. Every Christmas Miss Keene sends me the class photo. There you are in the front row. I used to be younger than you, Birdie.');
  await d.say(sylvie, 'And forty years from now, who’ll print a way home for Ada?');
  await d.look({ x: 10, y: 3.2 }, 0.83, { acting: { pica: 'crumb' } });
  await d.say(null, 'The last menu slides out. ' + (w.has('met-pica') ? 'Pica' : 'The mouse') + ' carries a crumb into the wall.');
  const action = await d.choose(printer, 'One driver in, one out. Stop the press and Birdie’s back at the wheel.', [
    ...only(w.has('press-lock') || w.has('delivered-ilyrene'), { id: 'brake-press', text: 'Hold the brake for Sutter.', why: 'Keep the press intact' }),
    ...only(w.has('admission') || w.has('birdie-spoke') || w.has('parks-dog'), {
      id: 'help-stop', text: w.has('parks-dog') ? '“Come to class. Bring the dog.”' : '“Come to class. Tell them yourself.”',
      why: 'Stop it together',
    }),
    { id: 'lift-type', text: 'Take all thirty nameplates.', why: 'Carry Ada’s name with you' },
    { id: 'spoil', text: 'Pour water into the ink.', why: 'Ruin the press. Spare the papers.' },
  ]);
  w.flag('stop-' + action.id);
  if (action.id === 'spoil') {
    await d.look({ x: 10.5, y: 1.7 }, 0.73, { acting: 'unlock-lid' });
    await d.say(null, 'You take the bucket in both hands. Sutter takes the brass key from around his neck. He opens the lid for you.');
    await d.showObject('press-cracked', true);
    await d.look({ x: 11.5, y: 1 }, 0.62, { acting: 'last-turn' });
    await d.say(null, 'The first splash turns the ink to stone. The wheel comes round one last time and cracks clean through.');
  } else {
    if (action.id === 'help-stop') {
      w.flag('sutter-with');
      if (w.has('parks-dog')) {
        await d.say({ ...NICO, acting: 'press-shoe' }, 'I can hold his leash. You’ll need both hands.');
        await d.say({ ...SUTTER, acting: 'press-shoe' }, 'What for?');
        await d.say({ ...NICO, acting: 'press-rule' }, 'One to put up when you want to talk. One to put over your mouth till she calls on you.');
      }
      await d.say(printer, 'Miss Keene asks me every Christmas. I kept thinking I’d come when I had good news.');
    }
    await d.look({ x: 10.5, y: 1.7 }, 0.73, { acting: 'unlock-lid' });
    await d.say(null, 'Sutter slips the key from around his neck. He turns it in the first lock. The lid lifts. Thirty names waiting to go through.');
    await d.look({ x: 10.5, y: 1.7 }, 0.73, { acting: action.id === 'lift-type' ? 'lift-rack' : 'press-brake' });
    await d.say(null, action.id === 'lift-type' ? 'You lift the rack of names clear. Sutter puts his shoulder under the other end.' : 'You pull down the brake. Sutter turns the key in the second lock. The belt slips off the wheel.');
  }
  await d.showObject('press-stopped', true);
  w.flag('press-stopped');
  await d.say({ ...GIRL, acting: w.has('paper-hurts') ? 'press-elbow' : 'press-tooth' }, w.has('paper-hurts')
    ? 'My elbow’s all right. See? I thought when the press stopped I’d stop too.'
    : 'I can still feel my loose tooth. Is it meant to come out now?');
  await d.say({ ...SUTTER, acting: 'file-key' }, 'Keep the key. It opens the file room downstairs. Ask for the original rule. My copy says only a pupil can take the wheel.');
  await d.say(nico, w.has('plate-address') ? 'File room, drawer 147. Just like the back of Ada’s plate.' : 'I know where that is. They send the wrong letters down there.');
  await d.look({ x: 9, y: 4 }, 0.52, { acting: 'slick-stairs' });
  await d.say(null, 'Nico’s bare foot slips on the top step. You catch him with one arm and grab the rail with the other. You’ve got the brass key between your teeth.');
  if (w.has('delivered-ilyrene')) {
    await d.look({ x: 9, y: 4 }, 0.52, { acting: 'key-in-glass' });
    await d.say(null, 'There’s your reflection in the classroom window. The brass key, your face, the clock behind you. Still ten past ten.');
  }
  await chorus(d, w, {
    ilyrene: w.has('delivered-ilyrene') ? 'I was rather hoping we’d see what happens a minute later.' : 'Let’s have a look at that order. I’m interested in the date.',
    pip: 'If anybody asks, he gave us the key. I’m going to enjoy saying that.',
    maren: 'Someone’s found a very good reason to do a very bad thing. I’d like to meet the person who gave him the order.',
    grukka: 'Ink’s wet on these stairs. Someone else went down ahead of us.',
    brannoch: 'That poor little girl. I had a tooth like that once. A year before it went.',
    fizzwick: w.has('playground-song') ? 'Nobody tell the children he’s met us. I’d like to hear the next verse.' : 'Twenty minutes for lunch. Imagine getting a different menu every five.',
  }, 1);
  w.did('Nobody printed a replacement class. Ada is safe. The thirty drivers still need relief. Sutter gave you the key to the file room.');
}

export const COMPOSING: Chapter = {
  id: 'composing', title: 'The Back of the Form', place: FOURTH_ACT,
  lead: w => w.has('press-stopped') ? 'Take the brass key down to the file room.' : w.has('behind-chain') ? 'Find a way to stop the press before it prints Ada’s class.' : 'Get past the ink. Keep Nico’s proof if you can.',
  async play(d, w) {
    await d.scene('composing', 'night');
    await bay(d, w);
    await cases(d, w);
    await stop(d, w);
  },
};
