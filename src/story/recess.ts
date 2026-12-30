import { BOONS } from '../rules/boons';
import { HOPS, STONES } from '../world/recess';
import { namesOf } from './companions';
import { deliver } from './depot';
import type { Chapter, Director, Speaker } from './director';
import { readers } from './lending-library';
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
const yard = [
  here(GIRL, 'driver', 9, 7, 11, 9), here(MILA, 'mila', 11, 9, 9, 7), here(SYLVIE, 'sylvie', 6, 4, 9, 7),
  // Winnie and her classmates are the same children in the school photograph.
  ...[3, 4, 5].map((x, i) => ({
    id: readers[i]!.id, look: readers[i]!.look, at: { x, y: 11 }, facing: puddle,
  })),
];

const mila = { ...MILA, acting: 'chalk-pair' } as const;
const birdie = { ...GIRL, acting: 'chalk-pair' } as const;
const nico = { ...NICO, acting: 'chalk-gap' } as const;

async function rhyme(d: Director, w: World) {
  await d.say(mila, 'Mr. Sutter, bread and butter, sat upon a tack.');
  await d.say(birdie, 'Broke his bum in twenty bits and had to print it back.');
  await d.say({ ...SYLVIE, acting: 'chalk-song' }, 'Thirty bits. One for each of us.');
  await d.look({ x: 10, y: 8 }, 0.77, { acting: 'chalk-song' });
  await d.say(null, 'Both girls stare at Sylvie. She takes a breath. From the top, all the way to the bit about his trousers.');
  w.flag('playground-song');
  if (w.has('carry-fizzwick')) await deliver(d, w, 'fizzwick', 'You learned the missing rhyme. Sylvie remembered the rude bit.', 'You said you’d forgotten it! And there’s a whole verse for the second cheek!', 'chalk-verse');
}

async function play(d: Director, w: World) {
  await d.say(mila, 'I’m the passenger. You drive. I’ve forgotten the names of my stops, but I can give you clues.');
  await d.say(birdie, 'Touch the picture on the ground. Pick wrong and you get another go. We made that rule for Nico.');
  for (const hop of HOPS) {
    await d.say(mila, hop.clue);
    w.flag('want-' + hop.answer);
    for (;;) {
      await d.look({ x: 10, y: 8 }, 0.97);
      const pick = await d.roam([
        ...STONES.map(s => ({ id: 'hop-' + s.id, label: s.label, at: s.at, height: 1.4, done: w.has('hop-' + s.id) })),
        { id: 'skip-game', label: 'Stop playing', at: { x: 15, y: 3 }, purpose: 'exit' },
      ]);
      if (pick === 'skip-game') {
        w.unflag('want-' + hop.answer);
        await d.say(mila, 'You have to get off somewhere. I’ll walk the rest.');
        return;
      }
      if (pick === 'hop-' + hop.answer) break;
      w.flag('second-go');
      await d.say(mila, hop.tip);
    }
    w.unflag('want-' + hop.answer);
    w.flag('hop-' + hop.answer);
    await d.showObject(`hop-${hop.answer}`, true);
  }
  await d.say({ ...MILA, acting: 'tram-pass' }, w.has('second-go') ? 'See? Good thing we made that rule. You get the pin.' : 'Three right. You’re only the second driver to do that. You get the pin.');
  const owner = await d.choose(null, 'Hopscotch Pin. While you have an action left, your first Stand each turn is free and draws no strikes.', [
    { id: w.you.id, text: 'Pin it on my coat.' },
    ...w.beside.map(m => ({ id: m, text: 'Give it to ' + as(m).name + '.' })),
  ]);
  w.find(owner.id, 'skipper', BOONS.skipper!.name);
  w.flag('won-recess');
  await d.look({ x: 10, y: 8 }, 0.97);
  await d.say({ ...GIRL, acting: 'chalk-star' }, 'See the star? We never light that one. It’s the printing works. Nico says if we stop there he has to get out.');
}

async function prints(d: Director, w: World) {
  await d.look({ x: 8, y: 3 }, 0.71, { acting: 'chalk-trail' });
  await d.say(null, 'Bare footprints lead away from the swings. Left, left, left. Beside each one, a little block of marks in the clay.');
  await d.say({ ...mila, acting: 'chalk-toes' }, 'I told him Miss Keene doesn’t let us out in bare feet. He said, “Good thing I’ve only got the one.”');
  await d.look({ x: 13, y: 1 }, 0.77, { acting: 'shoe-type' });
  await d.say(null, 'A shoe hangs from the fence by one lace. Tiny letters stick out of the sole, all backwards.');
  w.flag('found-sole');
  if (w.has('carry-grukka')) {
    await deliver(d, w, 'grukka', 'You traced the barefoot pupil to the fence.', 'There’s your right foot. See those ridges? I was tracking a boy and a printing press. Saved me a walk, him wearing it.', 'chalk-tracker');
    await d.look({ x: 12, y: 3 }, 0.65, { acting: 'shoe-clay' });
    await d.say(null, 'In the clay the letters run the right way round. READ THE BACK. An arrow points to the heel.');
    w.flag('read-heel');
  }
}

async function over(d: Director, w: World) {
  const fence = here(NICO, 'nico', 14, 1, 13, 2);
  await d.crowd([fence, here(GIRL, 'driver', 13, 2, 14, 1), here(SYLVIE, 'sylvie', 12, 3, 14, 1)]);
  await d.look({ x: 13.5, y: 1.5 }, 0.76, { acting: 'chalk-lace' });
  await d.say(null, 'A boy ducks through the broken fence. He takes down one shoe and hops about, pulling it on. There’s ink up to his elbow.');
  await d.say(nico, 'Birdie, is she still here? The one who grew up? I think I’ve got her little girl’s name.');
  const talk = await d.choose(nico, 'Promise you won’t give it to my teacher.', [
    ...only(w.has('read-heel'), { id: 'heel', text: 'Your shoe says to read the back. Show me?' }),
    ...only(w.has('won-recess'), { id: 'show-pin', text: 'Show the pin. “I skipped your stop.”' }),
    { id: 'promise-nico', text: 'I promise. Give it to Sylvie.' },
    { id: 'teacher', text: 'Let her help. You choose what she sees.' },
  ]);
  if (talk.id === 'teacher') {
    w.flag('nico-teacher');
    await d.say(nico, 'I’ll copy the bit she needs. I made a picture of her on the back and I’ve got the nose wrong.');
  } else if (talk.id === 'show-pin') {
    w.flag('nico-star');
    await d.say(nico, 'Keep that on. If you go in through the loading bay they’ll think you’re a driver.');
  } else if (talk.id === 'heel') {
    w.flag('nico-heel');
    await d.say(nico, 'I set those letters myself. Had to walk up and down in the mud to read my own writing.');
  } else w.flag('nico-private');
  await d.look({ x: 13.5, y: 1.5 }, 0.76, { acting: { proof: 'front' } });
  await d.say(null, 'He pulls a roll of blue paper out of his sleeve. It smells of vinegar. At the top, the name of a new driver. Ada Bell.');
  await d.say({ ...SYLVIE, acting: 'chalk-front' }, 'That’s my daughter. I never signed a form for her.');
  await d.say({ ...nico, acting: 'chalk-front' }, 'Turn it over. They’re using the old signatures again.');
  await d.look({ x: 13.5, y: 1.5 }, 0.76, { acting: { proof: 'turn' } });
  await d.say(null, 'Niles Bell. The B is almost a figure eight. Someone has drawn a huge pair of spectacles around it.');
  await d.say({ ...GIRL, acting: 'chalk-back' }, 'I drew those. I was sitting on Dad’s knee. He kept saying, “Hold still, Sylvie. My name’s getting longer.”');
  await d.say({ ...SYLVIE, acting: 'chalk-back' }, 'Can you get us into the printing works?');
  await d.say({ ...nico, acting: 'chalk-back' }, 'I got out in a sack. I’ll show you the way in, but you’ll have to think of your own way out.');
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
    await d.look({ x: 8, y: 8 }, 1.47);
    await d.say(null, 'October leaves lie across a chalk railway. Four stops, two girls. By the benches, three children have front-row seats for a fight between two snails.');
    await d.say(mila, 'Nico climbed the fence by the slide. I’m the passenger till he gets back. Are you good at guessing?');
    for (;;) {
      await d.look({ x: 9, y: 7 }, 1.22);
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
