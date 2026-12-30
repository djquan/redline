import type { Director } from './director';
import { LUZ } from './market';
import { here } from './number-six';
import { as, only } from './people';
import type { World } from './world';

export const MAY = { name: 'May Flowers · on the phone', look: { ...LUZ.look, skin: '#653924', hair: '#c4c9bb', cloth: '#ba6239', features: ['glasses' as const] } };

async function number(d: Director, w: World) {
  for (;;) {
    const listen = await d.roam([
      { id: 'cord', label: 'Trace the patch cord', at: { x: 9, y: 0 }, height: 3.4, done: w.has('flowers-cord'),
        gatherAt: [{ x: 7, y: 2 }, { x: 6, y: 2 }, { x: 7, y: 3 }, { x: 6, y: 3 }] },
      { id: 'book', label: 'Read the call book', at: { x: 9, y: 6 }, height: 1.3, done: w.has('flowers-book') },
      { id: 'receiver', label: 'Take a receiver', at: { x: 1, y: 7 }, purpose: 'lead', height: 2.8 },
    ]);
    if (listen === 'cord') {
      w.flag('flowers-cord');
      await d.look({ x: 8.7, y: -0.33 }, 0.56);
      await d.say(null, 'Follow the yellow cord from left to right. CAR has three lights on. ROW has one. SEAT has four.');
    } else if (listen === 'book') {
      w.flag('flowers-book');
      await d.look({ x: 9.2, y: 5.84 }, 0.45, { acting: 'flowers-ledger' });
      await d.say(null, '“Flowers, May. Car Three. Front row, fourth seat from the door.” A luggage ticket is sewn into the binding.');
    }
    const both = w.has('flowers-cord') && w.has('flowers-book');
    if (both) {
      w.flag('flowers-claim');
      await d.look({ x: 9.2, y: 5.84 }, 0.45, { acting: 'flowers-ticket' });
      await d.say(null, 'The lights match May’s seat. You tear off the duplicate ticket. Beside a red umbrella it says, “One small case. Keep upright.”');
    }
    await d.look({ x: 8, y: 2 }, 0.72);
    const dial = await d.choose({ ...LUZ, addressParty: true }, 'Car, row, seat. What shall I dial?', [
      { id: '341', text: '3 · 4 · 1' }, { id: '314', text: '3 · 1 · 4' }, { id: '413', text: '4 · 1 · 3' },
      ...only(w.along('fizzwick'), { id: 'play', text: 'Fizzwick, play the rhythm back to her.' }),
      { id: 'all', text: 'Ring the whole car.', ...(!w.has('clock-read') && { why: 'One speaker for the train' }) },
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
  await d.look(luz.at, 0.55);
  await d.say({ ...LUZ, addressParty: true }, w.has('heard-luz')
    ? 'That’s her. The woman who says “please.” Quick, read me the lights while I get a line out.'
    : 'Every day for a year I’ve picked up that phone. One word, “please,” then she’s gone. Those lights are her number. Read it to me.');
  const spareLine = w.has('clock-read');
  if (spareLine) await d.say(LUZ, 'Found the jack on Sylvie’s clock. It goes straight to Car Three. We can borrow the line for the hearing.');
  const dial = await number(d, w);
  if (dial === 'play') {
    await d.say(as('fizzwick'), 'Three, one, four. Hear it? Rat-a-tat. Bang! Rat-a-tat-tat.');
    w.regard('fizzwick', 1);
  }
  await d.regroup([{ x: 4, y: 7 }, { x: 3, y: 5 }, { x: 4, y: 8 }, { x: 4, y: 6 }]);
  await d.look({ x: 2.25, y: 6.47 }, 0.58);
  await d.walk('extra-luz', [{ x: 2, y: 7 }]);
  await d.showObject('call-receiver', true);
  if (dial === '341' || dial === '413') {
    await d.say(null, dial === '341' ? '“This is the fourth row, honey. You want the front. May’s in the aisle seat. Three, one, four.”'
      : '“Car Four. Hold on.” A door slides open. “It’s the people upstairs! What’s that, May?” He comes back. “She says try three, one, four.”');
    const transfer = await d.choose(null, '“Shall I pass you down?”', [
      { id: 'call-direct', text: 'Thank them and dial 3 · 1 · 4.', ...(!spareLine && { why: 'Keep a line free for all eight cars' }) },
      { id: 'pass-phone', text: '“Please. Tell her it’s Luz from upstairs.”', why: spareLine ? 'Pass the phone along the train' : 'May speaks for the train' },
    ]);
    if (transfer.id === 'pass-phone') {
      w.flag('party-line');
      await d.say(null, '“Hello?” “No, keep passing it.” A door sticks. A sleepy voice says, “It’s for you again, May.”');
    }
  } else if (dial === 'all') {
    w.flag('party-line');
    await d.say(null, 'Eighty-three receivers come off their hooks at once. It sounds like a great flock of birds taking flight.');
  }
  await d.say(MAY, '…please.');
  await d.say({ ...LUZ, to: LUZ, acting: 'quiet-line' }, 'It’s Luz, at the exchange. I got the last word. Could you start again?');
  await d.look({ x: 2.25, y: 6.47 }, 0.58);
  await d.say(MAY, 'I said, “Would you stop ringing me, please?” I’ve just got the baby in the next seat to sleep.');
  if (w.has('flowers-book')) await d.say(MAY, 'Yes, that’s me. May Flowers. My mother had a wonderful sense of humor. Her name was April.');
  if (w.has('porchlight')) {
    await d.look({ x: 2.25, y: 6.47 }, 0.58, { acting: 'porchlight-packet' });
    await d.say(null, 'You read the writing on the seed packet. “Porchlight. April Flowers.” For a moment all you hear is the baby snoring.');
    await d.say(MAY, 'Mama drew those tomatoes on our front steps. Is there any seed left? Bring it to me, will you? I’ll be the one in two coats.');
    w.flag('heard-flowers');
  }
  await d.look({ x: 2.25, y: 6.47 }, 0.58);
  await d.say(MAY, 'We’ve got a view of your street from under the floor. I can see the nails in the soles of your shoes.');
  await d.say(MAY, 'Your lift takes eight cars. Eight gets us all up to the market. What do we do about the four luggage cars? That’s everything we own.');
  const word = await d.choose(MAY, 'I speak for the train. What do I tell the hearing?', [
    { id: 'break', text: 'Ask to leave the four luggage cars behind.', why: 'Passengers come up first' },
    { id: 'wait', text: 'Tell them what you stand to lose.' },
    ...only(!w.has('party-line') || spareLine, { id: 'live', text: 'Stay on the line. Let all eight cars speak.', why: 'Keep the line open for the hearing' }),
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
  await d.say({ ...LUZ, to: LUZ, acting: 'quiet-line' }, 'She’s put the phone by the window. There’s a little girl teaching her father to whistle. I’d like to stay till he gets it.');
  w.did(w.has('live-witness') ? 'Luz patched the whole train through to the hearing.' : 'May Flowers will speak for the train at the hearing.');
}
