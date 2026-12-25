import type { Director } from './director';
import { flirt, ready, spark, together } from './hearts';
import { as, only } from './people';
import { type Mate, type World, firstName } from './world';

type Talk = (d: Director, w: World) => Promise<void>;
/** Somebody asks you to put the cause down, and you can. */
export async function plea(d: Director, w: World, m: Mate, line: string, stay: string) {
  if (!w.has('cause')) return;
  const c = await d.choose(as(m), line, [{ id: 'quit', text: 'No. You’re right. I’m finished with it.' }, { id: 'go', text: 'I’ve given my word to forty-one thousand people.' }]);
  if (c.id === 'quit') { w.unflag('cause'); w.regard(m, 3); w.did(`${firstName(m)} talked you out of filling the train.`); await d.say(as(m), 'Oh, thank goodness. I’d no idea what I was going to do next.'); }
  else { w.regard(m, -1); await d.say(as(m), stay); }
}

/** What each companion wants to talk about, on each of the three nights. */
export const FIRESIDE: Record<Mate, [Talk, Talk, Talk]> = {
  maren: [
    async (d, w) => {
      const who = as('maren');
      await d.say(null, 'Maren has picked the one spot in camp with a wall behind it. She’s hammering the dent out of her shield, and not very hard.');
      const c = await d.choose(who, 'Go on. Everyone asks eventually. How many, how long, what was it like.', [
        { id: 'why', text: 'What do you wish they’d ask?' }, { id: 'many', text: 'How many?' }, ...flirt(w, 'maren', 'I was going to ask if you ever take that armor off.'),
      ]);
      if (c.id === 'many') { w.regard('maren', -1); await d.say(who, 'Two hundred on their side. Forty on mine. It’s a good number. It rhymes.'); }
      if (c.id === 'why') { w.regard('maren', 2); await d.say(null, 'The hammer stops.'); await d.say(who, 'Who was on the bridge when it started.', 'Nobody asks that. They ask who was on it at the end.'); }
      if (c.id === 'flirt') { spark(w, 'maren'); await d.say(who, 'There are eleven buckles, and the fourth one sticks. People have lost interest by the fourth one.'); await d.say(null, 'She goes back to the shield. The back of her neck has gone red.'); }
    },
    async (d, w) => {
      const who = as('maren'), told = w.trusts('maren');
      await d.say(null, 'She isn’t hammering tonight. The shield is face down on the ground.');
      if (w.has('know-dead')) await d.say(who, 'So you died. Under that ruin, or on that train. I keep thinking I should salute.');
      if (!told) { await d.say(who, 'I’m not good company. Go and sit with somebody who’s good company.'); return; }
      await d.say(who, 'There was a gate at the town end. They were coming across, and there was a crowd in front of them. Our people. Farmers. Somebody’s whole wedding. If I waited, everyone got in, and I mean everyone.', 'I said drop it. There were thirty-one people on the wrong side. I counted, because somebody ought to. Then I held that bridge for a night and a morning, because what else could I do about it.');
      w.flag('bridge');
      const c = await d.choose(who, 'One of them was a dwarf, with a red scarf. I’ve been eating breakfast across from her husband.', [
        { id: 'tell', text: 'He has to hear it, and it has to be from you.' }, { id: 'keep', text: 'You saved a town. Let it lie.' },
        ...only(w.has('seats'), { id: 'sum', text: 'You did that sum once and got it right. Thirty-one for a town. This is nineteen for forty-one thousand.', why: 'The nineteen seats' }),
        ...only(ready(w, 'maren'), { id: 'hold', text: 'Say nothing. Hold on to her.', tone: 'flirt' }),
      ]);
      if (c.id === 'tell') {
        w.regard('maren', 1); await d.say(who, 'I know. I’ve known for a week. I wanted somebody to order me to.');
        if (w.ours('brannoch')) await confession(d, w); else await d.say(who, 'When I see him again, then. If I do.');
      }
      if (c.id === 'keep') { w.regard('maren', -1); await d.say(who, 'That’s kind. I don’t think it’s right, but it’s kind.'); }
      if (c.id === 'sum') {
        w.flag('maren-sum'); await d.say(null, 'She looks at you for a long time.');
        await d.say(who, 'It was right. I’d do it again. I’ve never slept through a night since, and I’d do it again.', 'Thirty-one of those forty-one thousand are mine. If you’re going to do this, you do it where I can see you, and you carry them. You don’t get to do it and then sleep.');
      }
      if (c.id === 'hold') {
        await d.say(null, 'She stands very straight for about as long as it takes to breathe in. Then she doesn’t.');
        if (await together(d, w, 'maren')) await d.say(null, 'It’s the fourth buckle that sticks. You find that out later, by the light that’s left in the coals, with her laughing at you quietly so as not to wake the others. She sleeps through the night. You lie awake and guard it.');
      }
    },
    async (d, w) => {
      const who = as('maren');
      if (w.bond('maren').heart === 'together') {
        await d.say(who, 'I’ve worked out what I’m going to say, so let me get to the end of it.', 'I dropped a gate once and I’ve been standing at it ever since. Tomorrow there’s going to be another one. I’m not dropping it with you outside. I don’t care who’s behind me.');
        const c = await d.choose(who, 'That’s a terrible thing for a soldier to say. I thought you should know it.', [{ id: 'same', text: 'Then I’ll try to be on the right side of it.' }, { id: 'order', text: 'If it’s me or a town, drop the gate.' }]);
        w.regard('maren', 1); await d.say(who, c.id === 'order' ? 'No. Ask me for something else.' : 'Good. I’d hate to have to come out and get you. I would, though.');
        return;
      }
      if (w.has('hessa-forgave')) await d.say(who, 'I slept. Four hours. I’d forgotten that you dream. It was about soup.');
      else if (w.has('maren-saw')) await d.say(who, 'It isn’t any lighter. But there were two of us under it. I’ve been thinking about that.');
      await d.say(who, w.trusts('maren') ? 'I’ll be on your left tomorrow. Don’t look round to check. I’ll be there.' : 'I’ll do my job tomorrow. I always do my job.');
    },
  ],

  brannoch: [
    async (d, w) => {
      const who = as('brannoch');
      await d.say(null, 'Brannoch has built the fire twice. It was fine the first time.');
      const c = await d.choose(who, 'Awake, the elf tells me. All of them, all that time, standing up. My wife’s one, if she’s anywhere. Hessa. She had bad knees.', [
        { id: 'tell', text: 'Tell me about her.' }, { id: 'maybe', text: 'You don’t know that she’s on it.' }, ...flirt(w, 'brannoch', 'You’re a good man, Brannoch. She’d want somebody to notice.'),
      ]);
      if (c.id === 'tell') { w.regard('brannoch', 2); await d.say(who, 'She sang while she worked, and she couldn’t. Not a note. There was a goat used to leave the yard.', 'She wore a red scarf so I’d find her in a crowd. I’m not tall, you see. I’d just look for the red.'); w.flag('scarf'); }
      if (c.id === 'maybe') await d.say(who, 'No. I don’t. I’ve been a man of faith forty years, so I’ve some practice with that.');
      if (c.id === 'flirt') { spark(w, 'brannoch'); await d.say(null, 'He looks at the fire for some time.'); await d.say(who, 'I’d forgotten what that sounds like. Give me a little while. I’m out of practice, and I’ll want to do it properly.'); }
    },
    async (d, w) => {
      const who = as('brannoch');
      if (w.has('bridge-told')) { await d.say(who, 'I’ve nothing to say about bridges tonight. Pass me that log.'); return; }
      await d.say(who, 'That Keeper had a book with every name in it, they say. I’d have given my hands to see one page. I asked Korrin was she there. First time in my life the coals said nothing at all.');
      const c = await d.choose(who, 'Tell me straight. Is that sum right? Nineteen, and she can sit down?', [
        ...only(w.has('bridge'), { id: 'bridge', text: 'There’s something about the bridge you should hear.', why: 'Maren’s secret' }),
        { id: 'right', text: 'It’s right. That’s what is so terrible about it.' }, { id: 'no', text: 'It’s right, and she’d never forgive you.' }, ...only(ready(w, 'brannoch') && w.bond('brannoch').regard >= 5, { id: 'cup', text: 'Pour him a cup, and pour yourself one, and sit close.', tone: 'flirt' }),
      ]);
      if (c.id === 'bridge') { w.regard('maren', -4); await d.say(null, 'You tell him. He listens to all of it with his hands on his knees.'); await confession(d, w, true); }
      if (c.id === 'right') { w.flag('brannoch-sum'); w.regard('brannoch', 1); await d.say(who, 'Aye. I thought so. I’d ask you to pick them carefully, that’s all. And I’d ask you to let me say the words for each one.'); }
      if (c.id === 'no') { w.regard('brannoch', 1); await d.say(who, 'Hah. No. She’d get up off her seat and give it to one of them.', 'All right. All right. Then we find another way, and quick. Her knees.'); }
      if (c.id === 'cup') { await d.say(who, 'I told her about you. I tell her everything. I think she’d have liked you, and I think she’d have said I was slow.'); if (await together(d, w, 'brannoch')) await d.say(null, 'He’s warm as a forge and shy as a boy. In the morning there are two cups set out, and he’s pretending that they were always two.'); }
    },
    async (d, w) => {
      const who = as('brannoch'), love = w.bond('brannoch').heart === 'together';
      if (w.has('hessa-met')) {
        await d.say(null, 'He has two cups out. He’s drinking from the second one.');
        const c = await d.choose(who, 'It’s cold. She said it would be. I had my goodbye, on that bridge, and it was a good one. You’d think that would do me. I find I’d like another.', [{ id: 'go', text: 'If she’s aboard tomorrow, go to her.' }, { id: 'keep', text: 'You’ve had more than most people get.' }]);
        w.regard('brannoch', c.id === 'go' ? 2 : -1);
        await d.say(who, c.id === 'go' ? 'I will. I’ll be quick about it. No, I won’t.' : 'Aye. That’s true. It’s a hard sort of true.');
        return;
      }
      await d.say(null, 'He’s turning something over in his hands. A strip of red wool, folded small enough to carry for five years.');
      if (love) await d.say(who, 'If she’s aboard tomorrow, I’ll go to her. You know that. I’d not be worth having if I didn’t.');
      const c = await d.choose(who, love ? 'And then I’ll come back to you, if I’m let. Can you stand that?' : 'If I see her, I don’t know that I’ll be much use to you after.', [{ id: 'go', text: love ? 'Go to her. I’ll keep your cup warm.' : 'Then be no use. Go to her.' }, { id: 'need', text: 'I need you with me tomorrow, not with her.' }]);
      w.regard('brannoch', c.id === 'go' ? 2 : -2);
      await d.say(who, c.id === 'go' ? 'You’re a kind soul, for a dead one.' : 'That’s honest. I’ll not promise it.');
    },
  ],

  grukka: [
    async (d, w) => {
      const who = as('grukka');
      await d.say(null, 'Grukka has caught something, skinned it and cooked it. You don’t ask what lives between stops.');
      const c = await d.choose(who, 'Eat. No? You didn’t eat yesterday, either.', [
        { id: 'hungry', text: 'I wasn’t hungry.' }, { id: 'watch', text: 'You’ve been watching me closely.' }, ...flirt(w, 'grukka', 'If you wanted to stare, you could sit nearer.'),
      ]);
      if (c.id === 'hungry') await d.say(who, 'Hm. Most people get that way about once in their lives.');
      if (c.id === 'watch') { w.regard('grukka', 2); await d.say(who, 'I watch everything. You’re only the one I can’t read. I’ve followed a fish up a river. I’ve followed a man by the way the birds stopped. You, I look back, and there’s grass.'); }
      if (c.id === 'flirt') { spark(w, 'grukka'); await d.say(who, 'Ha! There’s teeth in that one.'); await d.say(null, 'She sits nearer. She goes on staring. It’s a good deal worse, or better.'); }
    },
    async (d, w) => {
      const who = as('grukka');
      await d.say(null, 'She drops a purse in your lap. It’s got the Wardens’ stamp on it.');
      await d.say(who, 'Vane’s money. Two came up out of that ruin, she said, only her watchman swore he counted three. Find the third. Bring it back or put it down.', 'I had you the first night. Prints come up the stair, down the road, in at the tavern door. They get fainter all the way, and then there you are with clean boots.');
      const c = await d.choose(who, 'So now you know what you are, and I know. Question is what I do about the job.', [
        { id: 'job', text: 'You could have done it any night this week.' }, { id: 'offer', text: 'If I turn into something, I’d want it to be you.' },
        ...only(ready(w, 'grukka'), { id: 'kiss', text: 'Then I’m caught. What do you do with things you catch?', tone: 'flirt' }),
      ]);
      if (c.id === 'job') { w.regard('grukka', 1); await d.say(who, 'I could. I kept thinking I’d just see what you did next.'); }
      if (c.id === 'offer') { w.flag('grukka-oath'); w.regard('grukka', 2); await d.say(who, 'That’s the best thing anyone’s asked me. All right. If you go bad, I’ll be quick, and I’ll be sorry.'); }
      if (c.id === 'kiss') { await d.say(who, 'Depends. Some I let go. Some I follow for a while, because I like how they move.'); if (await together(d, w, 'grukka')) await d.say(null, 'She throws the purse over the edge of the world without looking to see where it lands. Much later she puts her ear against your chest, listens, frowns, and moves it an inch to the left, as if she might only have the wrong spot.'); }
      else await d.say(null, 'She takes the purse back, weighs it, and drops it in the fire. Coins don’t burn. She seems to feel it’s the thought that counts.');
    },
    async (d, w) => {
      const who = as('grukka');
      if (w.bond('grukka').heart === 'together') { await d.say(who, 'I found your tracks.', 'This morning, by the water. One print, half a heel. I looked at it for an hour.'); await d.say(null, 'She holds your face in both hands, like something she’s about to let go into the woods.'); await d.say(who, 'You’re getting heavier. Somebody’s holding on to you. I think it’s me.'); w.regard('grukka', 1); return; }
      if (w.has('cause')) { await d.say(who, 'Your list. I want to know who’s on it. A hunt needs a reason for each one. If it hasn’t got that, it’s only weather.'); const c = await d.choose(who, 'So. Give me the reason.', [{ id: 'coming', text: 'Only the ones who have it coming, as far as I can manage.' }, { id: 'sum', text: 'The reason is forty-one thousand people. It’s the same for all of them.' }]); w.regard('grukka', c.id === 'coming' ? 2 : -2); await d.say(who, c.id === 'coming' ? 'As far as you can manage. Good. I’d have known if you’d said all of them.' : 'Then you’re not hunting. You’re raining.'); return; }
      await d.say(who, w.trusts('grukka') ? 'Whatever’s driving that train has never been hunted. I can tell, the way it rings its bell. Tomorrow should be good.' : 'Tomorrow, stay where I can see you.');
    },
  ],

  pip: [
    async (d, w) => {
      const who = as('pip');
      await d.say(null, 'Pip has laid out a row of small objects on a cloth. Two of them are yours. One of them is a doorknob.');
      const c = await d.choose(who, 'Before you say anything, I was about to give them back. It’s the about-to that people never credit.', [
        { id: 'knob', text: 'Why the doorknob?' }, { id: 'back', text: 'All of it, Pip.' }, ...flirt(w, 'pip', 'You could just ask, you know. You might get more than a doorknob.'),
      ]);
      if (c.id === 'knob') { w.regard('pip', 2); await d.say(who, 'I grew up outside a lot of doors. I thought if I had the knob, they couldn’t really shut it.', 'That was meant to be funny. It was funnier in my head.'); }
      if (c.id === 'back') { await d.say(null, 'He gives it back. He starts to say something, and puts his hand flat over his breast pocket, and doesn’t.'); w.regard('pip', -1); }
      if (c.id === 'flirt') { spark(w, 'pip'); await d.say(who, 'I, ah. What? No, I heard you. I just want to stand here a second while it’s still happening.'); }
    },
    async (d, w) => {
      const who = as('pip');
      if (w.bond('pip').regard < 1) { await d.say(null, 'He sees you coming, goes to say something, and folds a small stiff card back into his pocket.'); await d.say(who, 'Nothing. It’ll keep.'); return; }
      await d.say(who, 'I’ve got to give you something, and I want you to know I tried to give it back four times.');
      w.flag('ticket');
      await d.say(null, 'It’s a ticket. Farragut North to Thornwood. 8:47. One way. On the back, in handwriting you’d know anywhere, because it’s yours, it says DON’T FALL ASLEEP.');
      await d.say(who, 'It was in your pocket that first night. I’ve picked a lot of pockets and I’ve never had one be cold inside.');
      if (!w.has('badge-used')) { w.flag('badge'); await d.say(who, 'While I’m being good. This, too. I took it off a nail in the toll-house when I was nine. It says RELIEF on it.', 'I thought it was treasure. I think it was somebody’s turn.'); }
      const c = await d.choose(who, 'Are you angry? You can be angry. I’d understand it better.', [{ id: 'no', text: 'You carried it so I wouldn’t have to. Thank you.' }, { id: 'yes', text: 'You knew what I was, and you let me find out from a stranger.' }, ...only(ready(w, 'pip'), { id: 'keep', text: 'Fold his hand shut around the ticket. “Keep it. Then I can’t use it.”', tone: 'flirt' })]);
      if (c.id === 'no') { w.regard('pip', 2); await d.say(who, 'Oh. That’s not. I’d prepared for the other one.'); }
      if (c.id === 'yes') { w.regard('pip', -1); await d.say(who, 'Yes. I did that. I kept thinking there’d be a nice moment for it.'); }
      if (c.id === 'keep') { if (await together(d, w, 'pip')) await d.say(null, 'He laughs, and it goes wrong halfway, and you’re holding him. Nobody has ever trusted him with anything on purpose. Late that night he turns out his pockets, every one, into your hands, and then he hasn’t got anything left to hide behind.'); }
      await plea(d, w, 'pip', 'One more. That list of yours. Everything I ever took, somebody could get another. Name me one you’re going to take where that’s true, and I’ll shut up.', 'No. I didn’t think you’d have one.');
    },
    async (d, w) => {
      const who = as('pip');
      if (w.bond('pip').heart === 'together') { await d.say(who, 'I still have your ticket. I check it every hour. I’ve stolen from dukes, and I’ve never been so frightened of losing something.'); await d.say(who, 'When those doors open tomorrow I’m going to have your sleeve. You won’t feel it. I’m very good.'); w.regard('pip', 1); return; }
      if (w.ours('fizzwick') && w.once('pip-fizz')) {
        await d.say(who, 'Can I ask you a thing about Fizzwick? We did a job once, he and I. The coronation. He was meant to be the distraction, and he was so good I forgot to steal anything. I just stood there and watched.');
        const c = await d.choose(who, 'I left without saying goodbye. That was four years ago. He’s never mentioned it. He never stops talking, and he’s never mentioned it.', [{ id: 'go', text: 'He’s right there, Pip. Go and say it now.' }, { id: 'no', text: 'Leave it. It might be a kindness.' }]);
        if (c.id === 'go') { w.flag('pip-and-fizz'); w.regard('pip', 2); w.regard('fizzwick', 2); await d.say(null, 'You watch it from across the fire. Pip talks to his own shoes. Fizzwick, for the first time since you’ve known him, doesn’t say a word. Then he moves over on the log.'); } else await d.say(who, 'Yes. Probably. Yes.');
        return;
      }
      await d.say(who, 'I’ve been counting exits. There’s one. I don’t love that.');
    },
  ],

  fizzwick: [
    async (d, w) => {
      const who = as('fizzwick');
      if (w.has('clan-slain')) {
        await d.say(null, 'He’s writing. He doesn’t stop when you sit down.');
        const c = await d.choose(who, 'I need a word that rhymes with “Dreg.” Everything I’ve got is funny.', [{ id: 'sit', text: 'Sit with him until he finds one.' }, { id: 'who', text: 'Tell me who he was. Put that in.' }, { id: 'move', text: 'It was a fight. People die in them.' }]);
        w.regard('fizzwick', c.id === 'move' ? -2 : 2);
        if (c.id === 'sit') await d.say(null, 'It takes most of an hour. He never does find one. He leaves the line open.');
        if (c.id === 'who') await d.say(who, 'He was an idiot. He was so kind. He once walked nine miles to give back a hat, and it was the wrong hat.');
        if (c.id === 'move') await d.say(who, 'Yes. Thank you. That scans, actually.');
        return;
      }
      await d.say(who, 'I’m doing the ballad. You’re in it! You’re in a lot of it. How do you feel about the word “doomed”?');
      const c = await d.choose(who, 'It’s that or “plumed,” and you’re not wearing a hat.', [{ id: 'doomed', text: 'Doomed is fine, if it’s got a good tune.' }, { id: 'true', text: 'Just write what happens.' }, ...flirt(w, 'fizzwick', 'What rhymes with “come and sit over here”?')]);
      if (c.id === 'doomed') { w.regard('fizzwick', 2); await d.say(who, 'Oh, it’s got a tune. I keep dreaming it. Two notes, going down. It wants to be a longer song than it is.'); }
      if (c.id === 'true') { w.regard('fizzwick', 1); await d.say(who, 'What happens! Do you know how long that takes?'); }
      if (c.id === 'flirt') { spark(w, 'fizzwick'); await d.say(null, 'There’s a pause. It’s the first one you’ve ever heard from him.'); await d.say(who, '“Have some beer.” “Have no fear.” “I think I’ve gone red to the ear.” I could do this all night. I’m going to stop. I’m going to come and sit over there.'); }
    },
    async (d, w) => {
      const who = as('fizzwick');
      await d.say(who, 'I finished the tune. The two notes. I finished it and I haven’t played it, because when I got to the end, every door in this place moved.');
      w.flag('song');
      const c = await d.choose(who, 'I think it’s what it plays when it gets where it’s going. I think nobody’s ever heard the end of it. What do I do with that?', [
        { id: 'keep', text: 'Keep it. Play it when I ask you to.' }, { id: 'burn', text: 'Forget it. Some songs shouldn’t have an ending.' },
        ...only(ready(w, 'fizzwick'), { id: 'play', text: 'Play it to me, very quietly, with your hand over the strings.', tone: 'flirt' }),
      ]);
      if (c.id === 'keep') { w.regard('fizzwick', 2); await d.say(who, 'On cue! I’ve waited my whole life for somebody to give me a cue.'); }
      if (c.id === 'burn') { w.flag('song-forgotten'); w.regard('fizzwick', -1); await d.say(who, 'You can’t forget a tune. You can only be rude to it.'); }
      if (c.id === 'play') { if (await together(d, w, 'fizzwick')) await d.say(null, 'He plays it with no sound at all, and you watch his fingers, and that’s how you learn it. He talks in his sleep, of course. It’s mostly your name, trying out different rhymes.'); }
      await plea(d, w, 'fizzwick', 'I’ll sing about the nineteen, if you do it. But I’ll sing it with them in it, every one, by name. Do you still want it sung?', 'Right. I’ll need a longer tune.');
    },
    async (d, w) => {
      const who = as('fizzwick');
      if (w.bond('fizzwick').heart === 'together') { await d.say(who, 'I’ve written three endings. In one, you get off the train. In one, I get on it.', 'I’m not telling you the third one, because it’s the one where we’re old, and it’s boring, and nothing happens in it, and I’ve read it about forty times.'); w.regard('fizzwick', 1); return; }
      await d.say(who, 'I’ve got everything but the last verse. No pressure! Only, I’ve noticed people in ballads never ask how it’s going, and I think that’s where they go wrong.');
      const c = await d.choose(who, 'So. How’s it going?', [{ id: 'bad', text: 'Badly. I’m glad you’re here.' }, { id: 'fine', text: 'Write that I was brave.' }]);
      w.regard('fizzwick', 1); await d.say(who, c.id === 'bad' ? 'That’s going in. That’s the best line in it, and you just said it.' : 'I’ll write that you asked me to.');
    },
  ],

  ilyrene: [
    async (d, w) => {
      const who = as('ilyrene');
      await d.say(null, 'Ilyrene is measuring the taxi. She’s found that it’s four inches longer on the inside, and she’s so happy that it’s hard to look at directly.');
      const c = await d.choose(who, 'Do you know what they said, when they expelled me? They said I was “premature.”', [
        { id: 'right', text: 'You were right, though.' }, { id: 'cost', text: 'What did being right cost you?' }, ...flirt(w, 'ilyrene', 'I could listen to you be right all night.'),
      ]);
      if (c.id === 'right') { w.regard('ilyrene', 1); await d.say(who, 'Yes. I’d hoped it would feel like more.'); }
      if (c.id === 'cost') { w.regard('ilyrene', 2); await d.say(null, 'She puts the tape measure away. It takes her longer than it should.'); await d.say(who, 'A student. Not a dead one. One who told the truth to the committee because I’d taught her to. I haven’t written to her. I’ve drafted it.'); }
      if (c.id === 'flirt') { spark(w, 'ilyrene'); await d.say(who, 'All night? I’d need to see your methodology.', 'That was a joke. I make about one a year. You were there for it.'); }
    },
    async (d, w) => {
      const who = as('ilyrene');
      await d.say(who, 'I have to correct something. The Conductor’s names. They were mine. He got them out of my thesis.', 'I read them first. Eleven years ago, in a lecture hall, to show it was safe. A door opened about this wide. There were people behind it, standing up. One of them asked me if this was her stop.');
     
      const c = await d.choose(who, 'I shut it. I said it was a trick of the light. I’ve told that story as the day I was proved right.', [
        { id: 'now', text: 'You were frightened. What will you do now you’re not?' }, { id: 'blame', text: 'Then every one of these doors is yours.' },
        ...only(w.has('cause'), { id: 'finish', text: 'Then help me get her to her stop.', why: 'The nineteen seats' }), ...only(ready(w, 'ilyrene'), { id: 'near', text: 'Take her hand and count the fingers. “Five. I checked.”', tone: 'flirt' }),
      ]);
      if (c.id === 'now') { w.regard('ilyrene', 2); await d.say(who, 'I’m still frightened. But I’d like to hold it open this time, and answer her question.'); }
      if (c.id === 'blame') { w.regard('ilyrene', -1); await d.say(who, 'Yes. That’s the conclusion. I was hoping you’d find a mistake.'); }
      if (c.id === 'finish') { w.flag('ily-sum'); w.regard('ilyrene', 2); await d.say(who, 'I’ve been over it every night. It’s monstrous, and it checks. I’d rather be monstrous and tell the truth than do what I did last time.'); }
      if (c.id === 'near') { await d.say(null, 'She looks at your hand and hers for so long that you begin to worry.'); if (await together(d, w, 'ilyrene')) await d.say(null, 'It turns out she takes the hat off. It turns out she’s funny in the dark. Toward morning she tells you, very seriously, that she’d like to repeat the experiment, because one result isn’t proof of anything.'); }
    },
    async (d, w) => {
      const who = as('ilyrene');
      if (w.bond('ilyrene').heart === 'together') { await d.say(who, 'I did a proof about you. I know. I know. But the line only carries people nobody is holding on to. It’s in the third lemma. I’d thought that was a rounding error.'); await d.say(who, 'You were alone when you got on. You aren’t now. I believe that changes the answer, and I’ve never wanted so badly to be right.'); w.flag('hands'); w.regard('ilyrene', 1); return; }
      await d.say(who, 'I’ve worked something out. The line only carries people nobody’s holding on to. If somebody puts a hand in the door, and means it, it can’t close.', 'I don’t know how many hands. More than one. It’s a heavy door.');
      w.flag('hands');
      const c = await d.choose(who, 'I thought you should have that before tomorrow. It isn’t a kindness. It’s a result.', [{ id: 'both', text: 'It can be both.' }, { id: 'yours', text: 'Would yours be one of them?' }]);
      w.regard('ilyrene', 1); await d.say(who, c.id === 'both' ? 'Hm. I’ll need a control group.' : w.trusts('ilyrene') ? 'Yes. That’s what I came over to say. I got lost in the lemma.' : 'Ask me tomorrow. I’d like to say yes and have it be true.');
    },
  ],
};

/** The truth about the bridge, said out loud. It goes better if she says it herself, and best if he trusts you. */
export async function confession(d: Director, w: World, secondhand = false) {
  const maren = as('maren'), brannoch = as('brannoch');
  w.flag('bridge-told');
  if (!secondhand) { await d.say(null, 'She walks straight across the camp to him, like somebody walking out onto a bridge. You can’t hear it. You can see how little she uses her hands.'); }
  else if (w.ours('maren')) await d.say(maren, 'It’s true. It was my voice. I should have been the one to tell you that, too.');
  await d.say(brannoch, 'Red scarf.');
  if (w.ours('maren')) await d.say(maren, 'She wasn’t screaming. She’d picked up somebody’s child. I thought you’d want to know, and I thought you’d want to kill me, and I couldn’t work out which to do first.');
  const kind = w.bond('brannoch').regard + (secondhand ? 0 : 2);
  if (kind >= 3) { w.regard('maren', secondhand ? 0 : 2); await d.say(brannoch, 'I’ve hated whoever it was for five years. I’d a face for him and all. He’d a beard.', 'Sit down, lass. I’m not done being angry. I’d just rather do it with somebody who was there.'); w.flag('bridge-forgiven'); w.did('Maren and Brannoch know the truth about the bridge, and they sat down together.'); }
  else { await d.say(brannoch, 'I can’t sit at a fire with her. I’m sorry. I’ll mind the Kettle, and I’ll mind that poor lad, and if you see my wife, tell her I’m late.'); w.part('brannoch', 'gone'); w.did('Brannoch learned about the bridge, and walked home.'); }
}

/** The last night is the last chance to say it. */
const LAST_NIGHT: Record<Mate, { ask: string; yes: string; no: string; after: string }> = {
  maren: { ask: 'Last quiet night, by the feel of it. You could sit. If you wanted.', yes: 'Sit down next to her, and stay there.', no: 'Get some sleep, Maren.', after: 'She puts her head on your shoulder with great care, as if it might go off. Neither of you says anything until morning, or whatever it is they have here.' },
  brannoch: { ask: 'I’ve been practicing something to say to you. I tried it out on the fire. It went better with the fire.', yes: 'Take his hand. “Say it to me.”', no: 'Save it for Hessa, Brannoch.', after: 'He says it. It takes him three goes. It’s about soup, on the face of it, and it’s the kindest thing anybody has said to you, alive or dead.' },
  grukka: { ask: 'I’ve been downwind of you for a week, waiting to see if you’d come closer. You’re slow.', yes: 'Come closer.', no: 'Stay where you are.', after: 'She laughs into your neck. She smells of woodsmoke and cold iron. She sleeps with one hand closed around your wrist, on the place where there ought to be a pulse.' },
  pip: { ask: 'I’ve got one thing left that I haven’t shown you. It’s not in a pocket. That’s a bit of a problem, for me.', yes: 'Put your hand flat on his chest. “I know where it is.”', no: 'Whatever it is, give it back.', after: 'He’s very quiet, and then he isn’t. In the morning you find that he’s sewn a button back on your coat. You hadn’t noticed that it was missing. He had.' },
  fizzwick: { ask: 'I’ve run out of things to say. I want you to know how serious that is.', yes: 'Kiss him, before he thinks of something.', no: 'Enjoy the quiet, Fizzwick.', after: 'He thinks of something about an hour later, sitting bolt upright. It’s your name, and he’s found the rhyme. He won’t tell you what it is.' },
  ilyrene: { ask: 'I’ve a hypothesis that I’d like to test tonight, because I may not get another chance, and it isn’t about the line.', yes: 'Take her hat off, and put it somewhere safe.', no: 'Let’s stick to the line.', after: 'She’s thorough. She’s also shaking, a little, until you’re both laughing. “Significant,” she says to the dark, much later. “I’d call that significant.”' },
};
export async function lastNight(d: Director, w: World, m: Mate) {
  const l = LAST_NIGHT[m], who = as(m), c = await d.choose(who, l.ask, [{ id: 'near', text: l.yes, tone: 'flirt' }, { id: 'no', text: l.no }]);
  if (c.id === 'near') { if (await together(d, w, m)) await d.say(null, l.after); return; }
  w.heart(m, 'over'); await d.say(null, `${firstName(m)} nods, two or three times more than anybody needs to, and goes to look at the edge of the platform.`);
}
