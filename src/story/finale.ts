import type { Cast } from '../rules/monster';
import { MOTORMAN as DRIVER } from '../game/run';
import type { Chapter, Director, Speaker } from './director';
import { DENISE, DREG, HESSA, HOB, MOTORMAN, RAY, VANE, VELL, VOICE, as, battle, chorus, crowd, only } from './people';
import { MATES, type Mate, type World, firstName } from './world';

const LAST_CREW: Cast[] = [{ id: 'wight', ...DRIVER, hp: 28 }, { id: 'skeleton-guard' }, { id: 'zombie-shambler', round: 2 }, { id: 'zombie-shambler', round: 3 }];
const PLATFORM: Cast[] = [{ id: 'ruffian-foe', name: DENISE.name, look: DENISE.look, hp: 27 }, { id: 'cultist', hp: 13, name: 'Somebody’s father', look: VANE.look }, { id: 'cultist', hp: 13, name: 'A nurse, still in scrubs', look: { ...DENISE.look, cloth: '#3f8f8a' } }];
const MARCUS: Speaker = { name: 'Marcus Okafor', look: { ...DENISE.look, hair: '#17130f', cloth: '#8a8f99', features: ['glow'] } };
const ghost = (who: Required<Speaker>): Speaker => ({ name: who.name, look: { ...who.look, features: [...who.look.features, 'glow'] } });

/** How many people will hold a door for you, and mean it. */
export const hands = (w: World) => MATES.filter((m) => w.trusts(m) || w.bond(m).heart === 'together').length + Number(w.has('denise-trusts') && !w.dead('denise')) + Number(w.has('riders-saved')) + Number(w.has('street-peace'));
/** It is a heavy door. */
export const HEAVY = 4;

export const LAST_TRAIN: Chapter = {
  id: 'last-train', title: 'The Last Train', place: 'Farragut North',
  async play(d, w) {
    await d.scene('metro');
    await d.crowd(crowd(14, [9, 9, 12, 5], { x: 6, y: 9 }));
    await d.say(null, 'The same platform. The lights at the edge are blinking, all of them together, the way they do when something’s coming.', 'There are people here now. Forty or fifty, with blankets and dogs. Denise has brought them down, because it’s the only place in the city where the lights are on.');
    await d.say(DENISE, w.has('street-blood') ? 'I heard about M Street. It was on the radio. They said there was somebody walking around asking people their names.' : 'I heard about M Street. It was on the radio. Somebody was singing. I figured that had to be you people.');
    if (w.has('riders-saved')) await d.say(RAY, 'That’s my train. That is not my schedule.');
    if (w.has('cause') && w.seats > 1) await fillIt(d, w);
    await d.say(null, 'The 8:47 comes in without a sound. The windows are lit, and in every window there are people standing, shoulder to shoulder, looking out. They’ve looked out at this platform thirty-two thousand times.', 'The doors open. A man in a navy cap steps down, checks his watch, and looks along the platform until he finds you.');
    await d.meet(LAST_CREW);
    await d.say(MOTORMAN, w.full ? 'All seats taken but one. Ninety years. I’d started to think that I’d made up the end of the line.' : 'You’re late. You’re the only one who’s ever got off. I’ve had to write it up every night.');
    if (w.full) {
      await d.say(null, 'He takes off the cap and holds it against his chest. Behind him, one after another, the dead move back from the doors to let you through.');
      await d.say(VOICE, 'Please board. This train will not be stopping.');
      return;
    }
    await chorus(d, w, { maren: 'He’s holding a post. I know what that looks like when it’s gone on too long.', pip: 'You’re not getting on that. I’m just saying it out loud, so that it’s been said.', grukka: 'There. That’s the one with the bell. That’s the end of the trail.', fizzwick: 'He’s got a hat! Nobody told me there’d be a hat!', brannoch: 'Can you see her? I can’t see. Somebody lift me up.', ilyrene: 'Good evening. I believe one of your passengers asked me a question once.' });
    const c = await d.choose(MOTORMAN, 'Step aboard, please. The rest of you, stand clear. It’s nothing personal, it’s a schedule.', [
      ...only(w.has('keys'), { id: 'keys', text: 'Show him the Tollkeeper’s keys. “Your friend’s gone home. He was relieved.”', why: 'You have the keys' }),
      { id: 'tired', text: 'When did you last sit down?', check: { skill: 'diplomacy', dc: 16 } }, { id: 'rules', text: 'Where in the rules does it say you can’t stop?', check: { skill: 'society', dc: 16 } }, { id: 'no', text: 'I’m not getting on, and it isn’t leaving.', tone: 'blood' },
    ]);
    const eased = c.id === 'keys' || !!c.passed;
    if (eased) { w.flag('motorman-moved'); await d.say(MOTORMAN, c.id === 'keys' ? 'Relieved. He got relieved. They said that was going to happen.' : c.id === 'tired' ? 'Sit down. There aren’t any... no. There are nineteen. I’ve never been allowed one.' : 'It says... it says “stand clear.” It says it over and over. I’d always taken that for the rule.'); await d.say(null, 'His hands are shaking. They go to the lever anyway, all by themselves, as they have every eighty-six minutes since before you were born.'); await d.say(MOTORMAN, 'I can’t stop it. I don’t know how to stop. You’ll have to make me.'); }
    else await d.say(MOTORMAN, 'It’s leaving. It always leaves. Stand clear of the doors.');
    await battle(d, w, eased ? LAST_CREW.slice(0, -1) : LAST_CREW, { kind: 'leader', id: 'foe-0' });
    await d.say(null, 'The Motorman sits down on the edge of the platform with his cap in his lap. He looks at his hands, which have stopped.');
    await d.say(MOTORMAN, 'It’ll go again in a minute, with me or without me. Go on and look, if you’re going to. They’ll be so glad to have somebody to talk to.');
    await d.roam([{ id: 'board', label: 'Step aboard', at: { x: 12, y: 4 } }]);
  },
};

async function fillIt(d: Director, w: World) {
  const need = w.seats - 1;
  await d.say(VOICE, `${w.seats} empty seats. One is held. There are enough people on this platform.`);
  await d.say(null, 'A boy with a dog on a string is asleep against the pylon. A nurse is handing round a flask. Denise is standing next to you, and she’s stopped talking. She’s watching you count.');
  const c = await d.choose(DENISE, 'Hey. What are you doing? What’s that you’re doing with your lips?', [
    { id: 'tell', text: 'Tell her all of it. The seats, the sum, the forty-one thousand. Ask who’d be willing.', check: { skill: 'diplomacy', dc: w.has('marcus') ? 14 : 18 } },
    { id: 'do', text: `${need === 1 ? 'One more' : `${need} more`}. Then nobody has to stand there ever again.`, tone: 'blood' }, { id: 'stop', text: 'Nothing. I’ve stopped.' },
  ]);
  if (c.id === 'stop') { w.tale.flags = w.tale.flags.filter((f) => f !== 'cause'); w.did('You stopped counting, on the platform, with the train coming in.'); await d.say(VOICE, 'I understand.'); return; }
  if (c.passed) {
    w.board(need); w.flag('volunteers'); w.did('You told them the truth, and enough of them said yes.');
    await d.say(null, 'She makes you say it twice. Then she makes you say it to everybody, up on the bench, with her holding the radio so it carries.', 'It’s quiet for a long time. The first one to stand up is a woman of ninety with a stick. “My husband’s on that,” she says. After her it’s an old man, and then a sick one, and then somebody who won’t say why.');
    await d.say(DENISE, 'I’m not telling you it’s okay. I’m telling you that you asked. Nobody ever asks.');
    return;
  }
  if (c.passed === false) await d.say(DENISE, 'No. No. I’ve got forty-six people down here, and I told every one of them that they were safe. You don’t get one. You don’t get the dog.');
  await d.meet(PLATFORM);
  await d.say(DENISE, w.has('riders-saved') ? 'You went back for four strangers. I saw you do it. Where did you go?' : 'Then you come through me. I’ve held this platform for nineteen years.');
  await battle(d, w, PLATFORM);
  w.bury('denise'); w.flag('platform-blood'); w.did('You filled the last seats at Farragut North.');
  await d.say(null, 'She goes down holding the radio, and it goes on asking her, politely, to repeat that.');
  if (!w.full) { w.board(w.seats - 1); await d.say(null, 'The others don’t fight. You ask their names. You hear yourself being gentle. You leave the boy, and the dog, and you’ll never know whether that was mercy or whether you’d only finished counting.'); }
  await chorus(d, w, { ilyrene: 'It checks. It checks. I keep saying that. I’ve stopped being able to hear it.', brannoch: 'May the coals keep you. May the coals keep you. May the... give me a minute. There’s a lot of them.', grukka: 'I counted, too. I’ll carry half. Don’t argue.', maren: 'Look at them. No. Look. That’s the price, and you’re going to know what it was.', pip: 'I’m still here. I don’t know why I’m still here. Don’t ask me tonight.', fizzwick: 'I’m going to write every name down. I’m going to make it scan.' }, 3);
}
/** Anybody riding whom you or your friends would know. */
async function faces(d: Director, w: World) {
  if (w.along('brannoch')) {
    await d.say(null, 'There’s a flash of red halfway down the car. Brannoch makes a sound you’ve never heard anyone make, and people who have been standing for ninety years move aside to let him by.');
    await d.say(HESSA, 'You’ve got thin. Who’s been feeding you? You’ve been feeding yourself.');
    await d.say(as('brannoch'), 'I’ve saved up a few things to tell you.');
    if (w.along('maren')) { if (w.has('bridge-forgiven')) { await d.say(HESSA, 'And you’re the voice from the gate. Come here. The child was called Wren. I had hold of her the whole time. She wasn’t frightened, because I told her a very long lie about a goat.'); await d.say(null, 'Maren gets down on one knee, because that’s how tall Hessa is, and stays there for a while with her forehead against a dead woman’s hand.'); } else await d.say(null, 'Maren has stayed by the door. Hessa looks at her across the length of the car, for a long moment, and then nods, once, the way you’d nod to a neighbor.'); }
  } else if (w.has('scarf') || w.bond('brannoch').standing !== 'unmet') await d.say(HESSA, w.dead('brannoch') ? 'My husband’s here somewhere. I can hear him apologizing to people.' : 'If you meet a smith who can’t stop talking, tell him the goat came back.');
  if (w.has('marcus')) await d.say(MARCUS, w.dead('denise') ? 'Is my sister with you? She said she’d save me a plate. She’s... oh. She’s right behind you. Neecy, what are you doing here?' : 'Is my sister out there? Tell her I’m sorry I’m late. Tell her it wasn’t me this time.');
  if (w.dead('dreg')) await d.say(ghost(DREG), w.ours('fizzwick') ? 'Fizz! FIZZ! It WASN’T an egg! You were right!' : 'It wasn’t an egg.');
  if (w.dead('vell')) await d.say(ghost(VELL), 'I had the names right, but not the order. It’s alphabetical by who missed them. Isn’t that extraordinary?');
  if (w.dead('vane')) await d.say(ghost(VANE), 'I’m standing with my six. They let me. I didn’t ask them to.');
  for (const m of MATES.filter((x) => w.dead(x) && x !== 'brannoch')) await d.say(ghost(as(m)), { maren: 'It’s all right. Somebody has to stand by the door.', brannoch: '', grukka: 'I tracked you here. It took no time at all.', pip: 'I picked your pocket again. There was something in it this time. I put it back.', fizzwick: 'I found the rhyme. Do you want to hear it? You don’t get to hear it.', ilyrene: 'It’s fascinating in here. I’m extremely angry with you.' }[m]);
}

export const DOORS: Chapter = {
  id: 'doors', title: 'Doors Closing', place: 'The 8:47',
  async play(d, w) {
    await d.scene('carriage');
    await d.crowd(crowd(26, [8, 4, 14, 5], { x: 4, y: 6 }, true));
    await d.say(null, 'It smells like rain on coats. The car goes back a long way, farther than a car should, and it’s full, and every face in it has turned to you.', w.full ? 'There’s one empty seat. There’s a paper cup beside it, still warm.' : 'Here and there, among all those people standing, there are empty seats. Nobody has sat in them. Nobody has even put a bag down. One has a paper cup beside it, still warm.');
    await faces(d, w);
    await d.say(VOICE, 'Doors closing.');
    const love = w.sweetheart, held = hands(w), door = held >= HEAVY;
    if (love && w.along(love)) await d.say(as(love), LOVE[love]);
    const last = await d.choose(null, w.full ? 'Your ticket says one way. The seat’s just there.' : 'The floor starts to hum. You have about as long as it takes for a pair of doors to close.', w.full ? [
      { id: 'sit', text: 'Sit down.' }, ...only(!!love && w.along(love), { id: 'love', text: `Stay standing. Look at ${love ? firstName(love) : ''}.`, why: 'There’s one seat, and you’re not the only one who could take it', tone: 'blood' as const }),
      { id: 'drive', text: 'Give the Motorman the seat, and take his cap.' },
    ] : [
      ...only(door, { id: 'hold', text: 'Put your hand in the door. “Everybody off.”', why: 'Enough people would put theirs next to it' }),
      ...only(!door && held > 0, { id: 'try', text: 'Put your hand in the door, and hope somebody else does.', why: `${held} would. It’s a heavy door` }),
      ...only(w.has('song') && w.along('fizzwick'), { id: 'song', text: 'Fizzwick. Now. Play them the end of it.', why: 'The tune with two notes' }),
      ...only(w.has('vell-relief') && !w.dead('vell'), { id: 'vell', text: 'Give Osric Vell the cap.', why: 'He offered' }),
      { id: 'drive', text: 'Take the Motorman’s cap yourself. Somebody has to let them off properly.' }, { id: 'sit', text: 'Sit down in your own seat.' }, { id: 'break', text: 'Tear the lever out of the floor. End it here.', tone: 'blood' },
    ]);
    const id = w.full ? (last.id === 'sit' ? 'nonstop' : last.id === 'love' ? 'exchange' : 'relieved') : ({ hold: 'open', try: 'relieved', song: 'terminus', vell: 'dean', drive: 'relieved', sit: 'seated', break: 'dark' } as const)[last.id as 'hold']!;
    if (last.id === 'try') { await d.say(null, `The doors close on your wrist, and stop. ${held === 1 ? 'A second hand comes' : 'Other hands come'} in beside yours, and pull. For a moment there’s a gap you could get a child through. You get eleven children through it. Then it’s shutting again, slowly, and it’s not enough.`); await d.say(MOTORMAN, 'It was closer than anyone’s ever come. There’s a way to do it from the front, you know. A few at a time. It’s slow. It needs somebody who’d mind if they got it wrong.'); }
    w.end(id);
    await ENDS[id](d, w);
    await epilogue(d, w, id);
  },
};

const LOVE: Record<Mate, string> = {
  maren: 'I said I wouldn’t drop it with you on the wrong side. I meant it. Whatever you’re about to do, I’m standing here.', brannoch: 'I’ve said goodbye once today already, and I found out that it can be done. Don’t you dare make me good at it.',
  grukka: 'I can hear your heart. I’ve been listening for it for days. Don’t you waste it.', pip: 'I’ve got your sleeve. I did say. You didn’t feel it, did you?',
  fizzwick: 'It’s the third ending. I want the third ending. Please could we have the boring one?', ilyrene: 'I’ve one result. I need more. I need about sixty years of them.',
};

type End = 'nonstop' | 'exchange' | 'relieved' | 'open' | 'terminus' | 'dean' | 'seated' | 'dark';
/** Every way it can finish, and what it's called afterward. */
export const ENDINGS: Record<End, string> = { nonstop: 'Non-stop', exchange: 'One in, one out', relieved: 'Relieved of Duty', open: 'Hold the Door', terminus: 'End of the Line', dean: 'The Dean’s Lecture', seated: 'Please Remain Seated', dark: 'Lights Out' };

const ENDS: Record<End, Chapter['play']> = {
  async nonstop(d, w) {
    await d.say(null, 'It’s a comfortable seat. You’d forgotten. All down the car there’s a long, soft, ragged sound, and it takes you a moment to know it. It’s forty-one thousand people sitting down.');
    await d.say(VOICE, 'This train is running through to the end of the line. Thank you. Thank you. Thank you for your patience.');
    await d.say(null, 'They thank you, as they go by. Every one of them. They mean it. The eighteen who came last go by with the rest, and some of them thank you, and some of them stop and look at you until you say their name.', w.has('street-names') || w.has('volunteers') ? 'You know all of them. You get every one right.' : 'You don’t know all of them. You’ll have a long time to think about that.');
  },
  async exchange(d, w) {
    const love = w.sweetheart!, who = firstName(love);
    await d.say(null, `You don’t say anything. You don’t have to. ${who} looks at the seat, and at you, and understands you completely, and that was always the best thing about ${who}.`);
    await d.say(as(love), { maren: 'It’s a post. I’ve held worse. Go on, get off. Get OFF, before I think about it.', brannoch: 'Hessa’s here. I’ll have company. Oh, love. You might have asked.', grukka: 'So that’s the end of the trail. Huh. It was me.', pip: 'The one time. The one time I’d have given it to you.', fizzwick: 'I didn’t write this one.', ilyrene: 'I did say that you’d changed the answer.' }[love]);
    w.bury(love); w.part(love, 'dead');
    await d.say(null, 'You’re on the platform when the train goes. Your heart is beating. It’s very loud. You’ll be able to hear it, you find, for the rest of your life.');
  },
  async relieved(d, w) {
    await d.say(null, 'The cap fits. It would. The Motorman watches you set it straight, and starts to say something, and instead just gets into a seat, any seat, and puts his face in his hands.');
    await d.say(VOICE, 'Good evening, operator.');
    await d.say(null, w.full ? 'You take them through to the end of the line yourself, slowly, so nobody has to stand up in a hurry. When the last of them is off you turn the train around. There’ll be others. Somebody ought to be there who knows what it was like.' : 'It can be done, a few at a time, if you brake early and hold the doors yourself. Eleven the first night. Fourteen the next. You work it out on the back of your ticket. It’ll take about nine years.');
    const love = w.sweetheart;
    if (love) await d.say(null, `At Farragut North, every night at 8:47, ${firstName(love)} is on the platform. You get ninety seconds. You both get very good at ninety seconds.`);
  },
  async open(d, w) {
    const who = MATES.filter((m) => w.trusts(m) || w.bond(m).heart === 'together').map(firstName), others = [w.has('denise-trusts') && !w.dead('denise') ? 'Denise' : '', w.has('riders-saved') ? 'Ray' : '', w.has('street-peace') ? 'Hob Arden, and a woman in a quilted vest' : ''].filter(Boolean), all = [...who, ...others];
    await d.say(null, 'The doors close on your wrist, and stop.');
    await d.say(null, `${all[0]}’s hand comes in next to yours. ${all.slice(1).map((n, i) => (i ? `Then ${n}.` : `${n}.`)).join(' ')} Somebody’s swearing. Somebody’s singing. There are more hands on that door than there’s door.`);
    if (!w.dead('denise')) await d.say(DENISE, 'Nineteen years! Nineteen YEARS I’ve been telling people not to do this! PULL!');
    await d.say(VOICE, 'Please do not... Please...', 'Oh.', 'Doors opening. On the left. And on the right. Doors opening. Doors opening.');
    await d.say(null, 'They open all the way along. At every stop, in both worlds, all at once. Out of ninety-eight stations and one bell tower, forty-one thousand people walk up the stairs and into the evening, and stand there with their faces turned up, because it’s raining, and they’d missed it.', 'Most are gone by the time the sun’s up, the way that breath goes off a window. They aren’t taken. They finish looking, and they go.', 'You’re standing on the platform with a sore wrist. It hurts. It takes you a minute to see what that means. There are nine or ten hands still holding on to you, and nobody’s in any hurry to let go.');
  },
  async terminus(d, w) {
    await d.say(as('fizzwick'), 'Two notes everybody knows. Here’s the rest.');
    await d.say(null, 'It isn’t a long tune. It only ever needed four more notes. All the way down the car, people who have been hearing the first two for ninety years lift their heads, and on the last one, every single one of them breathes out.');
    await d.say(VOICE, 'This is the end of the line. All passengers must leave the train.', 'I’ve always wanted to say that.');
    await d.say(null, 'Then there isn’t a train. There are tracks with nothing on them. In the sky over the Mall there’s only sky. Whatever was on the wrong side when the music stopped will have to make the best of where it is.');
    const love = w.sweetheart, kept = love || w.trusts('fizzwick');
    await d.say(null, kept ? `You were a passenger, so you ought to go with them. You can feel yourself starting to. But ${firstName(love ?? 'fizzwick')} has got hold of your sleeve, and is talking, and talking, and doesn’t stop for long enough to let you leave.` : 'You were a passenger. You feel it on the last note, a kind of loosening. It isn’t bad. It’s like remembering that you left the door unlocked, and then that it doesn’t matter.');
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
    await d.say(null, 'Nobody else had to do it. That was the whole of your idea, and it’s a small one, and you find that you don’t mind. The platform slides away. You know a lot of the faces on it.', 'You start to learn the names. You’ve got time. By the third trip you’ve got a whole car telling each other about their dogs. People start taking turns with the seats. Nobody had ever suggested it.');
  },
  async dark(d, w) {
    await d.say(null, 'It comes up out of the floor with a sound like a tooth. The hum stops. The lights go out, one car after another, all the way back.');
    await d.say(VOICE, 'We are experiencing a', 'We are');
    await d.say(null, 'You get out. The living do. The doors in the sky and in the street and in the lawn all shut, softly, and both worlds are exactly as they were. They’re safe. You did that.', 'Forty-one thousand people are standing in the dark between two stops, and nothing is ever going to come.', w.devoted('maren') ? 'Maren doesn’t say anything to you. She just stands beside you. She’s the only one who knows how to.' : 'On quiet nights, if you put your ear against the ground, you’ll be able to hear them being patient.');
  },
};

/** What became of everyone, sung by Fizzwick if he's still speaking to you. */
async function epilogue(d: Director, w: World, end: End) {
  await d.scene('tavern');
  await d.crowd(crowd(9, [9, 4, 9, 7], { x: 5, y: 8 }));
  const bard = w.ours('fizzwick') && end !== 'exchange', teller: Speaker | null = bard ? as('fizzwick') : null, gone = end === 'nonstop' || end === 'seated' || (end === 'terminus' && !w.sweetheart && !w.trusts('fizzwick')), joined = end === 'open';
  await d.say(null, 'The Copper Kettle, an hour past closing. Nobody has gone home, because nobody wants to be the first.');
  await d.say(teller, bard ? 'This is the last verse. It’s got everybody in it. Shut up, Hob.' : 'Somebody ought to say what happened to them all.');
  const m = (x: Mate) => w.bond(x).standing, love = w.sweetheart, evil = w.has('street-blood') || w.has('platform-blood');
  const told: string[] = [];
  if (m('maren') === 'dead') told.push('Maren Holt’s shield hangs over the bar, dent and all. Nobody will tell strangers how it got there.');
  else if (m('maren') === 'gone') told.push('Maren went back to the bridge. She had the gate taken off its hinges, and she stands there at night with a lamp.');
  else if (m('maren') !== 'unmet') told.push(w.has('bridge-told') ? 'Maren had thirty-one names cut into the bridge, and her own at the bottom, as the one who gave the order. She sleeps now. Mostly.' : 'Maren got another medal for it. She keeps it in the same drawer as the first one, face down.');
  if (m('brannoch') === 'dead') told.push('The forge at Tollgate is cold. There’s a red scarf tied to the door, and it isn’t ever the same one.');
  else if (m('brannoch') !== 'unmet') told.push(m('brannoch') === 'gone' ? 'Brannoch Emberhand still lays out two cups. The Warden who came back drinks from the second one, and last week he said a third word.' : end === 'dark' ? 'Brannoch goes down to the tunnel on feast days and talks to the wall. He tells it about the goat.' : 'Brannoch only lays out the one cup now. He says she told him to. He says she was quite firm.');
  if (m('grukka') === 'dead') told.push('Grukka’s people sent somebody down to ask how she died. They were told that it was quick. They could tell it was a lie from the footprints.');
  else if (m('grukka') === 'gone') told.push('Nobody has seen Grukka. That’s how you know that she’s fine.');
  else if (m('grukka') !== 'unmet') told.push('Grukka hunts in a place called Rock Creek Park, and has views about the deer. She says there are no tracks like yours anywhere, and she always looks.');
  if (m('pip') === 'dead') told.push('They found Pip’s hoard under the third step, the one that lies. Every single thing in it had a label with somebody’s name on.');
  else if (m('pip') === 'gone') told.push('Pip robbed the Wardens’ treasury and mailed it, a coin at a time, to the families on M Street. He’d like it known that he never stole anything.');
  else if (m('pip') !== 'unmet') told.push(w.has('pip-and-fizz') ? 'Pip runs the toll-house now, and it’s free. The bard who plays there at weekends is terribly loud, and Pip has a way of looking at him as if somebody might come and ask for him back.' : 'Pip runs the toll-house now. It’s free. He says that taking the money off people stopped being any fun, once they started handing it to him.');
  if (m('ilyrene') === 'dead') told.push('The academy gave Ilyrene Vash her degree. Her student collected it. She read out the letter that was never sent.');
  else if (m('ilyrene') !== 'unmet') told.push(m('ilyrene') === 'gone' ? 'Ilyrene Vash published all of it, with her own name on every mistake. It’s the only book the academy has ever burned twice.' : 'Ilyrene sent the letter. The answer was eleven pages long, and mostly shouting, and she’s had it framed.');
  if (!bard && m('fizzwick') !== 'unmet') told.push(m('fizzwick') === 'dead' ? 'There’s a tune the goblins hum at Thornwood, with a hole in it where somebody’s name would go.' : m('fizzwick') === 'gone' ? 'There’s a ballad about all this. You’re in it. You wouldn’t like it. It’s fair.' : 'Fizzwick has written the ballad. There’s one verse he won’t sing.');
  if (bard && w.has('clan-slain')) told.push('There’s a verse about my cousins. I don’t sing it loud. I sing it every time.');
  told.push(w.dead('denise') ? 'Farragut North is closed. Every night at 8:47 somebody leaves a plate of food on the platform, with foil over it.' : w.has('marcus') && end !== 'dark' ? 'Denise Okafor heated up the plate. Her brother couldn’t eat it, but he sat with her the whole time, and complained about the salt.' : 'Denise Okafor runs Farragut North. She lets people hold the doors now. Not for long. But she lets them.');
  told.push(w.dead('vane') ? 'Warden Vane is buried on the hill, beside six empty graves. Somebody keeps all seven of them tidy.' : w.has('street-peace') ? 'Vane gave up her cloak. She goes round the families of the six, one at a time, and tells them. It’s the seventh winter she’s got people through, and it’s the hardest.' : 'Vane is still Warden. Tollgate is safe, and it’s fed, and when she comes into the Kettle, people remember that they have to be somewhere.');
  if (!evil && !joined && end !== 'terminus' && end !== 'dark') told.push('M Street’s got a stable on it. The permit took nine months. Carol Whitlock argued the case herself.');
  if (joined) told.push('The two towns are one town now, more or less, and there’s a lot of paperwork. You can get a cupcake in Tollgate. You can get a sword on M Street. Nobody on either side is entirely happy, and there’s dancing on Tuesdays.');
  for (const line of told) await d.say(teller, line);
  const alone = !w.mates.length;
  if (evil && w.full) await d.say(teller, 'I’ve been asked if it was right. Forty-one thousand got to sit down. Nineteen didn’t get to stand up. I’ve sung it both ways, and people cry at the same place.');
  if (gone) await d.say(HOB, alone ? 'That one? Sat just there. Never touched the ale.' : 'I still pour one out for them. Every night. In the morning, I’ll swear to you, it’s down by about an inch.');
  else if (end === 'relieved') await d.say(HOB, 'If you’re ever on a late train, and it’s raining, and there’s a voice that sounds as if it’d really like you to get home, well. Say good evening. It’s only polite.');
  else if (end === 'exchange') await d.say(null, 'You sit by the door. You drink the ale. It’s terrible, and you can taste all of it. Nobody has ever been so alive.');
  else {
    await d.say(null, love ? `${firstName(love)} is asleep against your shoulder, and has been for an hour, and your arm’s gone completely numb. It’s wonderful. You’re never going to move.` : alone ? 'You sit by yourself, near the fire. Hob puts down a cup in front of you without being asked, and after a while, he sits down, too.' : 'There’s a place kept for you at the long table. There’s always an argument going on at it. You sit down in the middle.');
    await d.say(HOB, 'You drank it! You finally drank it!');
    await d.say(null, 'It’s awful. You have another one.');
  }
  await d.say(null, `${ENDINGS[end]}.`);
}
