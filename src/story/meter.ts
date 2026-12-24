import { BOONS } from '../rules/boons';
import { change, meter, pay, reply, winningCoin } from '../rules/meter';
import type { Director } from './director';
import { only } from './people';
import type { World } from './world';

const RULES = 'Take turns with the cab. Each coin can be used once. You can’t go over. Whoever fits the last coin wins.';

/** Each trip through the meter is reconstructed from the same sequence of choices. */
async function play(d: Director, night: 0 | 1 | 2) {
  let fare = meter(night), tip = false;
  for (;;) {
    const move = tip ? winningCoin(fare) : undefined;
    const text = tip && !move ? 'The cab has you this time. Try a different first coin.' : RULES;
    const choice = await d.choose({ name: 'Last Fare', meter: fare }, text, [
      ...change(fare).map(coin => ({ id: 'coin-' + coin, coin, text: `Pay ${coin}`, ...(move === coin && { why: 'Hint' }) })),
      ...only(!tip, { id: 'tip-please', text: 'Get a hint' }),
      { id: 'put-away', text: 'Put it away' },
    ]);
    if (choice.id === 'put-away') return false;
    if (choice.id === 'tip-please') { tip = true; continue; }
    tip = false;
    const coin = change(fare).find(n => choice.id === 'coin-' + n)!;
    fare = pay(fare, coin);
    if (!change(fare).length) {
      await d.say(null, fare.due ? `You put in the ${coin}. Nothing left will fit. The cab tries to get two coins into the same slot backwards. You wait.` : `You put in the ${coin}. The meter reads zero. For a moment neither of you quite believes it.`);
      return true;
    }
    const cab = reply(fare);
    fare = pay(fare, cab);
    if (change(fare).length) continue;
    const line = fare.due ? `The cab plays ${cab}. You’d need ${fare.due} or less. Nothing fits.` : `The cab plays ${cab}. Exactly enough. It blows its horn, very quietly.`;
    const again = await d.choose(null, line, [{ id: 'replay', text: 'Play again.', why: 'Same coins. No charge' }, { id: 'put-away', text: 'Put it away.' }]);
    if (again.id === 'put-away') return false;
    fare = meter(night);
  }
}

export async function lastFare(d: Director, w: World, night: 0 | 1 | 2) {
  if (w.has(`fare-${night}`)) return;
  if (w.once('meter')) await d.say(null, 'Inside the glove box you find a row of brass counters, a shallow dish and a card. LAST FARE. In smaller print, “One payout per night. Kindly allow the motor to think.”');
  if (!await play(d, night)) return;
  w.flag(`fare-${night}`);
  w.earn(10);
  const won = w.tale.flags.filter(f => f.startsWith('fare-')).length;
  if (won === 1) {
    await d.say(null, 'Ten silver pieces roll into the dish. A little paper comes out of the box. It says DRIVER. There’s a picture of a very ordinary grey mare.', 'You look at the carriage in the light from the fire. Somebody has shod all four of the wheels.');
    w.did('The driver of the yellow cab is a grey mare.' + (night === 0 ? ' Beat the meter on three nights to hear the rest.' : ''));
  } else if (won === 2) {
    await d.say(null, 'Under the money there’s a second slip. DRIVER’S NAME. Miss May. NEXT OF KIN. Mrs May.', 'A child has written underneath, “I’m the one who taught her to count. You can stop now.”');
    w.did('Miss May is still counting.' + (night === 1 ? ' One more win at the taxi.' : ''));
  } else {
    await d.say(null, 'Ten silver. And the last slip. OFF DUTY. There’s a place at the bottom for a thumbprint.', 'You put it on the ground. A great round hoof comes down on it. The carriage settles on its springs, and gives a long, long sigh.', 'Something noses the side of your head. A little bell on a strip of leather drops into your lap.');
    w.flag('may-free');
    w.find(w.you.id, 'reins', BOONS.reins!.name);
    w.did('You got Miss May the first break of her working life.');
    await d.say(null, 'The meter is still. It looks like a little red fence.');
  }
}
