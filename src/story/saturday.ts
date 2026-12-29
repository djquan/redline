import { ourSign, windowSign } from './window-sign';
import { charcoal } from './charcoal';
import { twoKnots } from './knots';
import { invitationForBess } from './bakery';
import { breadOrder, supperList, supperPair } from './guest-list';
import { TRUNK } from './bell-street';
import { houseAddress, houseDrawing } from './blue-house';
import { MATES, firstName, isMate, namesOf, type Mate } from './companions';
import type { Chapter, Director, Speaker } from './director';
import { reflection } from './long-distance';
import { here } from './number-six';
import { as, only } from './people';
import { partyGame } from './playground';
import { recipeFor } from './recipes';
import { FOURTH_ACT } from './school';
import { campers } from './siding';
import { FIRE } from './supper';
import type { World } from './world';

interface Place {
  kept: string;
  missed: string;
  other: (w: World) => string;
  offer: string;
  early: string;
}

const places: Record<Mate, Place> = {
  maren: {
    kept: 'A little girl at the party showed me the stripe round her ankle. Jumped in that loop with both feet. She says you could hear the bell out in the country.',
    missed: 'I know. You came back with the rope. Give us an end. The fire bell at Tollgate is about twice as high as it ought to be.',
    other: w => w.has('bridge-told') || w.has('hessa-forgave')
      ? 'The stonecutter wants to know how big to make my name. Same as the others, I told him. I’ve had enough trouble finding it in the small print.'
      : 'I’ve a drawer full of medals and nowhere to put my socks. I’m going to give the socks a turn.',
    offer: 'A loaf, then. I get both heels. That’s the law where I come from.',
    early: 'There’s a place down by the wall where I used to stand watch. Come and see what grows there when I keep my big feet off it.',
  },
  brannoch: {
    kept: 'Birdie wants another pair of blocks. I asked her how many feet she had. She says, “Two. And a friend.”',
    missed: 'The little one drove standing up again, then. I ought to have gone down and fitted those myself. Pass them here, will you?',
    other: w => w.has('bridge-forgiven') && w.ours('maren')
      ? 'Maren’s taught me a game for two. I’ve lost six Thursdays running. There’s a little hole in the back of the queen I’m starting to wonder about.'
      : 'I’ve been offered a fine price for the forge. The fellow stood on my step and counted out the money. I thought about it the whole time.',
    offer: 'I’ll fetch the kettle. You know the tea I keep for when somebody important comes? I’m sick of waiting.',
    early: 'I’d like one cup with you before I start filling everybody else’s. Let it go cold if we feel like it.',
  },
  grukka: {
    kept: 'I tried it. One shoe on, one off, all the way round the camp. You can tell exactly where I start wishing I was nine.',
    missed: 'I lost him too. Then I saw a lad with ink all up his arm at the school. Every step he took, one foot squeaked.',
    other: w => w.has('vreka-home') || w.has('vreka-park')
      ? 'Vreka and I used to fish with a net between us. We’d get so angry at each other we’d go off in opposite directions. Caught a lot of fish.'
      : 'I’ve been looking at the tracks round this fire. Something quite big comes here when we’re out. Sits on my bed.',
    offer: 'Put me down for a fish. If it’s big enough for seconds I’ll tell you where I caught it.',
    early: 'I know where the otters have their little ones. You have to lie very still beside me for a long time. Terrible, I know.',
  },
  pip: {
    kept: 'One of the kids asked if I could fit that handle to a cupboard. I said, “What are they locking you in there for?” Turns out there’s a pie in it.',
    missed: 'I did rather want them to have a way out. Still. Hand it over. There’s a fellow in the stocks I could do a good turn for.',
    other: w => w.has('pip-and-fizz') && w.ours('fizzwick')
      ? 'We got our first complaint at the toll-house. From a deaf man. Says he can feel Fizzwick through his floor.'
      : 'I spent years trying to find the key to the strongbox at Tollgate. When I got the lid off there were four hundred keys in it.',
    offer: 'Pickles from Hob’s best jar. I’ll replace them one at a time between now and then. He counts.',
    early: 'There’s something I want to give you. I’ve still got the receipt. You’ll want to see that first.',
  },
  fizzwick: {
    kept: 'I’ve had a letter about the song. Mr Sutter objects to the number of bits. I’m to come back to him with two independent witnesses.',
    missed: 'No song? All right. I’ll go and stand outside the school with a sign saying PLEASE KEEP THE NOISE DOWN.',
    other: w => w.tale.ending === 'forward'
      ? 'The verse I let the audience sing. I’d like to try putting your name in. The tune’s got room for it.'
      : 'I’ve taught my lute to play itself. Very useful on a long night. It’s started keeping the tips.',
    offer: 'I’ll bring the orchestra. He’s very small. If you give him a chair with a cushion he can see over the table.',
    early: 'I’ve got a piece for two people and one cushion. The first bar’s a rest. It’s as long as you like.',
  },
  ilyrene: {
    kept: 'The taxi mirror is back in its bracket. Every time the driver reverses he sees where he’ll be in an hour. He’s just put his prices up.',
    missed: 'Yes, I can see you still have the mirror. Hold it quite still. Ah. In an hour I shall apparently have forgiven you.',
    other: w => w.has('linnet')
      ? 'Linnet sent me a photograph of the chair. Her coat is on the floor.'
      : 'Linnet and I have agreed to go on writing. She’s asked me to keep my replies to one side of the paper. She needs the other side for corrections.',
    offer: 'Ice. I can make it a week in advance and have it freeze on the way down the jug. Lemonade, I take it?',
    early: 'I’d like to ask if I can kiss you. If the weather is the only subject I manage to raise in that hour, you’ll know why.',
  },
};

async function company(d: Director, w: World, m: Mate) {
  const part = places[m], friend = as(m);
  if (w.has('carry-' + m) && !w.has('delivered-' + m)) {
    await d.say(null, 'You tell ' + firstName(m) + ' what you never got round to at school.');
    await d.say(friend, part.missed);
    w.flag('settled-' + m);
  } else await d.say(friend, w.has('delivered-' + m) ? part.kept : part.other(w));
  await d.say(friend, part.offer);
  w.flag('supper-' + m);
  if (w.sweetheart !== m) return;
  const lost = w.tale.ending === 'forward';
  const answer = await d.choose(friend, lost
    ? 'I believe you about us. But when I think of you, the first thing I see is Ada holding up that sign. Could we start there?'
    : 'If we do get back here next year, could you come an hour early? Just us.', [
    { id: 'early-' + m, text: lost ? '“Help wanted. Bring tools.” I’d like that.' : 'I’ll try. What have you got planned?' },
    { id: 'here-' + m, text: 'I can give you a little time now. Let’s take a walk.' },
  ]);
  w.flag(answer.id);
  if (answer.id === 'early-' + m) await d.say(friend, part.early);
  else await d.say(null, 'You go as far as the edge of the light. On the way back a hand finds yours. You go round again.');
}

async function fire(d: Director, w: World, em: Speaker) {
  const absent = MATES.filter(m => w.bond(m).standing === 'dead');
  if (absent.length) {
    const rider = absent.find(m => w.has('exchanged-' + m));
    if (rider) await d.say(null, firstName(rider) + ' took your seat. From here you can feel the wheels go over a join in the rails.');
    const toast = await d.choose(em, 'Who else used to sit here?', [
      { id: 'supper-toast', text: 'Tell Em about ' + namesOf(absent) + '.', why: 'Remember them at supper' },
      { id: 'supper-quiet', text: 'I’d like to sit here a little while, if that’s all right.' },
    ]);
    w.flag(toast.id);
    if (toast.id === 'supper-toast') await d.say(em, 'Will you tell me that bit again? The bit that made you laugh. I’d like to get it right next year.');
    else await d.say(null, 'Em pushes a log back in with the toe of a boot. The two of you sit until it falls apart.');
    return;
  }
  await d.say(null, 'Em is drawing on the hearth with the end of a burnt stick.');
  if (w.has('margin-beasts')) await d.say(em, 'I saw one of these eating the numbers on your arm. I thought it was a pet.');
  else if (w.has('margin-boats')) await d.say(em, 'That little boat on your wrist. I put a roof on it in case it rains.');
  else if (w.has('margin-own-name')) await d.say(em, 'I watched you do your name here. Would you show me how you turn the pen at the end?');
  else await d.say(em, 'Have you ever tried to write a word the right way round after a lifetime of looking out through shop windows?');
  await d.look(FIRE, 0.72, { acting: charcoal(w, 'hearth') });
  await d.say(null, 'A big black E, a little m. The E goes the right way on the third try.');
  w.flag('em-signed');
}

async function sign(d: Director, w: World, em: Speaker) {
  const recipe = recipeFor(w.tale), game = partyGame(w.tale);
  const atList = { ...em, acting: 'supper-list' } as const;
  const answer = await d.choose(atList, 'I’m making my own cake. Can I put you down for anything?', [
    ...only(!!game, { id: 'bring-game', text: 'I’ll teach everyone ' + game?.title + '.', why: 'Ada’s game' }),
    ...only(!!recipe, { id: 'bring-recipe', text: recipe?.name + '. I learned here, by this fire.' }),
    { id: 'bring-flame', text: 'One candle. I’ll find a way to get it here.' },
    { id: 'send-word', text: 'I don’t know if I can get back. I’ll try to send word.' },
  ]);
  w.flag(answer.id);
  await d.say(atList, answer.id === 'bring-flame' ? 'One. I’ve always wanted to be one. I don’t think you usually know at the time.'
    : answer.id === 'bring-game' ? 'I saw you playing. I thought you had to be nine. Put me down for the first go.'
    : answer.id === 'bring-recipe' ? 'You can use the good pan. If my cake comes out of the other one in two pieces I’ll stick them together with jam.'
    : 'All right. I’ll tell you how to get a message to me. I think I’ve found a place.');
  const picture = windowSign(w.tale);
  if (w.has('em-signed')) {
    await d.say(null, picture ? 'Em presses your copy of the list to the hearth. Both drawings come away neatly. The E faces the wrong way again.'
      : 'Em presses your copy of the list to the hearth. The drawing comes away on the back. The E faces the wrong way again.');
    await d.say(em, 'It’s right from where I used to stand.');
  } else if (picture) await d.say(null, 'Before you fold the list, Em rubs a copy of your drawing onto the back. A smudge of charcoal comes away on both your thumbs.');
  const chairs = supperPair(w.tale);
  await d.look({ x: 17, y: 11 }, 0.55, { acting: chairs ? { chairs } : { invitation: supperList(w.tale) } });
  await d.say(null, 'Your copy of the list goes in your pocket. Under the date, where it says who’s invited, Em has written ANYBODY WHO CAN GET HERE.');
  w.flag('birthday-list');
  w.did('Em invited you to a birthday supper at the Siding, a year from yesterday.');
}

export const SATURDAY: Chapter = {
  id: 'saturday', title: 'A Year from Yesterday', place: FOURTH_ACT,
  lead: w => w.mates.length ? 'Ask around the fire about Em’s supper. Sign the list on your way out.' : 'Sit by the fire with Em, then sign the list.',
  async play(d, w) {
    const em = reflection(w), friends = campers(w);
    await d.scene('siding', 'night', 'solo');
    await d.crowd([...friends, here(em, 'em', 10, 8, 8, 9)]);
    await d.departures('UNION MARKET', ['EVENING SERVICE']);
    const drawing = houseDrawing(w.tale), address = houseAddress(w.tale);
    if (drawing) {
      await d.showObject(`blue-house:${drawing.pair[0]}:${drawing.pair[1]}`, true);
      await d.showObject(w.has('house-light') ? 'house-light' : 'house-path', true);
      if (address) await d.showObject(`house-address:${address}`, true);
    }
    await d.look({ x: 9.5, y: 7.5 }, 0.94);
    await d.say(null, 'On your way out of the ball field, Em holds a gate open for you. A spark blows out of it and lands on your sleeve.');
    await d.say(em, address ? 'So this is ' + address + '. I’ve seen the name on the stone by the fire. Where’s the rest of the house?'
      : 'The Siding. I could see it from the other side of the glass. I never knew it smelled of woodsmoke.');
    const promised = w.has('knot-price');
    await twoKnots(d, w, { supper: true });
    await d.say(em, 'Could I have my party here next year? I’ve got a sheet of paper. I thought I’d go round and ask people what they’d bring.');
    const visited = new Set<string>();
    for (;;) {
      const spot = await d.roam([
        ...friends.map(p => ({ id: p.id, look: p.look, facing: p.facing, label: firstName(p.id), at: p.at, height: 3, done: visited.has(p.id) })),
        ...breadOrder(w.tale) ? [{ id: 'bread-bag', at: TRUNK, label: 'Bread bag', height: 2.1, done: visited.has('bread-bag') }] : [],
        { id: 'embers', at: FIRE, label: 'Sit with Em', done: visited.has('embers') },
        ...(visited.has('embers') ? [{ id: 'our-sign', at: FIRE, actor: 'extra-em', label: 'Our sign', done: visited.has('our-sign') }] : []),
        { id: 'guest-list', at: { x: 20, y: 11 }, label: 'Sign and leave', purpose: 'lead' },
      ]);
      if (spot === 'guest-list') break;
      visited.add(spot);
      if (spot === 'bread-bag') await invitationForBess(d, w, em);
      else if (isMate(spot)) {
        await d.look(friends.find(p => p.id === spot)!.at, 0.64);
        await company(d, w, spot);
      } else {
        await d.look(FIRE, 0.72);
        if (spot === 'our-sign') await ourSign(d, w, em);
        else await fire(d, w, em);
      }
      await d.look({ x: 9.5, y: 7.5 }, 0.94);
    }
    // Someone who first caught a blow after the school lift has only
    // this one visit left to ask a favor and see it kept.
    if (!promised && w.has('knot-price')) {
      await d.look(FIRE, 0.95);
      await d.showObject('siding-dawn', true);
      await d.say(null, 'You fall asleep to the scratch of Em’s pencil. In the morning there’s a blanket over you. On the list, right beside your name, a long wobbly line where Em fell asleep too.');
      await twoKnots(d, w);
    }
    await d.walk('extra-em', [{ x: 17, y: 11 }]);
    await d.look({ x: 17, y: 11 }, 0.55);
    await sign(d, w, em);
    await d.cue('doors');
    await d.say({ ...em, acting: 'round-window' }, 'There’s a room over the market with a little round window. Come and see.');
  },
};
