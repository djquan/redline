import type { Cast } from '../rules/monster';
import type { Chapter, Director } from './director';
import { nicknames, pup } from './bell-pup';
import { here } from './number-six';
import { as, only } from './people';
import { FIN, LEON } from './water-and-wood';
import type { World } from './world';

export const PILOT = { ...here(FIN, 'pilot', 20.36, 4.75, 18, 12), lift: 0.43 };

const rays: Cast[] = [
  { id: 'bell-ray', at: { x: 11, y: 6 }, hpByParty: [24, 35, 42, 48] },
  { id: 'bell-ray', at: { x: 14, y: 4 } },
  { id: 'bell-ray', at: { x: 12, y: 8 }, round: 2 },
  { id: 'bell-ray', at: { x: 14, y: 6 }, round: 3 },
];

export const NINE_LOCKS: Chapter['play'] = async (d, w) => {
  await d.scene('tidecourt', 'night');
  if (w.has('blue-ration') && !w.has('borrowed-air')) await d.showObject('ward-reserve', true, false);
  if (w.has('blue-rehearsal')) await d.showObject('flap-open', true, false);
  const court = [here(FIN, 'fin', 9, 4, 11, 6)];
  await d.crowd(court);
  await d.meet(rays);
  await d.look({ x: 10.5, y: 4.7 }, 0.99);
  await d.say(null, 'The Drowned Court. A blue wing breaks the surface. From under the water comes the jingle of a little silver bell.');
  await d.say(FIN, w.has('borrowed-air') ? 'Your laundry’s keeping us going till noon. My mother says the air smells of lavender.'
    : w.has('blue-ration') ? 'We’ve got ten minutes until the east tank runs down. Do you have a river for me?'
    : 'I thought it was you. I looked up through the window and there you were, standing on a great big sun.');
  await d.say(FIN, 'Run the flood through the air pumps and I could fill the deep tanks. Enough for both wards. We could send air all the way down to your signal box.');
  if (w.has('borrowed-air')) await d.say(FIN, 'And the people on Eighth could have their dryers back.');
  await d.say(FIN, 'We used to harness bell rays to the pump. When the river broke through, they came straight back to work. I need them out of the way or they’ll go through the wheel.');
  const choice = await d.choose(FIN, 'They come to a bell. They go home to a song. Can you carry a tune?', [
    ...only(w.has('delivered-fizzwick'), { id: 'rude', text: 'Try the schoolyard rhyme. They’ll know the words.', why: 'You learned it from Mila' }),
    ...only(w.has('crew-divers'), { id: 'lead-ray', text: 'Have the divers swim ahead and take them home.', why: 'Your rescue crew' }),
    { id: 'choir', text: 'Let me conduct the choir.', why: 'Follow Fin’s hand signals' },
    { id: 'lure', text: 'Unbuckle a bell. Throw it through the outer gate.', check: { skill: 'nature', dc: 27 }, why: 'On a miss, light both signals under attack' },
    { id: 'lights', text: 'Light the two channel signals to guide them out.', why: 'Fight · Get beside each lamp and use Light signal under Gear' },
  ]);
  let lights = choice.passed === false || choice.id === 'lights';
  if (choice.id === 'choir') {
    await d.look({ x: 6.35, y: 1 }, 0.54);
    await d.say(null, 'Through the window you can see children with their cheeks puffed out and their mouths tight shut.');
    await d.say(FIN, 'Palm up, they breathe in. Fist, they hold. Palm down, they sing.');
    await d.look({ x: 6.35, y: 1 }, 0.59);
    const cue = await d.choose(null, 'They’re full of air already. A blue wing catches on the spokes.', [
      ...only(w.has('blue-rehearsal'), { id: 'sprat', text: 'Knock twice on the glass. Point to Sprat.', why: 'Her turn to conduct' }),
      { id: 'inhale', text: 'Turn your palm up.' },
      { id: 'sing', text: 'Turn your palm down.' },
      { id: 'hold-air', text: 'Make a fist.' },
    ]);
    lights = cue.id !== 'sing' && cue.id !== 'sprat';
    await d.look({ x: 6.35, y: 1 }, 0.54);
    if (lights) {
      await d.showObject('choir-miss', true);
      await d.say(null, 'Someone runs out of breath. A flock of enormous bubbles hits the window. The rays pull hard against the wheel.');
    } else {
      w.flag('fin-choir');
      if (cue.id === 'sprat') {
        w.flag('sprat-solo');
        await d.look({ x: 6.72, y: 1.41 }, 0.265);
        await d.cue('knock');
        await d.showObject('choir-sprat', true);
        await d.say(null, 'Sprat stands on the sill. She’s had the teaspoon ready in her fist the whole time. All nine wait for her to bring it down.');
        await d.look({ x: 6.35, y: 1 }, 0.54);
      }
      await d.showObject('choir-sing', true);
      await d.say(null, 'One note comes up from the bottom of the court, so deep you can feel it in your teeth. The rays fold their wings like umbrellas and follow it down.');
      if (cue.id === 'sprat') await d.say(FIN, 'We’ll have to see about getting her a bigger spoon.');
    }
    await d.showObject('choir-rest', true);
  } else if (choice.id === 'rude') {
    await d.look({ x: 8.55, y: 0.55 }, 0.69);
    await d.showObject('chair-afloat', true);
    await d.say(null, 'The first verse gets them turned around. On the rude bit, a bubble the size of a mattress comes up and takes the Queen’s chair with it.');
    await d.say(FIN, 'Leave it. I’ve got another one for summer.');
  } else if (choice.id === 'lead-ray') {
    await d.say(null, 'Nine divers lead them out. The smallest ray follows the biggest pair of feet.');
  } else if (choice.id === 'lure') {
    await d.say(null, lights ? 'The clapper comes off in your hand. The bell goes into the water without a sound.'
      : 'The bell rings once in the air, once under water. By the time it hits the bottom there’s a blue wing over it.');
  }
  if (lights) {
    await d.crowd([PILOT]);
    await d.look(PILOT.at, 0.52);
    await d.say(FIN, 'Keep apart on the wet stones. One shock can catch you both. I’ll take the boat. See the lamps on the rail? I’ll light one for every ray that gets home.');
    await d.look({ x: 14.9, y: 6 }, 1.19);
    await d.say(FIN, 'Get both shore signals green. I’ll lead one out each round. For the rest, undo the buckle under the chin. If the water goes quiet, ring twice. The next one’ll come right to you.');
    await d.crowd([]);
    const result = await d.fight(rays, { kind: 'signal', shoal: true, sites: [{ x: 15, y: 2 }, { x: 15, y: 11 }] });
    w.afterFight(result);
    w.flag('ray-signals');
    if (result.defeated === 0) w.flag('all-rays');
    if (!w.has('all-rays')) {
      await d.crowd(court);
      await d.look({ x: 9.3, y: 4 }, 0.72);
      await d.say(null, 'Fin collects the little bells. She takes the time to dry each one.');
    }
  } else {
    await d.meet([]);
    w.flag('all-rays');
  }
  if (w.has('all-rays')) {
    await d.crowd([...court, pup(9, 5, 9, 4)]);
    const pet = { ...FIN, acting: 'ray-pet' as const };
    await d.look({ x: 9, y: 5 }, 0.58, { acting: 'ray-arrives' });
    await d.say(null, 'The last ray swims back through the gate. Fin groans. A small blue nose pushes its way into her palm.');
    const pick = await d.choose(pet, 'I’ve been calling this one Number Four. She’s off the books now. Any ideas?', nicknames.map(({ id, text }) => ({ id, text })));
    w.flag(pick.id);
    const { name, reply } = nicknames.find(n => n.id === pick.id)!;
    await d.say(pet, reply);
    await d.look({ x: 9, y: 5 }, 0.58, { acting: 'ray-bell' });
    await d.cue('bell');
    await d.say(null, 'Fin puts a silver bell in your hand. You shake it once. Under the water, an answer.');
    await d.say(pet, 'One ring to ask if she wants to play. Two means it’s time to go home. She can hear you all the way down to the signal box.');
    w.did('You named a bell ray ' + name + '. Ring her bell in the signal box if you need a friend.');
    await d.crowd(court);
  }
  await d.look({ x: 12.3, y: 0.85 }, 0.59);
  await d.showObject('pump-on', true);
  await d.say(null, 'The wheel goes round. Both needles climb. On the far bank somebody takes a breath, stops, takes another.');
  await d.say(FIN, w.has('blue-ration') ? 'Oh, that feels good. Both wards. All day. I’ll have them put it in the paper.'
    : 'You’ll find a hose on the stairs. Hold the end over your mouth when you go under. Blow out before you breathe in.');
  w.flag('pumps-running');
  w.did('The Nine Locks took half the river. Both wards can breathe. The divers ran an air hose down to Esther.');
};

async function busRoute(d: Director, w: World) {
  const cleared = new Set<string>();
  for (;;) {
    await d.look({ x: 9, y: 6.5 }, 1.28);
    const spot = await d.roam([
      { id: 'read-bench', at: { x: 13, y: 9 }, label: 'Bench · Timetable', done: cleared.has('read-bench') },
      { id: 'listen-car', at: { x: 4, y: 4 }, label: 'Car radio', done: cleared.has('listen-car') },
      { id: 'ask-hydrant', at: { x: 12, y: 5 }, label: 'Water the pear', done: cleared.has('ask-hydrant') },
      { id: 'route-sign', at: { x: 7, y: 4 }, label: 'Set the lights', purpose: 'lead', height: 3.4 },
    ]);
    if (spot === 'route-sign') break;
    cleared.add(spot);
    if (spot === 'read-bench') {
      await d.look({ x: 13, y: 9 }, 0.68);
      await d.say(null, 'The six-fifteen pear. Local service to the ball field. Right at the light. Express service to the river. Straight ahead.');
      w.flag('pear-schedule');
    } else if (spot === 'listen-car') {
      await d.look({ x: 4.5, y: 4 }, 0.76);
      await d.say(null, w.has('green-radio') ? 'Same announcer. “And I really wish I was making this up.”' : 'The radio is still on. Someone is giving a traffic report through a mouthful of sandwich.');
      await d.say(null, '“Water main’s gone at the river. Take the local. Repeat, the express road’s closed to all traffic, including trees.”');
      w.flag('pear-traffic');
    } else {
      await d.look({ x: 12.6, y: 5.02 }, 0.53);
      await d.showObject('pear-sips', true);
      await d.say(null, 'You open the hydrant a crack. A root creeps out from under the sidewalk and takes a long drink. A brown paper lunch bag floats out of the drain.');
      await d.say(null, 'Inside, a game schedule. The home team hasn’t won a game since somebody planted a sycamore on second base.');
      w.flag('pear-drink');
    }
  }
  await d.look({ x: 7.5, y: 4.3 }, 0.77);
  const turn = await d.choose(LEON, 'Here she comes. Where do you want her?', [
    ...only(w.has('pear-drink') || w.has('green-library'), { id: 'root-route', text: 'Open the hydrant. Walk her roots down the empty drain.', why: 'Bypass both roads' }),
    { id: 'ball-field', text: 'Give her the right turn. Local service.', why: w.has('pear-schedule') ? 'To the ball field' : undefined },
    { id: 'express-pear', text: 'Straight through on the green. Express.', why: w.has('pear-traffic') ? 'The main is broken' : undefined },
    { id: 'slow-pear', text: 'Hold the red light and walk out in front of her.', check: { skill: 'survival', dc: 27 }, why: 'Lead her into the park by hand' },
  ]);
  const express = turn.id === 'express-pear' || turn.passed === false;
  if (w.has('pear-drink')) {
    await d.showObject('drinking-root', false);
    await d.showObject('lunch-sack', false);
  }
  await d.look(turn.id === 'root-route' ? { x: 14.2, y: 2.8 } : { x: 15.5, y: 1.5 }, 0.98);
  await d.showObject(express ? 'pear-straight' : turn.id === 'root-route' ? 'pear-dives' : 'pear-turns', true);
  if (express) {
    await d.say(null, turn.passed === false ? 'She nudges you gently onto the verge and goes straight ahead.' : 'The block goes straight through the light at a good clip.');
    await d.say(LEON, 'Broken main. She’ll sit in that puddle for a week. Pass me that wrench.');
    const backup = await d.choose(LEON, 'If we pull up the water pipe we can run it right into her roots. Takes the drinking fountains out of service.', [
      ...only(w.has('suds-pipe') || w.has('water-fixed'), { id: 'spare-pipe', text: 'Use a return pipe from Eighth.', why: 'You know where to cut in' }),
      ...only(w.tale.silver >= 12, { id: 'buy-pipe', text: 'Have a length of pipe delivered.', why: '12 silver · Keep the fountains' }),
      { id: 'dry-park', text: 'Pull the pipe. Put up signs by the fountains.', why: 'The park will need a water delivery' },
    ]);
    if (backup.id === 'buy-pipe') w.earn(-12);
    w.flag(backup.id);
  } else {
    if (turn.id === 'root-route') w.flag('root-route');
    w.flag('tree-ball');
    await d.say(null, turn.id === 'root-route' ? 'A neat row of manhole covers pops up and settles back into place. The pear surfaces in left field.'
      : 'The pear steps over the fence. A man with a bat walks around behind her to read the timetable.');
  }
}

export const BALL_FIELD: Chapter['play'] = async (d, w) => {
  await d.scene('orchard', 'day');
  await d.showObject('floor-home', true, false);
  await d.showObject('home-parade', false);
  await d.showObject('bike-path', true);
  if (w.has('green-bench-gone')) await d.showObject('bench-sprouts', true);
  await d.crowd([here(LEON, 'leon', 8, 5, 7, 4)]);
  await d.look({ x: 8, y: 5 }, 0.93);
  await d.say(LEON, 'Get the six-fifteen pear off this street and I can give her a river to drink. She’ll send a root through the tunnel. Thick as a footbridge.');
  await d.say(null, 'Under your boots a yellow stripe peels off the asphalt. The road is stretching its legs.');
  if (w.has('green-bench-gone')) await d.say(LEON, 'Remember that bench you chopped up? I planted a splinter. That’s it by the far curb.');
  if (w.has('thirty-pears')) await d.say(LEON, 'Heard you met her youngsters at the market. How’d they taste?');
  await d.say(LEON, 'We need to get her into the park without her putting down roots in the street. Check the timetable and the traffic. Then set the lights.');
  await busRoute(d, w);
  await d.look({ x: 8.3, y: 5.4 }, 0.87);
  await d.say(LEON, 'There. You can walk on that one all the way down. Don’t worry about the little white hairs. She’s only feeling for you.');
  if (w.along('grukka')) await d.say(as('grukka'), 'Try not to tickle her. I’ve seen what she does to a sidewalk.');
  w.flag('root-bridge');
  w.did(w.has('dry-park') ? 'The pear took half the river. Leon closed the drinking fountains in the park.' : 'The pear took half the river. Her roots make a bridge to the signal box.');
};
