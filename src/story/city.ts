import type { Cast } from '../rules/monster';
import type { Chapter, Director, Speaker } from './director';
import { DENISE, HOB, KEEPER, RAY, VANE, VOICE, as, battle, chorus, crowd, only } from './people';
import { MATES, type Mate, type World, buildOf, firstName } from './world';

const COMMUTERS: Cast[] = [{ id: 'plague-zombie' }, { id: 'zombie-shambler' }, { id: 'giant-rat', round: 2 }, { id: 'giant-rat', round: 2 }, { id: 'zombie-shambler', round: 3 }];
/** Ray comes first, because he is the one to keep alive. */
const LAST_CAR: Cast[] = [{ id: 'ruffian-foe', name: RAY.name, look: RAY.look, guest: true }, { id: 'zombie-shambler' }, { id: 'giant-rat' }, { id: 'zombie-shambler', round: 2 }, { id: 'zombie-shambler', round: 3 }];
/** One more answers each time the bell rings. */
const ANSWERING: Cast[] = [{ id: 'wight', name: KEEPER.name, hp: 35 }, { id: 'skeleton-guard' }, { id: 'skeleton-guard', round: 2 }, { id: 'skeleton-guard', round: 3 }];
const WARDENS: Cast[] = [{ id: 'archer-sentry', name: VANE.name, look: VANE.look, hp: 19 }, { id: 'cultist', name: 'Warden Coyle', hp: 16, look: { ...VANE.look, cape: false } }, { id: 'cultist', name: 'Warden Tam', hp: 12, look: { ...VANE.look, cape: false, skin: '#e0a878' } }];
const WATCH: Cast[] = [{ id: 'ruffian-foe', name: 'Neighborhood watch captain' }, { id: 'archer-sentry', name: VANE.name, look: VANE.look, guest: true }, { id: 'bandit' }, { id: 'cultist', name: 'A man with a golf club', look: RAY.look }];
const CAROL: Speaker = { name: 'Carol Whitlock' };

export const CITY: Record<'farragut' | 'mall' | 'street', Chapter> = {
  farragut: {
    id: 'farragut', title: 'Farragut North', place: 'Washington, D.C.',
    async play(d, w) {
      await d.scene('metro');
      await d.meet(COMMUTERS);
      await d.say(null, 'A river with a roof on it. The ceiling is one long stone vault, coffered like a temple’s, and the lights in the floor don’t gutter.', 'You know which end of the platform to stand at. You don’t know how you know.');
      await d.roam([{ id: 'denise', label: 'A woman with a radio', at: { x: 9, y: 10 }, look: DENISE.look, facing: { x: 3, y: 11 } }]);
      await d.say(DENISE, 'Station’s closed. Station is extremely closed. If you’re with a convention, the convention is over.');
      const c = await d.choose(DENISE, 'Is that a real sword?', [
        { id: 'yes', text: 'It is. Where are we?' }, { id: 'calm', text: 'You’ve been alone down here a while. Tell us what happened.', check: { skill: 'diplomacy', dc: 14 } }, { id: 'heal', text: 'You’re bleeding. Sit down.', check: { skill: 'medicine', dc: 14 } },
        ...only(w.has('phone'), { id: 'phone', text: 'Does this belong to anybody here?', why: 'The black glass from Thornwood' }),
      ]);
      if (c.id === 'phone') {
        w.flag('marcus'); w.flag('denise-trusts');
        await d.say(null, 'She reads the glass. She reads it again. Her thumb goes to the exact place on the edge where you’d hold it if you’d picked it up a hundred times.');
        await d.say(DENISE, '“Save me a plate.” That’s Marcus. That’s my brother. He sent that at 8:47, and I was mad at him, because he’s always late.', 'I did save it. It’s in the microwave. Where did you get this?');
      } else if (c.passed) { w.flag('denise-trusts'); await d.say(DENISE, 'Okay. Okay. Denise. I run this station.'); }
      else await d.say(DENISE, 'Washington, D.C. The Red Line. It’s Tuesday. Any of that helping?');
      await d.say(DENISE, 'The 8:47 came in with its doors already open. The people on it got off like it was any other night. They just weren’t breathing. They’ve been waiting for a train ever since, and they get real upset if you’re in the way.');
      await d.say(null, 'She looks at you a moment longer than at the others, the way you look at somebody you’ve seen every weekday and never spoken to.');
      await d.say(DENISE, 'Oh no. They heard us. Okay. The gate upstairs is down, and I can get it open, but it’s a crank, and the crank is slow. Keep them off me.');
      await battle(d, w, COMMUTERS, { kind: 'hold', rounds: 5 });
      await d.say(DENISE, 'Gate’s up! Go, go, go. Nineteen years I’ve been telling people not to hold the doors.');
      await d.say(null, 'Somebody bangs on glass. Not the slow way the dead do it. In the last car, behind a jammed door, there are four faces, and all of them are breathing.');
      const go = await d.choose(RAY, 'Hey! HEY! There’s more of them coming up the tunnel and this door is STUCK!', [
        { id: 'back', text: 'Go back for them.' }, { id: 'leave', text: 'The gate’s open now. It won’t be in five minutes. Go.' },
        ...only(w.has('cause'), { id: 'seats', text: 'Four people, already aboard. Walk away, and don’t look for a better reason than the real one.', why: 'Fill the train', tone: 'blood' as const }),
      ]);
      if (go.id === 'back') {
        w.judged({ maren: 2, brannoch: 1, pip: 1, fizzwick: 1, grukka: 1 });
        await d.say(null, 'The door takes three of you and a crowbar. The biggest of them climbs out last, with a fire axe, and turns round to face the tunnel.');
        await d.say(RAY, 'Ray Castellano. I drive this thing. I’d like it known that it was running fine when I got on.');
        await d.meet(LAST_CAR);
        const r = await battle(d, w, LAST_CAR, { kind: 'hold', rounds: 4, guard: 'foe-0' });
        if (!r.fallen.includes(RAY.name)) { w.flag('riders-saved'); w.flag('denise-trusts'); w.did('You went back for four strangers in the last car, and got them all out.'); await d.say(DENISE, 'You went back. People don’t go back. I’ve got nineteen years of footage of people not going back.'); }
      } else {
        w.board(4); w.flag('riders-lost'); w.did(go.id === 'seats' ? 'You left four people in the last car, and you knew what for.' : 'You left four people in the last car.');
        w.judged(go.id === 'seats' ? { maren: w.has('maren-sum') ? -1 : -3, pip: -3, fizzwick: -2, brannoch: -1, grukka: -2 } : { maren: -1, brannoch: -1, pip: -1, fizzwick: -1 });
        await d.say(null, 'The banging follows you up the stairs. It stops about halfway.');
        await d.say(VOICE, 'Thank you for riding. Please take a seat.');
        await d.say(DENISE, 'I had a key to that door. I didn’t say so. You heard me not say so.');
      }
      await d.say(DENISE, w.has('denise-trusts') ? 'You’re coming up with me. Escalator’s out, obviously. There’s something over the Mall you need to see, and I’d rather not see it by myself again.' : 'Escalator’s out. It was out before this. Come on, there’s something up there you should see.');
    },
  },
  mall: {
    id: 'mall', title: 'Aboveground', place: 'The National Mall',
    async play(d, w) {
      await d.scene('mall', 'dusk');
      await d.look({ x: 3, y: 1 }, 1.25);
      await d.say(null, 'Sky, at last, and the right color. A lawn you could drill an army on. A white needle of stone, taller than anything in Tollgate, standing on its own reflection.');
      await d.roam([{ id: 'denise', label: DENISE.name, at: { x: 10, y: 10 }, look: DENISE.look, facing: { x: 4, y: 14 } }]);
      await d.look({ x: 9, y: -4 }, 1.6);
      await d.say(DENISE, 'That’s the Monument. That’s supposed to be there.', 'The bell tower next to it isn’t.');
      await d.say(null, 'It hangs in the dusk over the far trees, faint as breath on glass, one arch and no rope. Thornwood. While you watch, it gets a little less faint.', 'The bell rings. All over the city, doors open.');
      await d.meet(ANSWERING);
      await d.say(null, 'One of them opens in the middle of the lawn, with no wall around it. What steps out wears a hat and coat ninety years out of fashion, with only bones to hang them on. He carries a ring of keys and a very long book.');
      await d.say(KEEPER, 'Bridge, road, or rail, it’s one toll. Fifty silver. Each.');
      const acolyte = w.worships('tollkeeper');
      if (acolyte) await d.say(KEEPER, `One of mine, I see, ${acolyte}. Then you know I can’t make exceptions.`);
      await d.say(null, 'He goes along the line of you, counting with one finger. When he gets to you, he doesn’t count. He looks in the book.');
      w.flag('know-dead');
      await d.say(KEEPER, `${w.you.name}. The 8:47. Boarded asleep, boarded alone. You’ve paid. You paid when you got on.`, 'You’re not supposed to have got off.');
      await chorus(d, w, { grukka: 'Clean boots.', pip: 'I was going to say. I was. I had it all worked out how I’d say it.', maren: 'Say that again. Slowly. Who’s dead?', brannoch: 'Oh, my friend. Give me your hand. No, give it here.', fizzwick: 'I had “doomed” as a PLACEHOLDER.', ilyrene: 'That’s consistent. I’m so sorry. That’s consistent with everything.' }, 3);
      if (w.tale.falls) await d.say(KEEPER, w.tale.falls === 1 ? 'It says here that you’ve died once since, and been put back. That’s untidy.' : `It says here that you’ve died ${w.tale.falls} times since, and been put back. That’s very untidy.`);
      const feel = await d.choose(null, 'You put two fingers to your neck. You leave them there for some time.', [{ id: 'joke', text: 'That explains the ale.' }, { id: 'no', text: 'I remember my mother’s kitchen. I remember all of it.' }, { id: 'so', text: 'And yet here I am. What’s the fare?' }]);
      await d.say(KEEPER, feel.id === 'no' ? 'Yes. You’d have to have had one, to lose it.' : feel.id === 'joke' ? 'They usually ask me whether it hurt.' : 'For you, nothing. For them, fifty.');
      const pip = w.along('pip') && w.bond('pip').regard >= 1 && !w.has('badge-used');
      const c = await d.choose(KEEPER, 'Well?', [
        { id: 'half', text: `We’ve got ${w.tale.silver}.` }, { id: 'rite', text: 'Your shift ended ninety years ago. Go home.', check: { skill: 'religion', dc: acolyte ? 11 : 15 } },
        ...only(pip, { id: 'badge', text: 'Pip? You’ve gone a funny color.', why: 'Pip is holding something behind his back' }),
        ...only(w.has('knows-map'), { id: 'map', text: 'You’re at the wrong end. Your line starts at Shady Grove.', why: 'You read the map' }),
        ...only(w.beside.length > 0, { id: 'one', text: 'I won’t pay for them all. Take one, and let the rest by.', tone: 'blood' as const }),
      ]);
      if (c.id === 'badge') {
        w.flag('badge-used'); w.flag('keys'); w.regard('pip', 2); w.did('Pip gave back what he stole, and the Tollkeeper went home.');
        await d.say(as('pip'), 'I was nine. It was on a nail. I thought it was treasure.');
        await d.say(null, 'It’s a tin badge. It says RELIEF. The Tollkeeper takes it between two bones, and for a while the only sound on the whole lawn is the keys, shaking.');
        await d.say(KEEPER, 'I thought nobody came because nobody wanted to.');
        await d.say(null, 'He pins it on you, because you’re nearest. He puts the ring of keys in your hand, and closes the book, and takes off his hat. He walks into the long pool as if there were steps in it. The water doesn’t move.');
      } else if (c.id === 'one') {
        const who = await d.choose(KEEPER, 'That is the old way. It’s still in the book. Which?', [...w.beside.map((m) => ({ id: m, text: `${buildOf(m).name}.`, tone: 'blood' as const })), { id: 'none', text: 'No. Forget I said it.' }]);
        if (who.id === 'none') { for (const m of w.beside) w.regard(m, -2); await d.say(null, 'Nobody says anything. Several people have moved very slightly away from you.'); await toll(d, w, ANSWERING); }
        else {
          const m = who.id as Mate, love = w.bond(m).heart === 'together';
          await d.say(as(m), love ? 'Oh. It’s me. Look at me while you do it, then. You owe me that.' : { maren: 'I see. Somebody has to be on the wrong side of the gate. I do see.', brannoch: 'If it gets me to her, I’ll not even argue. But you didn’t ask me that, did you. You just pointed.', grukka: 'You’d better hope it takes.', pip: 'That’s a joke. It’s a joke, isn’t it? Tell him it’s a joke.', fizzwick: 'Who’s going to do the last verse?', ilyrene: 'I’d like it noted that I’d have found another way.' }[m]);
          await d.say(null, `The Tollkeeper offers ${firstName(m)} his arm, quite courteously. The door in the lawn closes behind the two of them, and the guards fold themselves up and are gone.`);
          w.bury(m); w.part(m, 'dead'); w.board(1); w.did(`You paid the toll with ${firstName(m)}.`);
          for (const x of w.mates) w.regard(x, w.along(x) ? -4 : -3);
          await d.gather();
        }
      } else {
        const short = c.id === 'map' || !!c.passed;
        if (c.id === 'map') await d.say(null, 'He takes out a folded sheet of colored lines and frowns at it. Somewhere under the grass, a door that was opening thinks better of it.');
        else if (c.passed) await d.say(KEEPER, 'Ninety. Is it.', 'Nobody came to relieve me.');
        else await d.say(KEEPER, c.passed === false ? 'I’ll go when I’m relieved.' : 'Then you may go part of the way.');
        await toll(d, w, short ? ANSWERING.slice(0, -1) : ANSWERING);
      }
      await d.say(DENISE, w.has('denise-trusts') ? 'You can be dead. That’s fine. I’ve had worse on the Orange Line.' : 'So it is a real sword. And you’re... okay. Okay.');
      await d.say(null, 'The radio on her shoulder, silent since 8:47, clears its throat. “Anybody. This is Georgetown. There’s a door open on M Street, and there’s a whole TOWN coming out of it.”');
      await d.say(DENISE, 'I’ll get my people under cover. You look like you need to sit down. Do you people have somewhere you sit down?');
    },
  },
  street: {
    id: 'street', title: 'M Street', place: 'Georgetown, Washington, D.C.',
    async play(d, w) {
      await d.scene('georgetown', 'dusk');
      await d.crowd([...crowd(8, [3, 10, 9, 3], { x: 8, y: 6 }), ...crowd(9, [9, 1, 9, 3], { x: 9, y: 8 })]);
      const cause = () => w.has('cause');
      await d.say(null, 'Tollgate has come to Georgetown. All of it. There are chickens on the hood of a police car. Hob Arden is standing in front of a cupcake shop with a barrel under one arm, holding a door open for people who don’t know what kind of door it is.');
      await d.say(HOB, 'You! You’re alive! Well. You look well. The whole hill went soft, and there was a street behind the stables. Vane brought us through. She’s been very calm. I don’t like how calm she’s been.');
      await d.say(null, 'Across the road there’s a second crowd, with flashlights and garden tools. A woman in a quilted vest is holding a laminated sign.');
      await d.say(CAROL, 'This is a residential permit zone.');
      await d.meet(WARDENS);
      await d.say(null, 'Warden Vane has lined her people up along the curb with their bows strung. She isn’t looking at the houses. She’s counting the people in front of them, under her breath, and she stops when she gets to nineteen.');
      await d.say(VANE, 'I wondered if you’d come. You found out what it wants. So did I, a month ago.', w.has('vane-truth') ? 'I sent six down. I told you that. I didn’t tell you that I knew what I was paying.' : 'I sent six of mine down those stairs, and I knew what I was paying. It wasn’t enough, and it kept ringing.');
      await d.say(VANE, 'It’ll take my town, a street at a time, until somebody fills it. Those people over there aren’t mine. I’m sorry for them. I’ve done all my being sorry.');
      await chorus(d, w, { maren: 'I know that voice. That’s what I sounded like.', brannoch: 'There’s a wee girl over there with a rake.', grukka: 'She’s hunting a pen of sheep, and she wants me to call it hunting.', pip: 'That lady’s only got a sign. She’s going up against longbows with a sign.', ilyrene: 'It’s the same sum. She’s only drawn a line around who counts.' });
      const c = await d.choose(VANE, 'You can help, or you can stand aside. I’d take it as a kindness if you did one of them quickly.', [
        { id: 'expose', text: 'Tell her Wardens what happened to the six.', check: { skill: 'intimidation', dc: w.has('vane-truth') ? 12 : 16 } },
        { id: 'talk', text: 'You counted to nineteen. Count again, and look at them this time.', check: { skill: 'diplomacy', dc: 16 } },
        ...only(w.has('keys'), { id: 'keys', text: 'Hold up the Tollkeeper’s keys. “The old road’s open. Nobody has to pay for it.”', why: 'You relieved him' }),
        { id: 'stop', text: 'You’ll have to go through us.', tone: 'blood' }, { id: 'aside', text: 'Stand aside.' },
        ...only(cause(), { id: 'help', text: 'She’s right. Help her finish it.', why: 'Fill the train', tone: 'blood' as const }),
      ]);
      if (c.id === 'keys' || c.passed) {
        w.flag('street-peace'); w.judged({ maren: 2, brannoch: 2, pip: 1, fizzwick: 1, grukka: 1, ilyrene: 1 }); w.did('Nobody died on M Street.');
        await d.say(null, c.id === 'expose' ? 'Warden Coyle’s bow comes down first. “My brother was one of the six,” he says, to nobody. Then he says it again, to her.' : c.id === 'keys' ? 'The keys ring, just once, in the cold air. Every head on both sides of the street turns to look, as if they’d each heard their own front door.' : 'She does it. You see her lips move. She gets as far as four, and it’s the girl with the rake, and she has to stop.');
        await d.say(VANE, 'I’m so tired. Is somebody else going to do it now? Is that what’s happening?');
        await d.say(HOB, 'I’ll tell you what’s happening. I’ve got a barrel here.');
        await d.say(CAROL, 'Is that a home brew? Do you have a... oh, never mind. Never mind. I’ll get some glasses.');
      } else if (c.id === 'aside') {
        w.board(6); w.flag('street-blood'); w.judged({ maren: -4, brannoch: -3, pip: -3, fizzwick: -2, grukka: -2, ilyrene: -1 }); w.did('You stood aside on M Street.');
        await d.say(null, 'It’s quick. The first volley goes high, because two of the archers are crying. The second one doesn’t.', 'Then somebody drives a police car into the line, and after that there’s nobody who’s only on one side of it.');
        await d.say(VANE, 'Six. That’s all that stood still for it. It’s still ringing.');
      } else if (c.id === 'help') {
        await d.meet(WATCH);
        await battle(d, w, WATCH, { kind: 'leader', id: 'foe-0' });
        w.flag('street-blood'); w.did('You fought beside Vane on M Street, to fill the train.');
        await d.say(null, 'The sign is lying in the road. Its owner is sitting on the curb behind it, unhurt, with her hands in her lap. There are others in the doorways. They’ve stopped running. There’s nowhere they haven’t tried.');
        const left = w.seats - 1;
        if (left > 0) {
          const more = await d.choose(VOICE, `${w.seats} empty seats. One is held.`, [
            { id: 'all', text: `${left === 1 ? 'One more' : `${left} more`}. Do it yourself, and learn every name first.`, tone: 'blood' }, { id: 'enough', text: 'That’s enough. That’s enough for tonight.' },
          ]);
          if (more.id === 'all') { w.board(left); w.flag('street-names'); w.did('You learned their names before you did it.'); await d.say(null, 'It takes until after dark. You ask each of them, and you say it back, and you don’t hurry. Carol Whitlock is the last. She tells you that she’s lived on this street for forty years, and that she was never once late with anything.', 'Nobody will ever tell you that it was right. The voice reads the names out after you, every one, and gets them all correct.'); }
        }
      } else {
        if (c.passed === false) await d.say(VANE, 'You’re very good. I wish you’d come a month ago.');
        await battle(d, w, WARDENS, { kind: 'leader', id: 'foe-0' });
        w.bury('vane'); w.judged({ maren: 1, pip: 1, grukka: 1 }); w.did('You killed Warden Vane on M Street, and the street lived.');
        await d.say(null, 'The last of the Wardens puts his bow down in the road, and then doesn’t seem to know what his hands are for. A woman in a quilted vest crosses the street and gives him a bottle of water.');
        await d.say(HOB, 'She pulled this town through three winters. I want somebody to know that. I’m not saying it changes it.');
      }
      if (cause() || w.has('street-blood')) await mutiny(d, w);
      await d.say(null, w.has('street-blood') ? 'Down the hill a chime sounds, two notes. People on both sides of the street flinch, the same way, at the same time.' : 'Down the hill a chime sounds, two notes. On the pylon at the corner, new letters are arriving one at a time. LAST TRAIN.');
    },
  },
};

async function toll(d: Director, w: World, cast: Cast[]) {
  await d.say(null, 'He lifts the keys and the bell answers. Every time it rings, somebody else comes up to help him collect. Stop him, and it stops.');
  await battle(d, w, cast, { kind: 'leader', id: 'foe-0' });
  w.bury('keeper'); w.did('You put down the Tollkeeper, who had been waiting for ninety years to be told that he could stop.');
  await d.say(null, 'The keys hit the grass and the coat comes down after them, empty. The hour turns over, and nothing rings. The tower is still there. It has stopped getting clearer, and it hasn’t started going away.');
  if (w.along('pip')) { w.flag('keys'); await d.say(as('pip'), 'I’ve got the keys. I didn’t take them. They were on the ground. It’s different.'); }
}

/** Companions who can't go along with it say so, and you decide what that costs. */
async function mutiny(d: Director, w: World) {
  const won: Partial<Record<Mate, boolean>> = { maren: w.has('maren-sum'), brannoch: w.has('brannoch-sum'), ilyrene: w.has('ily-sum') || w.bond('ilyrene').regard >= 0, grukka: w.bond('grukka').regard >= 2 };
  const love = w.beside.find((m) => m === w.sweetheart), against = w.has('street-blood') ? MATES.filter((m) => w.along(m) && !won[m] && m !== love) : [];
  if (love && w.has('street-blood')) await d.say(as(love), 'I’m not leaving. Don’t thank me for it. I can’t stop you, and I can’t stand to think of you doing it by yourself.');
  if (!against.length) return;
  await d.say(null, `${against.map(firstName).join(' and ')} ${against.length > 1 ? 'have' : 'has'} stopped walking.`);
  const LINES: Record<Mate, string> = {
    maren: 'I dropped a gate because there was no time. You had time.', brannoch: 'Hessa wouldn’t sit in a seat you’d got her that way. And I’d not ask her to.', grukka: 'That wasn’t a hunt.',
    pip: 'I take things. I know what taking looks like. I’ve never taken anything somebody couldn’t get another of.', fizzwick: 'I can’t rhyme this. I’ve tried. I don’t want to be able to.', ilyrene: 'I said it checked. I never said to do it.',
  };
  for (const m of against) await d.say(as(m), LINES[m]);
  const c = await d.choose(as(against[0]!), 'We’re going home. Are you going to stop us?', [{ id: 'go', text: 'No. Go home.' }, { id: 'why', text: 'Forty-one thousand people. Tell me the number that would be enough for you.', check: { skill: 'diplomacy', dc: 17 } }, { id: 'stop', text: 'There are still seats.', tone: 'blood' }]);
  if (c.passed) { for (const m of against) w.regard(m, -1); await d.say(as(against[0]!), 'I don’t know. That’s the truth, I don’t know. I’ll come as far as the platform. Somebody ought to see it.'); return; }
  if (c.id === 'stop') {
    const { fallen } = await battle(d, w, against.map((m) => ({ id: m, build: w.grown(buildOf(m)) })));
    for (const m of against) { const died = fallen.includes(buildOf(m).name); if (died) w.bury(m); w.part(m, died ? 'dead' : 'gone'); w.did(died ? `You killed ${firstName(m)}.` : `${firstName(m)} got away from you.`); }
    await d.say(null, 'It’s very quiet. Somebody’s bag has come open in the road, and it’s all other people’s things: a doorknob, a red thread, a page with a word crossed out.');
  } else { for (const m of against) { w.part(m, 'gone'); w.did(`${firstName(m)} walked away on M Street.`); } await d.say(null, 'They go up the hill. None of them looks back, and you can see them deciding not to.'); }
  await d.gather();
}
