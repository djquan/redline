import { CLOTHS, HAIRS, type Look, SKINS } from '../rules/look';
import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Cast } from '../rules/monster';
import type { Chapter, Speaker } from './director';

const look = (o: Partial<Look> & Pick<Look, 'body'>): Look => ({ skin: SKINS[1]!, hair: HAIRS[1]!, cloth: CLOTHS[7]!, accent: CLOTHS[8]!, scale: 1, headgear: false, cape: false, features: [], ...o });

const HOB = { name: 'Hob Arden', look: look({ body: 'Rogue', skin: SKINS[1]!, hair: HAIRS[2]!, cloth: CLOTHS[2]!, accent: CLOTHS[1]!, features: ['beard'], scale: 0.98 }) };
const VANE = { name: 'Warden Vane', look: look({ body: 'Knight', skin: SKINS[4]!, hair: HAIRS[5]!, cloth: CLOTHS[5]!, accent: CLOTHS[2]!, cape: true }) };
const DENISE = { name: 'Denise Okafor', look: look({ body: 'Rogue', skin: SKINS[4]!, hair: HAIRS[0]!, cloth: '#2a3a5e', accent: '#bf0d3e', features: ['satchel'] }) };
const PROPHET: Speaker = { name: 'The Conductor', look: look({ body: 'Rogue_Hooded', skin: SKINS[0]!, cloth: '#7a1428', accent: '#e8c15a', cape: true, features: ['glow'] }) };

/** The Conductor comes first, because he is the one to stop. */
const CONGREGATION: Cast[] = [{ id: 'rift-adept', name: PROPHET.name, look: PROPHET.look! }, { id: 'cultist' }, { id: 'skeleton-guard' }, { id: 'skeleton-guard' }];
const COMMUTERS: Cast[] = [{ id: 'plague-zombie' }, { id: 'zombie-shambler' }, { id: 'giant-rat', round: 2 }, { id: 'giant-rat', round: 2 }, { id: 'zombie-shambler', round: 3 }];
/** One more answers each time the bell rings. */
const KEEPER = { name: 'The Tollkeeper', look: MONSTER_LOOKS.wight! };
const ANSWERING: Cast[] = [{ id: 'wight', name: KEEPER.name }, { id: 'skeleton-guard' }, { id: 'skeleton-guard', round: 2 }, { id: 'skeleton-guard', round: 3 }];

export const OPENING: Chapter[] = [
  {
    id: 'kettle', title: 'The Bell at Thornwood', place: 'Tollgate',
    async play(d) {
      await d.scene('tavern');
      await d.say(null, 'The Copper Kettle, an hour past closing. Nobody has gone home, because going home means walking past the north road.', 'You came for the notice on the door. It says WORK, and under that, in different handwriting, PLEASE.');
      let briefed = false;
      for (;;) {
        const spot = await d.roam([{ id: 'hob', label: HOB.name, at: { x: 9, y: 1 }, look: HOB.look, facing: { x: 9, y: 6 } }, { id: 'vane', label: VANE.name, at: { x: 15, y: 5 }, look: VANE.look, facing: { x: 5, y: 9 } }, ...(briefed ? [{ id: 'road', label: 'Take the north road', at: { x: 18, y: 3 } }] : [])]);
        if (spot === 'road') return;
        if (spot === 'hob') {
          if (d.has('hob-coin')) await d.say(HOB, 'Still here, still free. That offer won’t survive the morning, and I’m not sure about the rest of us.');
          else {
            await d.say(HOB, 'You’re the ones for the notice? Talk to the Warden, she’s got the purse. I’ve just got the ale, and tonight it’s free, which should tell you something.');
            const c = await d.choose(HOB, 'Folk who go up there come back wrong, or they come back with things. My cousin came back with this.', [{ id: 'look', text: 'Study the thing.', check: { skill: 'society', dc: 15 } }, { id: 'ask', text: 'Come back how, exactly?' }]);
            d.flag('hob-coin');
            if (c.id === 'ask') await d.say(HOB, 'Talking about a river with a roof on it. Lights that never gutter. He says he waited an hour for a carriage and when it came it was full, so he waited for the next one. He seemed more upset about that than anything.');
            else if (c.passed) await d.say(null, `${c.by!.name} turns it over. It’s a card, stiff as bone and light as a leaf, printed on both sides without one brushstroke. It isn’t enchanted. Somebody made thousands of these, and that is the frightening part.`);
            else await d.say(null, `${c.by!.name} turns it over. A stiff bright card. It smells faintly of pretzels.`);
          }
        }
        if (spot === 'vane' && briefed) await d.say(VANE, 'North road, lanterns on your left. I’d come with you, but then who’d be left to write to your families?');
        else if (spot === 'vane') {
          await d.say(VANE, 'The Toll-House at Thornwood has a bell. It hasn’t had a rope in ninety years. Three nights running it has rung on the hour.', 'There are goblins camped on the ruin and robed folk going in underneath it. The goblins are the ones I understand.');
          const c = await d.choose(VANE, 'Fifty silver to find out who’s ringing it, and make them stop.', [{ id: 'yes', text: 'We’ll go now, while they’re not expecting us.' }, { id: 'press', text: 'If it’s worth fifty, it’s worth telling us the rest.', check: { skill: 'diplomacy', dc: 15 } }, { id: 'lean', text: 'You already sent someone. What happened to them?', check: { skill: 'intimidation', dc: 15 } }]);
          if (c.passed) { d.flag('vane-truth'); await d.say(VANE, 'Six of mine went down. Two came up. They’d been gone an afternoon, and they swore it was a month.', 'One of them won’t stop saying two words. I had them written down in case they were a spell. “Doors closing.”'); }
          else if (c.passed === false) await d.say(VANE, 'I’ve told you what I’m paying you to know.');
          d.flag('flasks');
          await d.say(null, 'She counts out twenty-five and pushes it across the table, with a flask for each of you.');
          await d.say(VANE, 'Half now. The other half when it stops. The flasks are from my own stores, so drink them, don’t save them.');
          await d.say(VANE, 'North road. Keep the lanterns on your left. If you hear a chime, don’t answer it.');
          briefed = true;
        }
      }
    },
  },
  {
    id: 'thornwood', title: 'Thornwood Ruin', place: 'The north road',
    async play(d) {
      await d.scene('ruin', 'dusk');
      await d.say(null, 'The watchpost has been a ruin longer than it was a watchpost. A bell hangs in the last arch. As Vane said, there’s no rope.');
      await d.meet(['goblin-warrior', 'wolf', 'goblin-warrior']);
      const c = await d.choose(null, 'Goblins, by the far wall, arguing over something that glows. They haven’t seen you yet.', [{ id: 'fight', text: 'Hit them while they argue.' }, { id: 'talk', text: 'Hail them. Goblins hate a mystery as much as anyone.', check: { skill: 'diplomacy', dc: 16 } }, { id: 'scare', text: 'Tell them the bell is ringing for them.', check: { skill: 'deception', dc: 15 } }]);
      if (c.passed) { d.flag('goblins-thinned'); await d.say(null, 'Half of them decide they were just leaving. The other half have a wolf, and the wolf has opinions.'); }
      else if (c.passed === false) await d.say(null, 'They consider it. Then they consider how many of you there are, and reach for their knives.');
      await d.fight(c.passed ? ['goblin-warrior', 'wolf'] : ['goblin-warrior', 'wolf', 'goblin-warrior']);
      await d.say(null, 'The thing they were fighting over is a slab of black glass the size of a palm. It lights when you touch it. It says 8:47 and, below that, NO SERVICE.', 'Under the arch, a stair goes down. Warm air comes up it, and a sound like a very large animal clearing its throat.');
      await d.roam([{ id: 'down', label: 'Go down', at: { x: 10, y: 9 } }]);
    },
  },
  {
    id: 'crypt', title: 'Doors Opening', place: 'Beneath Thornwood',
    async play(d) {
      await d.scene('crypt');
      await d.meet(CONGREGATION);
      await d.say(null, 'Robed figures ring the altar. One stands apart in a red hood, reading aloud from a folded sheet of colored lines.');
      await d.say(PROPHET, '“Glenmont. Wheaton. Forest Glen.” Say them back to me. The names are the road, and the road is nearly here.');
      const c = await d.choose(PROPHET, 'Ah. Passengers.', [{ id: 'what', text: 'What is on that sheet?', check: { skill: 'occultism', dc: 15 } }, ...(d.has('vane-truth') ? [{ id: 'doors', text: '“Doors closing.”' }] : []), { id: 'stop', text: 'Read one more name and you’ll finish it through your teeth.' }]);
      const shaken = c.id === 'doors' || c.passed;
      if (c.passed) { d.flag('knows-map'); await d.say(null, `${c.by!.name} sees it. The colored lines aren’t a sigil. They’re a map, and the crypt is standing on one of the stops. Say so out loud, and one of the skeletons loses its place.`); }
      if (c.id === 'doors') await d.say(null, 'His finger stops on the page. One of the skeletons behind him folds up quietly, like a chair.');
      await d.say(PROPHET, 'Stand clear, please.');
      await d.say(null, 'The dead here move when he reads. If he stops, so do they.');
      await d.fight(shaken ? CONGREGATION.slice(0, -1) : CONGREGATION, { kind: 'leader', id: 'foe-0' });
      await d.say(null, 'The Conductor falls against the altar, and the last name comes out as a breath. “Farragut North.”', 'A chime sounds, two notes, descending. Then the far wall opens down the middle, exactly like a pair of doors.');
    },
  },
  {
    id: 'overlap', title: 'The Overlap', place: 'Neither here nor there',
    async play(d) {
      await d.scene('rift');
      await d.say(null, 'The crypt ends in a straight line. Past the line, the floor is black and smooth and has yellow paint on it. A yellow carriage stands there with no horse, and no sign it ever expected one.', 'Behind you, the stair to Thornwood is already the wrong size.');
      const spots = [{ id: 'taxi', label: 'The horseless carriage', at: { x: 14, y: 5 } }, { id: 'tear', label: 'Step through', at: { x: 13, y: 11 } }];
      for (;;) {
        const s = await d.roam(d.has('taxi') ? spots.slice(1) : spots);
        if (s === 'tear') break;
        d.flag('taxi');
        const c = await d.choose(null, 'A small box inside it is counting upward in red numerals. $214.75. $215.00.', [{ id: 'nature', text: 'Is it alive?', check: { skill: 'nature', dc: 13 } }, { id: 'leave', text: 'Leave it to its counting.' }]);
        if (c.passed) await d.say(null, `${c.by!.name} lays a hand on its flank. Warm, and trembling slightly. Not alive. Something is just burning in there, very politely.`);
        else if (c.passed === false) await d.say(null, `${c.by!.name} offers it a carrot. The box reads $215.25.`);
      }
      await d.say(null, 'The tear takes you the way a crowd takes you. No force you could point to, and no way to stand still.');
    },
  },
  {
    id: 'farragut', title: 'Farragut North', place: 'Washington, D.C.',
    async play(d) {
      await d.scene('metro');
      await d.meet(COMMUTERS);
      await d.say(null, 'A river with a roof on it. The ceiling is one long stone vault, coffered like a temple’s, and the lights in the floor don’t gutter.', 'Two people stand further down the platform. They’re very still, both facing the same way, like people waiting.');
      await d.roam([{ id: 'denise', label: 'A woman with a radio', at: { x: 9, y: 10 }, look: DENISE.look, facing: { x: 3, y: 11 } }]);
      await d.say(DENISE, 'Station’s closed. Station is extremely closed. If you’re with a convention, the convention is over.');
      const c = await d.choose(DENISE, 'Is that a real sword?', [{ id: 'yes', text: 'It is. Where are we?' }, { id: 'calm', text: 'You’ve been alone down here a while. Tell us what happened.', check: { skill: 'diplomacy', dc: 14 } }, { id: 'heal', text: 'You’re bleeding. Sit down.', check: { skill: 'medicine', dc: 14 } }]);
      if (c.passed) { d.flag('denise-trusts'); await d.say(DENISE, 'Okay. Okay. Denise. I run this station.', 'The 8:47 came in with its doors already open. The people on it got off like it was any other night. They just weren’t breathing. They’ve been waiting for a train ever since, and they get real upset if you’re in the way.'); }
      else await d.say(DENISE, 'Washington, D.C. The Red Line. It’s Tuesday. Any of that helping?', 'The 8:47 came in with its doors open and the people on it got off dead. I mean that they got off.');
      await d.say(DENISE, 'Oh no. They heard us. Okay. The gate upstairs is down, and I can get it open, but it’s a crank, and the crank is slow. Keep them off me.');
      await d.say(null, 'She’s through the door marked STAFF ONLY before you can answer. Behind it, something heavy starts to turn.');
      await d.fight(COMMUTERS, { kind: 'hold', rounds: 5 });
      await d.say(DENISE, 'Gate’s up! Go, go, go. Nineteen years I’ve been telling people not to hold the doors.', d.has('denise-trusts') ? 'You’re coming up with me. Escalator’s out, obviously. There’s something over the Mall you need to see, and I’d rather not see it by myself again.' : 'Escalator’s out. It was out before this. Come on, there’s something up there you should see.');
    },
  },
  {
    id: 'mall', title: 'Aboveground', place: 'The National Mall',
    async play(d) {
      await d.scene('mall', 'dusk');
      await d.look({ x: 3, y: 1 }, 1.25);
      await d.say(null, 'Sky, at last, and the right color. A lawn you could drill an army on. A white needle of stone, taller than anything in Tollgate, standing on its own reflection.');
      await d.roam([{ id: 'denise', label: DENISE.name, at: { x: 10, y: 10 }, look: DENISE.look, facing: { x: 4, y: 14 } }]);
      await d.look({ x: 9, y: -4 }, 1.6);
      await d.say(DENISE, 'That’s the Monument. That’s supposed to be there.', 'The bell tower next to it isn’t.');
      await d.say(null, 'It hangs in the dusk over the far trees, faint as breath on glass, one arch and no rope. Thornwood. While you watch, it gets a little less faint.');
      await d.say(DENISE, d.has('knows-map') ? 'You said there’s a map with the stops on it. There are ninety-eight stations in this system. How many bells have you people got?' : 'Every hour it’s a little more here. So are you, I guess. How many of those towers have you people got?');
      await d.say(null, 'The bell rings. All over the city, doors open.');
      await d.meet(ANSWERING);
      await d.say(null, 'One of them opens in the middle of the lawn, with no wall around it. What steps out wears a hat and coat ninety years out of fashion, with only bones to hang them on. He carries a ring of keys. A guard follows him through in what’s left of a uniform, and he pulls the door shut behind them both, out of habit.');
      await d.say(KEEPER, 'Bridge, road, or rail, it’s one toll. Fifty silver.');
      const acolyte = d.worships('tollkeeper');
      if (acolyte) {
        await d.say(null, `He looks longest at ${acolyte}, and at the coin on the cord around their neck.`);
        await d.say(KEEPER, 'One of mine. Then you know I can’t make exceptions.');
      }
      const c = await d.choose(KEEPER, 'Each.', [{ id: 'half', text: 'We’ve got twenty-five.' }, { id: 'rite', text: 'Your shift ended ninety years ago. Go home.', check: { skill: 'religion', dc: 15 } }, ...(d.has('knows-map') ? [{ id: 'map', text: 'You’re at the wrong end. Your line starts at Shady Grove.' }] : [])]);
      const short = c.id === 'map' || c.passed;
      if (c.id === 'map') await d.say(null, 'He takes out a folded sheet of colored lines and frowns at it. Somewhere under the grass, a door that was opening thinks better of it.');
      else if (c.passed) await d.say(KEEPER, 'Ninety. Is it.', 'Nobody came to relieve me.');
      else if (c.passed === false) await d.say(KEEPER, 'I’ll go when I’m relieved.');
      else await d.say(KEEPER, 'Then you may go halfway.');
      await d.say(null, 'He lifts the keys and the bell answers. Every time it rings, somebody else comes up to help him collect. Stop him, and it stops.');
      await d.fight(short ? ANSWERING.slice(0, -1) : ANSWERING, { kind: 'leader', id: 'foe-0' });
      await d.look({ x: 9, y: -4 }, 1.6);
      await d.say(null, 'The keys hit the grass and the coat comes down after them, empty. The hour turns over, and nothing rings.', 'The tower is still there. It has stopped getting clearer, and it hasn’t started going away.');
      if (acolyte) await d.say(null, `${acolyte} takes one key off the ring before the grass can have it. Somebody has to stand at the crossing.`);
      await d.say(DENISE, d.has('denise-trusts') ? 'I had you down as a convention. I’m sorry about that.' : 'So it is a real sword.');
      await d.say(null, 'The radio on her shoulder, silent since 8:47, clears its throat. “Farragut North, this is Fort Totten. We’ve got a door open down here and something coming up the stairs. Does anybody have, and I know how this sounds, a wizard?”', 'She holds the radio out to you.');
    },
  },
];
