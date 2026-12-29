import { permission, paperText } from './permission';
import { SUTTER } from './composing';
import type { Chapter, Director, DismissalBeat, Speaker, StepBeat } from './director';
import { THIRD, byCarOne, student, teachers } from './driving';
import { MILLER } from './low-fell';
import { SALT } from './mile-zero';
import { SYLVIE, here } from './number-six';
import { TRAVELLER, WORKER, as, only } from './people';
import { MILA, NICO } from './recess';
import { FLOWERS } from './rescue';
import { FOURTH_ACT, GIRL, MISS_KEENE, roomNine } from './school';
import { ARTHUR } from './window';
import type { World } from './world';

export const SHOE: Required<Speaker> = {
  name: 'Shoe', look: { ...WORKER, body: 'wolf', tint: '#79554b', scale: 0.68, features: ['floppy-ears', 'inked-paw'] },
};

const atCar = (who: Required<Speaker>, stepDown: StepBeat) => ({ ...who, acting: { stepDown } });

async function train(d: Director, w: World) {
  await d.scene('runout', 'day', byCarOne(w));
  await d.showObject('home-board', true);
  await d.showObject('last-brake', true, false);
  const pupil = student(w), teacher = { ...atCar(GIRL, 'book'), to: pupil };
  const crew = [here(FLOWERS, 'flowers', 10, 4, 8, 3), here(MILLER, 'pella', 11, 5, 9, 4),
    ...(pupil ? [here(pupil, 'pupil', 13, 4, 14, 3)] : [])];
  const steps = teachers();
  const mother = here({ name: 'The baby’s mother', look: { ...TRAVELLER, cloth: '#8c4864', hair: '#352337', features: ['braids'] } }, 'mother', 11, 4, 12, 4);
  await d.crowd([...steps, ...crew, mother]);
  await d.look({ x: 12, y: 3 }, 1.31, { acting: { stepDown: 'arrival' } });
  await d.cue('doors');
  await d.say(null, 'First Station. Forty-seven names on the list. The last passenger off the train is asleep on her mother’s shoulder.');
  await d.look({ x: 10.2, y: 4.3 }, 0.78);
  await d.say(atCar(MILLER, 'arrival'), w.has('birth-first') ? 'Twenty-six minutes old, by your reckoning. I’ll tell her you kept count.'
    : w.has('birth-ask') ? 'Her brother wants it put on record that he found both boots.' : 'We liked your drawing. The house was that color when I was a girl.');
  await d.crowd([...steps, ...crew]);
  if (w.has('rescued-flock')) await d.say(FLOWERS, 'I’ve put the sheep in the waiting room. Give it ten minutes before you open the door.');
  else if (w.has('high-flock')) await d.say(MILLER, 'Keep that map dry. I’m going back on the first train. I’ll have those ewes down before the kettle boils.');
  await d.say(atCar(NICO, 'pass'), 'May drove us in. Missed the line by about a foot. Pass.');
  await d.say({ ...atCar(FLOWERS, 'pass'), to: NICO }, 'Does that mean I’m the driver?');
  await d.say({ ...atCar(NICO, 'pass'), to: FLOWERS }, 'If you want. If you don’t I’ll move it up the foot and we can have the whole conversation again.');
  await d.say({ ...atCar(FLOWERS, 'hat'), to: NICO }, 'Give us the hat.');
  await d.look({ x: 14, y: 3.6 }, 0.8);
  await d.say(teacher, 'You drove the whole way with us beside you. Sign us off here. The next shift is yours.');
  if (w.has('pupil-mother')) {
    await d.say({ ...atCar(SYLVIE, 'book'), to: GIRL }, 'Birdie, I’ll take the next turn. Take your time getting down. I get a fright if the step’s too far away.');
    await d.say(teacher, 'So do I. You go down backwards. Then you can’t see how far it is.');
  } else if (w.has('pupil-print')) {
    await d.say({ ...atCar(SUTTER, 'book'), to: GIRL }, 'Do I put my name here?');
    await d.say(teacher, 'Your own. Write it out longhand.');
    await d.look({ x: 14, y: 3.6 }, 0.8, { acting: { stepDown: 'pocket' } });
    await d.say(null, 'He puts the stamp back in his pocket.');
  } else if (w.has('pupil-her-choice')) {
    await d.say({ ...atCar(ARTHUR, 'book'), to: GIRL }, 'You never said what you charge for a lesson.');
    await d.say(teacher, 'A pencil. And I want the stamp with the little dog on it.');
    await d.say({ ...atCar(ARTHUR, 'book'), to: GIRL }, 'Costly business. I’ll have to learn very fast.');
  } else {
    await d.say(teacher, w.tale.ending === 'relieved' ? 'You hold a brake like you’ve done it before. I hope somebody comes to take your place too.'
      : 'Keep your fingers loose over the spring. You can let go when the wheels stop.');
    await d.look({ x: 14, y: 3.6 }, 0.8, { acting: { stepDown: 'book' } });
    await d.say(null, 'You sign your name under hers. For the next shift, Car One is yours.');
  }
  await d.say(atCar(GIRL, 'rail'), 'Will you stand here with me a minute? Just in case it doesn’t take.');
  const answer = await d.choose(null, 'One of her hands is still on the rail.', [
    { id: 'out-hand', text: 'Hold out your hand. Let her come down backwards.' },
    { id: 'out-wait', text: 'Sit down on the step. Wait with her.' },
    ...only(w.has('delivered-brannoch'), { id: 'out-blocks', text: 'Unbuckle the blocks. Put them down as an extra step.', why: 'Brannoch’s carpentry' }),
    ...only(w.has('ripe-pear'), { id: 'out-pear', text: '“There’s a sink in the market. Let’s go and make a mess of it.”', why: 'A pear for the road' }),
  ]);
  w.flag(answer.id);
  const down = here(GIRL, 'driver', 13, 5, 14, 3);
  await d.crowd([...crew, down, ...steps.slice(1)]);
  const stepDown = answer.id === 'out-hand' ? 'hand' : answer.id === 'out-blocks' ? 'blocks' : answer.id === 'out-wait' ? 'wait' : 'pear';
  await d.look({ x: 14, y: 3.6 }, 0.8, { acting: { stepDown } });
  await d.say(null, answer.id === 'out-hand' ? 'She misses the bottom step. You catch her. Her hand closes over two of your fingers.'
    : answer.id === 'out-wait' ? 'By the time you’ve counted every rivet on the step, she’s down. She hasn’t let go of your sleeve.'
    : answer.id === 'out-blocks' ? 'One block for each foot. The last few inches she jumps.'
    : 'She’s down before you’ve finished the sentence. She checks both elbows.');
  await d.say(atCar(GIRL, stepDown === 'blocks' ? 'landed' : 'down'), 'Look at that. Train’s still here.');
  await d.crowd([...crew, down, here(NICO, 'nico', 9, 3, 10, 4), here(THIRD, 'third-driver', 3, 4, 5, 4)]);
  await d.look({ x: 9, y: 4 }, 1.35);
  await d.say(null, 'The other drivers follow. Some of them have to be carried. One boy gets off, gets back on and gets off again.');
  await d.say(atCar(FLOWERS, 'watch'), w.has('terms-pairs') ? 'We’ll each bring somebody else along to learn the return journey. Even if it means I have to call my sister.'
    : w.has('terms-public-roll') ? 'We’ve got a meeting before the next trip. Anyone who wants their name off the roll, I’ll do that first.'
    : 'The relief book is on the counter at the market. I’ll take the first watch. I’m here till six.');
  await d.say(atCar(FLOWERS, 'watch'), 'Park the train. You can all go up to the school. I’ll come and get you if anything moves.');
  w.flag('class-off');
  w.did('All thirty drivers stepped down. Their adult pupils signed the relief book.');
}

const classList = (w: World) => [
  here(MISS_KEENE, 'keene', 10, 3, 9, 4), here(GIRL, 'driver', 11, 4, 10, 3),
  here(MILA, 'mila', 4, 2, 5, 3), here(NICO, 'nico', 8, 4, 9, 3), here(SYLVIE, 'sylvie', 12, 4, 11, 4),
  ...(w.has('salt-class') ? [here(SALT, 'salt', 9, 2, 4, 2)] : []),
  ...(w.has('sutter-with') ? [here(SUTTER, 'sutter', 7, 2, 9, 3)] : []),
];

async function nextClass(d: Director, w: World) {
  const amos = w.has('sutter-heard');
  const pick = await d.choose(null, amos ? 'Thirty children are expecting a train. Nobody’s told them they can stay home.' : 'Miss Keene has a second register on her desk. Thirty new children, starting with Ada Bell.', [
    { id: 'slip-cancel', text: amos ? '“Will you cancel the pickups in writing, Mr. Sutter?”' : 'Ask Miss Keene to send each family a cancellation.' },
    { id: 'slip-nico', text: '“Nico, what would you have liked somebody to tell you?”' },
    ...only(w.has('kept-proof') || w.has('rubbing'), {
      id: 'slip-glasses', text: '“Birdie, could you tell Ada whose trip he signed for?”', why: w.has('kept-proof') ? 'Nico’s proof' : 'Nico’s rubbing',
    }),
  ]);
  w.flag(pick.id);
  const paper = permission(w.tale)!;
  await d.look({ x: 9, y: 3 }, 0.68, { acting: { permission: paper } });
  await d.say(null, paperText(paper));
  if (paper.kind === 'cancel') await d.say(amos ? SUTTER : MISS_KEENE, amos
    ? 'Thirty signatures, all my own. I’ll take them round myself. Will you take Ada’s?'
    : 'Twenty-nine for the post. You’ll see Ada before the first delivery. Will you take hers?');
  else if (paper.kind === 'nico') await d.say(NICO, 'Give her that. She can turn it over and see what she’s missing. Mostly cabbage.');
  else await d.say(GIRL, 'I was on his knee. I couldn’t reach the bottom of the page. You can tell her that too.');
  w.did('You kept a paper for Ada. Bring it out at ten past ten on her birthday.');
}

const inClass = (who: Required<Speaker>, dismissal: DismissalBeat) => ({ ...who, acting: { dismissal } });

async function register(d: Director, w: World) {
  await roomNine(d, w);
  const room = classList(w);
  await d.crowd(room);
  await d.look({ x: 8, y: 3 }, 1.08);
  await d.say(null, 'Room Nine. The children are late back from their school trip. Miss Keene has their lunches ready.');
  if (w.has('salt-class')) {
    await d.say(inClass(SALT, 'salt'), 'My name is Enoch Salt. I signed the order that kept you driving. When Mila rang for help, nobody heard her. I’d had her bell disconnected.');
    await d.look({ x: 4.6, y: 2 }, 0.68);
    await d.say(inClass(MILA, 'salt'), 'I want you to tell it to my mum. She thinks I liked it.');
    await d.say(inClass(SALT, 'salt'), 'Will you tell me where she lives?');
    await d.say(inClass(MILA, 'salt'), 'No. I’ll take you.');
    w.flag('salt-witness');
  }
  if (w.has('sutter-with')) {
    await d.look({ x: 7.8, y: 3 }, 0.84);
    if (w.has('sutter-invited')) await d.say(inClass(GIRL, 'amos'), 'You can speak now, Amos. Anybody who wants to go can go.');
    await d.say(inClass(SUTTER, 'amos'), 'I’ve been printing names for this class. Some of them belong to your families. I thought you could go home if I sent another class in your place.');
    await d.say(inClass(NICO, 'amos'), 'You could have asked us.');
    await d.say(inClass(SUTTER, 'amos'), 'Yes.');
    await d.look({ x: 7.8, y: 3 }, 0.76, { acting: { dismissal: 'amos' } });
    await d.say(null, 'He waits a long time for the next question.');
    w.flag('sutter-heard');
  }
  await nextClass(d, w);
  if (w.has('parks-dog')) {
    await d.crowd([...room, here(SHOE, 'shoe', 8, 3, 8, 4)]);
    await d.look({ x: 8, y: 3.6 }, 0.66, { acting: { dismissal: 'door' } });
    await d.say(null, 'Something brown and very pleased with itself trots in. A black paw print on every other board.');
    await d.say(inClass(NICO, 'dog'), 'I asked for a dog. Have you got a name?');
    await d.look({ x: 8, y: 3.6 }, 0.76, { acting: { dismissal: 'chin' } });
    await d.say(null, 'It puts its chin on his shoe.');
    await d.say(inClass(NICO, 'name'), 'I thought so.');
    w.flag('shoe-home');
  }
  await d.look({ x: 10.7, y: 3.6 }, 0.72);
  await d.say({ ...MISS_KEENE, acting: 'class-three' }, 'Birdie Bell?');
  await d.say({ ...GIRL, acting: 'class-three' }, 'Here.');
  await d.say({ ...MISS_KEENE, acting: 'class-three' }, 'And tomorrow?');
  await d.say({ ...GIRL, acting: 'class-three' }, 'Am I allowed to come back?');
  await d.say({ ...MISS_KEENE, acting: 'class-three' }, 'If you do you’ll have to bring a clean shirt. We’ve got pictures.');
  await d.look({ x: 14, y: 0.3 }, 0.43, { acting: { dismissal: 'clock' } });
  await d.say(null, 'The clock makes a small, expensive sound.');
  await d.showObject('school-minute', true);
  w.flag('eleven-past');
  await d.look({ x: 14, y: 0.3 }, 0.76, { acting: { dismissal: 'clock' } });
  await d.say(null, 'Eleven minutes past ten.');
  await d.look({ x: 11.2, y: 3.7 }, 0.69);
  await d.say(inClass(GIRL, 'ow'), 'Ow.');
  await d.look({ x: 11.2, y: 3.7 }, 0.76, { acting: { dismissal: 'tooth' } });
  await d.say(null, 'On the palm of her hand, very white, a tooth.');
  await d.say(inClass(SYLVIE, 'double'), 'Don’t lose that. Dad pays double for the first one.');
  if (w.has('bell-cards')) await d.say(inClass(GIRL, 'double'), 'I’ll keep my hand on the coins.');
  else if (w.along('pip')) await d.say(as('pip'), 'If I were you I’d ask him for it in writing.');
}

export const ELEVEN_PAST: Chapter = {
  id: 'eleven-past', title: 'A Minute of Her Own', place: FOURTH_ACT,
  lead: w => w.has('eleven-past') ? 'Find out who’s upstairs.' : w.has('class-off') ? 'Go back to Room Nine.' : 'Meet the school train and change drivers.',
  async play(d, w) {
    await train(d, w);
    await register(d, w);
    await d.say(null, 'Footsteps on the ceiling. A few at first. Soon you can hardly hear the children.');
    await d.say({ ...MISS_KEENE, acting: 'class-three' }, 'The families are here. They’ve come for the children.');
    await d.say({ ...SYLVIE, acting: 'class-three' }, 'Those are the people from my street. Who told them to bring their keys?');
    w.did('The clock in Room Nine moved for the first time in forty years. The families are upstairs.');
    w.grow(await d.grow());
  },
};
