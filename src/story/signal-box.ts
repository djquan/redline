import type { Chapter, Choice, Director, Speaker } from './director';
import { trace } from './network-notes';
import { LUZ } from './market';
import { here } from './number-six';
import { chorus, only, TRAVELLER, VOICE } from './people';
import { TRANSFERS, type Line } from './plover';
import { signalChest } from './relief-fund';
import { FOURTH_ACT } from './school';
import type { World } from './world';

export const ESTHER: Required<Speaker> = {
  name: 'Esther Lane', look: { ...TRAVELLER, cloth: '#bc2030', accent: '#f1b546', hair: '#ded2ba', skin: '#965040', features: ['glasses', 'braids'] },
};
export const headset = { ...LUZ, name: LUZ.name + ' · on the phone' };
export const atDesk = here(ESTHER, 'esther', 16, 4, 12, 6);
const chest = { x: 7, y: 9 };

const approaches: Record<Line, Omit<Choice, 'id'>> = {
  blue: { text: 'Dive under the gate with Fin’s air hose.', why: 'Blue · Find the release by touch' },
  green: { text: 'Send the pear tree across the flood channel.', why: 'Green · Give the roots a path' },
  orange: { text: 'Bring the service lift up under the gate.', why: 'Orange · Control the pressure' },
  silver: { text: 'Wind back the gate with Joe’s key.', why: 'Silver · Spend the last minute' },
};

async function dive(d: Director, w: World) {
  await d.look({ x: 9, y: 7 }, 0.64);
  await d.say(null, 'You blow the water out of the hose. One good breath. The tiles slip away under your knees.');
  await d.say(headset, 'Three chains under there. The one that opens the gate will be taking its weight. Leave the loose ones alone.');
  if (w.has('all-rays')) await d.say(null, 'A soft wing goes by your cheek. A little bell catches on the middle chain. You feel the whole chain ring like a fiddle string.');
  const pick = await d.choose(null, 'You can just fit a hand through the bars.', [
    ...only(w.has('crew-divers'), { id: 'diver-tap', text: 'Tap on the hose. Get a diver to take the other end.' }),
    { id: 'chain-left', text: 'Catch the loop drifting in the current.' },
    { id: 'chain-mid', text: 'Pull the chain stretched straight as a wire.' },
    { id: 'chain-right', text: 'Put your arm through the coil on the floor.' },
  ]);
  if (pick.id === 'diver-tap') await d.say(null, 'A hand in a rubber glove closes over yours. Together you pull down so hard your feet come off the bottom.');
  else if (pick.id === 'chain-mid') await d.say(null, 'The chain slips one link, then another. You ride it up to the surface.');
  else {
    await d.say(null, 'The chain comes away in your hand. In the dark you feel a smaller hand take it from you and put yours on the right one.');
    return false;
  }
  return true;
}

async function grow(d: Director, w: World) {
  await d.look({ x: 10, y: 5 }, 0.81);
  await d.say(null, 'The pear sends up a tender green shoot between two tiles. It tries the steel post, bends double and lies down.');
  await d.say(headset, 'The gate slides down into the floor. Give her something to wind around at the top. She’ll pull it down as she grows.');
  const pick = await d.choose(null, 'There are two brass wheels on the gate. A metal bar runs along the top.', [
    ...only(w.has('kavi-rope') && !w.has('rope-used'), { id: 'lash-gate', text: 'Tie a loop over the top bar.', why: 'Kavi’s rope' }),
    ...only(w.has('root-route'), { id: 'hydrant-route', text: 'Move the drip hose up the gate. She’ll follow it.', why: 'The trick at the hydrant' }),
    { id: 'through-wheel', text: 'Thread the shoot through the nearer wheel.' },
    { id: 'over-bar', text: 'Throw your wet jacket over the bar. Run a sleeve down to her.' },
  ]);
  if (pick.id === 'through-wheel') {
    await d.say(null, 'The wheel spins like a propeller. The shoot lashes back at you. A small hand comes through the bars to catch it and pulls it up to the crossbar.');
    return false;
  }
  if (pick.id === 'lash-gate') w.flag('rope-used');
  await d.say(null, pick.id === 'over-bar' ? 'She climbs the sleeve and puts out a leaf through every buttonhole. Your jacket is going to be here a long time.'
    : 'The shoot catches. A whole tree’s worth of roots come over the top and pull.');
  return true;
}

async function lift(d: Director, w: World) {
  await d.look({ x: 10.1, y: 8 }, 0.77);
  await d.say(null, 'The iron deck of the lift is a foot below the water. Inside the steam gauge, a ladybird trudges round the dial.');
  await d.say(headset, 'The lift’s at the bottom. Gate’s at the top. One goes up, the other comes down. The needle has to stay in the white.');
  const pick = await d.choose(null, 'The needle climbs through the white. It’s just touching the red above it.', [
    ...only(w.has('rosa-map'), { id: 'heel-vent', text: 'Feel for the pedal under the water. Step on it.', why: 'The map in Rosa’s right boot' }),
    ...only(w.has('ward-hands') || w.has('ward-heat'), { id: 'steady', text: 'Ask the ward to draw off some steam for the baths.', why: 'Friends at the hospital' }),
    ...only(w.has('clocked-out'), { id: 'valve', text: 'Offer a finger to one of the little hands.', why: 'You clocked them out at the Works' }),
    { id: 'stoke', text: 'Give it more steam.' },
    { id: 'bleed', text: 'Crack the vent. Let a little steam out.' },
    { id: 'shut-down', text: 'Shut off the turbine.' },
  ]);
  if (pick.id === 'heel-vent') {
    w.flag('boot-vent');
    await d.say(null, 'A little brass disc gives under your heel. A jet of steam blows out under the gate and the needle settles in the white. You lift your foot to let the ladybird off.');
    return true;
  }
  if (pick.id === 'valve') {
    await d.say(null, 'Five sooty fingers close round yours. Together you turn the valve a quarter inch. The little hand draws a house in the steam before it lets go.');
    return true;
  }
  if (pick.id === 'stoke' || pick.id === 'shut-down') {
    await d.say(null, pick.id === 'stoke' ? 'The needle goes right round. The ladybird flies.' : 'The lift sinks. The water closes over the gauge.');
    await d.say(null, 'A small hand appears in the reflection on the glass. It works the valve until the needle stands in the white.');
    return false;
  }
  await d.say(null, pick.id === 'steady' ? 'Three floors up, somebody pulls the plug on a tub. The needle comes back down. Somebody else wants a bath.'
    : 'A thin white feather curls out of the vent. The ladybird rides the needle back down to safety.');
  return true;
}

async function borrow(d: Director, w: World) {
  await d.look({ x: 9.7, y: 6.6 }, 0.71);
  w.flag('spent-key');
  await d.showObject('lock-closed', false);
  await d.showObject('lock-silver', true);
  await d.look({ x: 10.5, y: 7 }, 0.56);
  await d.say(null, 'The key turns in the axle. The gate sinks into the floor. A silver dial shines through the water at your feet.');
  await d.say(headset, 'You’ve got a minute to jam the gate. There’s a toolbox on the bank.');
  await d.look({ x: 10.5, y: 7 }, 0.57);
  const pick = await d.choose(null, 'You have 60 seconds. Fetching tools takes ten seconds each way.', [
    ...only(w.has('delivered-ilyrene'), { id: 'glass-wedge', text: 'Read the hands in reverse. Turn the key back as the minute runs out.', why: 'Ilyrene’s lesson at the clock' }),
    { id: 'weld', text: 'Fetch the torch. Weld the axle in place.', why: '40 seconds of work' },
    { id: 'bolts', text: 'Bring both bolts in one trip. Lock the wheels.', why: '30 seconds of work' },
    { id: 'both', text: 'Put in one bolt and weld it shut.', why: '55 seconds of work' },
  ]);
  const slow = pick.id === 'both';
  const seconds = slow ? 75 : pick.id === 'weld' ? 60 : pick.id === 'bolts' ? 50 : 59;
  await d.look({ x: 10.5, y: 7 }, 0.55, { acting: { gateSeconds: seconds } });
  if (slow) await d.say(null, 'The minute runs out with fifteen seconds of welding left. In the polished brass, a second pair of hands takes the torch.');
  else await d.say(null, pick.id === 'glass-wedge' ? 'For fifty-nine seconds the axle is trying to turn both ways at once. It seizes with a satisfying clunk.'
    : pick.id === 'weld' ? 'The last spark goes out exactly on the minute.' : 'Ten seconds to spare. You use two of them to swear at the hot metal.');
  return !slow;
}

const crossing = { blue: dive, green: grow, orange: lift, silver: borrow };

async function through(d: Director, w: World) {
  await d.look({ x: 10.1, y: 5 }, 1.45);
  await d.say(null, 'At the bottom of the stairs a strip of black and yellow paint runs along the footway. A steel gate cuts the room in two.');
  await d.look(atDesk.at, 0.67);
  await d.say(null, 'Across the water, a woman in a red sweater stands on tiptoe to keep her headset cord out of the wet.');
  await d.say(VOICE, 'You did come. I’ve been trying to think what to do if you did.');
  await d.look({ x: 9.5, y: 6.5 }, 1.07);
  await d.say(headset, 'The river’s off the stairs. Still a fair current either side of the footway. You’ll need to get the gate down.');
  const routes = TRANSFERS.filter(l => w.has('spillway-' + l.id));
  const options = routes.map(({ id }) => ({ id: 'cross-' + id, ...approaches[id] }));
  const spare = { id: 'manual', text: 'Turn the wheel by hand.' };
  const choice = await d.choose(null, 'How will you get to Esther?', options.length ? options : [spare]);
  const route = routes.find(l => choice.id === 'cross-' + l.id);
  if (route) {
    if (await crossing[route.id](d, w)) {
      w.flag('free-hand');
      await d.say(null, 'You catch something before it falls into the water. A brass crank, worn smooth at one end.');
    } else {
      w.flag('hand-help');
      await d.say(headset, 'Who was that helping you? I thought you said she was on the other side.');
    }
    w.flag(choice.id);
  }
  if (route?.id !== 'silver') {
    await d.showObject('lock-closed', false);
    if (route) await d.showObject(`lock-${route.id}`, true);
  }
  await d.say(null, 'The gate settles into its slot. Across the water the woman in the red sweater waves with both hands.');
  w.flag('lock-open');
  w.did('You opened the footway' + (route ? ' with help from the ' + route.line + ' Line.' : '.'));
}

async function search(d: Director, w: World) {
  for (;;) {
    await d.look({ x: 9.5, y: 6 }, 1.58);
    const id = await d.roam([
      { id: 'open-signal', label: 'Open signal chest', at: chest, height: 2.88, done: w.has('signal-chest') },
      { id: 'switches', label: 'Trace the wire', at: { x: 13, y: 0 }, height: 4, done: w.has('wet-wire') },
      { id: 'esther', label: 'Esther Lane', at: atDesk.at, height: 3.35, actor: atDesk.id, purpose: 'lead',
        gatherAt: [{ x: 15, y: 4 }, { x: 15, y: 5 }, { x: 16, y: 5 }, { x: 14, y: 4 }] },
    ]);
    if (id === 'esther') return;
    if (id === 'open-signal') {
      await d.look(chest, 0.66);
      await d.lid(chest, true);
      const item = w.openChest(signalChest(w));
      w.flag('signal-chest');
      await d.say(null, 'A gold chest on a rubber mat. The air inside smells of peppermint. Somebody has been keeping their lunch in here.');
      if (item) await d.say(null, 'Under a napkin, a parcel marked FOR THE NIGHT CREW. ' + item.name + '. ' + item.text);
      else {
        w.earn(14);
        await d.say(null, 'Under a napkin, the night crew’s back pay. Fourteen silver.');
      }
      await d.say(VOICE, 'Help yourself. Would you mind leaving me the sandwich?');
    } else {
      await d.look({ x: 13.2, y: 1 }, 0.62);
      await d.say(null, 'A red cord runs from the board to the bottom of the river. Each time you speak, two little bulbs light up. One for you. One a fraction later.');
      await d.say(null, 'The label on the second bulb reads FARRAGUT NORTH. A twist of wet copper holds the plug in place.');
      w.flag('wet-wire');
    }
  }
}

export const OTHER_VOICE: Speaker = { name: 'Your voice · on the phone' };

async function tea(d: Director, w: World) {
  await d.look({ x: 15.6, y: 3.45 }, 0.74);
  await d.say(ESTHER, 'Tea?');
  await d.say(null, 'Her voice comes off the ceiling. She takes the plug out of the desk and tries again.');
  await d.say(ESTHER, 'Tea?');
  await d.say(null, 'This time it comes from a few feet away. She has to clear her throat.');
  w.flag('met-esther');
  const respond = await d.choose(null, 'Esther reaches for the red kettle. A tidy row of little burns across the back of her hand.', [
    { id: 'tea', text: 'Take the kettle. Pour her a cup.' },
    { id: 'seats', text: '“You asked me to kill people.”' },
    ...only(w.has('voice-home') || w.has('call-home'), { id: 'practice', text: '“I’ve been practicing too. Welcome home.”' }),
    ...only(w.has('kept-trace'), { id: 'show-trace', text: 'Show her what you kept from the train.', why: trace(w.tale.ending).name }),
  ]);
  w.flag('esther-' + respond.id);
  if (respond.id === 'tea') {
    await d.say(null, 'She takes hers with two sugars. She takes yours with two sugars as well. Halfway down the second cup she notices.');
    await d.say(ESTHER, 'I’m sorry. I’d forgotten what the other cup was for.');
  } else if (respond.id === 'seats') {
    await d.say(ESTHER, 'Yes.');
    await d.say(null, 'She puts the kettle down.');
    await d.say(ESTHER, 'The first time I asked, I went into the ladies’ and was sick. The second time I put a bucket under the desk.');
    await d.say(ESTHER, 'There came a day when I took it home. That’s the bit I’d like to be able to explain.');
  } else if (respond.id === 'practice') {
    await d.say(ESTHER, 'Very good. Could you do it once more? I’d like to get it on tape.');
    await d.say(null, 'She presses a key. When you play it back, there’s a second voice saying it along with you.');
  } else {
    const item = trace(w.tale.ending);
    await d.look({ x: 15.6, y: 3.45 }, 0.74, { acting: { trainKeepsake: item.trainKeepsake } });
    await d.say(null, item.name + '. You put it on the dry end of the desk. Esther reaches into a drawer and takes out an index card.');
    await d.say(ESTHER, 'I had somebody looking for this. Funny. The claim’s in your handwriting.');
  }
  if (respond.id !== 'seats') {
    await d.say(ESTHER, 'I asked you to fill the train. I’ve said it over in my head since. I made it sound like finding people a place to sit.');
    if (w.has('platform-blood')) await d.say(ESTHER, 'I could hear what was happening on the platform. I kept reading out the numbers.');
  }
  const reply = await d.choose(ESTHER, 'When I asked you to help me down here, was that the first thing you thought of?', [
    { id: 'why', text: '“Yes. I wanted to see who could ask that of me.”' },
    { id: 'first', text: '“The first thing I thought was how scared you sounded.”' },
    { id: 'listen', text: '“Turn the microphone on. Tell the others what you asked.”' },
    { id: 'later', text: '“Ask me when we’re both dry.”' },
  ]);
  w.flag('answer-' + reply.id);
  if (reply.id === 'listen') {
    await d.say(null, 'She pushes the plug home. A hum runs along the rail.');
    await d.say(ESTHER, 'This is Esther Lane, in the signal box at First Station. I have a statement to make about the eight forty-seven.');
    await d.say(null, 'You sit with her while she makes it. Twice she lifts a shaking hand to switch off the microphone. Both times she puts it back in her lap.');
    await d.say(headset, 'I got the whole thing. I can play it at the market. I’ll want her there to take questions.');
  } else if (reply.id === 'first') await d.say(ESTHER, 'I thought I’d done quite well at sounding calm. I’m glad I didn’t.');
  else if (reply.id === 'why') await d.say(null, 'She meets your eyes. For the first time since you got here she lets you look at her.');
  else await d.say(ESTHER, 'I will.');
  await d.say(null, 'One light on the board is still on. Esther takes the headset off and puts it down very carefully.');
  await d.say(ESTHER, 'Come and see what’s kept me here.');
  w.did('You met Esther Lane. ' + (reply.id === 'listen' ? 'Luz recorded her statement about the train.' : 'The call from Farragut North is still connected.'));
}

async function answer(d: Director, w: World) {
  await d.look({ x: 15, y: 1 }, 0.89);
  await d.say(null, w.has('wet-wire') ? 'The two bulbs again. This time the second one comes on first.' : 'Two little bulbs light up above a label marked FARRAGUT NORTH.');
  await d.say(ESTHER, w.tale.ending === 'relieved' ? 'When you took off the cap and went to get the little girl, somebody in the windscreen put it back on.'
    : 'When you climbed through the glass to get the little girl, who did you leave on the phone?');
  await chorus(d, w, {
    maren: 'What did we do with the person in the glass?',
    pip: 'You know how I know I’m running late? The other fellow in the shop window is usually a few steps ahead of me.',
    brannoch: 'At school they called the children copies. I’d like to hear what this one calls themself.',
    grukka: 'When we went through, I looked back. I saw you put your hand up. I thought you were waving.',
    fizzwick: 'I sang a round with my reflection once. He came in early. He was right.',
    ilyrene: 'Two lights. A circuit going out and a circuit coming back. I think we should let them speak first.',
  }, 1);
  await d.say(ESTHER, 'Here. Hold the cord up. If it goes in the water again we’ll lose them.');
  await d.say(OTHER_VOICE, 'Hello?');
  await d.say(null, 'It’s the voice you hear when you speak with your hands cupped over your ears.');
  const first = await d.choose(OTHER_VOICE, 'Did she get home? The little girl with the pear?', [
    { id: 'ada-safe', text: '“Yes. She’s got an aunt to invite to her birthday.”' },
    { id: 'ada-name', text: '“Her name’s Ada. She’s home safe. What’s yours?”' },
    ...only(w.has('hand-help'), { id: 'thanks-hand', text: '“She did. Was it you at the gate?”' }),
  ]);
  if (first.id === 'thanks-hand') await d.say(OTHER_VOICE, 'You were stuck. I could get a hand through where you couldn’t.');
  if (first.id === 'ada-safe') await d.say(OTHER_VOICE, 'Oh good. I was starting to get sick of that pear. I could taste it every time she took a bite.');
  await d.say(OTHER_VOICE, 'I’ve been going by Em. There’s a sign here. EMERGENCY TELEPHONE. I tried the whole thing for a bit.');
  await d.say(null, 'You hear a laugh. Your own, except that you usually stop a little sooner.');
  await d.say(OTHER_VOICE, 'Can I ask you something? When you get back here, do I have to go back to doing everything you do?');
  w.flag('em-called');
  w.did('Your reflection stayed on the phone at Farragut North. They’ve picked a name. Em.');
}

export const SIGNAL_BOX: Chapter = {
  id: 'signal-box', title: 'The Other Cup', place: FOURTH_ACT,
  lead(w) {
    if (w.has('met-esther')) return 'Listen to the call from Farragut North.';
    if (w.has('lock-open')) return 'Cross the footway to Esther at the desk.';
    return 'Get the floodgate down so you can reach Esther.';
  },
  async play(d, w) {
    await d.scene('lock', 'night');
    await d.showObject('lock-closed', true, false);
    await d.showObject('lock-wire', true, false);
    if (w.has('ferry-river')) await d.showObject('lock-buoy', true, false);
    await d.crowd([atDesk]);
    await through(d, w);
    await search(d, w);
    await tea(d, w);
    await answer(d, w);
  },
};
