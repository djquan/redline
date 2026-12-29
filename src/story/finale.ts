import { lostWatch } from './watchlight';
import { passenger, passItOn } from './barley';
import { enrolled } from './night-class';
import { handAtDoor } from './dot';
import { beforeBoarding, LEN, VIOLET, weatherDesk } from './thursday';
import { JO, MARCUS, returnPhone } from './lost-call';
import { atTheBench, deliverPrint, paidFriend } from './second-print';
import { type Neighbor, streetNames } from './street-names';
import { houseAddress } from './blue-house';
import { recipeFor } from './recipes';
import { serveDenise, serveMarcus } from './supper';
import { bellStreet } from './bell-street';
import { LOU, postscript } from './radio';
import type { Cast } from '../rules/monster';
import { MOTORMAN as DRIVER } from '../game/run';
import type { Chapter, Director, Speaker } from './director';
import { carriesBadge, whistleForMilo } from './pack';
import { RITA } from './yard';
import { ARTHUR } from './window';
import { HEAVY, canForward, hands, julesHelps, violetHelps, willing } from './doors';
import { mutiny } from './city';
import { ABERNATHY, ALDIS, CAROL, MOTHER, DENISE, DREG, EDE, HESSA, HOB, JULES, JUNE, MOTORMAN, NETTLE, RAY, TOMAS, TRAVELLER, VANE, VELL, VOICE, VOLUNTEERS, WET_HAT, WORKER, as, battle, chorus, crowd, only, spoken } from './people';
import { MATES, type Mate, type World, firstName, namesOf } from './world';

const LAST_CREW: Cast[] = [{ id: 'wight', ...DRIVER, easeBy: [3, 1], hpByParty: [11], at: { x: 14, y: 4 }, feats: [...DRIVER.feats, 'timetable'], hp: 20 }, { id: 'skeleton-guard' }, { id: 'zombie-shambler', round: 3 }];
const MILO: Required<Speaker> = { name: 'Milo', look: { ...WORKER, body: 'Rogue', hair: '#432d27', cloth: '#efaa38', scale: 0.72, features: ['oilskin'] } };
const NURSE: Required<Speaker> = { name: 'A nurse, still in scrubs', look: { ...TRAVELLER, cloth: '#3f8f8a' } };
const PLATFORM: Cast[] = [{ id: 'ruffian-foe', name: DENISE.name, look: DENISE.look, hp: 27, easeBy: [2, 0], hpByParty: [12] }, { id: 'cultist', hp: 13, name: 'Somebody’s father', look: VANE.look }, { id: 'cultist', hp: 13, ...NURSE }];
export const SELA: Required<Speaker> = { name: 'Sela', look: { ...TRAVELLER, body: 'Rogue', cloth: '#3f6374', hair: '#52271c', accent: '#d6a54c', features: ['glow', 'satchel'] } };
const ghost = (who: Required<Speaker>): Required<Speaker> => ({ name: who.name, look: { ...who.look, features: [...who.look.features, 'glow'] } });

export { HEAVY, hands };

function driver(w: World): Required<Speaker> {
  if (!w.has('motorman-badge')) return MOTORMAN;
  return { ...MOTORMAN, look: { ...MOTORMAN.look, features: [...MOTORMAN.look.features, 'tin-relief'] } };
}

const jules = { ...JULES, id: 'extra-jules', look: { ...JULES.look, features: [...JULES.look.features, 'red-sneakers' as const] } };

function platform(w: World, boarded = 0) {
  const facing = { x: 6, y: 9 };
  const printed = w.has('biscuit-print');
  const signed = printed || w.has('biscuit-signed');
  const milo = printed ? { ...MILO.look, features: ['inked-oilskin' as const] } : MILO.look;
  const rewarded = signed || w.has('biscuit-picture');
  const boyAt = rewarded ? { x: 13, y: 8 } : { x: 11, y: 7 };
  const dogAt = { x: boyAt.x, y: boyAt.y + 1 };
  const dog: Required<Speaker> = { name: 'Biscuit', look: { ...MILO.look, body: 'wolf', scale: 0.81, tint: '#d69b58',
    features: signed ? ['floppy-ears', 'collar', 'inked-paw'] : rewarded ? ['floppy-ears', 'collar'] : ['floppy-ears'] } };
  return [
    { ...DENISE, id: 'extra-denise', at: { x: 8, y: 10 }, facing },
    ...(w.has('mall-photo') || paidFriend(w) ? [{ ...JUNE, id: 'extra-june', at: { x: 8, y: 9 }, facing }] : []),
    ...(w.has('riders-saved') ? [{ ...RAY, at: { x: 9, y: 7 }, facing }] : []),
    { ...MILO, look: milo, id: 'extra-milo', at: boyAt, facing: dogAt },
    { ...dog, id: 'extra-biscuit', at: dogAt, facing: { x: dogAt.x + 1, y: dogAt.y + 0.46 } },
    { ...NURSE, id: 'extra-nurse', at: { x: 12, y: 10 }, facing: { x: 11, y: 10 } },
    ...(boarded ? [] : [{ ...VIOLET, id: 'extra-violet', at: { x: 10, y: 8 }, facing }]),
    ...crowd(21, [9, 9, 12, 5], facing).slice(Math.max(0, boarded - 1)),
  ];
}

/** The dispatch she heard depends on what happened, even when the party has changed. */
function streetReport(w: World) {
  if (w.has('street-names')) return 'They said there was somebody walking around asking people their names.';
  if (w.has('stood-aside')) return 'They said somebody just stood there. I keep hoping they meant somebody else.';
  if (w.has('street-blood')) return 'They said there were two of them doing it. They said one of them came up out of my station.';
  if (w.dead('vane')) return 'They said it’s over. They said the lady in charge is lying in the road, and nobody will let anybody move her.';
  if (w.has('oil-returned')) return 'I saw that lady with the bow going down the escalator. One lamp in her hand and a whole can of oil in the other.';
  if (w.has('house-open')) return 'A little girl opened a road with blue chalk. Dispatch wanted to know who’s responsible for keeping it clear. I told them to ask her.';
  if (w.has('watch-returned')) return 'They played the tape. You hear a whistle, then you can hear somebody two blocks off calling a dog. That’s how quiet it went.';
  if (w.has('town-ferry')) return 'Somebody put a whole town on one ferry pass. I’m going to have to meet that man.';
  if (w.has('street-beds')) return 'They’re still calling in beds for the night. Four on O Street. Six on P. We’ve got more beds than people now.';
  if (w.has('street-keys')) return 'They said the old road’s open. Somebody shook a bunch of keys and everybody remembered where they lived.';
  return 'They said somebody talked a whole army into putting its bows down, and then they all had a beer. I figured that had to be you people.';
}

export const LAST_TRAIN: Chapter = {
  id: 'last-train', title: 'The Last Train', place: 'Farragut North',
  lead: () => 'The 8:47 is your way back to the last car.',
  async play(d, w) {
    await d.scene('metro');
    await d.showObject('train-cars', false, false);
    await d.showObject('platform-alert', true);
    await d.openExit();
    await d.crowd(platform(w));
    await d.look({ x: 11, y: 10 }, 1.2, { line: 2, at: { x: 11.5, y: 8 }, wide: 0.5 });
    await d.say(null, 'The same platform. The lights at the edge are blinking, all of them together, the way they do when something’s coming.', 'There are people here now. Forty or fifty. A boy in a yellow coat has a dog on a piece of string. Denise has brought them down, because it’s the only place in the city where the lights are on.');
    if (w.has('red-collar')) await biscuit(d, w);
    await d.say(DENISE, `I heard about M Street. It was on the radio. ${streetReport(w)}`);
    await atTheBench(d, w);
    await returnPhone(d, w);
    await serveDenise(d, w);
    if (w.has('denise-trusts')) await placed(d, w);
    if (!w.has('hands')) { w.flag('hands'); await d.say(DENISE, w.full ? 'One seat left. That makes it an express. Once it gets going, there’s no holding those doors.' : 'Ever see a whole family hold the doors for the one kid who’s running late? Get four people to pull with you and I can’t close those doors. Believe me, I’ve tried.'); }
    const remaining = w.seats;
    if (w.has('cause') && !w.full) await fillIt(d, w);
    if (!w.has('platform-blood') && (w.has('red-sneaker') || w.has('boarding-call'))) await meetJules(d, w, remaining - w.seats);
    await d.look({ x: 10, y: 2 }, 0.86);
    await d.showObject('crowded-windows', true);
    await d.showObject('train-cars', true);
    await d.showObject('platform-alert', false);
    if (w.has('riders-saved') && !w.has('platform-blood')) {
      if (w.has('tea-call')) await d.say(RAY, 'That fellow with the two cups? His wife was at the back of the line. I saw him walk the whole length of it to bring her that tea.');
      else if (w.has('boarding-call')) await d.say(RAY, 'I kept the line moving. Let them take turns sitting down. Denise, you can tell them you were right about the train.');
      if (w.has('crew-fare')) await d.say(RAY, 'Denise tells me you’re on my crew. Keep that slip. You’re owed overtime from before they dug the tunnel.');
      await d.say(RAY, 'That’s my train. That is not my schedule.');
    }
    await d.look({ x: 10, y: 2 }, 0.86);
    await d.say(null, 'The 8:47 comes in without a sound. The windows are lit, and in every window there are people standing, shoulder to shoulder, looking out. They’ve looked out at this platform thirty-two thousand times.');
    await d.showObject('train-doors', true);
    await d.meet(w.full ? LAST_CREW.slice(0, 1) : LAST_CREW);
    await d.look({ x: 14.44, y: 4.2 }, 0.47);
    await d.showObject('pocket-watch', true);
    await d.say(null, 'The doors open. A man in a navy cap steps down, checks his watch, and looks along the platform until he finds you.');
    await d.showObject('pocket-watch', false);
    await d.say(MOTORMAN, w.full ? 'All seats taken but one. Ninety years. I’d started to think that I’d made up the end of the line.'
      : w.has('alighted') ? 'You’re late. Two passengers missing in ninety years. I’ve got you. Now where’s the fellow in the wet hat?'
      : 'You’re late. People step off this train all the time. You’re the first one who stayed off. I’ve had to write it up every night.');
    if (w.full) {
      await d.look({ x: 14, y: 4 }, 0.5, { acting: 'driver-salute' });
      await d.say(null, 'He touches two fingers to the brim of his cap. Behind him, one after another, the dead move back from the doors to let you through.');
      await d.say(VOICE, 'Please board. This train will not be stopping.');
      return;
    }
    await chorus(d, w, { maren: 'He’s holding a post. I know what that looks like when it’s gone on too long.', pip: 'You’re not getting on that. I’m just saying it out loud, so that it’s been said.', grukka: 'There. That’s the one with the bell. That’s the end of the trail.', fizzwick: 'He’s got a hat! Nobody told me there’d be a hat!', brannoch: 'Can you see her? I can’t see. Somebody lift me up.', ilyrene: 'Good evening. I believe one of your passengers asked me a question once.' });
    const keeper = w.dead('keeper');
    const c = await d.choose(MOTORMAN, 'Step aboard, please. The rest of you, stand clear. It’s nothing personal, it’s a schedule.', [
      ...only(w.has('keys'), { id: 'keys', text: keeper ? 'Show him the Tollkeeper’s keys. “Your friend’s stopped. I stopped him.”' : 'Show him the Tollkeeper’s keys. “Your friend’s gone home. He was relieved.”', why: 'You have the keys' }),
      ...only(carriesBadge(w.tale), { id: 'badge', text: 'Pin the tin badge on him. “RELIEF. It’s your turn.”', why: w.has('badge-used') ? 'The Tollkeeper pinned it on you' : 'Pip took it off a nail when he was nine' }),
      { id: 'tired', text: 'When did you last sit down?', check: { skill: 'diplomacy', dc: 16 } }, { id: 'rules', text: 'Where in the rules does it say you can’t stop?', check: { skill: 'society', dc: 16 } }, { id: 'no', text: 'I’m not getting on, and it isn’t leaving.', tone: 'blood' },
    ]);
    const eased = (c.id === 'keys' && !keeper) || !!c.passed;
    if (c.id === 'keys' && keeper) await d.say(MOTORMAN, 'That isn’t the same.');
    if (eased) { await d.say(MOTORMAN, c.id === 'keys' ? 'Relieved. He got relieved. They said that was going to happen.' : c.id === 'tired' ? `Sit down? There aren’t any… no. There are ${spoken(w.seats).toLowerCase()}. I’ve never been allowed one.` : 'It says... it says “stand clear.” It says it over and over. I’d always taken that for the rule.'); await d.say(null, 'His hands are shaking. They go to the lever anyway, all by themselves, as they have every night since before you were born.'); await d.say(MOTORMAN, 'I can’t stop it. I don’t know how to stop. You’ll have to make me. I won’t get up twice, if you do.'); }
    else if (c.id !== 'badge') await d.say(MOTORMAN, 'It’s leaving. It always leaves. Stand clear of the doors.');
    if (c.id === 'badge') {
      w.flag('motorman-badge');
      w.did('You told the Motorman that it was his turn.');
      await d.look({ x: 14, y: 4 }, 0.5, { acting: 'pin-relief' });
      await d.say(null, 'He looks down at it for so long that the lights start to dim. He puts one finger on it, to see if it comes off.');
      await d.say({ ...MOTORMAN, acting: 'any-night' }, 'They said somebody would bring it. They said, any night now. I’d stopped looking at people’s hands.');
      // Small parties face the driver alone. Once he accepts relief, the
      // collector comes to the door even if he sat out the confrontation.
      await d.meet([LAST_CREW[0]!, { id: 'skeleton-guard', name: 'Ticket collector' }]);
      await d.look({ x: 14, y: 4 }, 0.5, { acting: 'on-the-step' });
      await d.say(null, 'Behind him, the skeleton with the ticket punch sits down on the step, and the two passengers holding the rail let go of it.');
    } else await battle(d, w, eased ? [{ ...LAST_CREW[0]!, feats: DRIVER.feats }, ...LAST_CREW.slice(1)] : LAST_CREW, { kind: 'leader', id: 'foe-0' });
    await d.meet([]);
    await d.crowd([...platform(w), { ...driver(w), id: 'extra-driver', at: { x: 13, y: 5 }, facing: { x: 9, y: 7 } }]);
    await d.look({ x: 13, y: 5 }, 0.8, { acting: 'step-aside' });
    await d.say(null, 'The Motorman steps aside. He looks at his hands. They’ve stopped shaking.');
    await d.say({ ...MOTORMAN, acting: 'go-look' }, 'It’ll go again in a minute, with me or without me. Go on and look, if you’re going to. They’ll be so glad to have somebody to talk to.');
    await beforeBoarding(d, w);
  },
};

/** She has worked out where she knows you from. */
async function placed(d: Director, w: World) {
  await d.say({ ...DENISE, acting: 'gray-coat' }, 'I’ve been trying to place you. You didn’t look like this. You had a gray coat. But it’s how you stand. Weekdays, far end, paper cup.', 'You fell asleep on my bench. I’m supposed to wake people up and send them home. So I walked you on, half asleep, and sat you down, and put your coffee by your foot. I thought I was being nice.');
  await d.say(null, 'She has to stop for a second.');
  const c = await d.choose(DENISE, 'That was the 8:47.', [{ id: 'nice', text: 'You were being nice.' }, { id: 'sleep', text: 'You could have let me sleep.' }, ...only(w.has('cause'), { id: 'cost', text: 'Then you know what one person costs.', why: 'Fill the train', tone: 'blood' as const })]);
  if (c.id === 'nice') await d.say(DENISE, 'Yeah. Okay. Yeah. Then I’m holding the damn door.');
  if (c.id === 'sleep') await d.say(DENISE, 'Yeah. I know. I’ve had all night with that. I’m still holding the door.');
  if (c.id === 'cost') { w.flag('denise-owes'); await d.say(DENISE, 'Don’t. Don’t you put that on me. It’s on me already.'); }
}

async function biscuit(d: Director, w: World) {
  await d.look({ x: 11.5, y: 7.67 }, 0.29);
  await d.showObject('tag-jingle', true);
  await d.say(null, 'The brass tag jingles in your pack. The dog tips her head sideways. You try it again. So does she.');
  await d.showObject('tag-jingle', false);
  await d.look({ x: 11.5, y: 8 }, 0.54);
  const clue = whistleForMilo(w);
  const reward = await d.choose(MILO, 'That’s hers! I’m Milo. Would you take a paw print for the reward?', [
    ...only(!!clue, { id: 'signed', text: 'Could she sign a drawing of us?', why: clue === 'receipt'
      ? 'Show the receipt for the whistle' : 'Show the Station Master’s Whistle' }),
    { id: 'print', text: 'I’d love her autograph.' }, { id: 'picture', text: 'Could you draw us together instead?' },
  ]);
  const signed = reward.id === 'signed';
  if (signed) {
    await d.say(MILO, clue === 'receipt'
      ? 'That’s Granddad’s writing! I was there when he tried it out. She came so fast he fell over. I can do it with my fingers. Watch.'
      : 'See that white curl? Granddad’s mustache. He’s lost six whistles. He says it’s the train stealing them. Can I borrow it?');
  }
  w.unflag('red-collar');
  w.flag('biscuit-' + reward.id);
  if (signed) w.flag('biscuit-picture');
  await d.crowd(platform(w));
  w.did(signed ? 'You found the station master’s grandson. Milo and Biscuit both signed your portrait.'
    : 'You gave Biscuit her collar back. Milo paid the reward.');
  const print = reward.id === 'print', paper = print ? 'milo-paw' : signed ? 'milo-signed' : 'milo-portrait';
  const bench = { x: 13.98, y: 9.06 };
  await d.look(bench, 0.36);
  await d.showObject('milo-kit', true);
  if (print) await d.showObject('bench-paw', true);
  await d.showObject(paper, true);
  await d.say(null, signed
    ? 'Milo clips on her collar. One short whistle and she sits for the drawing. Two and she offers a paw. He holds out the ink pad like a gentleman asking for a dance.'
    : print ? 'Milo snaps the red collar shut. Biscuit signs a receipt, the bench and the front of Milo’s coat. You keep the receipt.'
    : 'Milo fastens the collar and takes a long look at the two of you. In the drawing, Biscuit is the size of a pony. She’s wearing three medals.');
  await d.showObject(paper, false);
  if (print || signed) await d.showObject('give-paw', true);
  await d.look(bench, 0.36, { line: 1, at: bench, wide: 0.36 });
  await d.say({ ...MILO, to: { name: 'Biscuit' } }, signed
    ? 'There. Both our names. No, you don’t need to do the other three.'
    : print ? 'She does a whole lot of autographs. Mostly on the kitchen floor.'
    : 'One for coming when I call. The other two are for when she starts doing it again.');
  if (print || signed) await d.showObject('give-paw', false);
  await d.showObject('milo-kit', false);
  await d.look(bench, 0.6);
}

async function meetJules(d: Director, w: World, boarded: number) {
  const found = w.has('red-sneaker');
  w.unflag('red-sneaker');
  await d.crowd([...platform(w, boarded), { ...jules, at: { x: 10, y: 6 }, facing: { x: 8, y: 9 } }]);
  await d.look({ x: 10.5, y: 6.5 }, 0.48);
  await d.say(null, found
    ? 'The woman in green takes the shoe out of your hand. It fits. This time she ties a double knot.'
    : 'The woman in green catches your eye. She points down at the shoe Ray went back for, and grins. This time she’s tied a double knot.');
  const help = !w.full && await d.choose(JULES, 'I’m Jules. I coach track on Saturdays. Where do you need me?', [
    { id: 'jules-door', text: 'Help me hold the doors.', why: 'One more helper' },
    { id: 'jules-stairs', text: 'Help people up the stairs.', why: 'Jules leaves the platform' },
  ]);
  if (help && help.id === 'jules-door') {
    w.flag('jules-door');
    w.did('Jules Porter promised to help hold the doors.');
    await d.say(JULES, 'Put me on the tiles. Rubber soles. I won’t slip.');
  } else {
    w.flag('jules-stairs');
    w.did('Jules Porter took charge of the stairs at Farragut North.');
    await d.say(JULES, 'Everybody who needs the handrail, come with me. We’ll take it a landing at a time. I know a good place to sit halfway up.');
    await d.crowd(platform(w, boarded));
  }
}

async function fillIt(d: Director, w: World) {
  const need = w.seats - 1;
  await d.say(VOICE, `${w.seats} empty seats. One is held. There are enough people on this platform.`);
  await d.say(null, w.has('biscuit-print') || w.has('biscuit-picture')
    ? 'Milo is showing the nurse how to get Biscuit to give him her paw. Denise has stopped talking. She’s watching you count.'
    : 'A boy in a yellow coat winds the string around his wrist. His dog watches the nurse. Denise has stopped talking. She’s watching you count.');
  const c = await d.choose(DENISE, 'Hey. What are you doing? What’s that you’re doing with your lips?', [
    { id: 'tell', text: 'Tell her all of it. The seats, the sum, the forty-one thousand. Ask who’d be willing.', check: { skill: 'diplomacy', dc: w.has('denise-owes') ? 12 : w.has('marcus') ? 14 : 18 } },
    { id: 'do', text: `${spoken(need)} more. I’m taking them with me.`, why: 'Fight Denise and force the last passengers aboard', tone: 'blood' }, { id: 'stop', text: 'Nothing. I’ve stopped.' },
  ]);
  const stop = async () => {
    w.unflag('cause');
    w.did('You stopped counting on the platform, with the train coming in.');
    await d.say(VOICE, 'I understand.');
  };
  if (c.id === 'stop') return stop();
  if (c.passed) {
    await d.say(null, 'Denise makes you say it twice. Then she holds up the radio so the whole platform can hear.');
    await d.say(VIOLET, 'Violet Reed. My husband’s on that train. Len. We had a row over who was going to get up and shut the window.', 'He went to work without a word. I’d like to finish the row.');
    const read = await d.choose(null, need === 1 ? 'Violet gives you her name. Reading it aloud will end her life and put her on the train.'
      : `${spoken(need)} people give you their names. Violet’s is first. Everyone on this list will die when you read it aloud.`, [
      { id: 'read', text: need === 1 ? 'Read Violet’s name.' : `Read all ${need} names.`, tone: 'blood' },
      { id: 'stop', text: 'Fold the list. Nobody here has to die.' },
    ]);
    if (read.id === 'stop') return stop();
    w.board(need); w.flag('volunteers'); w.did(need === 1 ? 'Violet Reed asked you to send her to Len.' : `Violet Reed and ${need - 1} ${need === 2 ? 'other passenger' : 'others'} volunteered at Farragut North.`);
    await d.crowd(platform(w, need));
    await d.look({ x: 10.5, y: 8.5 }, 0.74);
    await d.say(null, 'The radio repeats each name after you. When you look up, Violet’s gone. Denise keeps the button down until the static stops.');
    await d.say(DENISE, 'I’m not telling you it’s okay. I’m telling you that you asked. Nobody ever asks.');
    return;
  }
  if (c.passed === false) {
    const refuse = await d.choose(DENISE, 'No. I’ve got forty-six people down here, and I told every one of them they were safe. You don’t get one. You don’t get the dog.', [
      { id: 'stop', text: 'Back away. Leave everyone here alive.' },
      { id: 'do', text: 'Fight Denise and force the last passengers aboard.', tone: 'blood' },
    ]);
    if (refuse.id === 'stop') return stop();
  }
  await mutiny(d, w, true);
  await d.meet(PLATFORM);
  if (w.has('riders-lost')) await d.say(DENISE, 'I had a key to that car door, and I let you leave them. That’s mine. I’m not doing it twice.');
  else await d.say(DENISE, w.has('riders-saved') ? 'You went back for four strangers. I saw you do it. Where did you go?' : 'Then you come through me. I’ve held this platform for nineteen years.');
  const result = await battle(d, w, PLATFORM, undefined, undefined, 'stand-down');
  if (result.yielded) {
    w.unflag('cause');
    w.unflag('denise-trusts');
    w.flag('denise-held');
    w.did('Denise stopped you at Farragut North. You left the passengers alone.');
    await d.crowd(platform(w));
    await d.look({ x: 8, y: 10 }, 0.62);
    await d.say(null, 'You’re back at the first blow. This time you show her two empty hands. She makes you turn them over.');
    await d.say(DENISE, 'You stay where I can see you. I won’t be holding those doors for you. I’ve got people to look after.');
    return;
  }
  w.bury('denise'); w.flag('platform-blood'); w.did('You filled the last seats at Farragut North.');
  const left = platform(w, need).filter(p => !p.name || p.id === 'extra-milo' || p.id === 'extra-biscuit');
  await d.crowd(left);
  await d.say(null, 'She goes down holding the radio, and it goes on asking her, politely, to repeat that.');
  if (!w.full) {
    w.board(w.seats - 1);
    await d.look(left.find(p => p.id === 'extra-milo')!.at, 0.51);
    await d.say(null, 'The others don’t fight. You ask their names. You hear yourself being gentle. You leave the boy, and the dog, and you’ll never know whether that was mercy or whether you’d only finished counting.');
  }
  await chorus(d, w, { ilyrene: 'It checks. It checks. I keep saying that. I’ve stopped being able to hear it.', brannoch: 'May the coals keep you. May the coals keep you. May the... give me a minute. There’s a lot of them.', grukka: 'I counted, too. I’ll carry half. Don’t argue.', maren: 'Look at them. No. Look. That’s the price, and you’re going to know what it was.', pip: 'I said I’d see it. I’ve seen it. Don’t talk to me tonight.', fizzwick: 'I’m going to write every name down. I’m going to make it scan.' }, 3);
}
const neighbors = { aldis: ALDIS, carol: CAROL, miriam: { ...MOTHER, name: 'Miriam' } };

async function inTheMargins(d: Director, w: World) {
  const passengers = streetNames(w.tale);
  if (!passengers.length) return;
  const lines: Record<Neighbor, string> = {
    aldis: w.has('aldis')
      ? 'When you pushed me under that gate you gave me five years. I got to be an uncle. Twice. Can I put that down too?'
      : 'You did write down that I fired the first arrow? There’s room there. I don’t want that going down against somebody else.',
    carol: w.has('minute-returned')
      ? 'Arthur asked if I said yes. I told him you waited till I did. Give me the pencil a minute.'
      : 'I said yes. Put that by my name. Just by mine, mind you.',
    miriam: 'Can I put the time? I had until six with my little girl. Look, I can draw her rake.',
  };
  for (const { id } of passengers) await d.say({ ...ghost(neighbors[id]), acting: { neighbor: id } }, lines[id]);
  w.flag('street-margins');
  const register = streetNames(w.tale);
  await d.look({ x: 15, y: 5 }, 0.64, { acting: { register } });
  await d.say(null, 'The voice reads the names again. It leaves out the margins.');
}

/** Anybody riding whom you or your friends would know. */
async function faces(d: Director, w: World) {
  if (w.has('volunteers')) {
    await d.say({ ...LEN, acting: 'len', to: VIOLET }, 'I did get up and close it, Vi. Before I left.');
    await d.say({ ...ghost(VIOLET), acting: 'violet', to: LEN }, 'I know. I had to get up and open it again.');
    await d.look({ x: 12, y: 4 }, 0.48, { acting: 'between-seats' });
    await d.say(null, 'They’re holding hands in the gap between the seats.');
  } else if (violetHelps(w)) await weatherDesk(d, w);
  await inTheMargins(d, w);
  if (w.has('names-read')) {
    await d.look({ x: 20, y: 4 }, 0.55, { acting: 'by-window' });
    await d.say(null, 'Three people by the window. Tomas from the crypt is halfway through a story. You’ve never heard his voice before.');
    await d.say({ ...ghost(TOMAS), acting: 'a-story' }, '…and that’s the third time I’ve told you that one, isn’t it? You can tell me to shut up. Oh, it’s good to talk.');
    await d.say({ ...ghost(EDE), acting: 'sisters' }, 'You said our names together. Thank you. We came through holding hands. Mum made us let go so she could get in the middle.');
  }
  if (w.along('brannoch')) {
    w.flag('goodbye');
    await d.look({ x: 9.4, y: 5.2 }, 0.71, { acting: 'flash-of-red' });
    await d.say(null, 'There’s a flash of red halfway down the car. Brannoch makes a sound you’ve never heard anyone make, and people who have been standing for ninety years move aside to let him by.');
    await d.walk('brannoch', [{ x: 8, y: 5 }]);
    const bran = as('brannoch');
    const hess = { ...HESSA, to: bran, acting: 'there-you-are' } as const;
    await d.say(hess, w.has('hessa-cups') ? 'There you are. Well? Was I right about the tea?' : w.has('hessa-met') ? 'Bran! I’ve had five years to think of things to tell you. You go first.' : 'You’ve got thin. Who’s been feeding you? You’ve been feeding yourself.');
    await d.say({ ...bran, to: HESSA, acting: 'the-other-cup' }, w.has('hessa-cups') ? 'I drank the other cup. You could’ve stood a spoon up in it.' : 'Hess, you know how the goat used to bolt when you sang? I sang your song at the funeral. She stayed through every verse.');
    await d.say(hess, w.has('hessa-cups') ? 'That’s how I like it. You never did believe me.' : 'Well, then, love. You sang it wrong.');
    if (w.along('maren')) {
      if (w.has('bridge-forgiven')) {
        await d.walk('maren', [{ x: 8, y: 6 }]);
        await d.say({ ...HESSA, to: as('maren'), acting: 'come-here' }, w.has('hessa-forgave') ? 'You shouted, then. Good. Come here.' : 'I know that voice. Come here, Captain.', 'The little girl was Wren. I told her our goat could sing. Now she wants to hear it and he’s got to do both parts.');
        await d.look({ x: 9, y: 5 }, 0.61, { acting: 'on-her-palm' });
        await d.say(null, 'Maren gets down on one knee to ask how to spell Wren. Hessa traces the letters on her palm.');
      } else await theVoice(d, w);
    }
  } else if (w.dead('brannoch')) {
    await d.say({ ...HESSA, acting: 'flash-of-red' }, 'My husband’s here somewhere. I can hear him apologizing to people.');
  } else if (w.along('maren') && w.has('hessa-forgave')) await d.say({ ...HESSA, acting: 'come-here' }, 'You shouted, then. Good. I’d have been cross. If you see my husband, tell him to drink the other cup.');
  else if (w.has('scarf') || w.bond('brannoch').standing !== 'unmet') await d.say({ ...HESSA, acting: 'flash-of-red' }, 'If you meet a smith who can’t stop talking, tell him the goat came back.');
  if (w.has('marcus')) {
    const sister = w.dead('denise') ? ghost(DENISE) : DENISE;
    await d.say({ ...MARCUS, acting: 'neecy', to: sister }, w.dead('denise') ? 'Neecy? How’d you get in here? You’re supposed to be on the other side of that door.' : 'Neecy! Before you say a word, I was on time. I got on at eight forty-seven. I can prove it.');
    await d.say({ ...sister, acting: 'off-the-clock', to: MARCUS }, w.dead('denise') ? 'Move over, Marcus. I’m off the clock.' : 'I know, baby. I got your message.');
    await serveMarcus(d, w, MARCUS);
    if (w.has('red-wave')) {
      await d.say({ ...ghost(JO), acting: 'finished-wave' }, 'You used to save me the seat by the window. Tonight I saved yours. That’s what I was trying to tell you back at Farragut North.');
      await d.look({ x: 15, y: 5 }, 0.65, { acting: 'reply-jo' });
      await d.say(null, 'You wave back. At last you can put your hand down. So can Jo.');
    }
  }
  if (w.has('riders-lost')) {
    await d.say({ ...ghost(RAY), acting: { farewell: 'ray' } }, w.has('riders-counted')
      ? 'Four fewer to find. You were halfway up the stairs when you said it. Sound carries down here.'
      : 'I kept thinking you’d turn round. Right up till I saw my own face go by in the next window.');
  }
  if (w.along('ilyrene')) {
    await d.walk('ilyrene', [{ x: 8, y: 7 }]);
    const mage = as('ilyrene'), met = w.has('abernathy');
    await d.say({ ...ABERNATHY, name: met ? 'Mrs. Abernathy' : ABERNATHY.name, to: mage }, met ? 'There’s that hat! Is this it, dear?' : 'Excuse me. Is this my stop?');
    await d.say({ ...mage, to: ABERNATHY }, met
      ? w.full ? 'This is it. All the way through. You can see to the dog.' : 'Nearly. I said I’d know you.'
      : w.full ? 'Yes. I’m eleven years late. Yes, it is.' : 'Not yet. I shut the door on you, once. I’m not going to do it again.');
  }
  const seesFizz = w.along('fizzwick') || willing(w).some(x => x.mate === 'fizzwick');
  if (w.dead('dreg')) {
    await d.say({ ...ghost(DREG), acting: 'cousins' }, seesFizz ? 'Fizz! FIZZ! It WASN’T an egg! You were right!' : w.dead('fizzwick') ? 'Fizz says I owe him a silver. It wasn’t an egg.' : 'Tell Fizz it wasn’t an egg. He likes it when I say he was right.');
  }
  if (w.dead('nettle')) await d.say({ ...ghost(NETTLE), acting: 'cousins' }, w.dead('dreg')
    ? 'He’s been saving that up. All the way here. Every stop, “Is this where I get to tell them?”'
    : w.has('phone-returned') ? 'That lady had the glass. I saw it in her hand when she let us on. I knew you’d get it back to her.'
    : 'If you see Dreg, tell him I found a clock as big as a house. Still says eight forty-seven.');
  if (w.has('goblin-friends') && seesFizz && (w.dead('dreg') || w.dead('nettle'))) {
    await d.look({ x: 11, y: 4 }, 0.48, { acting: 'two-notes' });
    await d.say(null, w.dead('dreg') && w.dead('nettle')
      ? 'Fizzwick lifts his wrist. Two little bells. Two pairs of boots tap out the answer on the floor of the car.'
      : `A little bell rings inside Fizzwick’s cuff. ${w.dead('dreg') ? 'Dreg' : 'Nettle'} stamps twice on the floor of the car, exactly in time.`);
  }
  if (w.dead('vell')) await d.say({ ...ghost(VELL), acting: { farewell: 'vell' } }, 'I had the names right, but not the order. It’s alphabetical by who missed them. Isn’t that extraordinary?');
  if (w.dead('vane')) await d.say({ ...ghost(VANE), acting: { watch: w.has('pike-light') ? 'lit' : 'dark' } }, 'These are the four I left under Thornwood. I got on at the other end of the car. They came and found me.');
  for (const m of MATES.filter(x => w.dead(x))) {
    const spirit = ghost(as(m));
    if (w.has('mall-photo') && w.has('photo-' + m) && w.has('paid-' + m) && w.has('photo-names') && (w.has('june-truth') || w.has('june-ahead'))) {
      await deliverPrint(d, w, m, spirit);
    } else if (m === 'brannoch') {
      await d.say({ ...spirit, to: HESSA, acting: 'the-other-cup' }, 'Sorry. Sorry, if I could just get by. Sorry, that’s my wife.');
      await d.say({ ...HESSA, to: spirit, acting: 'there-you-are' }, 'Bran. I knew it was you. I’d know you in a crowd of ten thousand, getting out of everybody’s way.');
    } else await d.say({ ...spirit, acting: { farewell: m } }, { maren: 'It’s all right. Somebody has to stand by the door.', grukka: 'I tracked you here. It took no time at all.', pip: 'I picked your pocket again. There was something in it this time. I put it back.', fizzwick: 'I found the rhyme. Do you want to hear it? You don’t get to hear it.', ilyrene: 'It’s fascinating in here. I’m extremely angry with you.' }[m]);
  }
  if (w.along('grukka') && w.has('grukka-waits')) await d.say(as('grukka'), 'Finished?');
}

/** Hessa knows the voice, and Brannoch finds out how long you've known it. */
async function theVoice(d: Director, w: World) {
  await d.say(HESSA, 'That’s her, by the door. That’s the voice that said drop it.');
  await d.say(as('maren'), 'Yes.');
  if (w.has('bridge') && !w.has('bridge-told')) {
    const love = w.bond('maren').heart === 'together';
    await d.say(null, 'Brannoch doesn’t look at Maren. He’s looking at you.');
    const c = await d.choose(as('brannoch'), 'You’ve gone very still. How long?', [
      { id: 'sorry', text: w.has('bridge-confided') ? 'She told me at camp. I should have told you.' : 'I guessed when the sign lit up. I should have let her speak.' }, { id: 'hers', text: 'It was hers to tell.' }, ...only(love, { id: 'love', text: 'I love her, and I was afraid of this.', why: 'You and Maren' }),
    ]);
    w.regard('brannoch', c.id === 'sorry' ? -1 : c.id === 'love' ? -2 : -3);
    if (!w.trusts('brannoch')) { w.flag('bridge-lied'); await d.say(as('brannoch'), 'Every morning I set a cup in front of her. You watched me do it. I’ll not put my hand next to hers. Nor yours.'); }
    else await d.say(as('brannoch'), 'If those doors shut, I’ll still put my hand in. I’ll be angry with you on Thursday. Keep it free.');
  }
  w.flag('bridge-told');
  await d.say({ ...HESSA, to: as('brannoch'), acting: 'there-you-are' }, 'The little girl I picked up was called Wren. She’s asked me six times where my husband is. I’ve got about a minute to show her.');
}

export const DOORS: Chapter = {
  id: 'doors', title: 'Doors Closing', place: 'The 8:47',
  lead: w => w.tale.ending ? '' : 'Decide what happens to the people on the 8:47.',
  async play(d, w) {
    await d.scene('carriage');
    const facing = { x: 4, y: 6 };
    const sisters = !w.full ? [
      { id: 'extra-sister-ten', look: { ...TRAVELLER, hair: '#c86431', cloth: '#427276', scale: 0.63, features: ['glow' as const, 'mittens' as const] }, at: { x: 7, y: 5 }, facing },
      { id: 'extra-sister-eleven', look: { ...TRAVELLER, hair: '#6d3426', cloth: '#8d354c', scale: 0.52, features: ['glow' as const, 'mittens' as const] }, at: { x: 7, y: 6 }, facing },
    ] : [];
    // Leave the first stretch of aisle clear for the two reunions.
    const waiting = [
      ...(w.has('sow-train') ? [passenger] : []),
      ...(w.has('vell-relief') && !w.dead('vell') && !w.full ? [{ ...SELA, id: 'extra-sela', at: { x: 10, y: 6 }, facing }] : []),
      ...(w.along('ilyrene') ? [{ ...ABERNATHY, id: 'abernathy', at: { x: 9, y: 7 }, facing }] : []),
      ...(w.has('scarf') || w.bond('brannoch').standing !== 'unmet' || w.has('hessa-forgave') ? [
        { ...HESSA, id: 'hessa', at: { x: 9, y: 5 }, facing },
        { id: 'wren', name: 'Wren', look: { ...HESSA.look, features: ['glow' as const], cloth: '#416c90', scale: 0.57 }, at: { x: 9, y: 4 }, facing },
      ] : []),
    ];
    const familiar = [
      ...streetNames(w.tale).map(({ id }) => ({ ...ghost(neighbors[id]), id: 'extra-street-' + id })),
      ...(w.has('volunteers') ? [{ ...ghost(VIOLET), id: 'extra-violet' }] : []),
      ...(w.has('volunteers') || violetHelps(w) ? [{ ...LEN, id: 'extra-len' }] : []),
      ...(w.has('names-read') ? VOLUNTEERS.map(person => ({ ...ghost(person), id: 'extra-' + person.name.toLowerCase() })) : []),
      ...(w.has('red-wave') ? [{ ...ghost(JO), id: 'extra-jo' }] : []),
      ...(w.has('marcus') ? [{ ...MARCUS, id: 'extra-marcus' }] : []),
      ...(w.has('riders-lost') ? [{ ...ghost(RAY), id: 'extra-late-ray' }] : []),
      ...(w.dead('denise') ? [{ ...ghost(DENISE), id: 'extra-denise' }] : []),
      ...(w.dead('dreg') ? [{ ...ghost(DREG), id: 'extra-Dreg' }] : []),
      ...(w.dead('nettle') ? [{ ...ghost(NETTLE), id: 'extra-Nettle' }] : []),
      ...(w.dead('vell') ? [{ ...ghost(VELL), id: 'extra-late-vell' }] : []),
      ...(w.dead('vane') ? [{ ...ghost(VANE), id: 'extra-vane' }, ...lostWatch] : []),
      ...MATES.filter(m => w.dead(m)).map(m => ({ ...ghost(as(m)), id: 'extra-late-' + m })),
    ];
    // Living helpers wait by the doors. The dead are already in the car.
    const helpers = [
      ...(!w.dead('denise') ? [{ ...DENISE, id: 'extra-denise' }] : []),
      ...(w.has('night-mail') ? [{ ...RITA, id: 'extra-rita' }] : []),
      ...(w.has('riders-saved') ? [{ ...RAY, id: 'extra-ray' }] : []),
      ...(julesHelps(w) ? [jules] : []),
      ...(violetHelps(w) ? [{ ...VIOLET, id: 'extra-violet' }] : []),
      ...(w.has('radio-air') ? [{ ...LOU, id: 'extra-lou' }] : []),
      ...(w.has('vell-relief') && !w.dead('vell') ? [{ ...VELL, id: 'extra-dean' }] : []),
      { ...driver(w), id: 'extra-driver' },
      ...(w.has('alighted') ? [{ ...WET_HAT, id: 'wet-hat' }] : []),
      ...willing(w).flatMap(({ mate }) => mate && !w.along(mate) ? [{ ...as(mate), id: mate }] : []),
    ];
    await d.crowd([
      ...waiting,
      ...(w.has('street-peace') ? [
        { ...HOB, id: 'extra-hob', at: { x: 7, y: 8 }, facing },
        { ...CAROL, id: 'extra-carol', at: { x: 8, y: 8 }, facing },
      ] : []),
      ...helpers.map((who, i) => ({ ...who, at: { x: 6 + Math.floor(i / 2), y: i % 2 ? 8 : 4 }, facing })),
      ...familiar.map((who, i) => ({ ...who, at: { x: 11 + i % 10, y: i < 10 ? 5 : 7 }, facing })),
      ...sisters,
      ...crowd(28 - familiar.length - waiting.length - sisters.length, [10, 4, 12, 5], facing, true)
        .map((person, i) => ({ ...person, id: 'extra-rider-' + i })),
    ]);
    await d.look({ x: 9, y: 6 }, 1.25, { line: 5, at: { x: 5.81, y: 3.38 }, wide: 0.48 });
    await d.say(null, 'It smells like rain on coats. All the way down the aisle, people are turning to look at you.', 'You know these hands. They passed you over their heads to a crack of torchlight. Four of them held the doors apart while you crawled out onto the stone steps at Thornwood.', '“Go and get help,” somebody called after you. “Please.”', 'You remember borrowing a pencil from Hob. There was just room on the notice for the last word.', w.full ? 'There’s one empty seat. There’s a paper cup beside it, still warm.' : 'Among all those people standing, here and there an empty seat. Nobody’s even put a bag down. There’s a paper cup beside yours, still warm.');
    await d.look({ x: 10.3, y: 6.25 }, 0.84);
    await faces(d, w);
    await passItOn(d, w);
    await d.say(VOICE, 'Doors closing.');
    const love = w.sweetheart, held = hands(w), door = held >= HEAVY;
    if (love && w.along(love)) await d.say(as(love), partingWords(love, w));
    await d.look({ x: 6.45, y: 4.17 }, 0.82);
    const last = await d.choose(null, w.full ? 'Your ticket says one way. The seat’s just there.' : door ? 'Hands reach for the doors all down the platform. The last car is still in the tunnel, out of reach.' : 'The floor starts to hum. You have about as long as it takes for a pair of doors to close.', w.full ? [
      { id: 'sit', text: 'Sit down. Ride to the end of the line with them.' }, ...only(!!love && w.along(love), { id: 'love', text: `Stay standing. Give ${love ? firstName(love) : ''} your seat.`, why: 'They die in your place. You go home alive', tone: 'blood' as const }),
      { id: 'drive', text: 'Give the Motorman the seat. Take his cap and stay on as the driver.' },
    ] : [
      ...only(door, { id: 'hold', text: 'Put your hand in the door. “Everybody off.”', why: `${held} people will help. You need ${HEAVY}` }),
      ...only(canForward(w), { id: 'forward', text: w.has('brass-catch') ? 'Ask Rita about the catch on Nell’s chessboard.' : 'Ask Rita if you can get a hand to the last car, too.', why: 'Hear the price before you decide' }),
      ...only(!door && held > 0, { id: 'try', text: 'Put your hand in the door. Get who you can out, then take the Motorman’s cap.', why: `${held} of ${HEAVY} will help. You’ll stay on the train` }),
      ...only(w.has('song') && w.along('fizzwick'), { id: 'song', text: 'Fizzwick. Now. Play them the end of it.', why: 'The tune with two notes' }),
      ...only(w.has('vell-relief') && !w.dead('vell'), { id: 'vell', text: 'Give Osric Vell the cap.', why: 'He offered' }),
      { id: 'drive', text: 'Take the Motorman’s cap. You’ll let them off a few at a time, for years, and you won’t be getting off.' }, { id: 'sit', text: 'Take your own seat, and go round with them.' }, { id: 'break', text: 'Tear out the lever. Both worlds are safe, and the dead stay where they are.', tone: 'blood' },
    ]);
    const stops = { hold: 'open', try: 'relieved', song: 'terminus', vell: 'dean', drive: 'relieved', sit: 'seated', break: 'dark' } as const;
    const id = last.id === 'forward' ? await lastDelivery(d, w)
      : w.full ? (last.id === 'sit' ? 'nonstop' : last.id === 'love' ? 'exchange' : 'relieved')
      : stops[last.id as keyof typeof stops];
    if (last.id === 'try') {
      const help = willing(w);
      await d.look({ x: 4, y: 3.5 }, 0.54, { acting: { eleven: help.map(person => person.id) } });
      const names = help.map(person => person.name);
      const backup = held === 3 ? `${names[1]} and ${names[2]} pull from behind. ` : held === 2 ? `${names[1]} pulls from behind. ` : '';
      await d.say(null, `You get your wrist in. ${names[0]} grabs the other door. ${backup}There’s a gap just wide enough for a child.`,
        'Nine. Ten. The eleventh won’t move. “Where’s my sister?” A yellow mitten reaches back through the gap. “Right here, Mouse.”',
        '“Don’t let go again.” They slip through holding hands. You get your fingers clear just as the doors slam shut.');
      await d.showObject('sisters-aboard', false);
      w.flag('eleven-off');
      w.did(`You got eleven children off the train with help from ${new Intl.ListFormat('en').format(names.map(name => name.replace(/^The /, 'the ')))}.`);
      await d.say(MOTORMAN, 'Eleven. You got eleven off. How’d you like to do that again tomorrow?');
    }
    w.end(id);
    await ENDS[id](d, w);
    if (w.has('voice-home')) {
      if (id === 'dark') await d.say(null, 'You lean down to the grille and say the two words she practiced. You wait a minute, just as she asked.');
      else if (id === 'relieved' || id === 'seated') await d.say(null, 'On the second circuit you work out which grille she speaks through. Every time you pass it you say, “Welcome home.” After a week she starts saying it back.');
      else if (id === 'forward') await d.say(null, 'From the loudspeaker, very faintly, “Welcome home.” Nine hundred people turn to face it. They say it back.');
      else if (id !== 'exchange') await d.say(null, 'You remember the last thing you heard over the loudspeaker. A passenger had leaned into the microphone. “Welcome home,” he said. “That’s for the lady who makes the announcements.”');
    }
    await epilogue(d, w, id);
  },
};

/** How each of them keeps you from leaving with the dead. */
const STAY: Record<Mate, string> = {
  maren: 'says “No,” in the voice that used to move a whole gatehouse, and nothing in you dares', brannoch: 'is telling you about the goat, from the beginning, and it would be rude to go before the end',
  grukka: 'doesn’t say a word, and doesn’t let go, and she’s never once lost hold of anything she meant to keep', pip: 'he’s the best there is at not giving things back',
  fizzwick: 'is talking, and talking, and doesn’t stop for long enough to let you leave', ilyrene: 'is counting your fingers out loud, and every time she gets to five she starts again',
};
function partingWords(love: Mate, w: World) {
  switch (love) {
    case 'maren': return w.has('maren-promise') ? 'I said I wouldn’t drop it with you on the wrong side. I meant it. Whatever you’re about to do, I’m standing here.' : 'Look to your left. There. Whatever you do, that’s where I’ll be.';
    case 'brannoch': return 'I’ve said goodbye once today already, and I found out that it can be done. Don’t you dare make me good at it.';
    case 'grukka': return 'Give me your wrist. There. The pulse is mine. Follow it back.';
    case 'pip': return w.has('pip-sleeve') ? 'I’ve got your sleeve. I did say. You didn’t feel it, did you?' : 'You’re going to have to take me with you. I’ve sewn our sleeves together. You didn’t feel it, did you?';
    case 'fizzwick': return w.has('three-endings') ? 'It’s the third ending. I want the third ending. Please could we have the boring one?' : 'I want to be old with you. I thought I’d have time to make it rhyme.';
    case 'ilyrene': return 'I’ve one result. I need more. I need about sixty years of them.';
  }
}

type End = 'nonstop' | 'exchange' | 'relieved' | 'open' | 'terminus' | 'dean' | 'seated' | 'dark' | 'forward';
/** Every way it can finish, and what it's called afterward. */
export const ENDINGS: Record<End, string> = { nonstop: 'Non-stop', exchange: 'One in, one out', relieved: 'Relieved of Duty', open: 'Hold the Door', terminus: 'End of the Line', dean: 'The Dean’s Lecture', seated: 'Please Remain Seated', dark: 'Lights Out', forward: 'No Return Address' };

async function lastDelivery(d: Director, w: World): Promise<'forward' | 'open'> {
  await d.say(RITA, w.has('brass-catch') ? 'I know that catch. You’re proposing to be “ME TOO,” are you? There’s nine hundred people in there, counting her dad.'
    : 'There’s nine hundred of them back there. All with a hand on the glass. Can’t get a purchase from the inside.', 'I could send you round to the platform side. Have to put you through as unclaimed. I’ll get Arthur.');
  await d.cue('two-rings');
  await d.say(null, 'Somewhere in the lining of her coat a telephone rings twice.');
  await d.say({ ...ARTHUR, name: 'Arthur Whitlock · on the phone' }, 'Hello again. You got Carol her minute back. This time it’s the other way round. We’d have to lose you.', 'You’d know everybody. Nobody would know you. You can’t sign the memory of a person back in.');
  const love = w.sweetheart;
  const c = await d.choose(RITA, 'I have to cross out the return address. Every place you’ve ever had one.', [
    { id: 'post', text: 'Send me. Get all nine hundred out.', why: love ? `Everyone forgets you. Even ${firstName(love)}` : 'Everyone you know will forget you' },
    { id: 'stay-here', text: 'Stay here and hold this door together.', why: 'The last car will keep going' },
  ]);
  return c.id === 'post' ? 'forward' : 'open';
}

async function holdTogether(d: Director, w: World) {
  const all = willing(w).map(person => person.arrival ?? person.name);
  await d.showObject('hold-doors', true);
  await d.look({ x: 3.55, y: 3.37 }, 0.53);
  await d.say(null, `The doors close on your wrist, and stop. You feel another hand beside yours. ${all[0]}.`);
  await d.say(null, `${all.slice(1).map(n => `Then ${n}.`).join(' ')} Somebody’s swearing. Somebody’s singing. There are more hands on that door than there’s door.`);
  if (!w.dead('denise')) await d.say(DENISE, 'Nineteen years! Nineteen YEARS I’ve been telling people not to do this! PULL!');
  await d.say(VOICE, 'Please do not... Please...', 'Oh.');
  await d.look({ x: 3.64, y: 3.45 }, 0.66);
  await d.openExit();
  await d.say(VOICE, 'Doors opening. On the left. And on the right. Doors opening. Doors opening.');
}

const ENDS: Record<End, Chapter['play']> = {
  async nonstop(d, w) {
    await d.showObject('all-seated', true);
    await d.look({ x: 7.48, y: 4.4 }, 0.96);
    await d.say(null, 'It’s a comfortable seat. You’d forgotten. All down the car there’s a long, soft, ragged sound, and it takes you a moment to know it. It’s forty-one thousand people sitting down.');
    if (w.along('brannoch')) await d.say(null, 'Halfway down, a dwarf in a red scarf lowers herself into a seat, one hand on the rail, and says a word you didn’t think she’d know. Brannoch laughs until he can’t.');
    if (w.along('grukka') && w.has('grukka-waits')) await d.say(null, 'Grukka is standing in the doorway with the small hatchet. She looks at the seat, and at you in it. She puts the hatchet away, and nods, and steps back onto the platform.');
    await d.say(VOICE, 'This train is running through to the end of the line. Thank you for your patience.', 'Welcome home.');
    await d.say(null, 'At the end of the line, people thank you as they pass your seat. You’re still saying “You’re welcome” when the last eighteen come by. Some of them stop and wait for you to say their names.', w.has('volunteers') ? 'Violet Reed. You remember. She gives your hand a squeeze before she gets off.' : w.has('street-names') ? 'You know the ones from M Street. For the length of that little block you don’t have to ask.' : 'Some you know. One man has to tell you his. He waits for you to say it back.');
  },
  async exchange(d, w) {
    const love = w.sweetheart!, who = firstName(love);
    await d.say(null, `You don’t say anything. You don’t have to. ${who} looks at the seat, and at you, and waits for you to say you didn’t mean it.`);
    await d.say(as(love), { maren: 'It’s a post. I’ve held worse. Go on, get off. Get OFF, before I think about it.', brannoch: 'Hessa’s here. I’ll have company. Oh, love. You might have asked.', grukka: 'So that’s the end of the trail. Huh. It was me.', pip: 'The one time. The one time I’d have given it to you.', fizzwick: 'I didn’t write this one.', ilyrene: 'I did say that you’d changed the answer.' }[love]);
    w.flag('exchanged-' + love);
    w.bury(love); w.part(love, 'dead');
    await d.scene('metro', 'night', 'none');
    if (w.has('biscuit-print')) await d.showObject('bench-paw', true);
    await d.openExit();
    await d.showObject('crowded-windows', true);
    const facing = { x: 14, y: 2 };
    const gesture = ({ maren: 'buckle', pip: 'pocket', brannoch: 'inhale', grukka: 'track', fizzwick: 'wait', ilyrene: undefined } as const)[love];
    const toward = love === 'grukka' || love === 'ilyrene' ? facing : love === 'fizzwick' ? { x: 16, y: 3 } : { x: 15, y: 6 };
    await d.crowd([
      { id: w.you.id, name: w.you.name, look: w.you.look, at: { x: 14, y: 4 }, facing: toward, gesture },
      ...w.beside.map((m, i) => ({ id: m, ...as(m), at: { x: i ? 16 : 12, y: 5 }, facing })),
    ]);
    if (love === 'grukka') {
      await d.showObject('wet-trail', true);
      await d.look({ x: 14.46, y: 5.04 }, 0.31);
    } else if (love === 'ilyrene') {
      await d.showObject('window-one', true);
      if (w.you.look.headgear) await d.look({ x: 13.79, y: 2.73 }, 0.19);
      else await d.look({ x: 13.96, y: 2.52 }, 0.15);
    } else {
      const tilt = 0.46 * w.you.look.scale;
      await d.look({ x: 14.5 - tilt, y: 4.5 - tilt }, w.you.look.headgear ? 0.215 : 0.18);
    }
    await d.say(null, {
      maren: 'On the platform you find your fingers working at a strap that isn’t there. The fourth buckle. You learned how to open it in the dark.',
      brannoch: 'You step down to the platform. For a second you can smell the coffee. In the morning you’ll set out the second cup.',
      grukka: 'There are two sets of wet footprints on the platform. You put a foot in one of hers. It fits.',
      pip: 'On the platform you put a hand in your pocket. For once there’s nothing in it that you didn’t put there yourself.',
      fizzwick: 'You stand on the platform waiting for the rhyme. You know it’s a bad one. You want to hear it anyway.',
      ilyrene: 'The glass is misting over. With one finger you write the number one. You stand there until you can’t see it.',
    }[love]);
    await d.showObject('watch-train', true);
    await d.look({ x: 14.5, y: 4 }, 0.78);
    await d.showObject('train-cars', false);
    await d.say(null, 'The train goes. Your heart is beating. It’s very loud. You’ll be able to hear it, you find, for the rest of your life.');
  },
  async relieved(d, w) {
    await d.showObject('operator', true);
    await d.look({ x: 5.98, y: 3.94 }, 0.54);
    await d.say(null, 'The cap fits. It would. The Motorman watches you set it straight, and starts to say something, and instead just gets into a seat, any seat, and puts his face in his hands.');
    await d.say(VOICE, 'Good evening, operator.');
    await d.say(null, w.full ? 'You take them through to the end of the line yourself, slowly, so nobody has to stand up in a hurry. When the last of them is off you turn the train around. There’ll be others. Somebody ought to be there who knows what it was like.' : 'It can be done, a few at a time, if you brake early and hold the doors yourself. Eleven the first night. Fourteen the next. You work it out on the back of your ticket. It’ll take about nine years.');
    if (w.has('eleven-off')) {
      await d.look({ x: 5.98, y: 3.94 }, 0.54, { acting: 'first-snow' });
      await d.say(null, 'At the first snow, a yellow mitten taps on your window. Then another, a little lower down. “Evening, Mouse.” You leave Shady Grove two minutes late.');
    }
    const love = w.sweetheart;
    if (love) await d.say(null, `At Farragut North, every night at 8:47, ${firstName(love)} is on the platform. You get ninety seconds. You both get very good at ninety seconds.`);
  },
  async open(d, w) {
    await holdTogether(d, w);
    await d.look({ x: 3.64, y: 3.45 }, w.has('fox-drawer') ? 0.49 : 0.66, { shots: [w.has('fox-star') ? 'star-glove' : 'glove', 'first-rain', 'last-car', 'clearing', 'pulse'] });
    await d.say(null, handAtDoor(w),
      'At ninety-eight stations and one bell tower, more than forty thousand people walk up the stairs into the evening. They stand there with their faces turned up. It’s raining. They’ve missed it.',
      'The last car slips past the end of the platform. Nine hundred people still standing, their hands flat against the glass.',
      'The rain stops a little before dawn. One by one the people on the steps finish looking, and go.',
      'Your wrist hurts. It takes you a minute to see what that means. Under all those hands, a pulse. Yours.');
  },
  async forward(d, w) {
    await holdTogether(d, w);
    await d.look({ x: 3.64, y: 3.45 }, 0.66, { shots: ['first-rain'] });
    await d.say(null, 'Out of ninety-eight stations and one bell tower they come, holding their hands out to feel the rain. All but the last car. It’s going by quite fast.');
    await d.look({ x: 3.64, y: 3.45 }, 0.66, { acting: 'tie-tag' });
    await d.say(null, 'Rita hooks a length of string round your coat button. She pulls it tight with her teeth.');
    await d.say({ ...RITA, acting: 'goodbye-rita' }, `Goodbye, ${w.name}. Hold still, please.`);
    await d.scene('yard', 'night', 'solo');
    if (w.has('sent-knight')) await d.showObject('brass-knight', false);
    await d.crowd([{
      id: 'extra-nell-dad', name: 'Nell’s father', at: { x: 10, y: 2 }, facing: { x: 11, y: 3 },
      look: { ...WORKER, body: 'Rogue', hair: '#542f2b', cloth: '#493767', accent: '#d69c4c', features: ['glasses', 'tie'] },
    }, ...crowd(5, [9, 3, 5, 2], { x: 10, y: 6 }).map((p, i) => ({ ...p, id: 'extra-mail-' + i }))]);
    await d.look({ x: 10.5, y: 3 }, 0.66, { acting: 'brass-catch' });
    await d.say(null, w.has('brass-catch') ? 'There’s the red coach. Through the glass you see a man with a white knight in his fist. He’s kept his thumb there, on the spot marked ME.'
      : 'There’s the red coach. You’re on the other side of the glass. A man with a white chess piece in his fist is showing you how to work the catch.',
      w.has('brass-catch') ? 'You put yours on ME TOO. Between the two of you it’s nothing.' : 'You put your thumb on the little brass tongue. He puts his on the other side. Between the two of you it’s nothing.');
    await d.showObject('open-coach', true);
    await d.look({ x: 10, y: 3 }, 0.66, { acting: 'riders-out' });
    await d.say(VOICE, 'Please have your tickets ready for inspection.', 'Is anybody there?');
    await d.look({ x: 10, y: 3 }, 0.66, { acting: 'once-more' });
    await d.say(null, 'Some of them go straight away. Some turn back for their things. One walks a little way, comes back, gets on again and gets off again, just because he can.');
    await d.look({ x: 10, y: 3 }, 0.66, { acting: 'found-tag' });
    await d.say(null, 'You find the tag hanging off your coat. There are nine hundred signatures on the back.', 'On the front, in a very good hand, somebody’s put FOUND.');
    await d.crowd([{ ...RITA, id: 'extra-rita', at: { x: 9, y: 4 }, facing: { x: 8, y: 6 } }]);
    await d.say({ ...RITA, acting: 'stranger' }, 'Hello, dear. Are you looking for somebody?');
  },
  async terminus(d, w) {
    await d.say(as('fizzwick'), w.has('song-forgotten') ? 'You asked me to forget it. I tried. Listen.' : w.sweetheart === 'fizzwick' ? 'You know this bit. Give me the nod when you want the whole train to hear it.' : 'Two notes everybody knows. Here’s the rest.');
    await d.showObject('play-lute', true);
    await d.look({ x: 3.6, y: 3.28 }, 0.32);
    await d.cue('answer');
    await d.say(null, 'It isn’t a long tune. It only ever needed four more notes. All the way down the car, people who have been hearing the first two for ninety years lift their heads, and on the last one, every single one of them breathes out.');
    await d.showObject('play-lute', false);
    await d.look({ x: 3.78, y: 3.41 }, 0.68);
    await d.openExit();
    await d.say(VOICE, 'This is the end of the line. All passengers must leave the train.', 'Welcome home.');
    await d.say(null, 'Then there isn’t a train. There are tracks with nothing on them. In the sky over the Mall there’s only sky. Whatever was on the wrong side when the music stopped will have to make the best of where it is.');
    const love = w.sweetheart, kept = love || w.trusts('fizzwick');
    await d.say(null, kept ? `You were a passenger, so you ought to go with them. You can feel yourself starting to. But ${firstName(love ?? 'fizzwick')} has got hold of your sleeve, and ${STAY[love ?? 'fizzwick']}.` : 'You were a passenger. You feel it on the last note, a kind of loosening. It isn’t bad. It’s like remembering that you left the door unlocked, and then that it doesn’t matter.');
  },
  async dean(d, w) {
    const dean = { ...VELL, name: 'Osric Vell' };
    await d.say(dean, 'I’ll want the lights up. I can’t lecture in the dark.');
    await d.showObject('dean-cap', true);
    await d.look({ x: 8.88, y: 5.49 }, 0.66);
    await d.say(null, 'He puts the cap on over what’s left of his hair. He takes out his folded sheet of colored lines, thinks better of it and turns to a student with rain dripping off her satchel.');
    await d.say({ ...dean, to: SELA }, 'Good evening. May I ask your name? Take your time. I can wait.');
    if (enrolled(w)) {
      await d.say({ ...SELA, to: dean }, 'Sela.');
      await d.say({ ...dean, to: SELA }, 'Of Low Fell. I’ve got your walking guide right here.');
      await d.say({ ...SELA, to: dean }, 'You’ve got the book, sir. You haven’t got the vowels. Watch my mouth.');
    } else await d.say({ ...SELA, to: dean }, 'Sela. I get off at Low Fell. Oh, you’ll never get it from the spelling. Put the pencil down, sir. Watch my mouth.');
    await d.say(null, 'You ride with them for three evenings. On the third, Osric Vell gets the vowels right. Ivy brushes the windows. Somebody’s waiting on the platform with a dry coat.',
      'Vell holds the door for you on your way out. Over his shoulder you can see the list. Beside the first name he’s written, in very small letters, HOME.');
  },
  async seated(d, w) {
    await d.showObject('take-seat', true);
    await d.look({ x: 5.3, y: 3.53 }, 0.46);
    await d.say(null, `It’s still warm. The cup’s still warm. You sit down, and a man who’s been standing beside that seat for ${w.tale.falls > 4 ? 'what feels like most of your deaths' : 'as long as he can remember'} says, “I was keeping it for you.”`);
    await d.say(VOICE, w.seats > 1 ? `Thank you. There ${w.seats - 1 === 1 ? 'is one empty seat' : `are ${w.seats - 1} empty seats`}.` : 'Thank you. Every seat is taken.');
    await d.look({ x: 5.3, y: 3.53 }, 0.46, { line: 2, at: { x: 5.84, y: 3.12 }, wide: 0.31, reveal: 'ten-minutes' });
    await d.say(null, 'The platform slides away. You know a lot of the faces on it. You drink your coffee. The man beside you is still standing, trying to pour tea from a flask on a bend.',
      'You offer him your seat. He points to the slip above it. RESERVED. You borrow a pencil, turn the slip over and write TEN MINUTES EACH.',
      'By the third trip you’ve got a whole car taking turns. Somebody’s keeping time. Somebody’s pouring tea. You start to learn their names.');
  },
  async dark(d, w) {
    await d.look({ x: 10, y: 5.5 }, 1.3);
    await d.showObject('car-power', false);
    await d.say(null, 'It comes up out of the floor with a sound like a tooth. The hum stops. The lights go out, one car after another, all the way back.');
    await d.say(VOICE, 'We are experiencing a', 'We are');
    await d.say(null, 'You get out. The living do. The doors in the sky and in the street and in the lawn all shut, softly, and both worlds are exactly as they were. They’re safe. You did that.', 'Forty-one thousand people are standing in the dark between two stops, and nothing is ever going to come.', w.devoted('maren') ? 'Maren doesn’t say anything to you. She just stands beside you. She’s the only one who knows how to.' : 'On quiet nights, if you put your ear against the ground, you’ll be able to hear them being patient.');
  },
};

/** What became of everyone, sung by Fizzwick if he's still speaking to you. */
async function epilogue(d: Director, w: World, end: End) {
  const gone = end === 'nonstop' || end === 'seated' || (end === 'terminus' && !w.sweetheart && !w.trusts('fizzwick'));
  const joined = end === 'open' || end === 'forward';
  const bard = w.ours('fizzwick') && end !== 'exchange', teller: Speaker | null = bard ? as('fizzwick') : null;
  const absent = gone || end === 'relieved';
  await d.scene('tavern', 'night', absent ? 'none' : 'party');
  if (w.has('crown')) { await d.showObject('little-crown', true); w.flag('crown-at-kettle'); }
  await d.crowd([
    { ...HOB, at: { x: 9, y: 1 }, facing: { x: 9, y: 6 } },
    ...w.mates.filter(m => absent || !w.along(m)).map((m, i) => ({
      id: m, ...as(m), at: { x: i % 2 ? 8 : 10, y: 4 + Math.floor(i / 2) }, facing: { x: 5, y: 8 },
    })),
    ...(w.has('names-spared') ? VOLUNTEERS.map((person, i) => ({
      ...person, at: { x: 12 + i, y: 6 }, facing: { x: 12, y: 7 },
    })) : []),
    ...crowd(w.has('names-spared') ? 6 : 9, [9, 4, 9, 7], { x: 5, y: 8 }),
  ]);
  if (absent) await d.look({ x: 7, y: 6 });
  await d.say(null, 'The Copper Kettle, an hour past closing. Nobody has gone home, because nobody wants to be the first.');
  if (w.has('names-spared')) {
    await d.say(null, 'There’s a cough at the end of the bar. Tomas, from the crypt. On either side of him, the two sisters.');
    await d.say(EDE, 'Hob wanted our names. We let him put all three on one tab. I think he’s starting to regret it.');
  }
  if (w.has('ferry-crossed')) await d.say(null, 'Hob’s taking deliveries by boat now. Every Thursday a little fleet of folded timetables brings him letters from the other side. Every one of them comes postage paid.');
  if (w.has('town-ferry')) await d.say(null, 'The night ferry brings the last family in at dawn. Hob counts the heads twice. He sets out one more breakfast. Two slices, no crusts, jam on the side.');
  await postscript(d, w);
  await bellStreet(d, w);
  await d.say(teller, bard ? 'This is the last verse. It’s got everybody in it. Shut up, Hob.' : 'Somebody ought to say what happened to them all.');
  const m = (x: Mate) => w.bond(x).standing, love = w.sweetheart, evil = w.has('street-blood') || w.has('platform-blood');
  const told: string[] = [];
  if (m('maren') === 'dead') told.push('Maren Holt’s shield hangs over the bar, dent and all. Nobody will tell strangers how it got there.');
  else if (m('maren') === 'gone') told.push('Maren went back to the bridge. She had the gate taken off its hinges, and she stands there at night with a lamp.');
  else if (m('maren') !== 'unmet') told.push(w.has('bridge-told') || w.has('hessa-forgave')
    ? 'Maren had thirty-one names cut into the bridge, and her own at the bottom, as the one who gave the order.' + (w.has('goodbye') && w.along('maren') ? ' Wren’s is low enough for a child to reach.' : ' She sleeps now. Mostly.')
    : 'Maren got another medal for it. She keeps it in the same drawer as the first one, face down.');
  if (m('brannoch') === 'dead') told.push('The forge at Tollgate is cold. There’s a red scarf tied to the door, and it isn’t ever the same one.');
  else if (m('brannoch') === 'gone') told.push('Brannoch Emberhand still lays out two cups. Warden Tern drinks from the second one. Last week he made the tea.');
  else if (m('brannoch') !== 'unmet') {
    if (end === 'dark') told.push('Brannoch goes down to the tunnel on feast days and talks to the wall. He tells it about the goat.');
    else if (love === 'brannoch' && !absent && end !== 'forward') told.push('Brannoch still lays out two cups. They’re both in use.');
    else if (w.has('bridge-forgiven') && w.ours('maren')) told.push('Brannoch makes the tea on Thursdays. Maren brings the bread. Sometimes they talk about the bridge. Mostly they play cards.');
    else if (w.has('goodbye') || w.has('hessa-met')) told.push('Brannoch starts taking his tea out on the step of the forge. If you stop to talk, he’ll fetch another cup.');
    else told.push('Brannoch still lays out two cups. He heard that she was on that train. He says he’d only have held everybody up.');
  }
  if (m('grukka') === 'dead') {
    if (w.has('vreka-park')) told.push('Vreka sits on a bench in Rock Creek Park. She’s keeping the other half of it for her sister. Nobody has liked to tell her.');
    else if (w.has('vreka-home')) told.push('In the old man’s chair, Vreka listens to the story of how her sister died. That night she carves a fish into the arm of the chair. She gives it spots.');
    else told.push('Grukka’s people sent somebody down to ask how she died. They were told that it was quick. They could tell it was a lie from the footprints.');
  } else if (m('grukka') !== 'unmet') {
    if (w.has('vreka-home')) told.push('Grukka went home. Vreka’s sitting in the old man’s chair, her knife on the left. There isn’t a list. They’re hungry sometimes. They’re all hungry together.');
    else if (w.has('vreka-left')) told.push('Grukka goes back to the rock. There’s a pair of knife marks in the bark across the water. This time she takes off her boots.');
    else if (w.has('vreka-park')) told.push(end === 'dark' || end === 'terminus'
      ? 'In Rock Creek Park, Vreka brushes the snow off both ends of the bench. On the other side of the world Grukka clears a space beside her on a rock.'
      : 'Grukka and Vreka hunt in Rock Creek Park. They’ve got a bench. Nobody else sits on it, and nobody has ever had to be told.');
    else if (m('grukka') === 'gone') told.push('Nobody has seen Grukka. That’s how you know that she’s fine.');
    else if (w.has('creek-alone')) told.push('There’s a pair of boots drying by the fire at the Kettle. There’s river mud in them again. Hob keeps a towel by the door. He’s stopped asking where she goes.');
    else if (end === 'dark') told.push('Grukka went home the long way, on foot. She says that the woods are quieter than they were.');
    else told.push(`Grukka hunts in a place called Rock Creek Park, and has views about the deer.${gone ? ' She says there are no tracks like yours anywhere, and she always looks.' : ''}`);
  }
  if (m('pip') === 'dead') told.push('They found Pip’s hoard under the third step, the one that lies. Every single thing in it had a label with somebody’s name on.');
  else if (m('pip') === 'gone') told.push('Pip robbed the Wardens’ treasury and mailed it, a coin at a time, to the families on M Street. He says that he’s never stolen anything.');
  else if (m('pip') !== 'unmet') {
    if (!w.has('pip-and-fizz')) told.push('Pip runs the toll-house now. It’s free. He says that taking the money off people stopped being any fun, once they started handing it to him.');
    else if (m('fizzwick') === 'dead') told.push('Pip runs the toll-house. There’s a little stage in the corner. On the anniversary of the coronation he sits in the back row and starts the applause.');
    else if (m('fizzwick') === 'gone') told.push('Pip runs the toll-house. Every Friday a new song arrives by post. He goes up on the roof to read it, where nobody can see him.');
    else if (love === 'pip' || love === 'fizzwick') told.push('Pip runs the toll-house. On Fridays he and Fizzwick do a three-part song. There’s a small dispute over which of them has to do the high part. It’s in its second year.');
    else told.push('Pip runs the toll-house now, and it’s free. The bard who plays there at weekends is terribly loud, and Pip has a way of looking at him as if somebody might come and ask for him back.');
  }
  if (m('ilyrene') === 'dead') told.push(w.has('vell-credit')
    ? 'When the academy finally granted Ilyrene Vash her degree, her student Linnet went up to collect it. In place of a speech she read Vell’s confession. Including the signature.'
    : 'The academy gave Ilyrene Vash her degree. Her student Linnet collected it. She wore a hat that was slightly too good for her.');
  else if (m('ilyrene') === 'gone') told.push('Ilyrene Vash published all of it, with her own name on every mistake. It’s the only book the academy has ever burned twice.');
  else if (m('ilyrene') !== 'unmet') {
    if (w.has('linnet')) told.push((w.has('vell-credit') ? 'Ilyrene took Vell’s apology to Linnet. She delivered her own in person.' : 'Ilyrene went to see Linnet, to say she was sorry.') + ' Linnet had kept the chair next to hers empty for eleven years. She said it was for her coat.');
    else if (w.has('vell-credit')) told.push('Ilyrene sends Vell’s confession to her old student Linnet, with a letter of her own. Linnet returns the confession. She keeps the letter.');
    else told.push('Ilyrene wrote to her old student Linnet to say she was sorry. The answer was eleven pages long, and mostly shouting, and she’s had it framed.');
  }
  if (!bard && m('fizzwick') !== 'unmet') {
    if (m('fizzwick') === 'dead') told.push('There’s a tune the goblins hum at Thornwood, with a hole in it where somebody’s name would go.');
    else if (end === 'forward') told.push('Fizzwick’s ballad has a verse in it for somebody he can’t remember. He lets the audience fill it in. He’s heard some good ones.');
    else if (m('fizzwick') === 'gone') told.push('There’s a ballad about all this. You’re in it. You wouldn’t like it. It’s fair.');
    else told.push('Fizzwick has written the ballad. There’s one verse he won’t sing.');
  }
  if (bard && w.has('clan-slain')) told.push('There’s a verse about my cousins. I don’t sing it loud. I sing it every time.');
  if (w.dead('denise')) told.push('Farragut North is closed. Every night at 8:47 somebody leaves a plate of food on the platform, with foil over it.');
  else if (w.has('marcus') && end === 'seated') told.push('Denise takes her dinner down to the platform. Every time the 8:47 comes round, Marcus holds up a different score for it in the window. He’s never given her less than a seven.');
  else if (w.has('marcus') && end === 'dark') told.push('Denise takes the plate out of the microwave. She sits on the kitchen floor and plays the last message on her answering machine. He’s asking how to get a stain out of a shirt.');
  else if (w.has('marcus') && (end === 'nonstop' || end === 'exchange' || (end === 'relieved' && w.full))) told.push('Denise goes home and heats up the plate she saved for Marcus. “Too much salt,” she says, a second before he would have.');
  else if (w.has('marcus')) told.push('Denise Okafor heated up the plate. Her brother couldn’t eat it, but he sat with her the whole time, and complained about the salt.');
  else if (end === 'dark' || end === 'terminus') told.push('Denise Okafor still opens up Farragut North every morning. There isn’t a train. People come and sit on the bench, and she doesn’t move them along.');
  else told.push('Denise Okafor runs Farragut North. She lets people hold the doors now. Not for long. But she lets them.');
  if (w.has('jules-stairs')) told.push('Jules Porter takes eleven people up the stairs. The last two get talking on the middle landing. In April they ask her to come to the wedding.');
  if (w.has('may-free')) told.push('There’s a cab rank out by the east gate now. One of the cabs takes its lunch in a nosebag. The rest are quite jealous of Miss May. She gets an hour.');
  if (w.has('aldis') && !w.has('aldis-dead')) told.push('Aldis Marsh has the keeping of Tollgate’s gate. He’s had it welded open.');
  if (w.has('carol-read')) told.push('Carol’s phone tree still works. When a stranger needs a bed, the first call goes to her house. Her neighbor runs across in her slippers to answer it.');
  if (w.has('carol-spared')) told.push('Carol Whitlock puts up a sign in her front window. TWO BEDS AVAILABLE. In smaller letters underneath, NO QUESTIONS UNTIL BREAKFAST.');
  if (w.has('miriam-read')) told.push('On M Street a little girl rakes the leaves into two heaps. One for her to jump in. Her aunt has to take her shoes off for the other one.');
  if (w.has('miriam-spared')) told.push('Miriam and her daughter make it home by six. For years afterwards, when her sister comes round, Miriam sets the clock back five minutes.');
  if (w.has('goblin-friends') && !w.dead('nettle')) told.push('Nettle has a stall on M Street. She sells shiny hats for the feet of carriages, and she’ll tell you what time it is, for a silver. It’s always 8:47.');
  told.push(w.dead('vane') ? 'Warden Vane is buried on the hill, beside four empty graves. Somebody keeps all five of them tidy.' : w.has('street-peace') ? 'Vane gave up her cloak. She goes round the families of the four, one at a time, and tells them. It’s the seventh winter she’s got people through, and it’s the hardest.' : 'Vane is still Warden. Tollgate is safe, and it’s fed, and when she comes into the Kettle, people remember that they have to be somewhere.');
  if (w.has('biscuit-print')) told.push('At Farragut North you can still see a purple paw on the bench. They’ve put a little brass plaque under it. BISCUIT, LOCAL ARTIST.');
  if (w.has('biscuit-picture')) told.push(w.has('platform-blood')
    ? 'Milo draws the people who stood between him and the train. He does it from memory. He gets the little cord on Denise’s radio exactly right.'
    : w.has('biscuit-signed') ? 'Milo sets up a little table at Farragut North. Portraits, a dollar. Two dollars signed. At noon his business partner has to go for a walk.'
    : 'Milo draws everybody at the station. When he runs out of paper he finds a box of old maps. Every single one has a dog on it.');
  if (end === 'forward') {
    if (w.has('sent-on')) told.push('Nell’s father draws a horse for her class in Eckington. He gives it five legs. “See?” says Nell. “I told you it was him.”');
    else if (w.has('sent-knight')) told.push('On Thursday Nell polishes her brass horse with the corner of her shirt. Across the board her father does the same with the white one. He waits for her to move.');
    else if (w.has('sent-button')) told.push('Nell’s father brings a bag of buttons to Room 7. They play until the bell goes. He stays to do up nine little coats.');
  } else if (w.has('sent-on')) told.push('In a second-grade classroom in Eckington, Nell pins a purple horse to the wall. She gives it a sixth leg. She says the one at the back looked lonely.');
  else if (w.has('sent-knight')) told.push('In a second-grade classroom in Eckington, a brass horse stands on a folded board. Every Thursday Nell polishes it with the corner of her shirt. Every Friday it moves.');
  else if (w.has('sent-button')) told.push('In a second-grade classroom in Eckington, Nell teaches the others to play chess. By Christmas the coats in the cloakroom are held shut with string.');
  if (w.has('bed-wolf')) told.push('At her aunt’s in Silver Spring, Ruth teaches a whole apartment block to howl very softly. Miriam gets her pie dish back.');
  if (w.has('bed-trees')) told.push('Every autumn Miriam and Ruth go out to Shady Grove with two rakes. They ride home in a car knee-deep in leaves.');
  const address = houseAddress(w.tale);
  if (address) told.push(`There’s a new entry in the post office book. “${address}, the Siding. Slide letters under the blue door.” In a different hand, “Mind your fingers.”`);
  const meal = w.has('supper-shared') ? recipeFor(w.tale) : undefined;
  const order = meal && `Hob chalks a new line on the board. “Supper for two. ${namesOf(meal.cooks)}’s ${meal.name.toLowerCase()}.” People keep coming in on their own to see who sits down.`;
  if (order) told.push(order);
  else if (w.has('supper-shared')) told.push('At the Kettle you can order a bowl for two. It comes with two spoons. People keep coming in on their own to see who sits down.');
  if (w.has('supper-served') && (!w.dead('denise') || w.has('supper-marcus'))) told.push(w.has('supper-marcus')
    ? 'Someone has written STILL WARM on the underside of a seat in the last car. Beneath it, in a second hand, THANK YOU.'
    : 'On the counter at Farragut North is a small sign. BACK IN FIVE MINUTES. It has a little picture of a bowl on it.');
  if (w.has('orchard-order')) told.push('The next time Orchard Place moves, Kit’s the first to know. There’s a letter on the mat with tomorrow’s address.');
  else if (w.has('orchard-post-key')) told.push('The key reaches Gran at work. It turns in the lock of the staff room. Her own dog knocks her flat.');
  else if (w.has('orchard-tie-line')) told.push('Every Friday Gran follows a green thread home. Kit winds it in from the other end.');
  if (w.has('minute-returned')) told.push(w.has('carol-read')
    ? 'Arthur has a photograph of the kitchen now. He was right about the corner. Carol has had all the time in the world to admit it, and hasn’t yet.'
    : 'The night window’s shut. Somebody has slid a photograph under the glass. A kitchen, all done over in yellow. On the back, in green ink, “You were right about the corner.”');
  if (w.has('minute-kept')) told.push('They found a little pile of coins on the counter at Lost Property. Enough to buy a minute, every day, for eleven years.');
  if (!evil && !joined && end !== 'terminus' && end !== 'dark' && !w.has('street-names')) told.push('M Street’s got a stable on it. The permit took nine months. Carol Whitlock argued the case herself.');
  if (joined) told.push('The two towns are one town now, more or less, and there’s a lot of paperwork. You can get a cupcake in Tollgate. You can get a sword on M Street. ' + (
    w.has('dance-hob') ? 'Hob moves the tables out of the way on Tuesdays. He takes the beginners now. Carol still leads.'
    : w.has('dance-you') ? 'On Tuesdays Carol teaches the beginners at the Kettle. Nobody’s ever seen just one person miss a step.'
    : 'Nobody on either side is entirely happy, and there’s dancing on Tuesdays.'));
  for (const line of told) {
    if (meal && line === order) {
      await d.look({ x: 7, y: 2.5 }, 0.45, { acting: { atKettle: meal.id } });
      await d.say(null, line);
      await d.look({ x: 7, y: 6 });
    } else await d.say(teller, line);
  }
  if (w.has('crown')) {
    await d.look({ x: 8.3, y: 2.5 }, 0.65);
    await d.say(null, 'There’s a very small crown on Hob’s bar. He says he doesn’t know whose it is. A boy of thirteen came in once, and looked at it, and bought a lemonade.');
  }
  const alone = !w.mates.length;
  if (end === 'open') await d.say(teller ?? HOB, 'There’s still the last car. Nine hundred. Every night at 8:47 some of us go down and hold the door for whoever’s left. We got eleven last Tuesday.');
  if (evil && w.full) await d.say(teller, bard
    ? 'They ask me for the one where we saved forty-one thousand. Then they ask for the one with all the names. It’s the same song.'
    : 'Somebody raises a glass. “To the forty-one thousand.” At the next table a woman stands up and says one name. It takes a long time to get round the room.');
  if (end === 'forward') {
    await d.say(null, 'They’ve got to the bit about the doors. Somebody asks who put their hand in first. Everybody has a different answer. None of them is yours.');
    await d.say(HOB, 'Evening. You’ll have to share a table. What do they call you?');
    await d.say(null, `You tell him. He shouts it down the room. “Budge up a bit for ${w.name}.”`);
    if (love) {
      await d.say(null, `${firstName(love)} makes room. You know exactly how much room there’ll be.`);
      await d.say(as(love), 'I’m sorry, I’ve been staring. Were you going to stay the night?');
      await d.say(null, 'You say you thought you might. You ask their name. You let them tell you.');
    } else {
      await d.say(null, 'Somebody slides an ale down to you. It’s awful. You drink it all, and you tell them a story they haven’t heard.');
    }
  } else if (gone) await d.say(HOB, alone ? 'That one? Sat just there. Never touched the ale.' : 'I still pour one out for them. Every night. In the morning, I’ll swear to you, it’s down by about an inch.');
  else if (end === 'relieved') await d.say(HOB, 'If you’re ever on a late train, and it’s raining, and there’s a voice that sounds as if it’d really like you to get home, well. Say good evening. It’s only polite.');
  else if (end === 'exchange') await d.say(null, 'You sit by the door. You drink the ale. It’s terrible, and you can taste all of it. Nobody has ever been so alive.');
  else {
    await d.say(null, evil ? (love ? `${firstName(love)} sits next to you, and holds your hand on top of the table, where everybody can see it. Nobody else sits down.` : 'There’s a place at the long table. It’s empty on both sides. Hob puts the cup down, and doesn’t let go of it straight away.') : love === 'fizzwick' ? 'Fizzwick finishes, and bows, and falls asleep on your arm in the middle of the applause. Your arm goes completely numb. It’s wonderful. You’re never going to move.' : love ? `${firstName(love)} is asleep against your shoulder, and has been for an hour, and your arm’s gone completely numb. It’s wonderful. You’re never going to move.` : alone ? 'You sit by yourself, near the fire. Hob puts down a cup in front of you without being asked, and after a while, he sits down, too.' : 'There’s a place kept for you at the long table. There’s always an argument going on at it. You sit down in the middle.');
    await d.say(HOB, evil ? 'You drank it. Well. Somebody has to serve you, I suppose.' : 'You drank it! You finally drank it!');
    await d.say(null, evil ? 'It’s awful. You can taste all of it.' : 'It’s awful. You have another one.');
  }
  await d.say(null, `${ENDINGS[end]}.`);
}
