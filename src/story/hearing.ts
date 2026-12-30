import type { Bystander, Chapter, Choice, Director } from './director';
import { JOE } from './long-table';
import { KAVI, LUZ } from './market';
import { ALBA, CITY_ACT, SYLVIE, here } from './number-six';
import { TRAVELLER, WORKER, as, chorus, only } from './people';
import { MAY } from './exchange';
import type { World } from './world';

/** Each shift puts a different proposal on the floor. A deadlock is a decision too. */
export function motions(w: World): Choice[] {
  return [
    ...only(w.has('shift-laundry'), { id: 'flats', text: 'Move the families. Lift all twelve cars.',
      why: w.has('dry-flats') ? 'Demolish Plover Street. No water at Eighth.' : 'Demolish Plover Street. Rehouse all thirty families.' }),
    ...only(w.has('shift-roofs'), { id: 'roof', text: 'Take the high road. Save the street.',
      why: w.has('light-rail') ? 'Half the passengers must cross on foot.' : 'Four people must hold the brakes.' }),
    ...only(w.has('shift-exchange'), { id: 'divide', text: 'Lift eight cars at the market.',
      why: 'Save the street. Four luggage cars stay below.' }),
    { id: 'brake', text: 'Stop the train. Go down ourselves.',
      why: 'Save the street. Passengers wait for rescue.' },
  ];
}

function framePhone(d: Director) {
  return d.look({ x: 15.46, y: 7.58 }, 0.35, { acting: 'hearing-phone' });
}

async function questions(d: Director, w: World) {
  const heard = new Set<string>();
  for (;;) {
    await d.look({ x: 15, y: 7 }, 0.85);
    const who = await d.choose(null, 'Questions before the vote?', [
      ...only(!heard.has('crew'), { id: 'crew', text: 'Alba, why Number Six?' }),
      ...only(!heard.has('loss'), { id: 'loss', text: 'Sylvie, what would you lose?' }),
      ...only(!heard.has('hitch'), { id: 'hitch', text: 'Kavi, who’d be up on the roof?' }),
      ...only(!heard.has('voice') && w.has('shift-exchange'), { id: 'voice', text: 'May, what does the train want?' }),
      ...only(!heard.has('guest-roll') && w.has('soup-witness'), { id: 'guest-roll', text: 'Joe, why list all twelve names?' }),
      { id: 'vote', text: 'Review the proposals and vote.' },
    ]);
    if (who.id === 'vote') return;
    heard.add(who.id);
    if (who.id === 'crew') {
      await d.look({ x: 16, y: 6 }, 0.41);
      await d.say(ALBA, 'We bored holes all along Plover Street. One came up through the floor of my mother’s shed. She’s sent me a bill.');
      await d.say(ALBA, 'Number Six sits on top of the old station. It’s the only lift long enough to take all twelve cars. The market lift takes eight.');
      w.flag('knows-lift');
    } else if (who.id === 'loss') {
      await d.look({ x: 14, y: 6 }, 0.39);
      await d.say({ ...SYLVIE, acting: 'floorboards' }, 'Those green boards under the radiator. I laid them sitting down, eight months gone with Ada. Had to get Dad to pull me up.');
      await d.say({ ...SYLVIE, to: ALBA, acting: 'house-price' }, 'You’ve got a figure for the house, Alba. What do I charge for standing in the street and watching it come down?');
      w.flag('green-floor');
    } else if (who.id === 'hitch') {
      await d.look({ x: 17, y: 7 }, 0.49);
      if (!w.has('shift-roofs')) await d.say(KAVI, 'Nobody. We ran out of daylight before we could test the line. I can’t put a train up there on a guess.');
      else if (w.has('light-rail')) await d.say(KAVI, 'The ones who can walk will have to. It’s four hundred yards on a beam. You can see the pavement through it.');
      else await d.say(KAVI, 'I’ll take the west brake. Three more to fill. Four of us holding the weight of a train in our hands till the last car clears.');
      w.flag('roof-cost');
    } else if (who.id === 'guest-roll') {
      await d.say({ ...JOE, acting: 'read-back' }, 'They said I’d agreed to give up my kitchen for good. I made them read it back. “Joe Thursday, one helping of duck.”',
        'You get the names down and what each one agreed to. Read the whole thing out while we’re still here.');
      w.flag('guest-roll');
    } else {
      await framePhone(d);
      await d.say(MAY, w.has('cut-cars') ? 'We’ve voted. Leave the last four cars down here. We’d like a receipt, please. You’d be surprised how much we’ve got between us.'
        : 'We want to get out. We want our things. I asked the boy across the aisle to choose. He put his arms round his suitcase.');
      w.flag('may-asked');
    }
  }
}

async function aftermath(d: Director, w: World, id: string) {
  if (id === 'flats') {
    await d.say(ALBA, 'Get the trucks. Start at the far end and work back. Nobody goes up in that lift until I’ve got thirty signatures.');
    if (w.has('lost-truck')) await d.say(KAVI, 'We’re down a truck. Take the bus. Mind you leave the pushchair seats clear.');
    if (w.has('dry-flats')) await d.say(LUZ, 'Put me down for the water run. Two buckets. Leave one at the bottom of the stairs for me.');
    await d.say(SYLVIE, 'I’m going to need a screwdriver.');
    if (w.along('brannoch')) await d.say(as('brannoch'), 'Flat head? I’ve got one. Show me what you want to take.');
    w.did('Thirty households are moving to Eighth. The train will come up through Plover Street.');
  } else if (id === 'roof') {
    await d.say(KAVI, 'Right. Start with the children. I’ll take the west end. Sylvie?');
    await d.say(SYLVIE, 'I’m getting a coat. You still take two sugars?');
    if (w.has('light-rail')) await d.say(LUZ, 'We’ll string a rope the length of the crossing. If you can see, take the hand of somebody who can’t.');
    else await d.say(ALBA, 'I’ll send my apprentice up with gloves. You’ll still be one short.');
    w.did('Kavi and Sylvie will take the train over the houses. The Free Platforms will run the brakes.');
  } else if (id === 'divide') {
    await framePhone(d);
    await d.say(MAY, w.has('cut-cars') ? 'We’ve been packing the last few things we can carry. Send that lift when you’re ready.'
      : 'Get a pencil, will you? If we don’t write down what’s in those cars, they’ll be calling them empty by morning.');
    await d.say(LUZ, 'I’ll take the list. Name first. Then the things you’re coming back for.');
    w.did('The market lift will take eight passenger cars. Luz is keeping a list of what stays below.');
  } else {
    await d.say(ALBA, 'I can stop the train. It’ll knock everybody out of their seats. Somebody needs to warn them.');
    if (w.has('shift-exchange')) {
      await framePhone(d);
      await d.say(MAY, 'Already done. Give us thirty seconds to get the baby down on the floor.');
    } else await d.say(LUZ, 'I can ring all the phones in the car at once. That’ll get their attention.');
    w.did('You voted for an emergency stop. Meet Alba at the brake outside Number Six.');
  }
  w.flag('city-' + id);
  const kept = (w.has('pledge-houses') && id !== 'flats') || (w.has('pledge-riders') && id !== 'brake') ||
    (w.has('pledge-count') && w.has('shift-exchange'));
  if (kept) w.flag('pledge-kept');
  else if (w.has('pledge-houses') && id === 'flats') await d.say(SYLVIE, 'When you came to breakfast you said you’d speak for the street. I thought you meant something else.');
  else if (w.has('pledge-count')) await d.say(LUZ, 'You asked who’d speak for them. We’re going to have to tell them nobody did.');
  else if (w.has('pledge-riders')) await d.say(ALBA, 'You said those people had waited long enough. I hope you’re quick.');
}

function assembly(w: World, voted = false): Bystander[] {
  const neighbors: Bystander[] = [
    { id: 'extra-balance', look: { ...TRAVELLER, cloth: '#276e60', features: ['beard', 'glasses'] },
      at: { x: 13, y: 7 }, facing: { x: 12, y: 7 }, seated: 'bench', lift: 0.61 },
    { id: 'extra-nurse', look: { ...TRAVELLER, cloth: '#638fac', features: ['glasses'] }, at: { x: 14, y: 5 }, facing: { x: 15, y: 7 } },
    { id: 'extra-mir', look: { ...WORKER, cloth: '#df692c', features: ['beard'] }, at: { x: 12, y: 8 }, facing: { x: 16, y: 7 } },
    { id: 'extra-clerk', look: { ...TRAVELLER, cloth: '#72426c', features: ['braids'] }, at: { x: 14, y: 8 }, facing: { x: 14, y: 7 }, seated: 'scribe' },
  ];
  if (voted) {
    neighbors[0] = { id: 'extra-balance', look: neighbors[0]!.look, at: { x: 12, y: 7 }, facing: { x: 16, y: 7 } };
  }
  if (w.has('soup-witness')) neighbors.push(here(JOE, 'joe', 13, 6, 15, 7));
  return [...neighbors, { ...here(ALBA, 'alba', 16, 6, 16, 7), seated: 'bench', lift: 0.15, offset: { x: 0.02, y: -0.17 } },
    here(SYLVIE, 'sylvie', 14, 6, 16, 7), here(LUZ, 'luz', 15, 8, 16, 6), here(KAVI, 'kavi', 17, 7, 14, 7)];
}

export const HEARING: Chapter = {
  id: 'hearing', place: CITY_ACT, title: 'A Show of Hands',
  lead: () => 'Hear the witnesses and choose how to bring up the lost train.',
  async play(d, w) {
    await d.scene('market', 'night', { marks: [{ x: 16, y: 8 }, { x: 17, y: 8 }, { x: 17, y: 9 }, { x: 18, y: 8 }] });
    await d.showObject('town-hall', true);
    await d.crowd(assembly(w));
    await d.look({ x: 15.5, y: 7.5 }, 0.67);
    await d.say(null, 'Two fruit tables make a town hall. A man sits on the short end to keep the whole thing level.');
    await d.look({ x: 14, y: 6 }, 0.5);
    await d.say({ ...SYLVIE, to: ALBA }, w.has('shift-laundry')
      ? 'That’s my kitchen you’re knocking down. Put that in the minutes. And turn that paper over. You’re writing on the demolition order.'
      : 'If the houses are safe, why have you still got a demolition order? And why are you taking the minutes on the back of it?');
    await d.say(ALBA, 'Fair enough. Who’s got a clean sheet?');
    if (w.has('soup-witness')) {
      await d.showObject('guest-book', true);
      await d.say({ ...JOE, to: LUZ, acting: 'twelve-lines' }, 'Back of my order book’s clean. Leave me the first twelve lines.');
      await d.say(null, 'Joe gives the name of every guest who signed the club’s order book. He puts his own name last.');
    }
    await d.look({ x: 16, y: 6 }, 0.47);
    if (w.has('shift-laundry')) await d.say(ALBA, 'Thirty keys for thirty families. Once everybody’s moved to Eighth, we can clear Plover Street and lift all twelve cars through it.');
    else await d.say(ALBA, 'Thirty bus tickets. That’s all I’ve got for Plover Street. The flats on Eighth are still locked, so the houses stay up.');
    if (w.has('shift-roofs')) await d.say({ ...KAVI, to: SYLVIE }, w.has('light-rail') ? 'The high road held half a load. We can take the train over if half the people walk.'
      : 'We tested the track above the market. It’ll carry the train. I’m looking for three people to hold the brakes with me.');
    if (w.has('shift-exchange')) {
      await d.look({ x: 15, y: 8 }, 0.5);
      await d.say(LUZ, 'Car Three, you’re on speaker. We can bring all eight passenger cars up here at the market. Your luggage would have to stay below.');
      await framePhone(d);
      if (w.has('live-witness')) {
        await d.say(null, 'Eight cars full of people hold their breath. On the little red phone, somebody clears her throat.');
        await framePhone(d);
      }
      await d.say(MAY, 'Before we start, does anybody know what day it is?');
      await d.say(SYLVIE, 'Thursday.');
      await framePhone(d);
      await d.say(MAY, 'Oh, good. Still Thursday.');
    }
    await chorus(d, w, {
      maren: 'A vote’s easy. Look at the person you’re asking to move when you put your hand up.',
      pip: 'Twelve cars. Lift takes eight. I bet we’re about to hear how little anybody really needs.',
      fizzwick: 'I’ll take the minutes. I know how to write in the dark.',
    }, 1);
    await questions(d, w);
    await d.look({ x: 16, y: 6 }, 0.52);
    const plan = await d.choose(ALBA, 'Which plan do you put to the vote?', motions(w));
    await d.look({ x: 15.5, y: 7.5 }, 0.65);
    await d.crowd(assembly(w, true));
    await d.showObject('motion-carried', true);
    await d.look({ x: 14.5, y: 7 }, 0.65, { acting: 'show-of-hands' });
    const keys = w.has('shift-laundry');
    await d.say(null, 'The man on the short end stands to vote. ' + (keys ? 'Thirty keys' : 'The bus tickets') + ' slide into Alba’s lap. One hand goes up, then another. The motion carries.');
    if (w.has('guest-roll')) await d.say(null, 'The clerk reads each promise back. Once for the room.' + (w.has('shift-exchange') ? ' Once more into the telephone.' : ''));
    await aftermath(d, w, plan.id);
    await d.look({ x: 16.16, y: 5.92 }, 0.39, { acting: 'hearing-bell' });
    await d.cue('bell');
    await d.say(null, (keys ? 'The keys in Alba’s lap start to rattle.' : 'The brass clip on Alba’s tickets jumps.') +
      ' A bell rings under the cobbles. A pause, just long enough to answer.');
    await d.cue('bell');
    await d.say(ALBA, 'That’s the call bell on the little lift. The train doesn’t stop there. Who’s pressing it?');
    await d.look({ x: 14, y: 6 }, 0.41);
    await d.say({ ...SYLVIE, to: ALBA }, 'I know. Get me to the door.');
  },
};
