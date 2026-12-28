import type { Director } from './director';
import { LUZ } from './market';
import { here } from './number-six';
import { as, only } from './people';
import type { World } from './world';

export const MAY = { name: 'May Flowers · on the phone', look: { ...LUZ.look, skin: '#653924', hair: '#c4c9bb', cloth: '#ba6239', features: ['glasses' as const] } };

async function number(d: Director, w: World) {
  for (;;) {
    const listen = await d.roam([
      { id: 'cord', label: 'Trace the patch cord', at: { x: 9, y: 0 }, height: 3.4, done: w.has('flowers-cord') },
      { id: 'book', label: 'Read the call book', at: { x: 9, y: 6 }, height: 1.3, done: w.has('flowers-book') },
      { id: 'receiver', label: 'Take a receiver', at: { x: 1, y: 7 }, purpose: 'lead', height: 2.8 },
    ]);
    if (listen === 'cord') {
      w.flag('flowers-cord');
      await d.look({ x: 8.43, y: -0.28 }, 0.73);
      await d.say(null, 'A yellow cord runs through three banks of lights. CAR, three lit. ROW, one. SEAT, four.');
    } else if (listen === 'book') {
      w.flag('flowers-book');
      await d.look({ x: 9.2, y: 5.84 }, 0.45);
      await d.say(null, '“Flowers, May. Car Three. Front row, fourth seat from the door.” A luggage ticket is sewn into the binding.');
    }
    const both = w.has('flowers-cord') && w.has('flowers-book');
    if (both) {
      w.flag('flowers-claim');
      await d.look({ x: 9.2, y: 5.84 }, 0.45);
      await d.say(null, 'The seat matches. You tear off the duplicate ticket. A red umbrella. “One small case. Keep upright.”');
    }
    const dial = await d.choose(LUZ, 'What number are you trying?', [
      { id: '341', text: '3 · 4 · 1' }, { id: '314', text: '3 · 1 · 4' }, { id: '413', text: '4 · 1 · 3' },
      ...only(w.along('fizzwick'), { id: 'play', text: 'Fizzwick, play the rhythm back to her.' }),
      { id: 'all', text: 'Ring the whole car.', ...(!w.has('clock-read') && { why: 'Too many lines open to broadcast the hearing' }) },
      ...only(!both && listen !== 'receiver', { id: 'more-exchange', text: listen === 'cord' ? 'Check the call book first.' : 'Check the switchboard first.' }),
    ]);
    if (dial.id !== 'more-exchange') return dial.id;
  }
}

export async function exchange(d: Director, w: World) {
  await d.scene('exchange', 'night');
  const luz = here(LUZ, 'luz', 8, 2, 9, 1);
  await d.crowd([luz]);
  await d.look({ x: 8.43, y: -0.28 }, 0.83);
  await d.showObject('call-lamps', true);
  await d.say(null, 'The Telephone Exchange. Three lights come on together. One on its own. Four more. Across the room a single phone begins to ring.');
  await d.cue('ringback');
  await d.say(LUZ, 'Every time I pick up, a woman says “please” and the call cuts out. I’d like to ring her back.');
  if (w.has('clock-read')) await d.say(LUZ, 'I tried the connection on Sylvie’s clock. Eighty-three names in the third car. Our caller’s the first one.');
  const dial = await number(d, w);
  if (dial === 'play') {
    await d.say(as('fizzwick'), 'Three, one, four. Lovely time for a waltz, provided you’ve got a limp.');
    w.regard('fizzwick', 1);
  }
  await d.regroup([{ x: 3, y: 7 }, { x: 3, y: 6 }, { x: 4, y: 7 }, { x: 4, y: 6 }]);
  await d.look({ x: 2.25, y: 6.47 }, 0.58);
  await d.walk('extra-luz', [{ x: 2, y: 7 }]);
  await d.showObject('call-receiver', true);
  if (dial === '341' || dial === '413') {
    await d.say(null, dial === '341' ? '“This is the fourth row, honey. You want the front. May’s in the aisle seat. Three, one, four.”'
      : '“Car Four. Hold on.” A door slides open. “It’s the people upstairs! What’s that, May?” He comes back. “She says try three, one, four.”');
    const transfer = await d.choose(null, '“Shall I pass you down?”', [
      { id: 'call-direct', text: 'Thank him and dial 3 · 1 · 4.', why: 'Keep a line free for the hearing' },
      { id: 'pass-phone', text: '“Please. Tell her it’s Luz from upstairs.”', why: 'Pass the phone along the train' },
    ]);
    if (transfer.id === 'pass-phone') {
      w.flag('party-line');
      await d.say(null, 'A succession of hellos. A door sticking. Someone takes a very deep breath.');
    }
  } else if (dial === 'all') {
    w.flag('party-line');
    await d.say(null, 'Eighty-three receivers come off their hooks at once. It sounds like a great flock of birds taking flight.');
  }
  await d.say(MAY, '…please.');
  await d.say({ ...LUZ, to: LUZ }, 'Hello? Can you hear me?');
  await d.look({ x: 2.25, y: 6.47 }, 0.58);
  await d.say(MAY, 'I can hear you just fine. Stop ringing me, please. There’s a baby in the next seat and I’ve just got her off.');
  if (w.has('flowers-book')) await d.say(MAY, 'Yes, that’s me. May Flowers. My mother had a wonderful sense of humor. Her name was April.');
  if (w.has('porchlight')) {
    await d.say(null, 'You read her the name on the tomato packet. For a moment the only sound on the line is a little snore at the other end.');
    await d.say(MAY, 'That’s my mother. Was there any seed left? Will you bring it to me? I’ll be the one in two coats.');
    w.flag('heard-flowers');
  }
  await d.say(MAY, 'We’ve got a view of your street from under the floor. I can see the nails in the soles of your shoes.');
  await d.say(MAY, 'Twelve cars. Eight full of people. The other four are full of their things.');
  const word = await d.choose(MAY, 'They’ve asked me to speak for the whole train. What are my options?', [
    { id: 'break', text: 'Ask them to uncouple. The passenger cars can come through first.', why: 'Leave the luggage behind' },
    { id: 'wait', text: 'Tell the hearing exactly what you’re afraid to lose.' },
    ...only(!w.has('party-line') || w.has('clock-read'), { id: 'live', text: 'Stay on the line. Let all eight cars speak.', why: 'Put the hearing through to the train' }),
  ]);
  if (word.id === 'live') {
    w.flag('live-witness');
    await d.say(null, 'Luz wedges a match under the switch. On the other end, May takes the first vote. Somebody asks her to count the baby.');
  } else if (word.id === 'break') {
    w.flag('cut-cars');
    await d.say(MAY, 'I’ll ask. You’ll have to send somebody after the rest. Six jars in my little red case. Five full of soil. My husband’s in the other one.');
  } else {
    w.flag('flowers-witness');
    await d.say(MAY, 'Five jars of soil in my little red case. It’s the last of our garden. And my husband’s ashes. He’s got a jar of his own.');
  }
  await d.say({ ...LUZ, to: LUZ }, 'I’m going to sit here for a bit. She’s put the receiver down by the window. I can hear a little girl teaching her father to whistle.');
  w.did(w.has('live-witness') ? 'Luz patched the whole train through to the hearing.' : 'May Flowers will speak for the train at the hearing.');
}
