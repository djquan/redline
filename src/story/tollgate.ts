import { nightClass, schoolParcel } from './night-class';
import { THORNWOOD_STEPS } from '../world/scenes';
import { BOONS } from '../rules/boons';
import { type Cast, fit } from '../rules/monster';
import type { Hotspot } from '../game/explore';
import type { Bystander, Chapter, Director } from './director';
import { DREG, EDE, HOB, LISBET, NETTLE, TERN, VANE, VELL, VOICE, VOLUNTEERS, as, battle, chorus, only, recruit, setOut, spoken } from './people';
import { type Mate, type World, firstName, namesOf } from './world';

/** The Conductor comes first, because he is the one to stop. */
const CONGREGATION: Cast[] = [{ id: 'rift-adept', name: VELL.name, look: VELL.look }, { id: 'cultist' }, { id: 'skeleton-guard' }, { id: 'skeleton-guard', round: 2 }];
const INTERRUPTED = CONGREGATION.slice(0, -1);

/** The last guard may already be gone in a small party's version of the fight. */
function breakChant(heroes: number) {
  const before = fit(CONGREGATION, heroes), after = fit(INTERRUPTED, heroes);
  const lost = before[after.length];
  if (!lost) return { effect: 'Weaken the Conductor', detail: 'Vell grips the altar with both hands. The sheet slips to the floor. He has to kneel to pick it up.' };
  if (lost.round) return { effect: 'Stop reinforcements', detail: 'Boots on the far stairs stop halfway down. A moment later they’re going back up.' };
  if (lost.id === 'cultist') return { effect: 'Face the Conductor alone', detail: 'The cultist bolts for the stairs. Vell looks over his shoulder for an answer that doesn’t come.' };
  return { effect: 'Drive off one guard', detail: 'A skeleton lowers its sword, turns on one heel and marches straight back into the pit.' };
}

const VELL_PAGE = {
  unread: {
    greeting: 'Ah. Passengers. Come to stop the bell? So did I, once.',
    question: 'What shall I tell the people holding those straps? Another year? Another ninety?',
    appeal: 'Put the sheet down. There has to be another way to stop a train.',
  },
  route: {
    greeting: 'You’ve seen the way in. Would you like to know what it takes to get out?',
    question: 'That’s the route. Now look at the names. Three of these people came here and asked me to read them. Will you help me?',
    appeal: 'You’ve shown us the way to Shady Grove. Put the sheet down. Let’s look for a way off together.',
  },
  ink: {
    greeting: 'I’ve spoiled the paper. It was a good sheet, too. Would you like to know what it’s for?',
    question: 'Tomas asked me to read his name. Two sisters asked me to read theirs. I can say the stations quite easily.',
    appeal: 'How long have you been stuck on Tomas’s name? Put the pen down, Osric.',
  },
};

/** What the old road sends when somebody tries to use it without paying. */
const COLLECTORS: Cast[] = [{ id: 'skeletal-champion' }, { id: 'rift-adept', name: VELL.name, look: VELL.look, guest: true }, { id: 'skeleton-guard' }, { id: 'skeleton-guard', round: 2 }, { id: 'skeleton-guard', round: 3 }];
const COUSINS: Cast[] = [{ id: 'goblin-warrior', name: DREG.name }, { id: 'wolf' }, { id: 'goblin-warrior', ...NETTLE }];
const RISEN: Cast[] = [{ id: 'skeleton-guard' }, { id: 'zombie-shambler' }, { id: 'skeleton-guard' }, { id: 'zombie-shambler', round: 2 }];

const HOST = { id: 'hob', label: HOB.name, at: { x: 9, y: 1 }, look: HOB.look, facing: { x: 9, y: 6 } };
const WARDEN = { id: 'vane', label: VANE.name, at: { x: 15, y: 5 }, look: VANE.look, facing: { x: 5, y: 9 } };
const PATIENT = { id: 'tern', label: 'Tern · The tapping spoon', at: { x: 2, y: 6 }, look: TERN.look, facing: { x: 2, y: 5 } };
const BAR = {
  maren: { id: 'maren', label: 'A soldier drinking alone', at: { x: 11, y: 6 }, look: as('maren').look, facing: { x: 9, y: 6 } },
  brannoch: { id: 'brannoch', label: 'A dwarf by the fire', at: { x: 2, y: 5 }, look: as('brannoch').look, facing: PATIENT.at },
  grukka: { id: 'grukka', label: 'An orc watching the door', at: { x: 17, y: 11 }, look: as('grukka').look, facing: { x: 4, y: 9 } },
  pip: { id: 'pip', label: 'Somebody under a table', at: { x: 10, y: 11 }, look: as('pip').look, facing: { x: 5, y: 9 } },
} as const satisfies Partial<Record<Mate, Hotspot>>;

type Patron = keyof typeof BAR;
const SECOND_THOUGHTS = {
  maren: {
    role: 'Fighter · Sword and shield',
    question: 'I got as far as the door. Then I thought you might come back.',
    ask: 'We could use that shield after all.',
    answer: 'Good. My arm was getting tired of lifting this mug.',
  },
  brannoch: {
    role: 'Cleric · Healing',
    question: 'He’s finished the bowl. Is there still room on the road for a dwarf?',
    ask: 'If Hob can take over, I’d like you with us.',
    answer: 'Hob! Mind the spoon. He likes to hold it himself.',
  },
  grukka: {
    role: 'Ranger · Twin hatchets',
    question: 'Changed your mind about being followed?',
    ask: 'Walk beside me instead.',
    answer: 'Good. I want to see your face when we find the end of that trail.',
  },
  pip: {
    role: 'Rogue · Sneak attacks',
    question: 'I’ve still got the same hands. I’ve washed them, if that helps.',
    ask: 'Show me which steps lie.',
    answer: 'The third one. Mind you, it tells a different lie coming down.',
  },
};
const invitation = (m: Patron, id: string, text: string) => ({ id, text, why: 'Recruit · ' + SECOND_THOUGHTS[m].role });

/** Returning to somebody never repeats their skill check or earns their approval twice. */
async function askAgain(d: Director, w: World, m: Patron) {
  const who = as(m), again = SECOND_THOUGHTS[m];
  await d.look(BAR[m].at, 0.48);
  const c = await d.choose(who, again.question, [
    invitation(m, 'come', again.ask), { id: 'no', text: 'Give me a little longer.' },
  ]);
  if (c.id === 'no') return;
  await recruit(d, w, m);
  await d.say(who, again.answer);
}

const ASIDES: Record<Patron, (d: Director, w: World) => Promise<void>> = {
  async maren(d, w) {
    const who = { ...as('maren'), acting: 'chair' as const };
    await d.look({ x: 9.9, y: 5.61 }, 0.43, { acting: 'dent' });
    await d.say(null, 'She has a shield propped on the chair across from her, so nobody will sit in it. There’s a dent in the rim the shape of somebody’s helmet.');
    const c = await d.choose(who, 'If you’re about to ask me about the siege, the answer is it wasn’t one.', [
      { id: 'what', text: 'Then what was it?' }, invitation('maren', 'drink', 'I was about to ask if that chair was taken.'),
      ...only(w.is('warrior') || w.is('fighter'), { id: 'salute', text: 'Say nothing. Move the shield, sit, and put your back to the wall like she has.', why: 'You’ve stood a watch · Recruit Maren' }),
    ]);
    if (c.id === 'what') { await d.say(who, 'A night and a morning on a bridge. A siege has an end where somebody wins.'); }
    if (c.id === 'drink') { await recruit(d, w, 'maren'); w.regard('maren', 1); await d.say(who, 'It is. It’s got a shield in it.', 'That was funny. You can laugh. Here, move it over. I’ll see you as far as Thornwood.'); return; }
    if (c.id === 'salute') {
      await recruit(d, w, 'maren');
      w.regard('maren', 2);
      await d.look({ x: 9.5, y: 6 }, 0.43, { acting: 'salute' });
      await d.say(null, 'You drink for a while. It’s the best conversation she’s had in a year.');
      await d.say({ ...who, acting: 'salute' }, 'All right. North road. I’ll take the front.');
      return;
    }
    const ask = await d.choose(who, 'Vane asked me to go up there. I said I’d think about it. I’ve been thinking about it since noon.', [invitation('maren', 'come', 'Think about it on the way. We could use a shield.'), { id: 'no', text: 'Then I’ll leave you to it.' }]);
    if (ask.id === 'come') { await recruit(d, w, 'maren'); await d.say(who, 'That’s a terrible argument. Let me get my helmet.'); }
  },
  async brannoch(d, w) {
    const who = as('brannoch');
    const heardTern = w.has('tern-knock');
    await d.look({ x: 2.35, y: 5.39 }, 0.4);
    await d.showObject('feed-tern', true);
    await d.say(null, heardTern
      ? 'The dwarf by the fire offers Tern another spoonful of broth. This time Tern holds out his hand for the spoon.'
      : 'A dwarf with a smith’s forearms is feeding broth to a man in a Warden’s coat. The man isn’t looking at the spoon, or the dwarf, or the room.');
    await d.showObject('feed-tern', false);
    if (heardTern) await d.look({ x: 2.34, y: 6.03 }, 0.24);
    await d.say({ ...TERN, to: who }, heardTern ? 'I can manage now, thank you. You can have the peas.' : 'Doors closing. Doors closing. Doors closing.');
    if (heardTern) await d.look({ x: 2.35, y: 5.39 }, 0.4);
    const c = await d.choose(who, heardTern
      ? 'Half an hour he’s been lining those peas up round the rim. I thought he was drawing me a map of the tunnels.'
      : 'Six went down, and he came up with one other. They were gone an afternoon, by our reckoning, and he’s got a month of beard.', [
      { id: 'treat', text: 'Let me look at him.', check: { skill: 'medicine', dc: 14 } }, { id: 'pray', text: 'Has praying helped?' }, ...only(w.is('cleric'), { id: 'share', text: 'Kneel and take the other hand.', why: 'You serve too' }),
    ]);
    if (c.passed) { w.regard('brannoch', 1); await d.say(null, `${c.by!.name} looks him over. No wound, no fever. His pupils are wide open, like a man who has been a long time in the dark. There’s a groove worn in his palm, the kind you get from holding on to a rail.`); }
    else if (c.passed === false) await d.say(null, 'He’s in one piece. That’s as much as you can swear to.');
    if (c.id === 'pray') await d.say(who, heardTern
      ? 'I asked Korrin to let me hear that man complain about his supper again. So, aye.'
      : 'Korrin? He says keep the spoon moving. He’s a practical god.');
    if (c.id === 'share') await d.say(who, 'Ah. You’ve done this before. Good. It’s mostly being here, isn’t it.');
    await d.say(who, 'I had a wife who’d have been better at this. Hessa. She was on the wrong side of the bridge the night it shut. Five years, and I still save up things to tell her.');
    const ask = await d.choose(who, 'I’d like to see what did this to him. I’ve a hammer, and I’m told I’m a comfort.', [invitation('brannoch', 'come', 'Come with us.'), invitation('brannoch', 'sorry', 'I’m sorry about Hessa. Come with us, if you can leave him.'), { id: 'no', text: 'He needs you more than we do.' }]);
    if (ask.id === 'no') { await d.say(who, 'Aye. Maybe so.'); return; }
    await recruit(d, w, 'brannoch'); w.regard('brannoch', ask.id === 'sorry' ? 2 : c.id === 'share' ? 1 : 0);
    await d.say(who, 'Hob will mind him. Hob’s got a gentle hand for a man who waters the ale.');
  },
  async grukka(d, w) {
    const who = { ...as('grukka'), acting: 'tracker' as const };
    await d.look({ x: 16.5, y: 11.25 }, 0.54, { acting: 'watch-floor' });
    await d.say(null, 'She’s been looking at you since you walked in. Not at your face. At the floor behind you.');
    const c = await d.choose(who, 'Wet night. Mud to the ankle, all the way down the hill.', [
      { id: 'yes', text: 'It is. Is there a point?' }, { id: 'boots', text: 'Look at your own boots.' }, ...only(w.is('hunter') || w.is('ranger'), { id: 'track', text: 'You’re reading a trail. Whose?', why: 'You track too' }),
    ]);
    if (c.id === 'boots') {
      await d.look({ x: 16.15, y: 11.25 }, 0.54, { acting: 'clean-boots' });
      await d.say(null, 'They’re clean. You hadn’t noticed. You must have wiped them.');
    }
    if (c.id === 'track') { w.regard('grukka', 1); await d.say(who, 'Good eye. I’m not saying yet. It’s a strange one, and I don’t like to talk about a trail before I’ve seen the end of it.'); }
    else await d.say(who, 'Always a point. Not always my turn to make it.');
    await d.say(who, 'I’m on a job. Six Wardens went into that ruin. I’m paid to find what came out.');
    const ask = await d.choose(who, 'So I’ll be going where you’re going, I think.', [invitation('grukka', 'come', 'Then walk with us, where I can see you.'), invitation('grukka', 'share', 'Two hunts on one road. We’d eat better together.'), { id: 'no', text: 'I’d rather you didn’t.' }]);
    if (ask.id === 'no') { await d.say(who, 'I know.'); return; }
    await recruit(d, w, 'grukka'); if (ask.id === 'share') w.regard('grukka', 1);
    await d.say(who, ask.id === 'come' ? 'Same reason I’m saying yes.' : 'Ha. I’ll cook. You people boil things.');
  },
  async pip(d, w) {
    const who = as('pip');
    await d.showObject('lift-cloth', true);
    await d.look({ x: 9.74, y: 10.7 }, 0.37);
    await d.say(null, 'You lift the tablecloth. A halfling looks up at you with the calm of a man who lives here now.');
    const c = await d.choose(who, 'I dropped something. You dropped something. Somebody dropped something, and I’ve got it, is the main thing.', [
      { id: 'catch', text: 'That’s my purse.', check: { skill: 'thievery', dc: 14 } }, { id: 'buy', text: 'Keep it. What’s your name?' }, ...only(w.is('criminal') || w.is('rogue'), { id: 'pro', text: 'Left pocket, two fingers, on the turn. Nicely done.', why: 'You know the trade' }),
    ]);
    if (c.passed) await d.say(null, `${c.by!.name} takes it back out of his sleeve before he’s finished the sentence. He looks delighted.`);
    else if (c.passed === false) await d.say(null, 'He gives you a purse. It isn’t yours, but it’s heavier than yours was, so you leave it there.');
    if (c.id === 'pro') { w.regard('pip', 2); await d.say(who, 'Oh, you’re lovely. Nobody ever appreciates the turn.'); }
    if (c.id === 'buy') { w.regard('pip', 1); await d.say(who, 'Pip. Pip Underlark. Now I feel terrible. Here. No, take it. This has ruined my evening.'); }
    if (c.id === 'catch') await d.say(who, 'Pip Underlark. I’ve never stolen anything. Things follow me home.');
    await d.showObject('borrowed-purse', false);
    await d.say(null, 'He’s given everything back. You’re nearly sure of that. He rubs two fingers together, then blows on them to warm them up.');
    const ask = await d.choose(who, 'Listen, are you going up to the toll-house? I grew up near there. I know the way in, the way out, and which steps lie to you.', [invitation('pip', 'come', 'You’re hired. Walk in front.'), { id: 'no', text: 'Not with those hands.' }]);
    if (ask.id === 'no') { await d.say(who, 'They’re very good hands. You’ll see.'); return; }
    await recruit(d, w, 'pip');
    await d.say(who, w.along('pip') ? 'In front! Brave and wise. This’ll be a lovely funeral.'
      : 'I’ll go ahead and find us a fire. It might belong to somebody when I find it.');
  },
};

export const TOLLGATE: Chapter[] = [
  {
    id: 'kettle', title: 'The Bell at Thornwood', place: 'Tollgate',
    lead: w => !w.has('briefed') ? 'Ask Warden Vane about the notice on the door.'
      : !w.has('tern-knock') ? 'Listen to Warden Tern by the fire before you take the north road. Look for the tapping spoon.'
      : w.beside.length ? 'Take the north road to Thornwood. Remember Tern’s watch signal. Two knocks and a scrape.'
      : w.mates.length ? 'At the north road you can call your friends back or leave for Thornwood alone.'
      : 'Ask around the Kettle for travelling companions, or take the north road alone.',
    async play(d, w) {
      await d.scene('tavern');
      const patrons = () => Object.values(BAR).filter(p => w.bond(p.id).standing === 'unmet');
      await d.crowd([HOST, WARDEN, PATIENT, ...patrons()]);
      await d.showObject('kettle-patrons', true);
      await d.showObject('maren-shield', w.bond('maren').standing === 'unmet');
      await d.look({ x: 6.55, y: 5.72 }, 0.87);
      await d.cue('bell');
      await d.say(null, 'The Copper Kettle, an hour past closing. Nobody has gone home, because going home means walking past the north road.', 'There goes the bell again. You’ve lost two whole nights, and that sound is all you can remember of them.');
      await d.look({ x: 17, y: -1 }, 0.48);
      await d.say(null, 'Warden Vane’s notice on the door says WORK. Somebody’s added PLEASE underneath, in red. You’d know that P anywhere. You wrote it.');
      await d.look({ x: 9, y: 7 });
      if (w.tale.letter) {
        await d.say(HOB, `That envelope you’re carrying. It says “${w.tale.letter.to}” on the front and “if undelivered, try the taxi” on the back. I’ve looked it up. It’s a sort of carriage.`);
        w.did(`You brought a letter for ${w.tale.letter.to} to Tollgate.`);
      }
      let visitsToHob = 0, visitsToVane = 0;
      for (;;) {
        const briefed = w.has('briefed');
        const people = patrons().map(p => w.has('declined-' + p.id) ? { ...p, label: `Ask ${firstName(p.id)} again` } : p);
        const spot = await d.roam([
          HOST, { ...WARDEN, ...(!briefed && { purpose: 'lead' as const }) }, ...people,
          { ...PATIENT, purpose: 'lead', done: !briefed || w.has('tern-knock') },
          ...(briefed ? [{ id: 'road', label: 'Take the north road', purpose: 'exit' as const, at: { x: 18, y: 3 } }] : []),
        ]);
        const patron = people.find(p => p.id === spot);
        if (patron) {
          const key = 'declined-' + patron.id;
          if (w.has(key)) await askAgain(d, w, patron.id);
          else await ASIDES[patron.id](d, w);
          if (w.ours(patron.id)) w.unflag(key);
          else w.flag(key);
          if (spot === 'maren' && w.ours('maren')) await d.showObject('maren-shield', false);
          if (spot === 'pip' && w.ours('pip')) await d.showObject('lift-cloth', false);
          await d.gather();
          await d.look({ x: 9, y: 7 });
          continue;
        }
        if (spot === 'tern') {
          await d.look(PATIENT.at, 0.37);
          await d.say(TERN, 'Doors closing. Doors closing.');
          await d.look({ x: 2.34, y: 6.03 }, 0.27);
          await d.cue('knock');
          await d.say(null, 'The man by the fire taps his spoon against the bowl. Two short knocks. A long scrape. When you tap it back, he looks straight at you.');
          w.flag('tern-knock');
          w.did('Warden Tern asked you to check the loose stone under the bell at Thornwood for Coyle’s whistle.');
          await d.say(TERN, 'Change of watch. Coyle and me. I’d hear that scrape and know I could go home. Six of us went down. I got back. He didn’t.', 'His whistle’s in the arch at Thornwood. Loose stone under the bell. Take it to his brother, will you? Used to be you’d call “Warden Coyle” and two heads would turn.');
          await d.look({ x: 9, y: 7 });
          continue;
        }
        if (spot === 'road') {
          if (w.beside.length) return;
          const friends = w.mates.length > 0;
          const sure = await d.choose(null, friends
            ? 'Your friends have gone ahead to make camp. Their lanterns are still in sight.'
            : 'The road is dark and there’s nobody beside you. There are people in here who would come if you asked.', [
            ...only(friends, { id: 'recall', text: 'Call them back. Choose who walks with me.' }),
            { id: 'stay', text: friends ? 'Go back inside.' : 'Ask around first.' },
            { id: 'go', text: 'Go alone.' },
          ]);
          if (sure.id === 'recall') { await setOut(d, w); return; }
          if (sure.id === 'go') return;
          continue;
        }
        if (spot === 'hob') {
          if (!w.once('hob')) {
            const again = visitsToHob++;
            await d.say(HOB, again === 0 ? 'You asked for the pencil twice. Second time, I took you outside and showed you the word in your own hand.'
              : again === 1 ? 'You were looking up the road saying, “They’ll think I’ve forgotten.” Whoever they are, I told you, they’ll know you tried.'
              : !briefed ? 'Vane’s over there. Better talk to her before she spends your wages on a round.'
              : w.has('tern-knock') ? 'Go on, then. I’ll mind your drink.' : 'Before you go, see if you can get a word out of Tern. By the fire. The one with the spoon.');
            continue;
          }
          await d.say(HOB, 'Back for your ale? It’s where you left it last night. Never touched it. You did walk off with my pencil.', briefed ? 'I see Vane’s got you going up the hill. Take a good look at the man by the fire before you go.' : 'Vane’s the one with the purse. I’ve just got the ale, and tonight it’s free, which should tell you something.');
          await d.showObject('hob-card', true);
          await d.look({ x: 9, y: 2 }, 0.41);
          const c = await d.choose(HOB, 'Folk who go up there come back wrong, or they come back with things. My cousin came back with this.', [{ id: 'look', text: 'Study the thing.', check: { skill: 'society', dc: 15 } }, { id: 'ask', text: 'Come back how, exactly?' }]);
          if (c.id === 'look') {
            await d.look({ x: 8.05, y: 1.88 }, 0.21);
            await d.showObject('card-back', true);
          }
          if (c.id === 'ask') await d.say(HOB, 'Talking about a river with a roof on it. Lights that never gutter. He says he waited an hour for a carriage and when it came it was full, so he waited for the next one. He seemed more upset about that than anything.');
          else if (c.passed) await d.say(null, `${c.by!.name} turns it over. It’s a card, stiff as bone and light as a leaf, printed on both sides without one brushstroke. It isn’t enchanted. Somebody made thousands of these, and that is the frightening part.`);
          else await d.say(null, `${c.by!.name} turns it over. A stiff bright card. It smells faintly of pretzels.`);
          await d.showObject('hob-card', false);
          await d.look({ x: 9, y: 7 });
          continue;
        }
        if (briefed) {
          await d.say(VANE, visitsToVane++ === 0 ? 'North road, lanterns on your left. I’d come with you, but then who’d be left to write to your families?'
            : w.has('tern-knock') ? 'Coyle’s brother is on my watch tonight. If you find anything, give it to him yourself.'
            : 'Follow the lanterns. You’ll see one still burning under the arch. I know because I can see it from my bed.');
          continue;
        }
        await d.look(WARDEN.at, 0.46);
        await d.say(VANE, 'I wrote the bit about work. Somebody added the “please” last night. I wish I’d thought of that.', 'Ninety years since the bell at Thornwood had a rope. Three nights now it’s rung on the hour. Goblins camped at the toll-house, robed folk slipping in underneath. The goblins are the ones I understand.');
        const c = await d.choose(VANE, 'Fifty silver to find out who’s ringing it, and make them stop.', [{ id: 'yes', text: 'We’ll go now, while they’re not expecting us.' }, { id: 'press', text: 'If it’s worth fifty, it’s worth telling us the rest.', check: { skill: 'diplomacy', dc: 15 } }, { id: 'lean', text: 'You already sent someone. What happened to them?', check: { skill: 'intimidation', dc: 15 } }]);
        if (c.passed) {
          w.flag('vane-truth');
          await d.say(VANE, 'Six of mine went down. Two came up. They’d been gone an afternoon, and they swore it was a month.', 'One of them won’t stop saying two words. I had them written down in case they were a spell. “Doors closing.”');
          await d.look({ x: 14.56, y: 5.03 }, 0.216);
          await d.showObject('watch-tally', true);
          await d.say(null, 'She’s drawn six little strokes in the spilled ale. She rubs out four. Her finger goes back to add a mark, then stops.');
        } else if (c.passed === false) await d.say(VANE, 'I’ve told you what I’m paying you to know.');
        if (c.passed) await d.showObject('watch-tally', false);
        await d.look(WARDEN.at, 0.37);
        w.flag('flasks'); w.flag('briefed'); w.earn(25);
        await d.say(VANE, 'Half now. The rest when it stops. Take a flask apiece. I’m tired of getting them back full.', 'If you hear a chime, don’t answer it. Before you take the north road, try the man tapping his spoon by the fire. Warden Tern. He’s been down there.');
        await d.showObject('wardens-pay', false);
        await d.look({ x: 9, y: 7 });
      }
    },
  },
  {
    id: 'thornwood', title: 'Thornwood Ruin', place: 'The north road',
    lead: w => !w.has('phone') ? 'Find out who’s ringing the bell at Thornwood.'
      : w.has('tern-knock') && !w.has('watch-whistle') ? 'Check the loose stone under the bell for Coyle’s whistle, as you promised Tern.'
      : !w.has('thornwood-chest') ? 'Check the chest beside the barrel before you take the stairs under the arch.'
      : 'Take the stairs under the arch.',
    async play(d, w) {
      const fizz = as('fizzwick');
      await d.scene('ruin', 'dusk');
      await d.look({ x: 12, y: 9.5 }, 0.66);
      await d.say(null, 'The watchpost at Thornwood is down to two walls and an arch. There’s a bell in the arch. No rope, just as Vane said.');
      const byBox = (others: Bystander[] = []) => d.crowd([
        { id: 'fizzwick', look: fizz.look, at: { x: 14, y: 9 }, facing: { x: 13, y: 6 } }, ...others,
      ]);
      await byBox();
      await d.meet(COUSINS);
      // Named witnesses like Nettle can be present even when they won't fight.
      const defenders = fit(COUSINS, w.beside.length + 1);
      const wolf = defenders.some(c => c.id === 'wolf');
      await d.showObject('by-crate', true);
      await d.showObject('dreg-phone', true);
      await d.look({ x: 14.5, y: 7.5 }, 0.74);
      await d.say(null, 'Goblins, by the far wall, arguing over something that glows. The one in the good coat is waving his arms beside a crate. He’s losing.');
      await d.say({ ...fizz, to: DREG }, 'It’s not a demon! It’s not an egg! Dreg, take it OUT of your mouth!');
      await d.showObject('dreg-phone', false);
      await chorus(d, w, { pip: 'Oh no. Oh, I know him. Is there a way to do this where he doesn’t see me?', maren: `Three ${wolf ? 'and a wolf' : 'of them'}. They haven’t looked up once.`, brannoch: 'That’s a family argument, that is. I’d know one anywhere.', grukka: 'They’ve been here a month. That’s a cook fire, not a war camp.' });
      await d.look({ x: 14.5, y: 7.5 }, 0.74);
      const c = await d.choose(null, 'They haven’t seen you yet.', [
        ...only(w.has('tern-knock'), { id: 'knock', text: 'Tap twice on the stone. Drag your knuckles across it.', why: 'Tern’s watch signal' }),
        { id: 'fight', text: 'Hit them while they argue.', tone: 'blood' },
        { id: 'talk', text: 'Hail them. Goblins hate a mystery as much as anyone.', check: { skill: 'diplomacy', dc: 14 } },
        { id: 'scare', text: 'Tell them the bell is ringing for them.', check: { skill: 'deception', dc: 15 } },
        ...only(w.is('goblin'), { id: 'kin', text: 'Ask, in Goblin, whose turn it is to hold it.', why: 'They’re your people' }),
      ]);
      const friends = c.id === 'knock' || c.id === 'kin' || (c.id === 'talk' && !!c.passed), fled = c.id === 'scare' && !!c.passed;
      if (friends || fled) {
        if (friends) {
          w.flag('goblin-friends');
          w.judged({ brannoch: 1, maren: 1, pip: 1 });
          if (c.id === 'knock') {
            await d.cue('knock');
            await d.say(NETTLE, 'Coyle? Oh. You do it just like him. Dreg, give them the thing. Might be his.');
          }
          await d.say(DREG, 'Nettle found it! It was on the stairs! It knows what time it is!');
          await d.look({ x: 14.5, y: 7.5 }, 0.74, { acting: 'glass' });
          await d.say(null, 'You’re passed a slab of black glass the size of a palm. It lights when you touch it. It says 8:47 and, under that, NO SERVICE.');
        } else {
          w.judged({ pip: 1, brannoch: -1 });
          await d.meet([]);
          await d.look({ x: 14.5, y: 8.5 }, 0.74);
          await d.say(null, wolf
            ? 'Two goblins bolt. A wolf looks embarrassed about it, then bolts too. The one in the good coat hasn’t moved.'
            : 'Two goblins bolt. You can hear them arguing all the way down the hill. The one in the good coat stays put.');
          await d.say(fizz, 'That was wonderful. The pause before “for you”! Who writes your material?');
        }
        await d.look({ x: 12, y: 9.5 }, 0.66);
        await d.cue('bell');
        await d.say(null, 'Over your heads, with no rope and no wind, the bell swings. Once.', 'Something under the stone answers it. Several things.');
        if (c.id === 'knock') {
          await d.cue('knock');
          await d.say(null, 'Two knocks come back through the soles of your boots. A long, slow scrape.');
          await d.say(NETTLE, 'The dead come up those stairs every night. Last night the first one saluted me. I hit him with a shovel.');
          const watch = await d.choose(NETTLE, 'Was he waiting for me to say something?', [
            { id: 'relieve', text: '“Your watch is over. We’ll take it from here.”', why: 'Relieve the dead · No fight' },
            { id: 'stand-watch', text: '“Get behind us. We’ll hold the stairs together.”', why: 'Fight alongside Dreg and Nettle' },
          ]);
          if (watch.id === 'relieve') {
            w.flag('watch-relieved');
            await d.look({ x: 12, y: 9.5 }, 0.48);
            await d.say(null, 'Four pairs of heels click together under the stone. You hear them going down. One at a time, the way you do when you’re tired.');
            await d.say(NETTLE, 'I could’ve just said that? I broke two good shovels.', 'Pay’s in the chest by the barrel. One copper for the whole night. You can see why they had trouble finding anybody.');
          }
        }
        if (!w.has('watch-relieved')) {
          await d.look({ x: 12, y: 8 }, 1.15);
          const cousins: Cast[] = friends ? [{ id: 'goblin-warrior', name: DREG.name, guest: true }, { id: 'goblin-warrior', ...NETTLE, guest: true }] : [];
          const risen = [RISEN[0]!, ...cousins, ...RISEN.slice(1)];
          await d.meet(risen);
          await d.showObject('by-crate', true);
          if (friends) await d.say(DREG, 'They come up every night! Every night we hit them and every night there’s more! This is OUR stairs!');
          await battle(d, w, risen);
        }
        await d.showObject('by-crate', false);
        // On Continue the fight itself is gone. Bring back just the cousins
        // whose bells he collects, then clear the shot before exploration.
        const lost = [DREG, NETTLE].filter(c => w.dead(c === DREG ? 'dreg' : 'nettle'));
        await byBox(lost.map(c => ({
          id: 'extra-' + c.name, look: c.look, at: { x: c === DREG ? 13 : 15, y: 10 },
          facing: { x: 14, y: 9 }, gesture: 'fallen',
        })));
        if (lost.length) {
          const both = lost.length === 2;
          const names = lost.map(c => c.name).join(' and ');
          await d.look({ x: 14.5, y: 9.5 }, 0.45, { acting: 'bells' });
          await d.say(null, both
            ? 'Fizzwick kneels between his cousins. He unthreads a little brass bell from each of their boots. He holds the bells tight in his fist so they won’t ring.'
            : `Fizzwick closes ${names}’s eyes. He unthreads a little brass bell from ${names}’s boot and holds it tight in his fist so it won’t ring.`);
          w.did(`${names} died fighting beside you at Thornwood.`);
        } else if (w.has('watch-relieved')) w.did('You used Tern’s knock to relieve the dead at Thornwood. Dreg and Nettle put down their weapons.');
        else if (friends) w.did('You fought beside the Thornwood goblins, and all of them lived.');
        else w.did('You talked the Thornwood goblins off their own hill.');
        if (lost.length) {
          await d.say({ ...fizz, acting: 'promise' }, 'Fizzwick. The Loud. Give me a minute, then I’m coming down those steps with you. I want to see what did this.');
          await byBox();
        } else await d.say({ ...fizz, acting: 'verses' }, 'Fizzwick. Fizzwick the Loud. You’ll have heard of me, or heard me. I’m coming with you, because whatever that is, it has verses.');
        await recruit(d, w, 'fizzwick'); if (friends) w.regard('fizzwick', 2);
        if (w.along('pip')) {
          await d.look({ x: 14, y: 9.5 }, 0.48, { acting: 'sole' });
          await d.say(null, 'Then he sees Pip. For a moment Fizzwick is quiet. Pip takes a sudden interest in the sole of his boot.');
        }
      } else {
        const alarm = c.passed === false ? 'Dreg looks from you to the knives at his belt.'
          : wolf ? 'You’re halfway across the grass before the wolf’s ears go up.' : 'You get as far as the lantern before Dreg looks up.';
        await d.say(null, alarm + (defenders.some(c => c.name === NETTLE.name)
          ? ' “Nettle, left!” She’s already there.'
          : ' “Nettle, run!” She makes for the trees. Dreg holds his ground.'));
        await battle(d, w, COUSINS);
        await d.showObject('by-crate', false);
        await byBox();
        const dreg = w.dead('dreg'), nettle = w.dead('nettle');
        w.flag('clan-slain');
        w.did(dreg || nettle ? `You killed ${dreg && nettle ? 'Dreg and Nettle' : dreg ? 'Dreg' : 'Nettle'} at Thornwood.` : 'You drove the goblins from Thornwood.');
        w.judged({ brannoch: -1, pip: -1, ...(c.id === 'fight' ? { maren: -1 } : {}) });
        await d.look({ x: 14.5, y: 9.5 }, 0.38);
        await d.showObject('fizzwick-surrenders', true);
        await d.say(null, 'The one in the good coat comes out from under the box. He looks at the grass. He puts his hands up. He doesn’t run.');
        await d.say(fizz, dreg && nettle ? 'Dreg and Nettle. My cousins. I was supposed to bring them home for supper.'
          : dreg ? 'That’s my cousin Dreg. He thought it was an egg.'
          : nettle ? 'That’s Nettle. My cousin. She found the glass. She made me promise I’d give it back.'
          : 'They got away. I saw them go. You can put those away now.');
        const then = await d.choose(fizz, 'I had a whole thing I say to strangers. I can’t remember how it goes.', [
          { id: 'sorry', text: 'I didn’t know. I should have asked first.' }, { id: 'true', text: 'They had knives, and so do we. I won’t dress it up.' },
          { id: 'finish', text: 'Leave nobody to come after us.', tone: 'blood' },
        ]);
        if (then.id === 'finish') {
          await d.showObject('fallen-fizzwick', true);
          w.bury('fizzwick'); w.part('fizzwick', 'dead'); w.board(1); w.judged({ maren: -3, brannoch: -3, pip: -4, grukka: -2 }); w.did('You killed Fizzwick after he put his hands up.');
          await d.say(null, 'He’s quick, and he could have got away. Afterward the ruin is very quiet, and it takes you a moment to work out that he was the one humming.');
          await d.say(VOICE, 'Thank you. Please move to the center of the car.');
          await d.say(null, 'Nobody else looks up. You decide you didn’t hear it.');
          await chorus(d, w, { pip: 'I knew him. I want you to know that I knew him.', maren: 'He’d put his hands up. I saw it. So did you.', grukka: 'That one wasn’t quarry.' });
        } else {
          await d.showObject('fizzwick-surrenders', false);
          await d.say(fizz, then.id === 'sorry' ? 'I heard you. That’s as much as I can do right now.' : 'Knives. Right. I’ll put that in.', 'I’m coming with you. When I sing this back home, I want to be able to tell them what you came here for.');
          await recruit(d, w, 'fizzwick'); w.regard('fizzwick', then.id === 'sorry' ? -1 : -2);
        }
      }
      w.flag('phone');
      await d.look({ x: 12, y: 9.5 }, 0.74, { acting: 'glass' });
      await d.say(null, friends ? 'You wipe the black glass on your sleeve. It still says 8:47.' : 'You pick up what they were fighting over. A slab of black glass that lights when you touch it. 8:47. NO SERVICE.', 'A message appears under the numbers. “Train’s being weird. Save me a plate.”');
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
          ...(w.has('tern-knock') && !w.has('watch-whistle') ? [{ id: 'stone', label: 'Loose stone', purpose: 'lead' as const, at: { x: 13, y: 9 } }] : []),
        ]);
        if (spot === 'down') return;
        if (spot === 'stone') {
          await d.look({ x: 12, y: 9.5 }, 0.55);
          await d.cue('knock');
          await d.showObject('loose-stone', false);
          await d.showObject('watch-whistle', true);
          w.flag('watch-whistle');
          w.did('You found the brothers’ whistle at Thornwood. Give it to the Warden Coyle who stayed behind with Vane.');
          await d.say(null, 'Two knocks and a scrape. A brass whistle rattles loose and rolls into your palm. COYLE, stamped twice, once from each end. One Y leans hard to the left.');
          await d.showObject('watch-whistle', false);
          await d.look({ x: 11, y: 8 });
          continue;
        }
        await d.lid(chest.at, true);
        w.flag('thornwood-chest');
        const boots = BOONS.boots!, extra = w.openChest(w.has('watch-relieved') ? { id: 'token', stamp: 'dawn', source: 'Thornwood chest' } : undefined);
        w.find(w.you.id, 'boots', boots.name, 'narrated');
        w.did(`You found ${boots.name}${extra ? ` and ${extra.name}` : ''} in the Thornwood chest.`);
        await d.showObject('thornwood-spoils', true);
        const parcel = w.has('watch-relieved') ? ` In the right boot, your night’s pay. A copper ${extra!.name} with a tiny tooth mark in the rim.`
          : extra ? ` Under the boots, a parcel wrapped in a timetable. “${extra.name}.”` : '';
        await d.say(null, `A pair of boots, still warm. There’s a note tucked in the left one. “If the bell rings twice, run.” You lace up the ${boots.name}. ${boots.text}${parcel}`);
        await d.showObject('thornwood-spoils', false);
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
      await d.look({ x: 10.65, y: 10.1 }, 0.75, { acting: 'sleeve' });
      await d.say(null, 'The bell rings overhead. An elf catches your sleeve. “Red hood, by the altar. Osric Vell. He was my dean. Calls himself the Conductor now.”');
      await d.look({ x: 11, y: 3.5 }, 0.85, { acting: 'chant' });
      await d.say(VELL, '“Glenmont. Wheaton. Forest Glen.” Again, from the top. We must bring the train right up to the wall.');
      await d.look({ x: 10.25, y: -0.25 }, 0.4, { acting: 'register' });
      await d.say(null, 'Each name sets the bell swinging. Three stops light up on the left. On the facing page, in fresh ink, you read Tomas, Ede, Lisbet.');
      await d.look({ x: 10.5, y: 10.5 }, 0.85, { acting: 'warning' });
      await d.say(ily, 'It’s WHEE-ton, Osric. Nine languages he taught me. Can’t get him to listen about one vowel.', 'Those are stops. They bring the train here. If he calls Tomas next, Tomas dies and takes a seat. When the train’s full, the dead can finally get off.');
      const interruption = breakChant(w.beside.length + 1);
      let heard = false;
      let sheet: keyof typeof VELL_PAGE = 'unread';
      for (;;) {
        const { greeting, question, appeal } = VELL_PAGE[sheet];
        const inspected = sheet !== 'unread';
        await d.look({ x: 11, y: 3.5 }, 0.55);
        const c = await d.choose(VELL, heard ? question : greeting, [
          ...only(!heard, { id: 'ask', text: 'Why are you trying to fill this train?',
            ...(w.tale.letter?.id === 'dean' ? { why: 'Ask first to show him your letter' } : {}) }),
          ...only(!inspected, { id: 'what', text: 'Study the markings beside the names.', check: { skill: 'occultism', dc: 15 } }),
          ...only(heard && w.tale.letter?.id === 'dean', { id: 'night-class', text: '“Professor, you got one of them home.” Show him his own letter.', why: 'Sela of Low Fell · No fight' }),
          ...only(heard, { id: 'help', text: `${spoken(w.seats)} lives to free forty-one thousand. I’ll help you fill the train.`, why: 'Join Vell · Decide about the names next' }),
          ...only(heard, { id: 'stop', text: appeal, why: 'Fight Vell if he refuses', check: { skill: 'diplomacy', dc: inspected ? 13 : 16 } }),
          ...only(w.has('vane-truth') || w.has('tern-knock'), { id: 'doors', text: 'Break the chant. “Doors closing.”', why: `${w.has('vane-truth') ? 'Vane' : 'Tern'}’s words · ${interruption.effect}`, tone: 'blood' }),
          { id: 'fight', text: heard ? 'Attack Vell. “You don’t get to choose who dies.”' : 'Attack the Conductor before he calls Tomas.', tone: 'blood' },
        ]);
        if (c.id === 'ask') {
          heard = true; w.flag('seats');
          await d.look({ x: 11, y: 3.5 }, 0.32);
          await d.say({ ...VELL, acting: 'strap' }, 'Hold your arm up like this. Imagine a strap just above your head. How long could you stand like that on a moving train?', 'We built a road for our dead to cross over. In another world, some very able engineers dug a railway tunnel through it.');
          await d.say(VELL, 'Forty-one thousand dead from both worlds are riding in circles. The first passengers have been standing for ninety years. They’re awake.', `The empty seats are reserved for new arrivals. ${w.tale.aboard ? `Nineteen this morning. ${spoken(w.seats)} now.` : 'Nineteen of them.'} Each death near the line fills one. Only a full train goes through to the last stop.`);
          await d.look(stairs.at, 0.49);
          await d.say(ily, 'I’ve checked his figures. I was rather counting on a misplaced decimal.');
          await chorus(d, w, { brannoch: 'There’d be a woman in a red scarf. Hessa Emberhand. Is there a way to ask if she’s on board?', maren: `${spoken(w.seats)} people. Say people, when you say it.`, grukka: `Depends which ${spoken(w.seats).toLowerCase()}.`, pip: 'I don’t like that it makes sense. Can somebody make it stop making sense?' }, 3);
          continue;
        }
        if (c.id === 'what') {
          sheet = c.passed ? 'route' : 'ink';
          await d.look({ x: 10.25, y: -0.25 }, 0.4, { acting: sheet === 'route' ? 'route-end' : 'ink-blot' });
          if (sheet === 'route') {
            w.flag('knows-map'); w.regard('ilyrene', 1);
            w.did('You made a sketch of the red line from Glenmont to Shady Grove.');
            await d.say(null, `${c.by!.name} sees it. The colored lines aren’t a sigil. They’re a map. Follow the red line all the way from Glenmont and you come to Shady Grove.`);
            await d.say(ily, 'Eleven years ago, when I drew that map, his exact word was “premature.” I see he kept it.');
          } else await d.say(null, 'You can’t make sense of the lines. But there’s a blot of ink on the T in Tomas. Vell held his pen there long enough to soak through the page.');
          continue;
        }
        if (c.id === 'night-class') {
          await nightClass(d, w, stairs.at);
          await byStairs();
          break;
        }
        const joined = c.id === 'help';
        if (joined || (c.id === 'stop' && c.passed)) {
          w.flag('vell-spared');
          if (joined) {
            w.flag('cause'); w.judged({ maren: -2, pip: -2, brannoch: 1 });
            await d.say(VELL, 'I used to think the hard part would be getting someone to agree with me. Here. Take the list.', inspected ? 'I promised the three of them you’d hear them out. Come up, please.' : 'Three people have asked to go first. They know what it costs. They’d like someone else to read their names.');
            await d.crowd([stairs, ...VOLUNTEERS.map((person, i) => ({
              ...person, id: 'extra-' + person.name, at: { x: 10 + i, y: 2 }, facing: { x: 10, y: 10 },
            }))]);
            await d.look({ x: 11.5, y: 2.5 }, 0.68);
            await d.say(EDE, 'That’s Tomas. He can’t get a word out for the cough. I’m Ede. This is Lisbet, my sister.', 'Will you read ours together? She’s never gone anywhere without me.');
            await d.say(LISBET, 'I came here first, actually. I heard our mum through that wall, asking if she could sit down. She’s been dead twenty years.');
            await d.look({ x: 10.5, y: 2.5 }, 0.68, { acting: 'first' });
            await d.say(null, 'Tomas takes Vell’s pencil. Beside his own name he writes FIRST. It costs him a little breath to underline it.');
            await d.showObject('volunteer-list', true);
            await d.look({ x: 11.5, y: 2.5 }, 0.68);
            const read = await d.choose(null, 'The three of them wait by the altar. If you read their names from the sheet, they’ll die here and take three seats on the train.', [
              { id: 'read', text: 'Read the names. Keep the sisters together.', tone: 'blood' }, { id: 'not', text: 'Put the sheet down. Send all three upstairs alive.' },
            ]);
            if (read.id === 'read') {
              w.board(3); w.flag('names-read'); w.did('You read three names under Thornwood, because they asked you to.');
              await d.say(null, 'Tomas. Ede and Lisbet. You say them the way you’d want yours said. The old man stops coughing.');
              await byStairs();
              await d.showObject('volunteer-list', false);
              await d.look({ x: 11, y: 0 }, 0.68, { acting: 'erased' });
              await d.say(null, 'The sheet is three names shorter. There’s nobody left by the altar.');
              await d.look({ x: 11.5, y: 2.5 }, 0.68);
              await d.say(VOICE, 'Thank you for riding. Please take a seat.');
              await d.say(null, 'It’s a woman’s voice, pleasant, from slightly above you. Vell is watching your face.');
              await d.say(VELL, 'You heard that. Didn’t you. I never have.');
            } else {
              w.flag('names-spared'); w.did('You sent Tomas, Ede and Lisbet back up the stairs alive.');
              await d.say(null, 'Lisbet takes the old man’s arm. Halfway up the stairs the three of them stop for him to catch his breath.');
              await byStairs();
              await d.say(VELL, 'Now you’ll have to find three others. That’s harder. I hope they offer.');
            }
          } else {
            w.regard('ilyrene', 1); w.judged({ maren: 1, brannoch: 1, pip: 1 }); w.did('You talked the Conductor down.');
            await d.say(VELL, sheet === 'ink' ? 'Since yesterday. I told him the nib was split.' : 'Nine years I’ve spent looking for one.', 'Very well. I’ll stop. Just remember, every hour we spend looking is another hour on that strap.');
          }
          await d.say(null, 'Vell folds the sheet. The chanting stops. A sword scrapes on stone as a skeleton in old armor hauls itself out of the pit.');
          await d.meet(COLLECTORS);
          await d.say(VELL, 'I’m on your side. That’s a collector from the old road. It wants to see your fare. It’ll settle for a pulse.');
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
        const guards = shaken ? INTERRUPTED : CONGREGATION;
        if (shaken) {
          await d.meet(guards);
          await d.say(null, 'The chant breaks. ' + interruption.detail);
        }
        if (c.passed === false) await d.say(VELL, sheet === 'ink' ? 'Since yesterday. That’s a whole day I’ve made him wait. I gave him my word.' : 'I looked for one for nine years. I’m so tired of people having just thought of it.');
        await d.say(VELL, 'Stand clear, please.');
        await d.say(null, 'Vell draws breath to call the first name. “The red hood!” the elf calls. “The spell breaks when he falls. Mind the lamp oil!”');
        await battle(d, w, guards, { kind: 'leader', id: 'foe-0' }, 'oil');
        await byStairs();
        w.bury('vell'); w.did('You killed the Conductor under Thornwood.');
        await d.say(null, 'The Conductor falls against the altar, and the last name comes out as a breath. “Farragut North.”');
        if (heard) await d.say(ily, 'He used to cover the answers with his hand. Made you work it out for yourself.');
        else {
          w.flag('seats');
          await d.say(null, 'The elf picks up Vell’s notes and reads them standing. It takes her about a minute. She sits down.');
          await d.say(ily, 'A railway tunnel cuts through the old road for the dead. Forty-one thousand people from both worlds are trapped on the same train. Going round and round, wide awake. Some for ninety years.', `It only lets them off when it’s full. A death near the line fills a seat. ${spoken(w.seats)} still empty.`, 'I’ve just had to cross one off for Osric.');
        }
        break;
      }
      await d.look({ x: 10.5, y: 0 }, 0.7);
      await d.cue('doors');
      await d.openExit();
      await d.say(null, 'Two notes, going down. The far wall opens like a pair of doors. Through the gap you hear the bell again, miles ahead of you.');
      await d.say(ily, 'Ilyrene Vash, by the way. I was expelled for predicting this wall. If you’re following that bell, I’m coming. I want to see what else I got right.');
      await recruit(d, w, 'ilyrene', true);
      const through: Hotspot = { id: 'through', label: 'Through the doors', purpose: 'exit', at: { x: 11, y: 1 } };
      const fare: Hotspot = { id: 'fare-chest', label: 'Open fare chest', at: { x: 7, y: 1 } };
      if (await d.roam([fare, through]) === fare.id) {
        await d.lid(fare.at, true);
        await d.look({ x: 7.2, y: 1.2 }, 0.4);
        const extra = w.openChest(schoolParcel(w));
        w.flag('claim-slip');
        w.did(`You found a torn claim slip in the crypt${extra ? `, tied to a parcel marked “${extra.name}”` : ''}. Look for Drawer W at Lost Property.`);
        await d.showObject('fare-spoils', true);
        await d.say(null, 'A slip of pink paper catches on the hinge. It’s torn in half. “8:46. LOST PROPERTY. Drawer W.” Someone has gone over the W until the pencil went through.' +
          (extra ? ` A string ties it to a parcel marked “${extra.name}.”` : ''));
        await d.showObject('fare-spoils', false);
        await d.look(fare.at);
        await d.roam([through]);
      }
      if (w.mates.length > w.beside.length) await d.say(null, `${namesOf(w.mates.filter(m => !w.along(m)))} will catch you up. It’s that kind of wall.`);
    },
  },
];
