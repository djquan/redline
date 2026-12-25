import { serveDenise, serveMarcus } from './supper';
import { bellStreet } from './bell-street';
import { LOU, postscript } from './radio';
import type { Cast } from '../rules/monster';
import { MOTORMAN as DRIVER } from '../game/run';
import type { Chapter, Director, Speaker } from './director';
import { carriesBadge } from './pack';
import { RITA } from './yard';
import { ARTHUR } from './window';
import { HEAVY, canForward, hands, willing } from './doors';
import { mutiny } from './city';
import { ABERNATHY, DENISE, DREG, EDE, HESSA, HOB, MOTORMAN, RAY, VANE, VELL, VOICE, VOLUNTEERS, WET_HAT, as, battle, chorus, crowd, only, spoken } from './people';
import { MATES, type Mate, type World, firstName } from './world';

const LAST_CREW: Cast[] = [{ id: 'wight', ...DRIVER, at: { x: 14, y: 4 }, feats: [...DRIVER.feats, 'timetable'], hp: 20 }, { id: 'skeleton-guard' }, { id: 'zombie-shambler', round: 3 }];
const MILO: Required<Speaker> = { name: 'Milo', look: { ...RAY.look, body: 'Rogue', hair: '#432d27', cloth: '#efaa38', scale: 0.72, features: [] } };
const NURSE: Required<Speaker> = { name: 'A nurse, still in scrubs', look: { ...DENISE.look, cloth: '#3f8f8a' } };
const PLATFORM: Cast[] = [{ id: 'ruffian-foe', name: DENISE.name, look: DENISE.look, hp: 27 }, { id: 'cultist', hp: 13, name: 'Somebody’s father', look: VANE.look }, { id: 'cultist', hp: 13, ...NURSE }];
const MARCUS: Required<Speaker> = { name: 'Marcus Okafor', look: { ...DENISE.look, hair: '#17130f', cloth: '#8a8f99', features: ['glow'] } };
const VIOLET: Required<Speaker> = { name: 'Violet Reed', look: { ...DENISE.look, hair: '#dad7ca', cloth: '#8c4471', accent: '#efa745', scale: 0.94 } };
const LEN: Required<Speaker> = { name: 'Len Reed', look: { ...RAY.look, hair: '#d6cdc3', cloth: '#435f67', features: ['beard'] } };
const ghost = (who: Required<Speaker>): Required<Speaker> => ({ name: who.name, look: { ...who.look, features: [...who.look.features, 'glow'] } });

export { HEAVY, hands };

function platform(w: World, boarded = 0) {
  const facing = { x: 6, y: 9 };
  const dog: Required<Speaker> = { name: 'Biscuit', look: { ...MILO.look, body: 'wolf', scale: 0.81, tint: '#d69b58',
    features: w.has('biscuit-print') || w.has('biscuit-picture') ? ['floppy-ears', 'collar'] : ['floppy-ears'] } };
  return [
    { ...DENISE, at: { x: 8, y: 10 }, facing },
    ...(w.has('riders-saved') ? [{ ...RAY, at: { x: 9, y: 7 }, facing }] : []),
    { ...MILO, id: 'extra-milo', at: { x: 11, y: 7 }, facing: { x: 11, y: 8 } },
    { ...dog, id: 'extra-biscuit', at: { x: 11, y: 8 }, facing: { x: 10, y: 9 } },
    { ...NURSE, id: 'extra-nurse', at: { x: 12, y: 9 }, facing: { x: 11, y: 10 } },
    ...(boarded ? [] : [{ ...VIOLET, id: 'extra-violet', at: { x: 10, y: 8 }, facing }]),
    ...crowd(21, [9, 9, 12, 5], facing).slice(Math.max(0, boarded - 1)),
  ];
}

export const LAST_TRAIN: Chapter = {
  id: 'last-train', title: 'The Last Train', place: 'Farragut North',
  lead: () => 'The 8:47 is your way back to the last car.',
  async play(d, w) {
    await d.scene('metro');
    await d.showObject('train-cars', false, false);
    await d.openExit();
    await d.crowd(platform(w));
    await d.look({ x: 11, y: 10 }, 1.2);
    await d.say(null, 'The same platform. The lights at the edge are blinking, all of them together, the way they do when something’s coming.', 'There are people here now. Forty or fifty. A boy in a yellow coat has a dog on a piece of string. Denise has brought them down, because it’s the only place in the city where the lights are on.');
    if (w.has('red-collar')) await biscuit(d, w);
    await d.say(DENISE, `I heard about M Street. It was on the radio. ${w.has('street-names') ? 'They said there was somebody walking around asking people their names.' : w.has('stood-aside') ? 'They said somebody just stood there. I keep hoping they meant somebody else.' : w.has('street-blood') ? 'They said there were two of them doing it. They said one of them came up out of my station.' : w.dead('vane') ? 'They said it’s over. They said the lady in charge is lying in the road, and nobody will let anybody move her.' : w.ours('fizzwick') ? 'They said nobody got shot, and there was singing. I figured that had to be you people.' : 'They said somebody talked a whole army into putting its bows down, and then they all had a beer. I figured that had to be you people.'}`);
    if (MATES.some((m) => w.has(`paid-${m}`))) await d.say(DENISE, 'There’s a kid down here keeps asking what happened to your friend. I told her they went on ahead. You want to tell her something different, you go and do it.');
    await serveDenise(d, w);
    if (w.has('denise-trusts')) await placed(d, w);
    if (!w.has('hands')) { w.flag('hands'); await d.say(DENISE, 'You want to know why I yell about the doors? Because it works. One hand, I can close on. Four, I’ve got to call somebody. It’s a heavy door, but it’s only a door.'); }
    if (w.has('cause') && !w.full) await fillIt(d, w);
    await d.look({ x: 10, y: 2 }, 0.86);
    await d.showObject('crowded-windows', true);
    await d.showObject('train-cars', true);
    if (w.has('riders-saved') && !w.has('platform-blood')) {
      if (w.has('crew-fare')) await d.say(RAY, 'Denise tells me you’re on my crew. Keep that slip. You’re owed overtime from before they dug the tunnel.');
      await d.say(RAY, 'That’s my train. That is not my schedule.');
    }
    await d.look({ x: 10, y: 2 }, 0.86);
    await d.say(null, 'The 8:47 comes in without a sound. The windows are lit, and in every window there are people standing, shoulder to shoulder, looking out. They’ve looked out at this platform thirty-two thousand times.');
    await d.showObject('train-doors', true);
    await d.meet(w.full ? LAST_CREW.slice(0, 1) : LAST_CREW);
    await d.look({ x: 14, y: 4 }, 0.78);
    await d.say(null, 'The doors open. A man in a navy cap steps down, checks his watch, and looks along the platform until he finds you.');
    await d.say(MOTORMAN, w.full ? 'All seats taken but one. Ninety years. I’d started to think that I’d made up the end of the line.' : 'You’re late. You’re the only one who’s ever got off. I’ve had to write it up every night.');
    if (w.full) {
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
    if (c.id === 'badge') { w.flag('motorman-badge'); w.did('You told the Motorman that it was his turn.'); await d.say(null, 'He looks down at it for so long that the lights start to dim. He puts one finger on it, to see if it comes off.'); await d.say(MOTORMAN, 'They said somebody would bring it. They said, any night now. I’d stopped looking at people’s hands.'); await d.say(null, 'Behind him, the skeleton with the ticket punch sits down on the step, and the two passengers holding the rail let go of it.'); }
    else await battle(d, w, eased ? [{ ...LAST_CREW[0]!, feats: DRIVER.feats }, ...LAST_CREW.slice(1)] : LAST_CREW, { kind: 'leader', id: 'foe-0' });
    await d.meet([]);
    await d.crowd([...platform(w), { ...MOTORMAN, id: 'extra-driver', at: { x: 13, y: 5 }, facing: { x: 9, y: 7 } }]);
    await d.look({ x: 13, y: 5 }, 0.8);
    await d.say(null, 'The Motorman steps aside. He looks at his hands. They’ve stopped shaking.');
    await d.say(MOTORMAN, 'It’ll go again in a minute, with me or without me. Go on and look, if you’re going to. They’ll be so glad to have somebody to talk to.');
    await d.roam([{ id: 'board', label: 'Step aboard', at: { x: 14, y: 4 } }]);
  },
};

/** She has worked out where she knows you from. */
async function placed(d: Director, w: World) {
  await d.say(DENISE, 'I’ve been trying to place you. You didn’t look like this. You had a gray coat. But it’s how you stand. Weekdays, far end, paper cup.', 'You fell asleep on my bench. I’m supposed to wake people up and send them home. So I walked you on, half asleep, and sat you down, and put your coffee by your foot. I thought I was being nice.');
  await d.say(null, 'She has to stop for a second.');
  const c = await d.choose(DENISE, 'That was the 8:47.', [{ id: 'nice', text: 'You were being nice.' }, { id: 'sleep', text: 'You could have let me sleep.' }, ...only(w.has('cause'), { id: 'cost', text: 'Then you know what one person costs.', why: 'Fill the train', tone: 'blood' as const })]);
  if (c.id === 'nice') await d.say(DENISE, 'Yeah. Okay. Yeah. Then I’m holding the damn door.');
  if (c.id === 'sleep') await d.say(DENISE, 'Yeah. I know. I’ve had all night with that. I’m still holding the door.');
  if (c.id === 'cost') { w.flag('denise-owes'); await d.say(DENISE, 'Don’t. Don’t you put that on me. It’s on me already.'); }
}

async function biscuit(d: Director, w: World) {
  await d.look({ x: 11.5, y: 8 }, 0.6);
  await d.say(null, 'The brass tag jingles in your pack. The dog tips her head sideways. You try it again. So does she.');
  const reward = await d.choose(MILO, 'That’s hers! I’m Milo. You saw the bit about the reward, right? I’ve got a pen and her paw will fit on the ink pad.', [
    { id: 'print', text: 'I’d love her autograph.' }, { id: 'picture', text: 'Could you draw us together instead?' },
  ]);
  w.unflag('red-collar');
  w.flag('biscuit-' + reward.id);
  await d.crowd(platform(w));
  await d.look({ x: 11.5, y: 8 }, 0.6);
  w.did('You gave Biscuit her collar back. Milo paid the reward.');
  if (reward.id === 'print') {
    await d.say(null, 'Milo snaps the red collar shut. Biscuit signs a receipt, the bench and the front of Milo’s coat. You keep the receipt.');
    await d.say(MILO, 'She does a whole lot of autographs. Mostly on the kitchen floor.');
  } else {
    await d.say(null, 'Milo fastens the collar and takes a long look at the two of you. In the drawing, Biscuit is the size of a pony. She’s wearing three medals.');
    await d.say(MILO, 'One for coming when I call. The other two are for when she starts doing it again.');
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
  await battle(d, w, PLATFORM);
  w.bury('denise'); w.flag('platform-blood'); w.did('You filled the last seats at Farragut North.');
  await d.say(null, 'She goes down holding the radio, and it goes on asking her, politely, to repeat that.');
  if (!w.full) { w.board(w.seats - 1); await d.say(null, 'The others don’t fight. You ask their names. You hear yourself being gentle. You leave the boy, and the dog, and you’ll never know whether that was mercy or whether you’d only finished counting.'); }
  await chorus(d, w, { ilyrene: 'It checks. It checks. I keep saying that. I’ve stopped being able to hear it.', brannoch: 'May the coals keep you. May the coals keep you. May the... give me a minute. There’s a lot of them.', grukka: 'I counted, too. I’ll carry half. Don’t argue.', maren: 'Look at them. No. Look. That’s the price, and you’re going to know what it was.', pip: 'I said I’d see it. I’ve seen it. Don’t talk to me tonight.', fizzwick: 'I’m going to write every name down. I’m going to make it scan.' }, 3);
}
/** Anybody riding whom you or your friends would know. */
async function faces(d: Director, w: World) {
  if (w.has('volunteers')) {
    await d.say({ ...ghost(LEN), to: VIOLET }, 'I did get up and close it, Vi. Before I left.');
    await d.say({ ...ghost(VIOLET), to: LEN }, 'I know. I had to get up and open it again.');
    await d.say(null, 'They’re holding hands in the gap between the seats.');
  }
  if (w.has('names-read')) {
    await d.say(null, 'Three people by the window. Tomas from the crypt is halfway through a story. You’ve never heard his voice before.');
    await d.say(ghost(EDE), 'You said our names together. Thank you. We came through holding hands.');
  }
  if (w.along('brannoch')) {
    w.flag('goodbye');
    await d.say(null, 'There’s a flash of red halfway down the car. Brannoch makes a sound you’ve never heard anyone make, and people who have been standing for ninety years move aside to let him by.');
    await d.walk('brannoch', [{ x: 8, y: 5 }]);
    const bran = as('brannoch');
    await d.say({ ...HESSA, to: bran }, w.has('hessa-met') ? 'Twice in a week! You’ll wear me out. And you’ve found your coat.' : 'You’ve got thin. Who’s been feeding you? You’ve been feeding yourself.');
    await d.say({ ...bran, to: HESSA }, w.has('hessa-met') ? 'I drank the other cup. It was cold.' : 'I’ve saved up a few things to tell you.');
    if (w.along('maren')) { if (w.has('bridge-forgiven')) { await d.walk('maren', [{ x: 8, y: 6 }]); await d.say({ ...HESSA, to: as('maren') }, w.has('hessa-forgave') ? 'And there’s my girl from the gate. You shouted, then. Good. Come here. The child was called Wren. I had hold of her the whole time. She wasn’t frightened, because I told her a very long lie about a goat.' : 'And you’re the voice from the gate. Come here. The child was called Wren. I had hold of her the whole time. She wasn’t frightened, because I told her a very long lie about a goat.'); await d.say(null, 'Maren gets down on one knee, because that’s how tall Hessa is, and stays there for a while with her forehead against a dead woman’s hand.'); } else await theVoice(d, w); }
  } else if (w.along('maren') && w.has('hessa-forgave')) await d.say(HESSA, 'You shouted, then. Good. I’d have been cross. If you see my husband, tell him to drink the other cup.');
  else if (w.has('scarf') || w.bond('brannoch').standing !== 'unmet') await d.say(HESSA, w.dead('brannoch') ? 'My husband’s here somewhere. I can hear him apologizing to people.' : 'If you meet a smith who can’t stop talking, tell him the goat came back.');
  if (w.has('marcus')) await d.say(MARCUS, w.dead('denise') ? 'Is my sister with you? She said she’d save me a plate. She’s... oh. She’s right behind you. Neecy, what are you doing here?' : 'Is my sister out there? Tell her I’m sorry I’m late. Tell her it wasn’t me this time.');
  if (w.has('marcus')) await serveMarcus(d, w, MARCUS);
  if (w.has('riders-lost')) await d.say(ghost(RAY), 'Door still sticks. Tell Denise it’s not her fault about the key. It’s a bit her fault.', ...(w.has('cause') ? ['You had a reason. The guy next to me would like to hear it. I said you’d come by.'] : []));
  if (w.along('ilyrene')) {
    await d.walk('ilyrene', [{ x: 8, y: 7 }]);
    const mage = as('ilyrene'), met = w.has('abernathy');
    await d.say({ ...ABERNATHY, name: met ? 'Mrs. Abernathy' : ABERNATHY.name, to: mage }, met ? 'There’s that hat! Is this it, dear?' : 'Excuse me. Is this my stop?');
    await d.say({ ...mage, to: ABERNATHY }, met
      ? w.full ? 'This is it. All the way through. You can see to the dog.' : 'Nearly. I said I’d know you.'
      : w.full ? 'Yes. I’m eleven years late. Yes, it is.' : 'Not yet. I shut the door on you, once. I’m not going to do it again.');
  }
  if (w.dead('dreg')) await d.say(ghost(DREG), w.ours('fizzwick') ? 'Fizz! FIZZ! It WASN’T an egg! You were right!' : 'It wasn’t an egg.');
  if (w.dead('vell')) await d.say(ghost(VELL), 'I had the names right, but not the order. It’s alphabetical by who missed them. Isn’t that extraordinary?');
  if (w.dead('vane')) await d.say(ghost(VANE), 'I’m standing with my four. They let me. I didn’t ask them to.');
  for (const m of MATES.filter((x) => w.dead(x) && x !== 'brannoch')) await d.say(ghost(as(m)), { maren: 'It’s all right. Somebody has to stand by the door.', brannoch: '', grukka: 'I tracked you here. It took no time at all.', pip: 'I picked your pocket again. There was something in it this time. I put it back.', fizzwick: 'I found the rhyme. Do you want to hear it? You don’t get to hear it.', ilyrene: 'It’s fascinating in here. I’m extremely angry with you.' }[m]);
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
      { id: 'sorry', text: 'Since the second camp. I should have told you.' }, { id: 'hers', text: 'It was hers to tell.' }, ...only(love, { id: 'love', text: 'I love her, and I was afraid of this.', why: 'You and Maren' }),
    ]);
    w.regard('brannoch', c.id === 'sorry' ? -1 : c.id === 'love' ? -2 : -3);
    if (!w.trusts('brannoch')) { w.flag('bridge-lied'); await d.say(as('brannoch'), 'I ate breakfast with her. You poured it. I’ll not put my hand next to hers. Nor yours.'); }
    else await d.say(as('brannoch'), 'Aye. You should. I’ll be angry about it on Thursday.');
  }
  w.flag('bridge-told');
  await d.say({ ...HESSA, to: as('brannoch') }, 'I’d a child in my arms, Bran, and I counted the same as she did. Be angry on your own time. I’ve got about a minute.');
}

export const DOORS: Chapter = {
  id: 'doors', title: 'Doors Closing', place: 'The 8:47',
  lead: w => w.tale.ending ? '' : 'Decide what happens to the people on the 8:47.',
  async play(d, w) {
    await d.scene('carriage');
    const facing = { x: 4, y: 6 };
    // Leave the first stretch of aisle clear for the two reunions.
    const waiting = [
      ...(w.along('ilyrene') ? [{ ...ABERNATHY, id: 'abernathy', at: { x: 9, y: 7 }, facing }] : []),
      ...(w.has('scarf') || w.bond('brannoch').standing !== 'unmet' || w.has('hessa-forgave') ? [{ ...HESSA, at: { x: 9, y: 5 }, facing }] : []),
    ];
    const familiar = [
      ...(w.has('volunteers') ? [ghost(VIOLET), ghost(LEN)] : []),
      ...(w.has('names-read') ? VOLUNTEERS.map(ghost) : []),
      ...(w.has('marcus') ? [MARCUS] : []),
      ...(w.has('riders-lost') ? [ghost(RAY)] : []),
      ...(w.dead('denise') ? [ghost(DENISE)] : []),
      ...(w.dead('dreg') ? [ghost(DREG)] : []),
      ...(w.dead('vell') ? [ghost(VELL)] : []),
      ...(w.dead('vane') ? [ghost(VANE)] : []),
      ...MATES.filter(m => w.dead(m)).map(m => ghost(as(m))),
    ];
    // Living helpers wait by the doors. The dead are already in the car.
    const helpers = [
      ...(!w.dead('denise') ? [DENISE] : []),
      ...(w.has('night-mail') ? [RITA] : []),
      ...(w.has('riders-saved') ? [RAY] : []),
      ...(w.has('street-peace') ? [HOB] : []),
      ...(w.has('radio-air') ? [LOU] : []),
      ...(w.has('vell-relief') && !w.dead('vell') ? [VELL] : []),
      MOTORMAN,
      ...(w.has('alighted') ? [{ ...WET_HAT, id: 'wet-hat' }] : []),
      ...willing(w).flatMap(({ mate }) => mate && !w.along(mate) ? [{ ...as(mate), id: mate }] : []),
    ];
    await d.crowd([
      ...helpers.map((who, i) => ({ ...who, at: { x: 6 + Math.floor(i / 2), y: i % 2 ? 8 : 4 }, facing })),
      ...waiting,
      ...familiar.map((who, i) => ({ ...who, at: { x: 11 + i % 10, y: i < 10 ? 5 : 7 }, facing })),
      ...crowd(28 - familiar.length - waiting.length, [10, 4, 12, 5], facing, true),
    ]);
    await d.look({ x: 9, y: 6 }, 1.25);
    await d.say(null, 'It smells like rain on coats. The car goes back a long way, farther than a car should, and it’s full, and every face in it has turned to you.', w.full ? 'There’s one empty seat. There’s a paper cup beside it, still warm.' : 'Here and there, among all those people standing, there are empty seats. Nobody has sat in them. Nobody has even put a bag down. One has a paper cup beside it, still warm.');
    await faces(d, w);
    await d.say(VOICE, 'Doors closing.');
    const love = w.sweetheart, held = hands(w), door = held >= HEAVY;
    if (love && w.along(love)) await d.say(as(love), LOVE[love]);
    const last = await d.choose(null, w.full ? 'Your ticket says one way. The seat’s just there.' : 'The floor starts to hum. You have about as long as it takes for a pair of doors to close.', w.full ? [
      { id: 'sit', text: 'Sit down.' }, ...only(!!love && w.along(love), { id: 'love', text: `Stay standing. Let ${love ? firstName(love) : ''} take the seat instead of you.`, why: 'One seat. It doesn’t say whose', tone: 'blood' as const }),
      { id: 'drive', text: 'Give the Motorman the seat, and take his cap.' },
    ] : [
      ...only(door, { id: 'hold', text: 'Put your hand in the door. “Everybody off.”', why: 'Enough people would put theirs next to it' }),
      ...only(canForward(w), { id: 'forward', text: 'Ask Rita if you can get a hand to the last car, too.', why: 'Hear the price before you decide' }),
      ...only(!door && held > 0, { id: 'try', text: 'Put your hand in the door, and hope somebody else does.', why: `${held} would. It’s a heavy door` }),
      ...only(w.has('song') && w.along('fizzwick'), { id: 'song', text: 'Fizzwick. Now. Play them the end of it.', why: 'The tune with two notes' }),
      ...only(w.has('vell-relief') && !w.dead('vell'), { id: 'vell', text: 'Give Osric Vell the cap.', why: 'He offered' }),
      { id: 'drive', text: 'Take the Motorman’s cap. You’ll let them off a few at a time, for years, and you won’t be getting off.' }, { id: 'sit', text: 'Take your own seat, and go round with them.' }, { id: 'break', text: 'Tear out the lever. Both worlds are safe, and the dead stay where they are.', tone: 'blood' },
    ]);
    const id = last.id === 'forward' ? await lastDelivery(d, w) : w.full ? (last.id === 'sit' ? 'nonstop' : last.id === 'love' ? 'exchange' : 'relieved') : ({ hold: 'open', try: 'relieved', song: 'terminus', vell: 'dean', drive: 'relieved', sit: 'seated', break: 'dark' } as const)[last.id as 'hold']!;
    if (last.id === 'try') { await d.say(null, `The doors close on your wrist, and stop. ${held === 1 ? 'A second hand comes' : 'Other hands come'} in beside yours, and pull. For a moment there’s a gap you could get a child through. You get eleven children through it. Then it’s shutting again, slowly, and it’s not enough.`); await d.say(MOTORMAN, 'It was closer than anyone’s ever come. There’s a way to do it from the front, you know. A few at a time. It’s slow. It needs somebody who’d mind if they got it wrong.'); }
    w.end(id);
    await ENDS[id](d, w);
    await epilogue(d, w, id);
  },
};

/** How each of them keeps you from leaving with the dead. */
const STAY: Record<Mate, string> = {
  maren: 'says “No,” in the voice that used to move a whole gatehouse, and nothing in you dares', brannoch: 'is telling you about the goat, from the beginning, and it would be rude to go before the end',
  grukka: 'doesn’t say a word, and doesn’t let go, and she’s never once lost hold of anything she meant to keep', pip: 'he’s the best there is at not giving things back',
  fizzwick: 'is talking, and talking, and doesn’t stop for long enough to let you leave', ilyrene: 'is counting your fingers out loud, and every time she gets to five she starts again',
};
const LOVE: Record<Mate, string> = {
  maren: 'I said I wouldn’t drop it with you on the wrong side. I meant it. Whatever you’re about to do, I’m standing here.', brannoch: 'I’ve said goodbye once today already, and I found out that it can be done. Don’t you dare make me good at it.',
  grukka: 'I can hear your heart. I’ve been listening for it for days. Don’t you waste it.', pip: 'I’ve got your sleeve. I did say. You didn’t feel it, did you?',
  fizzwick: 'It’s the third ending. I want the third ending. Please could we have the boring one?', ilyrene: 'I’ve one result. I need more. I need about sixty years of them.',
};

type End = 'nonstop' | 'exchange' | 'relieved' | 'open' | 'terminus' | 'dean' | 'seated' | 'dark' | 'forward';
/** Every way it can finish, and what it's called afterward. */
export const ENDINGS: Record<End, string> = { nonstop: 'Non-stop', exchange: 'One in, one out', relieved: 'Relieved of Duty', open: 'Hold the Door', terminus: 'End of the Line', dean: 'The Dean’s Lecture', seated: 'Please Remain Seated', dark: 'Lights Out', forward: 'No Return Address' };

async function lastDelivery(d: Director, w: World): Promise<'forward' | 'open'> {
  await d.say(RITA, 'There’s nine hundred of them back there. All with a hand on the glass. Can’t get a purchase from the inside.', 'I could send you round to the platform side. Have to put you through as unclaimed. I’ll get Arthur.');
  await d.say(null, 'Somewhere in the lining of her coat a telephone rings twice.');
  await d.say({ ...ARTHUR, name: 'Arthur Whitlock · on the phone' }, 'Hello again. Do you remember signing for Carol? Well. It’s that, the other way round. We’d have to lose you.', 'You’d know everybody. Nobody would know you. You can’t sign the memory of a person back in.');
  const love = w.sweetheart;
  const c = await d.choose(RITA, 'I have to cross out the return address. Every place you’ve ever had one.', [
    { id: 'post', text: 'Send me. Get all nine hundred out.', why: love ? `Everyone forgets you. Even ${firstName(love)}` : 'Everyone you know will forget you' },
    { id: 'stay-here', text: 'Stay here and hold this door together.', why: 'The last car will keep going' },
  ]);
  return c.id === 'post' ? 'forward' : 'open';
}

async function holdTogether(d: Director, w: World) {
  const all = willing(w).map(person => person.arrival ?? person.name);
  await d.say(null, 'The doors close on your wrist, and stop.');
  await d.say(null, `${all[0]}’s hand comes in next to yours. ${all.slice(1).map(n => `Then ${n}.`).join(' ')} Somebody’s swearing. Somebody’s singing. There are more hands on that door than there’s door.`);
  if (!w.dead('denise')) await d.say(DENISE, 'Nineteen years! Nineteen YEARS I’ve been telling people not to do this! PULL!');
  await d.say(VOICE, 'Please do not... Please...', 'Oh.');
  await d.look({ x: 7, y: 4 }, 1.15);
  await d.openExit();
  await d.say(VOICE, 'Doors opening. On the left. And on the right. Doors opening. Doors opening.');
}

const ENDS: Record<End, Chapter['play']> = {
  async nonstop(d, w) {
    await d.say(null, 'It’s a comfortable seat. You’d forgotten. All down the car there’s a long, soft, ragged sound, and it takes you a moment to know it. It’s forty-one thousand people sitting down.');
    if (w.along('brannoch')) await d.say(null, 'Halfway down, a dwarf in a red scarf lowers herself into a seat, one hand on the rail, and says a word you didn’t think she’d know. Brannoch laughs until he can’t.');
    if (w.along('grukka') && w.has('grukka-waits')) await d.say(null, 'Grukka is standing in the doorway with the small hatchet. She looks at the seat, and at you in it. She puts the hatchet away, and nods, and steps back onto the platform.');
    await d.say(VOICE, 'This train is running through to the end of the line. Thank you. Thank you. Thank you for your patience.');
    await d.say(null, 'They thank you, as they go by. Every one of them. They mean it. The eighteen who came last go by with the rest, and some of them thank you, and some of them stop and look at you until you say their name.', w.has('street-names') || w.has('volunteers') ? 'You know all of them. You get every one right.' : 'You don’t know all of them. You’ll have a long time to think about that.');
  },
  async exchange(d, w) {
    const love = w.sweetheart!, who = firstName(love);
    await d.say(null, `You don’t say anything. You don’t have to. ${who} looks at the seat, and at you, and waits for you to say you didn’t mean it.`);
    await d.say(as(love), { maren: 'It’s a post. I’ve held worse. Go on, get off. Get OFF, before I think about it.', brannoch: 'Hessa’s here. I’ll have company. Oh, love. You might have asked.', grukka: 'So that’s the end of the trail. Huh. It was me.', pip: 'The one time. The one time I’d have given it to you.', fizzwick: 'I didn’t write this one.', ilyrene: 'I did say that you’d changed the answer.' }[love]);
    w.bury(love); w.part(love, 'dead');
    await d.scene('metro', 'night', 'none');
    await d.openExit();
    await d.showObject('crowded-windows', true);
    const facing = { x: 14, y: 2 };
    await d.crowd([
      { id: w.you.id, name: w.you.name, look: w.you.look, at: { x: 14, y: 4 }, facing },
      ...w.beside.map((m, i) => ({ id: m, ...as(m), at: { x: i ? 16 : 12, y: 5 }, facing })),
    ]);
    await d.look({ x: 14.5, y: 4 }, 0.78);
    await d.say(null, {
      maren: 'On the platform you find your fingers working at a strap that isn’t there. The fourth buckle. You learned how to open it in the dark.',
      brannoch: 'You step down to the platform. For a second you can smell the coffee. In the morning you’ll set out the second cup.',
      grukka: 'There are two sets of wet footprints on the platform. You put a foot in one of hers. It fits.',
      pip: 'On the platform you put a hand in your pocket. For once there’s nothing in it that you didn’t put there yourself.',
      fizzwick: 'You stand on the platform waiting for the rhyme. You know it’s a bad one. You want to hear it anyway.',
      ilyrene: 'The glass is misting over. With one finger you write the number one. You stand there until you can’t see it.',
    }[love]);
    await d.showObject('train-cars', false);
    await d.say(null, 'The train goes. Your heart is beating. It’s very loud. You’ll be able to hear it, you find, for the rest of your life.');
  },
  async relieved(d, w) {
    await d.say(null, 'The cap fits. It would. The Motorman watches you set it straight, and starts to say something, and instead just gets into a seat, any seat, and puts his face in his hands.');
    await d.say(VOICE, 'Good evening, operator.');
    await d.say(null, w.full ? 'You take them through to the end of the line yourself, slowly, so nobody has to stand up in a hurry. When the last of them is off you turn the train around. There’ll be others. Somebody ought to be there who knows what it was like.' : 'It can be done, a few at a time, if you brake early and hold the doors yourself. Eleven the first night. Fourteen the next. You work it out on the back of your ticket. It’ll take about nine years.');
    const love = w.sweetheart;
    if (love) await d.say(null, `At Farragut North, every night at 8:47, ${firstName(love)} is on the platform. You get ninety seconds. You both get very good at ninety seconds.`);
  },
  async open(d, w) {
    await holdTogether(d, w);
    await d.say(null, 'They open all the way along. At every stop, in both worlds, all at once. Out of ninety-eight stations and one bell tower, forty-one thousand people walk up the stairs and into the evening, and stand there with their faces turned up, because it’s raining, and they’d missed it.', 'All but the last car. Nobody was holding that one. You hear it go, nine hundred people, still standing, with their hands flat on the glass.', 'Most of the others are gone by the time the sun’s up, the way that breath goes off a window. They aren’t taken. They finish looking, and they go.', 'You’re standing on the platform with a sore wrist. It hurts. It takes you a minute to see what that means. There are nine or ten hands still holding on to you, and nobody’s in any hurry to let go.');
  },
  async forward(d, w) {
    await holdTogether(d, w);
    await d.say(null, 'Out of ninety-eight stations and one bell tower they come, holding their hands out to feel the rain. All but the last car. It’s going by quite fast.', 'Rita hooks a length of string round your coat button. She pulls it tight with her teeth.');
    await d.say(RITA, `Goodbye, ${w.name}. Hold still, please.`);
    await d.scene('yard', 'night', 'solo');
    await d.look({ x: 9, y: 3 }, 1.4);
    await d.say(null, 'There’s the red coach. You’re on the other side of the glass. A man with a white chess piece in his fist is showing you how to work the catch.', 'You put your thumb on the little brass tongue. He puts his on the other side. Between the two of you it’s nothing.');
    await d.say(VOICE, 'Please have your tickets ready for inspection.', 'Is anybody there?');
    await d.say(null, 'Some of them go straight away. Some turn back for their things. One walks a little way, comes back, gets on again and gets off again, just because he can.', 'You find the tag hanging off your coat. There are nine hundred signatures on the back. On the front, in a very good hand, somebody’s put FOUND.');
    await d.crowd([{ look: RITA.look, at: { x: 9, y: 4 }, facing: { x: 8, y: 6 } }]);
    await d.look({ x: 9, y: 4 }, 1.4);
    await d.say(RITA, 'Hello, dear. Are you looking for somebody?');
  },
  async terminus(d, w) {
    await d.say(as('fizzwick'), w.has('song-forgotten') ? 'You asked me to forget it. I tried. Listen.' : w.sweetheart === 'fizzwick' ? 'You know this bit. Give me the nod when you want the whole train to hear it.' : 'Two notes everybody knows. Here’s the rest.');
    await d.cue('answer');
    await d.say(null, 'It isn’t a long tune. It only ever needed four more notes. All the way down the car, people who have been hearing the first two for ninety years lift their heads, and on the last one, every single one of them breathes out.');
    await d.openExit();
    await d.say(VOICE, 'This is the end of the line. All passengers must leave the train.', 'I’ve always wanted to say that.');
    await d.say(null, 'Then there isn’t a train. There are tracks with nothing on them. In the sky over the Mall there’s only sky. Whatever was on the wrong side when the music stopped will have to make the best of where it is.');
    const love = w.sweetheart, kept = love || w.trusts('fizzwick');
    await d.say(null, kept ? `You were a passenger, so you ought to go with them. You can feel yourself starting to. But ${firstName(love ?? 'fizzwick')} has got hold of your sleeve, and ${STAY[love ?? 'fizzwick']}.` : 'You were a passenger. You feel it on the last note, a kind of loosening. It isn’t bad. It’s like remembering that you left the door unlocked, and then that it doesn’t matter.');
  },
  async dean(d) {
    await d.say({ ...VELL, name: 'Osric Vell' }, 'I’ll want the lights up. I can’t lecture in the dark.');
    await d.say(null, 'He puts the cap on over what’s left of his hair. He takes out his folded sheet of colored lines, and then he puts it away again, and turns to the first person in the car, a girl of nineteen in a drenched coat.');
    await d.say({ ...VELL, name: 'Osric Vell' }, 'Good evening. I’m told I used to be very good with names. Would you tell me yours? And then, if you’d like, which stop?');
    await d.say(null, 'You ride along as far as the first one, to see it. She steps down onto a platform with ivy on it, and somebody’s there. He doesn’t look at the clock once.', 'He holds the door for you on your own way out. “I never liked arithmetic,” he says. “I don’t know why I let it do the talking.”');
  },
  async seated(d, w) {
    await d.say(null, `It’s still warm. The cup’s still warm. You sit down, and a man who’s been standing beside that seat for ${w.tale.falls > 4 ? 'what feels like most of your deaths' : 'as long as he can remember'} says, “I was keeping it for you.”`);
    await d.say(VOICE, w.seats > 1 ? `Thank you. There ${w.seats - 1 === 1 ? 'is one empty seat' : `are ${w.seats - 1} empty seats`}.` : 'Thank you. Every seat is taken.');
    await d.say(null, 'Nobody else had to do it. That was the whole of your idea. The platform slides away. You know a lot of the faces on it.', 'You start to learn the names. You’ve got time. By the third trip you’ve got a whole car telling each other about their dogs. People start taking turns with the seats. Nobody had ever suggested it.');
  },
  async dark(d, w) {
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
  else if (m('maren') !== 'unmet') told.push(w.has('bridge-told') ? 'Maren had thirty-one names cut into the bridge, and her own at the bottom, as the one who gave the order. She sleeps now. Mostly.' : 'Maren got another medal for it. She keeps it in the same drawer as the first one, face down.');
  if (m('brannoch') === 'dead') told.push('The forge at Tollgate is cold. There’s a red scarf tied to the door, and it isn’t ever the same one.');
  else if (m('brannoch') !== 'unmet') told.push(m('brannoch') === 'gone' ? 'Brannoch Emberhand still lays out two cups. The Warden who came back drinks from the second one, and last week he said a third word.' : end === 'dark' ? 'Brannoch goes down to the tunnel on feast days and talks to the wall. He tells it about the goat.' : love === 'brannoch' && end !== 'forward' ? 'Brannoch still lays out two cups. They’re both in use.' : w.has('goodbye') || w.has('hessa-met') ? 'Brannoch only lays out the one cup now. He says she told him to. He says she was quite firm.' : 'Brannoch still lays out two cups. He heard that she was on that train. He says he’d only have held everybody up.');
  if (m('grukka') === 'dead') told.push(w.has('vreka-park') ? 'There’s an orc with one good leg who sits on a bench in Rock Creek Park. She’s keeping the other half of it for her sister. Nobody has liked to tell her.' : 'Grukka’s people sent somebody down to ask how she died. They were told that it was quick. They could tell it was a lie from the footprints.');
  else if (m('grukka') === 'gone') told.push('Nobody has seen Grukka. That’s how you know that she’s fine.');
  else if (m('grukka') !== 'unmet') told.push(w.has('vreka-home') ? 'Grukka went home to see her sister, who’s sitting in the old man’s chair. There isn’t a list. They’re hungry sometimes. They’re all hungry together.' : end === 'dark' ? 'Grukka went home the long way, on foot. She says that the woods are quieter than they were.' : w.has('vreka-park') ? 'Grukka and her sister hunt in a place called Rock Creek Park. They’ve got a bench. Nobody else sits on it, and nobody has ever had to be told.' : `Grukka hunts in a place called Rock Creek Park, and has views about the deer.${gone ? ' She says there are no tracks like yours anywhere, and she always looks.' : ''}`);
  if (m('pip') === 'dead') told.push('They found Pip’s hoard under the third step, the one that lies. Every single thing in it had a label with somebody’s name on.');
  else if (m('pip') === 'gone') told.push('Pip robbed the Wardens’ treasury and mailed it, a coin at a time, to the families on M Street. He says that he’s never stolen anything.');
  else if (m('pip') !== 'unmet') told.push(w.has('pip-and-fizz') ? 'Pip runs the toll-house now, and it’s free. The bard who plays there at weekends is terribly loud, and Pip has a way of looking at him as if somebody might come and ask for him back.' : 'Pip runs the toll-house now. It’s free. He says that taking the money off people stopped being any fun, once they started handing it to him.');
  if (m('ilyrene') === 'dead') told.push('The academy gave Ilyrene Vash her degree. Her student collected it. She read out the letter that was never sent.');
  else if (m('ilyrene') !== 'unmet') told.push(m('ilyrene') === 'gone' ? 'Ilyrene Vash published all of it, with her own name on every mistake. It’s the only book the academy has ever burned twice.' : w.has('linnet') ? 'Ilyrene went to see Linnet, to say she was sorry. Linnet had kept the chair next to hers empty for eleven years. She said it was for her coat.' : 'Ilyrene sent the letter. The answer was eleven pages long, and mostly shouting, and she’s had it framed.');
  if (!bard && m('fizzwick') !== 'unmet') told.push(m('fizzwick') === 'dead' ? 'There’s a tune the goblins hum at Thornwood, with a hole in it where somebody’s name would go.' : m('fizzwick') === 'gone' ? 'There’s a ballad about all this. You’re in it. You wouldn’t like it. It’s fair.' : 'Fizzwick has written the ballad. There’s one verse he won’t sing.');
  if (bard && w.has('clan-slain')) told.push('There’s a verse about my cousins. I don’t sing it loud. I sing it every time.');
  told.push(w.dead('denise') ? 'Farragut North is closed. Every night at 8:47 somebody leaves a plate of food on the platform, with foil over it.' : w.has('marcus') && end !== 'dark' ? 'Denise Okafor heated up the plate. Her brother couldn’t eat it, but he sat with her the whole time, and complained about the salt.' : end === 'dark' || end === 'terminus' ? 'Denise Okafor still opens up Farragut North every morning. There isn’t a train. People come and sit on the bench, and she doesn’t move them along.' : 'Denise Okafor runs Farragut North. She lets people hold the doors now. Not for long. But she lets them.');
  if (w.has('may-free')) told.push('There’s a cab rank out by the east gate now. One of the cabs takes its lunch in a nosebag. The rest are quite jealous of Miss May. She gets an hour.');
  if (w.has('aldis') && !w.has('aldis-dead')) told.push('Aldis Marsh has the keeping of Tollgate’s gate. He’s had it welded open.');
  if (w.has('goblin-friends') && !w.dead('nettle')) told.push('Nettle has a stall on M Street. She sells shiny hats for the feet of carriages, and she’ll tell you what time it is, for a silver. It’s always 8:47.');
  told.push(w.dead('vane') ? 'Warden Vane is buried on the hill, beside four empty graves. Somebody keeps all five of them tidy.' : w.has('street-peace') ? 'Vane gave up her cloak. She goes round the families of the four, one at a time, and tells them. It’s the seventh winter she’s got people through, and it’s the hardest.' : 'Vane is still Warden. Tollgate is safe, and it’s fed, and when she comes into the Kettle, people remember that they have to be somewhere.');
  if (w.has('biscuit-print')) told.push('At Farragut North you can still see a purple paw on the bench. They’ve put a little brass plaque under it. BISCUIT, LOCAL ARTIST.');
  if (w.has('biscuit-picture')) told.push('Milo draws everybody at the station. When he runs out of paper the nurse finds him a box of old maps. Every single one has a dog on it.');
  if (w.has('sent-on')) told.push('In a second-grade classroom in Eckington, Nell pins a purple horse to the wall. She gives it a sixth leg. She says the one at the back looked lonely.');
  if (w.has('supper-shared')) told.push('At the Kettle you can order a bowl for two. It comes with two spoons. People keep coming in on their own to see who sits down.');
  if (w.has('supper-served') && (!w.dead('denise') || w.has('supper-marcus'))) told.push(w.has('supper-marcus')
    ? 'Someone has written STILL WARM on the underside of a seat in the last car. Beneath it, in a second hand, THANK YOU.'
    : 'On the counter at Farragut North is a small sign. BACK IN FIVE MINUTES. It has a little picture of a bowl on it.');
  if (w.has('sent-knight')) told.push('In a second-grade classroom in Eckington, a brass horse stands on a folded board. Every Thursday Nell polishes it with the corner of her shirt. Every Friday it moves.');
  if (w.has('sent-button')) told.push('In a second-grade classroom in Eckington, Nell teaches the others to play chess. By Christmas the coats in the cloakroom are held shut with string.');
  if (w.has('minute-returned')) told.push('The night window’s shut. Somebody has slid a photograph under the glass. A kitchen, all done over in yellow. On the back, in green ink, “You were right about the corner.”');
  if (w.has('minute-kept')) told.push('They found a little pile of coins on the counter at Lost Property. Enough to buy a minute, every day, for eleven years.');
  if (!evil && !joined && end !== 'terminus' && end !== 'dark' && !w.has('street-names')) told.push('M Street’s got a stable on it. The permit took nine months. Carol Whitlock argued the case herself.');
  if (joined) told.push('The two towns are one town now, more or less, and there’s a lot of paperwork. You can get a cupcake in Tollgate. You can get a sword on M Street. Nobody on either side is entirely happy, and there’s dancing on Tuesdays.');
  for (const line of told) await d.say(teller, line);
  if (w.has('crown')) {
    await d.look({ x: 8.3, y: 2.5 }, 0.65);
    await d.say(null, 'There’s a very small crown on Hob’s bar. He says he doesn’t know whose it is. A boy of thirteen came in once, and looked at it, and bought a lemonade.');
  }
  const alone = !w.mates.length;
  if (end === 'open') await d.say(teller, 'There’s still the last car. Nine hundred. Every night at 8:47 some of us go down and hold the door for whoever’s left. We got eleven last Tuesday.');
  if (evil && w.full) await d.say(teller, 'I’ve been asked if it was right. Forty-one thousand got to sit down. Nineteen didn’t get to stand up. I’ve sung it both ways, and people cry at the same place.');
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
