import { BOONS } from '../rules/boons';
import { HOPS, STONES } from '../world/recess';
import { namesOf } from './companions';
import { deliver } from './depot';
import type { Chapter, Director, Speaker } from './director';
import { unfinishedFavors } from './network-notes';
import { SYLVIE, here } from './number-six';
import { TRAVELLER, WORKER, as, only } from './people';
import { returnMail } from './postage';
import { puddle, snailFight } from './snail-siding';
import { FOURTH_ACT, GIRL } from './school';
import type { World } from './world';

export const NICO: Required<Speaker> = {
  name: 'Nico Park', look: { ...WORKER, body: 'Rogue', cloth: '#e07435', accent: '#fff6ae', scale: 0.74, hair: '#231b20', features: ['glasses', 'pockets'] },
};
export const MILA: Required<Speaker> = {
  name: 'Mila', look: { ...TRAVELLER, cloth: '#844594', accent: '#a8e74c', scale: 0.71, hair: '#392c20', features: ['red-sneakers', 'satchel'] },
};
const yard = [here(GIRL, 'driver', 9, 7, 11, 9), here(MILA, 'mila', 11, 9, 9, 7), here(SYLVIE, 'sylvie', 6, 4, 9, 7)];

async function rhyme(d: Director, w: World) {
  await d.look({ x: 10, y: 8 }, 0.77);
  await d.say(MILA, 'Mr. Sutter, bread and butter, sat upon a tack.');
  await d.say(GIRL, 'Broke his bum in twenty bits and had to print it back.');
  await d.say(SYLVIE, 'Thirty bits. You need a bit for everybody.');
  await d.say(null, 'The girls look at her. She starts again from the top.');
  w.flag('playground-song');
  if (w.has('carry-fizzwick')) await deliver(d, w, 'fizzwick', 'You learned the missing rhyme. Sylvie remembered the rude bit.', 'Thirty. Good. Twenty gave me trouble fitting in the second cheek.');
}

async function play(d: Director, w: World) {
  await d.say(MILA, 'I’m the passenger. You’re driving. I’ll tell you what I can remember about my stop. You get me there.');
  await d.say(GIRL, 'Touch the picture on the ground. If you pick the wrong one you get another go. We made that rule for Nico.');
  for (const hop of HOPS) {
    await d.say(MILA, hop.clue);
    w.flag('want-' + hop.answer);
    for (;;) {
      await d.look({ x: 10, y: 8 }, 0.97);
      const pick = await d.roam([
        ...STONES.map(s => ({ id: 'hop-' + s.id, label: s.label, at: s.at, height: 1.4, done: w.has('hop-' + s.id) })),
        { id: 'skip-game', label: 'Stop playing', at: { x: 15, y: 3 }, purpose: 'exit' },
      ]);
      if (pick === 'skip-game') {
        w.unflag('want-' + hop.answer);
        await d.say(MILA, 'You have to get off somewhere. I’ll walk the rest.');
        return;
      }
      if (pick === 'hop-' + hop.answer) break;
      w.flag('second-go');
      await d.say(MILA, hop.tip);
    }
    w.unflag('want-' + hop.answer);
    w.flag('hop-' + hop.answer);
    await d.showObject(`hop-${hop.answer}`, true);
  }
  await d.say(MILA, w.has('second-go') ? 'There. Even Nico’s never done it first go. You get the pin.' : 'Three right. You’re only the second driver to do that. You get the pin.');
  const owner = await d.choose(null, 'A little enamel tram on a safety pin. Once a turn, the wearer can stand for free without drawing a strike.', [
    { id: w.you.id, text: 'Pin it on my coat.' },
    ...w.beside.map(m => ({ id: m, text: 'Give it to ' + as(m).name + '.' })),
  ]);
  w.find(owner.id, 'skipper', BOONS.skipper!.name);
  w.flag('won-recess');
  await d.say(GIRL, 'Look where you didn’t go. The star. That’s the printing works. Nico always makes us leave that stop empty.');
}

async function prints(d: Director, w: World) {
  await d.look({ x: 8, y: 3 }, 0.71);
  await d.say(null, 'Bare footprints cross the tarmac from the swings. A left foot, then a left foot, then another. A little pattern pressed into the clay where the right one ought to go.');
  await d.say(MILA, 'I told him you can’t go out in your bare feet. He said he wasn’t.');
  await d.say(null, 'You find a shoe hanging from the fence by one lace. Someone has printed the sole with very small letters.');
  w.flag('found-sole');
  if (w.has('carry-grukka')) {
    await deliver(d, w, 'grukka', 'You traced the barefoot pupil to the fence.', 'One wet shoe, one dry. He held the wet one in his hand to keep the print clean.');
    await d.say(null, 'You hold the lettering up to the light. READ THE BACK. An arrow points to the heel.');
    w.flag('read-heel');
  }
}

async function over(d: Director, w: World) {
  const fence = here(NICO, 'nico', 14, 1, 13, 2);
  await d.crowd([fence, here(GIRL, 'driver', 13, 2, 14, 1), here(SYLVIE, 'sylvie', 12, 3, 14, 1)]);
  await d.look({ x: 13.5, y: 1.5 }, 0.76);
  await d.say(null, 'A boy swings a leg back over the broken fence. He has a shoe on one foot and a thick black stain on his sleeve.');
  await d.say(NICO, 'Is she still there? The lady who grew up? I’ve got something of hers.');
  const talk = await d.choose(NICO, 'Promise you won’t give it to my teacher.', [
    ...only(w.has('read-heel'), { id: 'heel', text: 'Let’s read the back together. That’s what you wrote on the shoe.' }),
    ...only(w.has('won-recess'), { id: 'show-pin', text: 'Show him the tram pin. “I skipped your stop.”' }),
    { id: 'promise-nico', text: 'I promise. You can give it straight to Sylvie.' },
    { id: 'teacher', text: 'I’d like her help. You choose what she sees.' },
  ]);
  if (talk.id === 'teacher') {
    w.flag('nico-teacher');
    await d.say(NICO, 'I’ll copy the bit she needs. I made a picture of her on the back and I’ve got the nose wrong.');
  } else if (talk.id === 'show-pin') {
    w.flag('nico-star');
    await d.say(NICO, 'Keep that on. If you go in through the loading bay they’ll think you’re a driver.');
  } else if (talk.id === 'heel') {
    w.flag('nico-heel');
    await d.say(NICO, 'It came out the wrong way round. I had to walk up and down in the mud to read my own writing.');
  } else w.flag('nico-private');
  await d.look({ x: 13.5, y: 1.5 }, 0.76, { acting: { proof: 'front' } });
  await d.say(null, 'He pulls a roll of blue paper out of his sleeve. It smells of vinegar. At the top, the name of a new driver. Ada Bell.');
  await d.say(SYLVIE, 'She’s never been down here. She hasn’t signed anything.');
  await d.say(NICO, 'Turn it over. They’re using the old signatures again.');
  await d.look({ x: 13.5, y: 1.5 }, 0.76, { acting: { proof: 'turn' } });
  await d.say(null, 'There it is. Niles Bell. The B almost a figure eight. A child has drawn a pair of enormous spectacles on either side of it.');
  await d.say(GIRL, 'That was me. I was sitting on Dad’s knee.');
  await d.say(SYLVIE, 'Can you get us into the printing works?');
  await d.say(NICO, 'Into it, yes. I got out in a sack. I don’t think I can get you out that way.');
  w.flag('beyond-fence');
  w.did('Nico stole a proof from the printing works. Sutter is reusing the signatures of the first thirty families.');
}

export const RECESS: Chapter = {
  id: 'recess', title: 'Five Minutes to Play', place: FOURTH_ACT,
  lead(w) {
    const stop = HOPS.find(h => w.has('want-' + h.answer));
    return stop?.clue ?? 'Find Nico by the broken fence. You can play on the chalk railway first.';
  },
  async play(d, w) {
    await d.scene('recess', 'day');
    await d.crowd(yard);
    await d.look({ x: 10, y: 6 }, 1.47);
    await d.say(null, 'It’s October in the schoolyard. There are leaves in the gutter and a chalk railway running to four stops. Most of the class has gone round the back to watch a fight between two snails.');
    await d.say(MILA, 'Nico went over by the slide. I’ve got his place till he gets back. Are you good at guessing?');
    for (;;) {
      await d.look({ x: 10, y: 6 }, 1.22);
      const where = await d.roam([
        { id: 'feet', at: { x: 8, y: 3 }, label: 'Follow the white prints', done: w.has('found-sole') },
        { id: 'rhyme', at: yard[0]!.at, actor: 'extra-driver', label: 'Learn the rhyme', height: 3.2, done: w.has('playground-song') },
        { id: 'play-train', at: yard[1]!.at, actor: 'extra-mila', label: 'Play for a pin', height: 3.2, done: w.has('played-train') },
        ...(w.has('found-mail') && !w.has('letter-mila')
          ? [{ id: 'ask-mila', at: { x: 12, y: 9 }, label: 'Show Mila the letter' }] : []),
        w.has('snail-stop')
          ? { id: 'snail-again', label: 'Try the snails', at: puddle, done: w.has('snail-solved') }
          : { id: 'snail-fight', label: 'Snail fight', at: puddle, done: w.has('snail-solved') },
        { id: 'gap', at: { x: 14, y: 0 }, label: 'Look over the fence', purpose: 'lead' },
      ]);
      if (where === 'snail-fight' || where === 'snail-again') await snailFight(d, w, MILA);
      else if (where === 'feet') await prints(d, w);
      else if (where === 'rhyme') await rhyme(d, w);
      else if (where === 'ask-mila') await returnMail(d, w, MILA);
      else if (where === 'play-train') {
        w.flag('played-train');
        await play(d, w);
      } else {
        const waiting = unfinishedFavors(w.tale, 'beyond-fence');
        if (!waiting.length) break;
        const ready = await d.choose(null, `You still have a promise to keep here for ${namesOf(waiting)}.`, [
          { id: 'stay-yard', text: 'Go back to the playground.' },
          { id: 'leave-yard', text: 'Look for Nico.', why: 'Leave those promises unfulfilled' },
        ]);
        if (ready.id === 'leave-yard') break;
      }
    }
    await over(d, w);
  },
};
