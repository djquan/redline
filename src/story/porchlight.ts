import { nightCounter } from './night-counter';
import type { Director, Speaker } from './director';
import { BUNDLED_MAY } from './rescue';
import { foundBefore } from './pack';
import type { World } from './world';

export const BARBARA: Required<Speaker> = {
  name: 'Barbara Flowers', look: { ...BUNDLED_MAY.look, cloth: '#15665b', accent: '#ffc966', hair: '#c8b5a3', features: ['braids', 'pockets'] },
};

export async function tomatoSeeds(d: Director, w: World) {
  await d.look({ x: 11.8, y: 5.5 }, 0.62, { acting: 'porchlight-packet' });
  await d.say(BUNDLED_MAY, w.has('heard-flowers') ? 'You can’t smell a thing over the phone. Here, give me the envelope. Shut your eyes.'
    : 'Look at the tail on the P. My mother used to leave one of those on the fridge every morning. “Please put the milk back.”');
  await d.say(null, 'She breathes into the open packet and holds it to your nose. The hot, sharp smell of tomato leaves.');
  if (!w.has('flowers-sent') && (w.has('city-divide') || w.has('city-brake'))) await d.say(BUNDLED_MAY, 'My six jars are still down there. I’ve got enough in the hem of my coat to get us started.');
  else await d.say(BUNDLED_MAY, 'Five jars of garden soil in my case, all this time, waiting for something to plant.');
  await d.say(BUNDLED_MAY, 'My sister Barbara’s the one that saved the seed every year. Last thing I said to her was to mind her own business. She has.');
  const cash = foundBefore(w.tale, 'glasshouse');
  const give = await d.choose(BUNDLED_MAY, 'Two seeds. What would you do?', [
    { id: 'one-each', text: '“Put one in the post to Barbara. Keep the other.”', ...(!cash && { stamp: 'sprint', why: 'Pocket Greenhouse · +5 feet of Speed' }) },
    { id: 'market-box', text: '“Plant them here. There’s a whole street full of empty windows.”', ...(!cash && { stamp: 'aid', why: 'Pocket Greenhouse · Extra potion' }) },
  ]);
  const split = give.id === 'one-each';
  w.flag(give.id);
  await d.showObject(split ? 'porchlight-one' : 'porchlight-two', true);
  await d.look({ x: 11.5, y: 4.9 }, 0.47);
  if (split) {
    await d.say(null, 'May sows one seed in a coffee tin. On the back of the envelope she writes, “Barbara, what am I doing wrong?”');
    await d.say(BUNDLED_MAY, 'She’ll be round in ten minutes if I tell her I put it in upside down.');
  } else {
    await d.say(null, 'Two coffee tins on the mail cart, six inches apart. May writes a name on each one. The nurse asks if she can put her name down for a cutting.');
    await d.say(BUNDLED_MAY, 'There you go. My sister’s got a waiting list already.');
  }
  if (cash) {
    w.earn(20);
    await d.say(BUNDLED_MAY, 'There was a reward for getting those back. I was the one who put the notice up. Here. Twenty silver.');
  } else {
    w.openChest({ id: 'glasshouse', stamp: split ? 'sprint' : 'aid', source: 'May Flowers', scene: 'market' });
    await d.say(BUNDLED_MAY, 'Here. A Pocket Greenhouse. All that glass and it folds up like a handkerchief. Put a bottle in before you close it.');
  }
  w.did(split ? 'May planted one of April’s tomato seeds and sent the other to her sister Barbara.'
    : 'May started a nursery on the mail cart. The first cutting will go to the night nurse.');
}

export async function dressMarket(d: Director, w: World) {
  const counter = nightCounter(w.tale);
  if (counter) await d.showObject(counter.id, true, false);
  if (w.has('market-back')) await d.showObject('glass-cord', true, false);
  if (w.has('first-catch')) await d.showObject('stall-fish', true, false);
  if (!w.has('one-each') && !w.has('market-box')) return;
  await d.showObject(w.has('one-each') ? 'porchlight-shoot' : 'porchlight-pair', true);
  w.flag('porchlight-up');
}

export async function lastDelivery(d: Director, w: World) {
  if (w.has('sunday-eye') && !w.has('class-sunday') && !w.has('glass-sunday')) {
    w.flag('sunday-home');
    await d.look({ x: 10, y: 3 }, 0.65, { acting: { earlySunday: 'home' } });
    await d.say(null, 'A fifth leaf has opened on the way to the station. May taps a green line on the glass with her nail.');
    await d.say(BUNDLED_MAY, 'Water up to there. The top line’s for August. Get it into a bucket when you get home. I’ll want to know how you get on.');
  }
  if (!w.has('porchlight')) return;
  if (w.has('one-each')) {
    await d.look({ x: 9.45, y: 4.1 }, 0.64);
    await d.say(null, 'A woman in a green coat has a book under one arm. A yellow truck on the cover.');
    await d.say({ ...BUNDLED_MAY, to: BARBARA }, 'You kept the truck book.');
    await d.say({ ...BARBARA, to: BUNDLED_MAY }, 'You told me to wait till you got back. We’ve got two pages left.');
    await d.look({ x: 9.5, y: 4 }, 0.62, { acting: 'truck-book' });
    await d.say(null, 'They find a seat by the window. Barbara knows just where the book opens. She’s had her thumb in it all the way here.',
      '“I’ll drive us there.” May turns the page for her sister. “You drive us home.”');
    w.flag('barbara-here');
  } else if (w.has('market-box')) {
    await d.say(BUNDLED_MAY, 'Barbara’s on the late shift at the market. We’ve worked out a watering schedule. If we both stick to it we’ll have ten minutes for a cup of tea.');
  } else {
    await d.say(null, 'May is tying up the mail sack. You show her the packet from the orchard. She runs a thumb over the writing.');
    await d.say(BUNDLED_MAY, 'That’s my mother’s hand. I’ll put these in the post to my sister. She’s still got the steps.');
    w.flag('porchlight-post');
  }
}
