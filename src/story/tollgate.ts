import { THORNWOOD_STEPS } from '../world/scenes';
import { BOONS } from '../rules/boons';
import type { Cast } from '../rules/monster';
import type { Hotspot } from '../game/explore';
import type { Chapter, Director, Speaker } from './director';
import { DREG, EDE, HOB, NETTLE, VANE, VELL, VOICE, VOLUNTEERS, as, battle, chorus, only, recruit, spoken } from './people';
import { type Mate, type World, firstName } from './world';

/** The Conductor comes first, because he is the one to stop. */
const CONGREGATION: Cast[] = [{ id: 'rift-adept', name: VELL.name, look: VELL.look }, { id: 'cultist' }, { id: 'skeleton-guard' }, { id: 'skeleton-guard', round: 2 }];
/** What the old road sends when somebody tries to use it without paying. */
const COLLECTORS: Cast[] = [{ id: 'skeletal-champion' }, { id: 'rift-adept', name: VELL.name, look: VELL.look, guest: true }, { id: 'skeleton-guard' }, { id: 'skeleton-guard', round: 2 }, { id: 'skeleton-guard', round: 3 }];
const COUSINS: Cast[] = [{ id: 'goblin-warrior', name: DREG.name }, { id: 'wolf' }, { id: 'goblin-warrior', ...NETTLE }];
const RISEN: Cast[] = [{ id: 'skeleton-guard' }, { id: 'zombie-shambler' }, { id: 'skeleton-guard' }, { id: 'zombie-shambler', round: 2 }];

const HOST = { id: 'hob', label: HOB.name, at: { x: 9, y: 1 }, look: HOB.look, facing: { x: 9, y: 6 } };
const WARDEN = { id: 'vane', label: VANE.name, at: { x: 15, y: 5 }, look: VANE.look, facing: { x: 5, y: 9 } };
const TERN: Required<Speaker> = { name: 'Warden Tern', look: { ...VANE.look, cape: false, skin: '#e0a878', hair: '#4a2f22', features: ['beard'] } };
const PATIENT = { id: 'tern', label: 'The tapping spoon', at: { x: 2, y: 6 }, look: TERN.look, facing: { x: 2, y: 5 } };
const BAR = {
  maren: { id: 'maren', label: 'A soldier drinking alone', at: { x: 11, y: 6 }, look: as('maren').look, facing: { x: 9, y: 6 } },
  brannoch: { id: 'brannoch', label: 'A dwarf by the fire', at: { x: 2, y: 5 }, look: as('brannoch').look, facing: PATIENT.at },
  grukka: { id: 'grukka', label: 'An orc watching the door', at: { x: 17, y: 11 }, look: as('grukka').look, facing: { x: 4, y: 9 } },
  pip: { id: 'pip', label: 'Somebody under a table', at: { x: 10, y: 11 }, look: as('pip').look, facing: { x: 5, y: 9 } },
} as const satisfies Partial<Record<Mate, Hotspot>>;

const ASIDES: Partial<Record<Mate, (d: Director, w: World) => Promise<void>>> = {
  async maren(d, w) {
    const who = as('maren');
    await d.say(null, 'She has a shield propped on the chair across from her, so nobody will sit in it. There’s a dent in the rim the shape of somebody’s helmet.');
    const c = await d.choose(who, 'If you’re about to ask me about the siege, the answer is it wasn’t one.', [
      { id: 'what', text: 'Then what was it?' }, { id: 'drink', text: 'I was about to ask if that chair was taken.' },
      ...only(w.is('warrior') || w.is('fighter'), { id: 'salute', text: 'Say nothing. Move the shield, sit, and put your back to the wall like she has.', why: 'You’ve stood a watch' }),
    ]);
    if (c.id === 'what') { await d.say(who, 'A night and a morning on a bridge. A siege has an end where somebody wins.'); }
    if (c.id === 'drink') { await recruit(d, w, 'maren'); w.regard('maren', 1); await d.say(who, 'It is. It’s got a shield in it.', 'Fine. That was funny. Are you going up the north road? I’m going up the north road.'); return; }
    if (c.id === 'salute') { await recruit(d, w, 'maren'); w.regard('maren', 2); await d.say(null, 'You drink for a while. It’s the best conversation she’s had in a year.'); await d.say(who, 'All right. North road. I’ll take the front.'); return; }
    const ask = await d.choose(who, 'Vane asked me to go up there. I said I’d think about it. I’ve been thinking about it since noon.', [{ id: 'come', text: 'Think about it on the way. We could use a shield.' }, { id: 'no', text: 'Then I’ll leave you to it.' }]);
    if (ask.id === 'come') { await recruit(d, w, 'maren'); await d.say(who, 'That’s a terrible argument. Let me get my helmet.'); }
  },
  async brannoch(d, w) {
    const who = as('brannoch');
    await d.say(null, 'A dwarf with a smith’s forearms is feeding broth to a man in a Warden’s coat. The man isn’t looking at the spoon, or the dwarf, or the room.');
    await d.say({ ...TERN, to: who }, 'Doors closing. Doors closing. Doors closing.');
    const c = await d.choose(who, 'Six went down, and he came up with one other. They were gone an afternoon, by our reckoning, and he’s got a month of beard.', [
      { id: 'treat', text: 'Let me look at him.', check: { skill: 'medicine', dc: 14 } }, { id: 'pray', text: 'Has praying helped?' }, ...only(w.is('cleric'), { id: 'share', text: 'Kneel and take the other hand.', why: 'You serve too' }),
    ]);
    if (c.passed) { w.regard('brannoch', 1); await d.say(null, `${c.by!.name} looks him over. No wound, no fever. His pupils are wide open, like a man who has been a long time in the dark. There’s a groove worn in his palm, the kind you get from holding on to a rail.`); }
    else if (c.passed === false) await d.say(null, 'He’s in one piece. That’s as much as you can swear to.');
    if (c.id === 'pray') await d.say(who, 'Korrin? He says keep the spoon moving. He’s a practical god.');
    if (c.id === 'share') await d.say(who, 'Ah. You’ve done this before. Good. It’s mostly being here, isn’t it.');
    await d.say(who, 'I had a wife who’d have been better at this. Hessa. She was on the wrong side of the bridge the night it shut. Five years, and I still save up things to tell her.');
    const ask = await d.choose(who, 'I’d like to see what did this to him. I’ve a hammer, and I’m told I’m a comfort.', [{ id: 'come', text: 'Come with us.' }, { id: 'sorry', text: 'I’m sorry about Hessa. Come with us, if you can leave him.' }, { id: 'no', text: 'He needs you more than we do.' }]);
    if (ask.id === 'no') { await d.say(who, 'Aye. Maybe so.'); return; }
    await recruit(d, w, 'brannoch'); w.regard('brannoch', ask.id === 'sorry' ? 2 : c.id === 'share' ? 1 : 0);
    await d.say(who, 'Hob will mind him. Hob’s got a gentle hand for a man who waters the ale.');
  },
  async grukka(d, w) {
    const who = as('grukka');
    await d.say(null, 'She’s been looking at you since you walked in. Not at your face. At the floor behind you.');
    const c = await d.choose(who, 'Wet night. Mud to the ankle, all the way down the hill.', [
      { id: 'yes', text: 'It is. Is there a point?' }, { id: 'boots', text: 'Look at your own boots.' }, ...only(w.is('hunter') || w.is('ranger'), { id: 'track', text: 'You’re reading a trail. Whose?', why: 'You track too' }),
    ]);
    if (c.id === 'boots') await d.say(null, 'They’re clean. You hadn’t noticed. You must have wiped them.');
    if (c.id === 'track') { w.regard('grukka', 1); await d.say(who, 'Good eye. I’m not saying yet. It’s a strange one, and I don’t like to talk about a trail before I’ve seen the end of it.'); }
    else await d.say(who, 'Always a point. Not always my turn to make it.');
    await d.say(who, 'I’m on a job. Six Wardens went into that ruin. I’m paid to find what came out.');
    const ask = await d.choose(who, 'So I’ll be going where you’re going, I think.', [{ id: 'come', text: 'Then walk with us, where I can see you.' }, { id: 'share', text: 'Two hunts on one road. We’d eat better together.' }, { id: 'no', text: 'I’d rather you didn’t.' }]);
    if (ask.id === 'no') { await d.say(who, 'I know.'); return; }
    await recruit(d, w, 'grukka'); if (ask.id === 'share') w.regard('grukka', 1);
    await d.say(who, ask.id === 'come' ? 'Same reason I’m saying yes.' : 'Ha. I’ll cook. You people boil things.');
  },
  async pip(d, w) {
    const who = as('pip');
    await d.say(null, 'You lift the tablecloth. A halfling looks up at you with the calm of a man who lives here now.');
    const c = await d.choose(who, 'I dropped something. You dropped something. Somebody dropped something, and I’ve got it, is the main thing.', [
      { id: 'catch', text: 'That’s my purse.', check: { skill: 'thievery', dc: 14 } }, { id: 'buy', text: 'Keep it. What’s your name?' }, ...only(w.is('criminal') || w.is('rogue'), { id: 'pro', text: 'Left pocket, two fingers, on the turn. Nicely done.', why: 'You know the trade' }),
    ]);
    if (c.passed) await d.say(null, `${c.by!.name} takes it back out of his sleeve before he’s finished the sentence. He looks delighted.`);
    else if (c.passed === false) await d.say(null, 'He gives you a purse. It isn’t yours, but it’s heavier than yours was, so you leave it there.');
    if (c.id === 'pro') { w.regard('pip', 2); await d.say(who, 'Oh, you’re lovely. Nobody ever appreciates the turn.'); }
    if (c.id === 'buy') { w.regard('pip', 1); await d.say(who, 'Pip. Pip Underlark. Now I feel terrible. Here. No, take it. This has ruined my evening.'); }
    if (c.id === 'catch') await d.say(who, 'Pip Underlark. I’ve never stolen anything. Things follow me home.');
    await d.say(null, 'He’s given everything back. You’re nearly sure of that. There’s an odd flat look in his eye for a second, as if one of the things was strange.');
    const ask = await d.choose(who, 'Listen, are you going up to the toll-house? I grew up near there. I know the way in, the way out, and which steps lie to you.', [{ id: 'come', text: 'You’re hired. Walk in front.' }, { id: 'no', text: 'Not with those hands.' }]);
    if (ask.id === 'no') { await d.say(who, 'They’re very good hands. You’ll see.'); return; }
    await recruit(d, w, 'pip'); await d.say(who, 'In front! Brave and wise. This’ll be a lovely funeral.');
  },
};

export const TOLLGATE: Chapter[] = [
  {
    id: 'kettle', title: 'The Bell at Thornwood', place: 'Tollgate',
    lead: (w) => w.has('briefed') ? 'Take the north road when you’re ready to leave.' : 'Ask Warden Vane about the notice on the door.',
    async play(d, w) {
      await d.scene('tavern');
      const patrons = () => Object.values(BAR).filter(p => w.bond(p.id).standing === 'unmet');
      await d.crowd([HOST, WARDEN, PATIENT, ...patrons()]);
      await d.showObject('maren-shield', w.bond('maren').standing === 'unmet');
      await d.cue('bell');
      await d.say(null, 'The Copper Kettle, an hour past closing. Nobody has gone home, because going home means walking past the north road.', 'You’ve lost two nights. The only thing you remember is a bell. It rings again now, up on the north road.');
      await d.look({ x: 17, y: -1 }, 0.48);
      await d.say(null, 'You came in for the notice on the door. It says WORK, and under that, in different handwriting, PLEASE. Someone has drawn a bell at the bottom.');
      await d.look({ x: 9, y: 7 });
      if (w.tale.letter) {
        await d.say(HOB, `That envelope you’re carrying. It says “${w.tale.letter.to}” on the front and “if undelivered, try the taxi” on the back. I’ve looked it up. It’s a sort of carriage.`);
        w.did(`You brought a letter for ${w.tale.letter.to} to Tollgate.`);
      }
      const talked = new Set<string>();
      for (;;) {
        const briefed = w.has('briefed');
        const people = patrons().map(p => ({ ...p, done: talked.has(p.id) }));
        const spot = await d.roam([
          HOST, { ...WARDEN, ...(!briefed && { purpose: 'lead' as const }) }, ...people,
          { ...PATIENT, done: !briefed || w.has('tern-knock') },
          ...(briefed ? [{ id: 'road', label: 'Take the north road', purpose: 'exit' as const, at: { x: 18, y: 3 } }] : []),
        ]);
        if (ASIDES[spot as Mate]) {
          talked.add(spot);
          await ASIDES[spot as Mate]!(d, w);
          if (spot === 'maren' && w.ours('maren')) await d.showObject('maren-shield', false);
          await d.gather();
          continue;
        }
        if (spot === 'tern') {
          await d.say(TERN, 'Doors closing. Doors closing.');
          await d.cue('knock');
          await d.say(null, 'The man by the fire taps his spoon against the bowl. Two short knocks. A long scrape. When you tap it back, he looks straight at you.');
          w.flag('tern-knock');
          w.did('Warden Tern asked you to check the loose stone under the bell at Thornwood for Coyle’s whistle.');
          await d.say(TERN, 'That’s how we used to wake the next watch. Coyle and me. Six of us went down. I got back. He didn’t.', 'His whistle’s in the arch at Thornwood. Loose stone under the bell. Would you take it to his brother? He’s a Warden too.');
          continue;
        }
        if (spot === 'road') {
          if (w.beside.length) return;
          const sure = await d.choose(null, 'The road is dark and there’s nobody beside you. There are people in here who would come if you asked.', [{ id: 'stay', text: 'Ask around first.' }, { id: 'go', text: 'Go alone.' }]);
          if (sure.id === 'go') return;
          continue;
        }
        if (spot === 'hob') {
          if (!w.once('hob')) { await d.say(HOB, 'Still here, still free. That offer won’t survive the morning, and I’m not sure about the rest of us.'); continue; }
          await d.say(HOB, 'You again! Sit anywhere. You had the ale last night, didn’t you, and you never touched it.', 'Talk to the Warden about the notice, she’s got the purse. I’ve just got the ale, and tonight it’s free, which should tell you something.');
          const c = await d.choose(HOB, 'Folk who go up there come back wrong, or they come back with things. My cousin came back with this.', [{ id: 'look', text: 'Study the thing.', check: { skill: 'society', dc: 15 } }, { id: 'ask', text: 'Come back how, exactly?' }]);
          if (c.id === 'ask') await d.say(HOB, 'Talking about a river with a roof on it. Lights that never gutter. He says he waited an hour for a carriage and when it came it was full, so he waited for the next one. He seemed more upset about that than anything.');
          else if (c.passed) await d.say(null, `${c.by!.name} turns it over. It’s a card, stiff as bone and light as a leaf, printed on both sides without one brushstroke. It isn’t enchanted. Somebody made thousands of these, and that is the frightening part.`);
          else await d.say(null, `${c.by!.name} turns it over. A stiff bright card. It smells faintly of pretzels.`);
          continue;
        }
        if (briefed) { await d.say(VANE, 'North road, lanterns on your left. I’d come with you, but then who’d be left to write to your families?'); continue; }
        await d.say(VANE, 'The Toll-House at Thornwood has a bell. It hasn’t had a rope in ninety years. Three nights running it has rung on the hour.', 'There are goblins camped on the ruin and robed folk going in underneath it. The goblins are the ones I understand.');
        const c = await d.choose(VANE, 'Fifty silver to find out who’s ringing it, and make them stop.', [{ id: 'yes', text: 'We’ll go now, while they’re not expecting us.' }, { id: 'press', text: 'If it’s worth fifty, it’s worth telling us the rest.', check: { skill: 'diplomacy', dc: 15 } }, { id: 'lean', text: 'You already sent someone. What happened to them?', check: { skill: 'intimidation', dc: 15 } }]);
        if (c.passed) {
          w.flag('vane-truth');
          await d.say(VANE, 'Six of mine went down. Two came up. They’d been gone an afternoon, and they swore it was a month.', 'One of them won’t stop saying two words. I had them written down in case they were a spell. “Doors closing.”');
          await d.say(null, 'She stops there, one sentence short of the end. You both notice.');
        } else if (c.passed === false) await d.say(VANE, 'I’ve told you what I’m paying you to know.');
        w.flag('flasks'); w.flag('briefed'); w.earn(25);
        await d.say(VANE, 'Half now. The other half when it stops. There’s a flask each, from my own stores, so drink them, don’t save them.', 'If you hear a chime, don’t answer it. And if you’d like to know what’s up there, try the man tapping his spoon by the fire.');
      }
    },
  },
  {
    id: 'thornwood', title: 'Thornwood Ruin', place: 'The north road',
    lead: w => !w.has('phone') ? 'Find out who’s ringing the bell at Thornwood.'
      : w.has('thornwood-chest') ? 'Take the stairs under the arch.'
      : 'Check the chest beside the barrel before you take the stairs under the arch.',
    async play(d, w) {
      const fizz = as('fizzwick');
      await d.scene('ruin', 'dusk');
      await d.look({ x: 12, y: 9.5 }, 0.66);
      await d.say(null, 'The watchpost has been a ruin longer than it was a watchpost. A bell hangs in the last arch. As Vane said, there’s no rope.');
      const byBox = () => d.crowd([{ id: 'fizzwick', look: fizz.look, at: { x: 14, y: 9 }, facing: { x: 13, y: 6 } }]);
      await byBox();
      await d.meet(COUSINS);
      await d.look({ x: 14.5, y: 8.5 }, 1.15);
      await d.say(null, 'Goblins, by the far wall, arguing over something that glows. The one in the good coat is waving his arms beside a crate. He’s losing.');
      await d.say(fizz, 'It’s not a demon! It’s not an egg! Dreg, take it OUT of your mouth!');
      await chorus(d, w, { pip: 'Oh no. Oh, I know him. Is there a way to do this where he doesn’t see me?', maren: 'Three and a wolf. They haven’t looked up once.', brannoch: 'That’s a family argument, that is. I’d know one anywhere.', grukka: 'They’ve been here a month. That’s a cook fire, not a war camp.' });
      const c = await d.choose(null, 'They haven’t seen you yet.', [
        { id: 'fight', text: 'Hit them while they argue.', tone: 'blood' },
        { id: 'talk', text: 'Hail them. Goblins hate a mystery as much as anyone.', check: { skill: 'diplomacy', dc: 14 } },
        { id: 'scare', text: 'Tell them the bell is ringing for them.', check: { skill: 'deception', dc: 15 } },
        ...only(w.is('goblin'), { id: 'kin', text: 'Ask, in Goblin, whose turn it is to hold it.', why: 'They’re your people' }),
      ]);
      const friends = c.id === 'kin' || (c.id === 'talk' && !!c.passed), fled = c.id === 'scare' && !!c.passed;
      if (friends || fled) {
        if (friends) w.flag('goblin-friends');
        if (friends) {
          w.judged({ brannoch: 1, maren: 1, pip: 1 });
          await d.say(DREG, 'Nettle found it! It was on the stairs! It knows what time it is!');
          await d.say(null, 'You’re passed a slab of black glass the size of a palm. It lights when you touch it. It says 8:47 and, under that, NO SERVICE.');
        } else {
          w.judged({ pip: 1, brannoch: -1 });
          await d.say(null, 'There’s a silence. Then there are no goblins, and a wolf looking embarrassed about it, and then no wolf. The one in the good coat hasn’t moved.');
          await d.say(fizz, 'That was wonderful. The pause before “for you”! Who writes your material?');
        }
        await d.look({ x: 12, y: 9.5 }, 0.66);
        await d.cue('bell');
        await d.say(null, 'Over your heads, with no rope and no wind, the bell swings. Once.', 'Something under the stone answers it. Several things.');
        await d.look({ x: 12, y: 8 }, 1.15);
        const cousins: Cast[] = friends ? [{ id: 'goblin-warrior', name: DREG.name, guest: true }, { id: 'goblin-warrior', ...NETTLE, guest: true }] : [];
        const risen = [RISEN[0]!, ...cousins, ...RISEN.slice(1)];
        await d.meet(risen);
        if (friends) await d.say(DREG, 'They come up every night! Every night we hit them and every night there’s more! This is OUR stairs!');
        await battle(d, w, risen);
        await byBox();
        if (w.dead('dreg') || w.dead('nettle')) { await d.say(null, 'The goblins stand around the one who didn’t get up. Nobody makes a speech. Somebody takes the good boots, crying, because that’s how it’s done.'); w.did('A goblin died at Thornwood, on your side.'); } else if (friends) w.did('You fought beside the Thornwood goblins, and all of them lived.');
        else w.did('You talked the Thornwood goblins off their own hill.');
        await d.say(fizz, 'Fizzwick. Fizzwick the Loud. You’ll have heard of me, or heard me. I’m coming with you, because whatever that is, it has verses.');
        await recruit(d, w, 'fizzwick'); if (friends) w.regard('fizzwick', 2);
        if (w.along('pip')) await d.say(null, 'Then he sees Pip, and for a moment there isn’t any noise coming out of him at all. Pip has found something very interesting on the bottom of his boot.');
      } else {
        await d.say(null, c.passed === false ? 'They consider it. Then they consider how many of you there are, and reach for their knives.' : 'You’re halfway across the grass before the wolf’s ears go up.');
        const { fallen } = await battle(d, w, COUSINS);
        await byBox();
        w.flag('clan-slain'); w.did('You cut down the goblins camped at Thornwood.'); w.judged({ brannoch: -1, pip: -1, ...(c.id === 'fight' ? { maren: -1 } : {}) });
        await d.say(null, 'The one in the good coat comes out from under the box. He looks at the grass. He puts his hands up. He doesn’t run.');
        await d.say(fizz, fallen.includes(DREG.name) ? 'That’s my cousin Dreg. He thought it was an egg.' : 'Well, some of them got away. You’ll want to know that. I certainly do.');
        const then = await d.choose(fizz, 'I had a whole thing I say to strangers. I can’t remember how it goes.', [
          { id: 'sorry', text: 'I didn’t know. I should have asked first.' }, { id: 'true', text: 'They had knives, and so do we. I won’t dress it up.' },
          { id: 'finish', text: 'Leave nobody to come after us.', tone: 'blood' },
        ]);
        if (then.id === 'finish') {
          w.bury('fizzwick'); w.part('fizzwick', 'dead'); w.board(1); w.judged({ maren: -3, brannoch: -3, pip: -4, grukka: -2 }); w.did('You killed Fizzwick, who had stopped running.');
          await d.say(null, 'He’s quick, and he could have got away. Afterward the ruin is very quiet, and it takes you a moment to work out that he was the one humming.');
          await d.say(VOICE, 'Thank you. Please move to the center of the car.');
          await d.say(null, 'Nobody else looks up. You decide you didn’t hear it.');
          await chorus(d, w, { pip: 'I knew him. I want you to know that I knew him.', maren: 'He’d put his hands up. I saw it. So did you.', grukka: 'That one wasn’t quarry.' });
        } else {
          await d.say(fizz, 'I’m going to come with you. I don’t forgive you. But somebody has to write down what happened to them, and you were there.');
          await recruit(d, w, 'fizzwick'); w.regard('fizzwick', then.id === 'sorry' ? -1 : -2);
        }
      }
      w.flag('phone');
      await d.say(null, friends ? 'Nettle’s glowing slab goes in your pack. She wants it looked after.' : 'You pick up what they were fighting over. A slab of black glass that lights when you touch it. 8:47. NO SERVICE.', 'There’s writing on it, under the numbers, in letters you can read and a hand you can’t. “Train’s being weird. Save me a plate.”');
      await d.look({ x: 12, y: 9.5 }, 0.74);
      await d.openExit();
      await d.say(null, 'A slab slides back under the arch. Warm air comes up the steps, and a sound like a very large animal clearing its throat.');
      await d.look({ x: 11, y: 8 });
      await d.gather();
      const down: Hotspot = { id: 'down', label: 'Go down', purpose: 'exit', at: THORNWOOD_STEPS[0]!, footprint: THORNWOOD_STEPS };
      const chest: Hotspot = { id: 'chest', label: 'Open chest', at: { x: 10, y: 5 } };
      for (;;) {
        const spot = await d.roam([
          down, ...(!w.has('thornwood-chest') ? [chest] : []),
          ...(w.has('tern-knock') && !w.has('watch-whistle') ? [{ id: 'stone', label: 'Loose stone', at: { x: 13, y: 9 } }] : []),
        ]);
        if (spot === 'down') return;
        if (spot === 'stone') {
          await d.cue('knock');
          w.flag('watch-whistle');
          w.did('You found a watch whistle at Thornwood. Find Warden Coyle’s brother.');
          await d.say(null, 'Two knocks and a scrape. You feel something rattle inside the arch. A little brass whistle rolls into your palm. COYLE, stamped twice, once from each end.');
          continue;
        }
        await d.lid(chest.at, true);
        w.flag('thornwood-chest');
        const boots = BOONS.boots!, extra = w.openChest();
        w.find(w.you.id, 'boots', boots.name);
        w.did(`You found ${boots.name}${extra ? ` and ${extra.name}` : ''} in the Thornwood chest.`);
        await d.say(null, `A pair of boots, still warm. There’s a note tucked in the left one. “If the bell rings twice, run.” You lace them up. ${boots.text}${extra ? ` Under the lining you find ${extra.name}. ${extra.text}` : ''}`);
      }
    },
  },
  {
    id: 'crypt', title: 'Doors Opening', place: 'Beneath Thornwood',
    lead: w => !w.ours('ilyrene') ? 'The Conductor is the man in the red hood by the altar. Find out what he’s doing with those names.'
      : w.has('claim-slip') ? 'Go through the opening in the wall.' : 'There’s a fare chest to the left of the open doors.',
    async play(d, w) {
      const ily = as('ilyrene');
      await d.scene('crypt');
      const stairs = { id: 'ilyrene', look: ily.look, at: { x: 10, y: 10 }, facing: { x: 11, y: 4 } };
      const byStairs = () => d.crowd([stairs]);
      await byStairs();
      await d.meet(CONGREGATION);
      await d.look({ x: 11, y: 3.5 }, 0.85);
      await d.say(null, 'The bell rings overhead. “Osric Vell,” whispers an elf beside you. “Red hood, by the altar. He calls himself the Conductor now.” He reads a name from a folded sheet. Somewhere below you, bone scrapes on stone.');
      await d.say(VELL, '“Glenmont. Wheaton. Forest Glen.” Say them back to me. The names are the road, and the road is nearly here.');
      await d.say(null, 'The elf tips back a very good hat and shows you a page of tally marks. “There’s a train full of trapped souls. He thinks they’ll go free when every seat is taken. Each time someone dies here, that’s one more seat filled.”');
      await d.say(ily, 'It’s WHEE-ton, Osric. I’ve told him twice. He taught me to read nine languages and he won’t listen to me about one vowel.');
      let heard = false, map = false;
      for (;;) {
        const c = await d.choose(VELL, heard ? 'You have heard it, and you are still standing there. Most people sit down.' : 'Ah. Passengers. You heard my bell. Most people come down here to make it stop. I did.', [
          ...only(!heard, { id: 'ask', text: 'Why are you trying to fill this train?' }),
          ...only(!map, { id: 'what', text: 'What is on that sheet?', check: { skill: 'occultism', dc: 15 } }),
          ...only(heard, { id: 'help', text: `${spoken(w.seats)} lives to free forty-one thousand. I’ll help you fill the train.`, why: 'Take up his cause' }),
          ...only(heard, { id: 'stop', text: 'Put the sheet down. There has to be another way to stop a train.', check: { skill: 'diplomacy', dc: map ? 13 : 16 } }),
          ...only(w.has('vane-truth') || w.has('tern-knock'), { id: 'doors', text: '“Doors closing.”', why: w.has('vane-truth') ? 'Something Vane told you' : 'Tern’s words by the fire' }),
          { id: 'fight', text: heard ? 'You don’t get to choose who dies for it.' : 'Attack the Conductor before he can read another name.', tone: 'blood' },
        ]);
        if (c.id === 'ask') {
          heard = true; w.flag('seats');
          await d.say(VELL, 'Arithmetic. My name is Osric Vell. I was Dean of Correspondences, before I went looking for something to be right about.', 'Everyone who dies has to cross over. Your world built a road for it. Another world, in good faith, dug a tunnel through the same place and ran a train down it.');
          await d.say(VELL, 'The dead got on. They’ve been going round for ninety years. They’re awake. There are forty-one thousand of them, and they are standing.', `It lets everyone off at the end of the line. It only goes there when it’s full. ${w.tale.aboard ? `This morning there were nineteen empty seats. Now there are ${spoken(w.seats).toLowerCase()}.` : 'There are nineteen empty seats.'} Every time someone dies near the line, they take a seat.`);
          await d.say(ily, 'I’ve checked it. I’d love to tell you he’s dropped a decimal. He hasn’t.');
          await chorus(d, w, { brannoch: 'Awake? All that time? Is everyone who... is it everybody who died near here?', maren: `${spoken(w.seats)} people. Say people, when you say it.`, grukka: `Depends which ${spoken(w.seats).toLowerCase()}.`, pip: 'I don’t like that it makes sense. Can somebody make it stop making sense?' }, 3);
          continue;
        }
        if (c.id === 'what') {
          map = true;
          if (c.passed) { w.flag('knows-map'); w.regard('ilyrene', 1); await d.say(null, `${c.by!.name} sees it. The colored lines aren’t a sigil. They’re a map, and the crypt is standing on one of the stops.`); await d.say(ily, 'Thank you. Eleven years I’ve been saying that. It’s nice to hear it in another voice.'); }
          else await d.say(null, 'Colored lines, and dots, and small neat writing. It might be a spell. It might be plumbing.');
          continue;
        }
        const joined = c.id === 'help';
        if (joined || (c.id === 'stop' && c.passed)) {
          w.flag('vell-spared');
          if (joined) {
            w.flag('cause'); w.judged({ maren: -2, pip: -2, brannoch: 1 });
            await d.say(VELL, 'You’d be surprised how few people get to the end of the sum.', 'Three of mine have already said yes. They asked to go first. They only wanted somebody to read them out who wasn’t me.');
            await d.crowd([stairs, ...VOLUNTEERS.map((person, i) => ({
              ...person, id: 'extra-' + person.name, at: { x: 10 + i, y: 2 }, facing: { x: 10, y: 10 },
            }))]);
            await d.look({ x: 11.5, y: 2.5 }, 0.68);
            await d.say(EDE, 'That’s Tomas. He can’t get a word out for the cough. I’m Ede. This is Lisbet, my sister.', 'Will you read ours together? She’s never gone anywhere without me.');
            await d.look({ x: 11.5, y: 2.5 }, 0.68);
            const read = await d.choose(null, 'The three of them wait by the altar. If you read their names from the sheet, they’ll die here and take three seats on the train.', [
              { id: 'read', text: 'Read the names. Keep the sisters together.', tone: 'blood' }, { id: 'not', text: 'Put the sheet down. Send all three upstairs alive.' },
            ]);
            if (read.id === 'read') {
              w.board(3); w.flag('names-read'); w.did('You read three names under Thornwood, because they asked you to.');
              await d.say(null, 'Tomas. Ede and Lisbet. You say them the way you’d want yours said. The old man stops coughing.');
              await byStairs();
              await d.say(null, 'The sheet is three names shorter. There’s nobody left by the altar.');
              await d.say(VOICE, 'Thank you for riding. Please take a seat.');
              await d.say(null, 'It’s a woman’s voice, pleasant, from slightly above you. Vell is watching your face.');
              await d.say(VELL, 'You heard that. Didn’t you. I never have.');
            } else {
              w.flag('names-spared'); w.did('You sent Tomas, Ede and Lisbet back up the stairs alive.');
              await d.say(null, 'Lisbet takes the old man’s arm. Halfway up the stairs the three of them stop for him to catch his breath.');
              await byStairs();
              await d.say(VELL, 'Then you’ll have to choose, instead of being offered. That’s harder. You’ll see.');
            }
          } else {
            w.regard('ilyrene', 1); w.judged({ maren: 1, brannoch: 1, pip: 1 }); w.did('You talked the Conductor down.');
            await d.say(VELL, 'Another way. I looked for one for nine years.', 'Very well. I’ll stop reading. I’d ask you to remember that they’re still standing.');
          }
          await d.say(null, 'Vell folds the sheet. The chanting stops. A sword scrapes on stone as a skeleton in old armor hauls itself out of the pit.');
          await d.meet(COLLECTORS);
          await d.say(VELL, 'I’m on your side. That’s the collector. It wants to see your fare. Whatever you do, don’t let it feel for a pulse.');
          await battle(d, w, COLLECTORS);
          if (w.dead('vell')) {
            await byStairs();
            await d.say(null, 'Vell is sitting against the altar with his hands open. “Farragut North,” he says, quite clearly, like a man reading the sign out of a window. Then he isn’t reading anything.');
            w.did('Osric Vell died at your side.');
          } else {
            await d.crowd([stairs, { ...VELL, at: { x: 11, y: 4 }, facing: stairs.at }]);
            await d.look({ x: 11, y: 4 }, 0.7);
            await d.say(VELL, 'I’ll go on ahead. There’s a place between the stops where one can sit down. You’ll need it.');
            await byStairs();
          }
          break;
        }
        const shaken = c.id === 'doors';
        const guards = shaken ? CONGREGATION.slice(0, -1) : CONGREGATION;
        if (shaken) {
          await d.meet(guards);
          await d.say(null, 'The chant breaks. Footsteps retreat up the stairs. When the Conductor finds his place again, you can hear the shake in his voice.');
        }
        if (c.passed === false) await d.say(VELL, 'I looked for one for nine years. I’m so tired of people having just thought of it.');
        await d.say(VELL, 'Stand clear, please.');
        await d.say(null, 'The Conductor draws a breath. “Get the man in the red hood!” the elf calls. “The spell breaks when he falls. Mind the lamp oil!”');
        await battle(d, w, guards, { kind: 'leader', id: 'foe-0' }, 'oil');
        await byStairs();
        w.bury('vell'); w.did('You killed the Conductor under Thornwood.');
        await d.say(null, 'The Conductor falls against the altar, and the last name comes out as a breath. “Farragut North.”');
        if (heard) await d.say(ily, 'Osric taught me to read, you know. Well. He taught me to read the hard ones.');
        else {
          w.flag('seats');
          await d.say(null, 'The elf in the good hat steps over him, picks up his notes, and reads them standing. It takes her about a minute. She sits down.');
          await d.say(ily, `The dead of two worlds, on one train. Forty-one thousand of them, awake, and it only lets them off when it’s full. ${spoken(w.seats)} seats left, and anybody who dies near the line takes one. He was trying to fill it.`, 'I’ve checked it. I’d love to tell you he dropped a decimal.', 'Osric Vell. He was Dean when I was a student. He taught me to read the hard ones.');
        }
        break;
      }
      await d.look({ x: 10.5, y: 0 }, 0.7);
      await d.cue('doors');
      await d.openExit();
      await d.say(null, 'A chime sounds, two notes, descending. The far wall opens down the middle, exactly like a pair of doors.');
      await d.say(ily, 'Ilyrene Vash, by the way. I was expelled for predicting this wall. I’m coming, obviously. I’d like to see their faces, and failing that, I’d like to see where it goes.');
      await recruit(d, w, 'ilyrene', true);
      const through: Hotspot = { id: 'through', label: 'Through the doors', purpose: 'exit', at: { x: 11, y: 1 } };
      const fare: Hotspot = { id: 'fare-chest', label: 'Open fare chest', at: { x: 7, y: 1 } };
      if (await d.roam([fare, through]) === fare.id) {
        await d.lid(fare.at, true);
        await d.look({ x: 7.5, y: 1.5 }, 0.62);
        const extra = w.openChest();
        w.flag('claim-slip');
        w.did(`You found a torn claim slip${extra ? ' and ' + extra.name : ''} in the crypt. Look for Drawer W at Lost Property.`);
        await d.say(null, 'A slip of pink paper catches on the hinge. It’s torn in half. “8:46. LOST PROPERTY. Drawer W.” Someone has gone over the W until the pencil went through.' +
          (extra ? ` Under the slip you find ${extra.name}. ${extra.text}` : ''));
        await d.look(fare.at);
        await d.roam([through]);
      }
      if (w.mates.length > w.beside.length) await d.say(null, `${w.mates.filter((m) => !w.along(m)).map(firstName).join(' and ')} will catch you up. It’s that kind of wall.`);
    },
  },
];
