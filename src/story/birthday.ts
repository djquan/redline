import { permission, paperAnswer } from './permission';
import { byReturn } from './paper-birds';
import { schoolBack } from './photograph';
import { welcome } from './welcome';
import { ballPlayers, BIRD, classPhoto } from './birthday-photo';
import type { BirthdayBeat, Chapter, Choice, Director, Speaker } from './director';
import { WINNIE, letter, reply } from './lending-library';
import { SHOE } from './eleven-past';
import { lostMorning, otherSide } from './mornings';
import { NILES } from './long-table';
import { reflection } from './long-distance';
import { SYLVIE, here } from './number-six';
import { ADA } from './other-side';
import { as, only } from './people';
import { toys, partyGame } from './playground';
import { NICO } from './recess';
import { across } from './snail-siding';
import { FOURTH_ACT } from './school';
import type { World } from './world';

const atParty = (who: Required<Speaker>, birthday: BirthdayBeat) => ({ ...who, acting: { birthday } });

function guests(w: World, em: Required<Speaker>, game?: 'rings' | 'toys') {
  return [
    here(SYLVIE, 'sylvie', 12, 4, 10, 5), here(NILES, 'niles', 17, 4, 15, 5),
    here(NICO, 'nico', 4, 4, 3, 3), ...(w.has('shoe-home') ? [here(SHOE, 'shoe', 3, 4, 4, 4)] : []),
    here(em, 'em', 9, 6, 10, 5),
    ...letter(w) ? [here(WINNIE, 'winnie', 8, 10, 8, 9)] : [],
    ...(game === 'toys' ? [here(ADA, 'ada', 5, 6, 5, 8), here(BIRD, 'bird', 4, 6, 5, 8)]
      : game === 'rings' ? [here(ADA, 'ada', 14, 12, 15, 9), here(BIRD, 'bird', 13, 12, 15, 9)]
      : [here(ADA, 'ada', 10, 5, 11, 5), here(BIRD, 'bird', 11, 5, 10, 5)]),
  ];
}

async function saturday(d: Director, w: World, em: Required<Speaker>) {
  await d.scene('birthday', 'day');
  if (w.has('tree-ball')) {
    await d.showObject('birthday-pear', true);
    if (w.has('shoe-home')) await d.showObject('mitt-ball', false);
  }
  await d.crowd(guests(w, em));
  await d.look({ x: 10.5, y: 3.7 }, 1.44);
  await d.say(null, 'Saturday. The ball field south of Plover Street. Somebody’s tied a balloon to every place the ball can get stuck.');
  if (w.has('day-off')) {
    await d.say(null, 'The first hour of your day off went to Mrs. Glass. Your eyes were shut when it happened. You’re fairly sure they still are.');
    if (w.along('brannoch')) await d.say(as('brannoch'), 'Tea. Mind the rim. Aye, it’s supposed to be that color.');
    w.flag('hour-paid');
  }
  if (w.has('cover-shift')) {
    await d.say(null, 'You got here straight from the Works. On your lunch pail, in half a dozen different hands, somebody has written THANKS. Vera has left the shell on the egg.');
    w.flag('shift-paid');
  } else if (w.has('leave-shift')) {
    await d.say(null, 'Somewhere beyond the bleachers a whistle calls the night crew back to work. You know the names on the sheet.');
  }
  if (w.has('water-shift')) {
    await d.say(null, 'You’ve been on the pump since four. You can hardly close your hands. The tops of both gloves are wet from people shaking them.');
    w.flag('pump-done');
  }
  await d.look({ x: 10.8, y: 5 }, 0.72);
  await d.say(ADA, 'You came! Did you bring Em?');
  await d.say(em, 'I brought myself. I was told there was cake.');
  await d.say(BIRD, 'You have to wait. I’ve been here since eight.');
  await d.look({ x: 10.8, y: 5 }, 0.72, { acting: { birthday: 'cap' } });
  await d.say(null, 'Birdie’s in blue. She keeps reaching up to straighten a cap she isn’t wearing.');
  await d.say(SYLVIE, w.has('city-flats') ? 'We were going to have it on Eighth. Then we counted how many children wanted to come.'
    : 'We were going to have it in the kitchen. Then Ada invited the whole of Room Nine.');
  if (w.has('dry-park')) await d.say(SYLVIE, 'No drinking fountains. Leon brought the water round in a milk float. Are you all right for a glass?');
  if (w.has('tree-ball')) {
    await d.look({ x: 2.4, y: 1.7 }, 1.04);
    await d.say(null, 'The six-fifteen pear is still out in left field. One of the branches has a catcher’s mitt on it.');
  }
  await d.look({ x: 10, y: 5 }, 0.74);
  await d.say(ADA, 'What time is it?');
  await d.say(SYLVIE, 'Quarter to ten. Same as it was when you asked me a minute ago.');
  await d.say(ADA, 'Only I think we’d better do everything before ten past.');
  const answer = await d.choose(null, 'The old permission slip said she’d be collected on her ninth birthday.', [
    { id: 'show-date', text: '“We stopped the press. Nobody’s coming for you.”' },
    { id: 'sit-ten', text: '“Where would you like me to be at ten past?”' },
    ...only(w.has('stop-lift-type'), { id: 'birthday-type', text: 'Let her hold the metal letters of her own name.', why: 'From the printing press' }),
  ]);
  w.flag(answer.id);
  await d.say(atParty(ADA, 'by-cake'), answer.id === 'sit-ten' ? 'Right behind me. Mum and Birdie have got the sides.'
    : answer.id === 'birthday-type' ? 'It’s backwards. Oh. You have to read it in the spoon.'
    : 'I know. I told my stomach that. It wants a second opinion.');
  await d.say(atParty(BIRD, 'by-cake'), 'We’ll do the candles at ten past. You can hold my hand the whole time.');
  w.flag('party-started');
}

const pegs = ['off the board', 'one', 'two', 'three'];
type Peg = 0 | 1 | 2 | 3;

function offers(w: World, first: Peg): Choice[] {
  const wind = first === 2 || w.has('read-wind');
  return [
    ...only(first !== 1, { id: 'peg-1', text: 'Drop it over the little green peg.', why: '1 point · Sure thing' }),
    ...only(first !== 2, { id: 'peg-2', text: 'Skim it onto the red peg.', why: '2 points · Sure thing' }),
    ...only(first !== 3, { id: 'peg-3', text: wind ? 'Wait for the flags to fall. Aim for gold.' : 'Try for gold through the crosswind.',
      ...(wind ? { why: '3 points · You know the wind' } : { check: { skill: 'acrobatics', dc: 28 }, why: '3 points · A miss scores nothing' }) }),
    ...only(first === 0 && w.along('grukka') && !wind, { id: 'peg-wind', text: '“Grukka, which way’s the wind blowing?”' }),
  ];
}

async function pitch(d: Director, w: World, turn: 'first' | 'last', first: Peg = 0): Promise<Peg> {
  const pick = await d.choose(null, turn === 'first' ? 'Two rings. Three points to beat. You can’t score on the same peg twice.'
    : `Last throw. You have ${first}. Ada has 3.`, offers(w, first));
  if (pick.id === 'peg-wind') {
    w.flag('read-wind');
    await d.say(as('grukka'), 'Watch the flags, not the trees. Every fourth breath they go slack. There.');
    return pitch(d, w, turn, first);
  }
  const peg = (pick.passed === false ? 0 : Number(pick.id.at(-1))) as Peg;
  if (turn === 'first' && !peg) w.flag('wide-ring');
  await d.look({ x: 15.05, y: 10.46 }, 0.84, { acting: { birthday: peg === 2 && turn === 'first' ? 'rings' : 'score' } });
  await d.showObject(`quoit-${turn}-${peg}`, true);
  if (peg === 0) await d.say(null, turn === 'last' && w.has('wide-ring')
    ? 'It clips the top of the peg and comes down beside the first ring. At least you’ve got a matched pair.'
    : 'A gust catches it. The ring bounces off the edge of the board.');
  else if (peg === 2 && turn === 'first') await d.say(BIRD, 'See the flags when you threw that? Wait till they go slack again and you could get the three.');
  else await d.say(null, 'It rattles on the peg. A clean ' + pegs[peg] + '.');
  return peg;
}

async function game(d: Director, w: World, em: Required<Speaker>) {
  await d.crowd(guests(w, em, 'rings'));
  await d.look({ x: 15, y: 10.8 }, 0.82);
  await d.say(atParty(ADA, 'rings'), 'Aunt Birdie. You said you’d let me win.');
  await d.say(atParty(BIRD, 'rings'), 'I let you win at cards. I’ve only got two silver, you know.');
  await d.say(atParty(ADA, 'rings'), 'I’m one ring down. First one went over the fence.');
  await d.look({ x: 15.05, y: 10.46 }, 0.84, { acting: { birthday: 'score' } });
  await d.showObject('quoit-ada-3', true);
  await d.say(null, 'Her second one goes straight onto the tallest peg. Birdie lets out a terrific yell.');
  const first = await pitch(d, w, 'first');
  const score = first + await pitch(d, w, 'last', first);
  w.flag('rings-' + score);
  if (score > 3) {
    await d.say(atParty(ADA, 'rings'), 'I didn’t say you had to let me win.');
    await d.say(null, 'She takes an orange ribbon out of her pocket and pins it on you, very carefully, so the point comes out again.');
    w.flag('won-ribbon');
  } else if (score === 3) {
    await d.say(atParty(BIRD, 'rings'), 'Dead heat. One end each.');
    await d.say(null, 'You and Ada make an extremely slow lap of the diamond holding opposite ends of a very short ribbon.');
    w.flag('shared-ribbon');
  } else {
    await d.say(atParty(ADA, 'rings'), 'I WON. I mean. You played very well.');
    await d.say(atParty(BIRD, 'rings'), 'She’s been practising that last bit all morning.');
    w.flag('ada-ribbon');
  }
  w.flag('played-rings');
  await d.crowd(guests(w, em));
}

async function bag(d: Director, w: World) {
  await d.look({ x: 12, y: 4 }, w.has('deliver-bag') || w.has('bag-home') ? 0.54 : 0.78);
  if (w.has('deliver-bag') || w.has('bag-home')) await d.showObject('schoolbag-sylvie', true);
  if (w.has('deliver-bag')) {
    await d.say(null, 'You hand Sylvie the bag May caught as the luggage cars went under. She puts her hand through the strap. It won’t go past her elbow.');
    await d.say(SYLVIE, 'Where do I sign?');
    await d.look({ x: 12, y: 4 }, 0.54, { acting: 'bag-signed' });
    await d.say(null, 'She signs beside the little purple letters under the flap. The S still tilts to the left.');
    w.flag('bag-home');
    await d.say(null, 'Sylvie takes a little green tin out of the bottom. Birdie spins the lock to their father’s birthday. It clicks open.');
  } else if (w.has('tell-bag')) {
    await d.say(SYLVIE, 'I had a note from Luz about my bag. I told her she could keep the bag. I’d just like the little tin from the bottom.');
  } else if (w.has('bag-home')) {
    await d.say(SYLVIE, 'We opened my old bag last night. Birdie knew the combination on the tin. I’d been trying my birthday. It was Dad’s.');
  } else await d.say(SYLVIE, 'We sat up till midnight going through my old sewing things. One of us knew what everything was for and it took years off the other one.');
  if (w.has('call-niles')) await d.say(SYLVIE, 'Dad rang last night just to ask me if I was warm enough.');
  if (w.has('call-sylvie')) await d.say(SYLVIE, 'I played the message for Birdie. She’d like it known she’s never lost a coat in her life.');
  if (w.has('bag-home')) {
    await d.look({ x: 12, y: 4 }, 0.6, { acting: 'tooth-receipt' });
    await d.say(null, 'Birdie has a slip of paper for the tin. “Received from Birdie Bell, one tooth. Bottom left. Two silver.”');
    await d.say({ ...SYLVIE, acting: { tooth: 'paid' } }, 'Dad. You paid me two silver for that very tooth.');
    await d.say({ ...NILES, acting: { tooth: 'both' } }, 'Two different girls came to my counter. I paid them both.');
    await d.look({ x: 12, y: 4 }, 0.62, { acting: { tooth: 'test' } });
    await d.say(null, 'Birdie gives the next one a careful wiggle.');
    await d.say({ ...BIRD, acting: { tooth: 'ask' } }, 'Are you still in business?');
    await d.say({ ...NILES, acting: { tooth: 'hours' } }, 'I open at nine on Monday. Gives me Sunday to find the money.');
  } else if (w.has('tell-bag')) await d.say(SYLVIE, 'I used to keep my teeth in that tin. Birdie wants it for the money Dad gave her.');
  await d.say(SYLVIE, w.has('city-flats') ? 'Birdie likes having the buses right outside. Got up at six to wave at the drivers.'
    : 'Birdie tried the little room. Came and got in with me about three. I was very glad she did.');
  if ((w.has('cup-loop') || w.has('cup-ear')) && !w.has('cup-picnic')) {
    const ear = w.has('cup-ear');
    const news = w.has('told-sylvie') ? 'Dad read the lease. Pointed out guests could only stay three nights. I had to show him the next two words. “In succession.”'
      : w.has('niles-apology') ? 'I got Dad a practice lock. He’s teaching Ada. He knocks and she makes him say who it is.'
      : 'Dad brings me the heel every morning. I never told him to cut it on the slant. Who do you think he asked?';
    await d.say(SYLVIE, news);
    await d.look({ x: 12, y: 4 }, 0.69, { acting: { bellCup: ear ? 'ear' : 'loop', picnic: true } });
    await d.say(null, ear ? 'Ada and her granddad carry the lemonade, one handle each. They’ve worked out how to walk in step.'
      : 'Niles has his whole hand through the red loop. He comes across the grass with a cup of lemonade for his daughter.');
    w.flag('cup-picnic');
  }
  await byReturn(d, w, SYLVIE);
  w.flag('party-sylvie');
}

async function picture(d: Director, w: World, em: Required<Speaker>) {
  await d.look({ x: 16.5, y: 3.4 }, 0.83);
  await d.say(NILES, w.has('rescued-plates') ? 'Borrowed this from the people at Low Fell. They brought a whole box of plates on the train.'
    : 'If you’d all come over here. My two girls have gone through a whole packet of film between them. I’ve got one left.');
  await d.say(em, 'Will I be in it?');
  const side = await d.choose(em, 'There’s a little mirror in the back of a camera. I don’t know which side of it I’ll come out on.', [
    { id: 'em-left', text: '“You stand on the left. I’ll take the right.”' },
    { id: 'em-right', text: '“I’m by Ada. You take the far side of Birdie.”' },
  ]);
  w.flag(side.id);
  await d.say(NILES, 'All four of you. Look at my nose.');
  await d.look({ x: 16.5, y: 3 }, 0.67, { photograph: ballPlayers(w).map(p => p.look), location: 'birthday' });
  await d.say(null, 'The picture comes up slowly in the sun. The flags first. Then four pairs of eyes.');
  await d.say(em, side.id === 'em-left' ? 'That’s me on the left. I’m going to write it down for you.' : 'I’m on the right. Here, lend me a pen.');
  w.flag('ball-photo');
  w.did('Niles took a photograph of you, Em, Birdie and Ada. Em signed the back.');
}

async function outfield(d: Director, w: World) {
  await d.look({ x: 3.3, y: 3.2 }, 0.86);
  if (w.has('shoe-home')) {
    await d.say(NICO, 'He won’t fetch. Here, you try.');
    await d.look({ x: 4, y: 4 }, 0.68, { acting: 'fetch-boy' });
    await d.say(null, 'You throw the ball. Shoe watches it go. Nico brings it back in his teeth.');
    await d.say(NICO, 'I think I might have done the lesson backwards.');
  } else {
    await d.say(NICO, 'Want to see my picture from yesterday?');
    await d.look({ x: 4, y: 4 }, 0.69, { photograph: classPhoto(), location: 'school' });
    await d.say(null, 'Room Nine. All thirty children and Miss Keene. In the front, a little space between two boys.');
    w.flag('class-photo');
    await d.say(NICO, 'That’s for anybody who comes to school on Monday. Here, keep this one. We got a whole sheet of them.');
  }
  if (w.has('tree-ball')) {
    await d.say(null, w.has('shoe-home') ? 'The six-fifteen pear has her mitt up. Nico pretends he hasn’t seen it.'
      : 'A pear drops into the grass. It rolls over to Nico and waits.');
    await d.say(NICO, 'I don’t like playing against her. She can get to first and keep one foot on third.');
  }
  if (w.has('spare-room')) await d.say(NICO, 'We still have that spare bed. I’ve put my name on the bottom bunk, though.');
  if (w.has('snail-solved')) {
    await d.say(NICO, (w.has('snail-red') ? 'Red was in the ticket office' : 'Blue was in the ticket office') + ' when I got there. By the time I got the key in the door they’d sold four tickets.');
    await d.look({ x: 3.3, y: 3.2 }, 0.68, { acting: { snails: across, tin: w.has('snail-conductor'), party: true } });
    await d.say(null, 'Nico unfolds a matchbox on the grass. Both passengers are waiting for the return trip.');
  }
  w.flag('party-nico');
}

async function firstDay(d: Director, w: World) {
  await d.look({ x: 4, y: 4 }, 0.7);
  const sign = welcome(w.tale);
  const answer = await d.choose(NICO, 'We’re pinning one to the gate. What would you want to know on your first day?', [
    { id: 'monday-lunch', text: 'Who can I sit with at lunch?' },
    { id: 'monday-game', text: 'How do I get into a game at recess?' },
    ...only(!!sign, { id: 'monday-sign', text: 'How do I know I’ve got the right door?', why: 'Draw Ada’s welcome sign' }),
  ]);
  w.flag(answer.id);
  w.flag('monday-note');
  const note = schoolBack(w.tale);
  await d.look({ x: 4, y: 4 }, 0.69, { acting: { photoBack: note } });
  await d.say(null, 'Nico borrows your knee for a desk. He writes on both copies. “' + note.lines.join(' ') + '”');
  await d.say(NICO, answer.id === 'monday-lunch' ? 'I’ll sit in the middle. Then there’s a side each if we get two.'
    : answer.id === 'monday-game' ? 'That was my trouble. I thought you had to know how to play.'
    : 'I saw that on Ada’s door. Hold still, I’m getting bits of your trousers.');
}

async function fetchAgain(d: Director, w: World) {
  await d.look({ x: 4, y: 4 }, 0.7);
  const pitch = await d.choose(NICO, 'Give us one more go. I’ll try to stay here this time.', [
    { id: 'fetch-roll', text: 'Roll the ball to Shoe.' },
    { id: 'fetch-bluff', text: 'Wind up for a great big throw. Keep the ball.' },
    ...only(w.has('tree-ball'), { id: 'fetch-pear', text: 'Aim for the mitt on the six-fifteen pear.' }),
  ]);
  const play = pitch.id === 'fetch-roll' || pitch.id === 'fetch-pear' ? pitch.id : 'fetch-bluff';
  w.flag(play);
  w.flag('played-fetch');
  await d.look({ x: 4, y: 4 }, 0.68, { acting: play });
  if (play === 'fetch-roll') {
    await d.say(null, 'Shoe rolls it back with his nose. Nico makes it half a step before he catches himself.');
    await d.say(NICO, 'I’m getting good at this.');
  } else if (play === 'fetch-bluff') {
    await d.say(null, 'Nico’s halfway to first. Shoe hasn’t taken his eyes off your hand.');
    await d.say(NICO, 'He knows that one. He does it to me with the good stick.');
  } else {
    await d.say(null, 'The ball goes into the mitt. A pear comes back, with one green leaf for a handle.');
    await d.showObject('mitt-ball', true);
    await d.say(NICO, 'Yesterday we got six of those and a bus transfer.');
  }
}

async function thirdBase(d: Director, w: World, em: Required<Speaker>) {
  const bag = toys(w.tale);
  await d.crowd(guests(w, em, 'toys'));
  const base = { x: 4.6, y: 6.8 };
  await d.look(base, 0.76);
  await d.say(ADA, 'I can make up a game with anything. Birdie says I can’t. Have you got something we can try?');
  let start = 0;
  for (;;) {
    const next = start + 3;
    const pick = await d.choose(null, 'Lend the girls one thing for a few minutes. You’ll get it back.', [
      ...bag.slice(start, next).map(p => ({ id: 'show-' + p.id, text: p.name, why: p.game.title })),
      ...only(next < bag.length, { id: 'show-more', text: 'Look deeper in the pack.' }),
      ...only(start > 0 && next >= bag.length, { id: 'show-first', text: 'Back to the top.' }),
      { id: 'show-later', text: '“Let’s play later.”' },
    ]);
    if (pick.id === 'show-later') break;
    if (pick.id === 'show-more') { start = next; continue; }
    if (pick.id === 'show-first') { start = 0; continue; }
    const toy = bag.find(p => 'show-' + p.id === pick.id)!;
    const { title, rule, play, birdie } = toy.game;
    await d.look(base, 0.76, { acting: { toy: toy.id, title, rule, stamp: toy.stamp } });
    await d.say(null, 'Ada writes on the back of a scorecard. “' + title + '. ' + rule + '”');
    await d.look(base, 0.69);
    await d.say(null, play);
    await d.say(BIRD, birdie);
    await d.say(ADA, 'Here you are. Keep the rules. I know them now.');
    w.flag('ball-game-' + toy.id);
    w.did('You played ' + title + ' with Ada and Birdie at third base.');
    break;
  }
  await d.crowd(guests(w, em));
}

async function visit(d: Director, w: World, em: Required<Speaker>) {
  for (;;) {
    const spot = await d.roam([
      ...toys(w.tale).length ? [{
        id: 'party-show', label: 'Make up a game', at: { x: 4, y: 7 }, done: !!partyGame(w.tale),
        gatherAt: [{ x: 5, y: 8 }, { x: 6, y: 8 }, { x: 5, y: 9 }, { x: 6, y: 9 }],
      }] : [],
      ...lostMorning(w.tale) ? [{ id: 'party-sleeve', label: 'Em · Empty sleeve', at: { x: 9, y: 6 }, actor: 'extra-em', done: w.has('side-b') }] : [],
      ...letter(w) ? [{ id: 'party-whale', label: 'Winnie · Chapter Two', at: { x: 8, y: 10 }, actor: 'extra-winnie', done: w.has('whale-reply') }] : [],
      { id: 'party-rings', label: 'Play ring toss', at: { x: 15, y: 9 }, height: 2.39, done: w.has('played-rings'),
        gatherAt: [{ x: 16, y: 12 }, { x: 16, y: 13 }, { x: 17, y: 12 }, { x: 17, y: 13 }] },
      { id: 'party-photo', label: 'Niles · Photograph', at: { x: 17, y: 4 }, actor: 'extra-niles', done: w.has('ball-photo') },
      { id: 'party-bag', label: w.has('deliver-bag') && !w.has('bag-home') ? 'Give Sylvie her bag' : 'Sylvie', at: { x: 12, y: 4 }, actor: 'extra-sylvie', done: w.has('party-sylvie') },
      w.has('party-nico') && w.has('shoe-home')
        ? { id: 'party-fetch', label: 'Play fetch', at: { x: 3, y: 4 }, actor: 'extra-shoe', done: w.has('played-fetch') }
        : w.has('class-photo')
        ? { id: 'party-monday', label: 'First day', at: { x: 4, y: 4 }, actor: 'extra-nico', done: w.has('monday-note') }
        : { id: 'party-field', label: w.has('shoe-home') ? 'Nico and Shoe' : 'Nico', at: { x: 4, y: 4 }, actor: 'extra-nico', done: w.has('party-nico') },
      { id: 'party-cake', label: 'Blow out the candles', at: { x: 10, y: 4 }, height: 4.18, purpose: 'lead',
        gatherAt: [{ x: 10, y: 6 }, { x: 11, y: 6 }, { x: 11, y: 7 }, { x: 10, y: 7 }] },
    ]);
    if (spot === 'party-cake') break;
    if (spot === 'party-whale') await reply(d, w);
    if (spot === 'party-sleeve') await otherSide(d, w, em);
    if (spot === 'party-show') await thirdBase(d, w, em);
    if (spot === 'party-rings') await game(d, w, em);
    if (spot === 'party-bag') await bag(d, w);
    if (spot === 'party-photo') await picture(d, w, em);
    if (spot === 'party-field') await outfield(d, w);
    if (spot === 'party-monday') await firstDay(d, w);
    if (spot === 'party-fetch') await fetchAgain(d, w);
  }
  if (w.has('deliver-bag') && !w.has('bag-home')) await bag(d, w);
}

async function candles(d: Director, w: World, em: Required<Speaker>) {
  await d.look({ x: 10.55, y: 4.28 }, 0.69, { acting: { birthday: 'cake' } });
  await d.say(null, 'Nine candles. Eight in a ring and a tall one in the middle. The flames lean in the wind.');
  await d.say(ADA, 'Mum, I can hear a train.');
  await d.say(SYLVIE, 'I can too.');
  await d.say(null, w.has('city-roof') ? 'A carriage goes rattling overhead on the new rail. Out of a cab window comes the spout of a watering can.'
    : 'It’s a long way off. A whistle. The slow, heavy sound of wheels coming to a stop.');
  const paper = permission(w.tale);
  const hold = await d.choose(null, 'Ten past ten. Ada takes Birdie’s hand.', [
    { id: 'cake-stay', text: w.has('sit-ten') ? 'Stand behind her, where she asked.' : 'Stay beside her. Hold out a hand.' },
    { id: 'cake-sound', text: 'Listen with her until you hear where it’s going.' },
    ...only(!!paper, { id: 'cake-paper', text: paper?.kind === 'cancel' ? 'Give Ada the cancellation with her name on it.'
      : paper?.kind === 'nico' ? 'Give Ada the note from Nico.' : 'Show Ada what Birdie drew for her.', why: 'From Room Nine' }),
    ...only(w.has('ada-pear'), { id: 'cake-stem', text: '“Remember your pear? Look what I’ve got on my ticket.”', why: 'The key to Number Six' }),
  ]);
  w.flag(hold.id);
  if (hold.id === 'cake-paper' && paper) {
    await d.look({ x: 10, y: 5 }, 0.65, { acting: { permission: paper } });
    await d.say(ADA, paper.kind === 'cancel' ? 'It says the driver’s got to have instructions. You’ve left that bit blank.'
      : paper.kind === 'nico' ? 'Cabbage again. Can I write back?' : 'Birdie, leave room for mine. I can do the little bends that go round the ears.');
  }
  if (hold.id === 'cake-stem') await d.say(ADA, 'Your own key! Turn it over. Look. It’s got a leaf.');
  if (hold.id === 'cake-stay') await d.say(null, 'A small, sticky hand finds yours. The fingers squeeze once.');
  await d.say(null, 'Over the park fence, a voice you know very well. “This is May Flowers. Next stop, Low Fell.”');
  await d.say(BIRD, 'Nice and slow. She’s got it.');
  await d.say(null, 'The wheels pick up again. The last car goes by.');
  await d.look({ x: 10.33, y: 4.2 }, 0.49, { acting: { birthday: 'eight' } });
  await d.showObject('birthday-eight', false);
  await d.say(null, 'Ada blows hard. Eight little threads of smoke. One flame still going.');
  await d.say(atParty(ADA, 'cake'), 'Your turn.');
  await d.say(atParty(BIRD, 'cake'), 'It’s your birthday.');
  await d.say(atParty(ADA, 'cake'), 'You missed yours.');
  await d.look({ x: 10.33, y: 4.2 }, 0.49, { acting: { birthday: 'one' } });
  await d.showObject('birthday-one', false);
  await d.say(null, 'Birdie blows out the last one. At eleven past ten on Saturday morning, Ada Bell is nine. So is her aunt.');
  w.flag('nine-today');
  if (hold.id === 'cake-paper' && paper) {
    await d.look({ x: 10, y: 5 }, 0.65, { acting: { permission: { ...paper, answered: true } } });
    await d.say(null, paperAnswer(paper));
    w.did('Ada gave the paper back with a message of her own.');
  }
  await d.say(em, 'Can I ask when my birthday is?');
  await d.say(ADA, 'When do you want it?');
  await d.say(em, 'I’ll have yesterday. There’s enough happened today.');
  w.did('May drove past the ball field. Ada and Birdie blew out nine candles between them.');
}

export const BIRTHDAY: Chapter = {
  id: 'birthday', title: 'Nine Today', place: FOURTH_ACT,
  lead: w => w.has('nine-today') ? 'Stay for cake.' : w.has('deliver-bag') && !w.has('bag-home')
    ? 'Bring Sylvie her bag, then join Ada at the cake.' : 'Visit the party. Join Ada at the cake when you’re ready.',
  async play(d, w) {
    const em = reflection(w);
    await saturday(d, w, em);
    await visit(d, w, em);
    await candles(d, w, em);
  },
};
