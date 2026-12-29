import { BACKGROUNDS } from '../rules/data/options';
import { TRUNK } from './bell-street';
import type { Director, Speaker } from './director';
import { here } from './number-six';
import { TRAVELLER, only } from './people';
import { breadOrder, fillings } from './guest-list';
import type { World } from './world';

const BESS: Required<Speaker> = {
  name: 'Bess Sedge', look: { ...TRAVELLER, skin: '#88452b', hair: '#322120', cloth: '#31676c', accent: '#ffc354',
    features: ['cook-hat', 'braids', 'kettle-apron'] },
};
const baker = here(BESS, 'bess', 7, 4, 6, 6);
const windowSeat = { x: 10.2, y: 2.1 };
const bench = { x: 6, y: 5 };
const oven = { x: 4, y: 1 };

// A second shift at the same shop as the memories in bell-street.
const trades: Record<string, [string, string]> = {
  acolyte: ['Take the orders in your best temple hand.', 'You put a little gold leaf round every O. A woman buys the order for a dozen rolls and leaves the rolls.'],
  acrobat: ['Take the good pans down from the rafters.', 'You hook a knee over a beam. Bess has painted a little frame round the heel mark on the ceiling.'],
  criminal: ['Get the till open for her.', 'Three pins. Two false ones. In the bottom of the till, a little folded note. “Took you long enough.”'],
  entertainer: ['Do the voice of the man who sells flour.', 'Somebody in the queue does it back to you. You look up. It’s the man who sells flour.'],
  farmhand: ['Bring in the sacks, two at a time.', 'You take the broken loaves out to the pigs. You still eat half of one on the walk round.'],
  'field-medic': ['See to the burn on her wrist.', 'You put her wrist under the cold tap. She gives you a ten-minute lecture on the proper way to pick up a pan.'],
  gladiator: ['Pose for the pies again.', 'You give her your best fighting snarl. Bess tries three different shapes of raisin before she gets the eyes right.'],
  guard: ['Take the watch at the back door.', 'The captain walks straight into you. You point out the end of the queue. He buys you a bun on his way out.'],
  hunter: ['Find out what’s getting into the flour.', 'Two tracks. A mouse, going out. A cat, going in. You move the cat’s dish and block a hole with a cork.'],
  noble: ['Collect what your family owes for crumbs.', 'A purse arrives by messenger. Inside, exact change for six years of crumbs. Bess counts it twice.'],
  scholar: ['Balance the books.', 'You rule a fourth column beside PAID, OWING and HUNGRY. By noon the entries under FED are running off the page.'],
  'street-urchin': ['Check the catch on the little window.', 'You shave a splinter off the sill. A child’s hand comes through. You pass it a roll and get a marble in change.'],
  warrior: ['See if the new biscuits will keep on the march.', 'You knock one against the counter. It breaks clean in two. Considerable progress since the last campaign.'],
};

async function home(d: Director, w: World) {
  await d.look(TRUNK, 0.53);
  await d.lid(TRUNK, true);
  await d.say(null, 'Two knocks from inside the lid. A pair of floury hands reaches up through the trunk. You take hold and tumble headfirst into a warm kitchen.');
  await d.scene('bakery', 'night', 'solo');
  await d.crowd([baker]);
  if (w.has('bell-table')) await d.showObject('bakery-door', true);
  await d.look({ x: 7.2, y: 3.9 }, 1.21);
  await d.say(null, 'Bell Street, just before the morning rush. Bess Sedge gets a good look at you. She wipes both hands on the same patch of apron.');
  await d.look(baker.at, 0.64);
  const familiar = w.has('bell-lodger') || w.has('bell-partner') || w.has('bell-thief');
  if (w.tale.ending === 'forward' && familiar) {
    await d.say(BESS, w.has('bell-partner') && (w.has('bell-front') || w.has('bell-back-stair')) ? 'Is that your name on the sign? I’ve been taking orders for you under the other name.'
      : 'Have you worked here before? You went straight to the peg for your coat.');
    await d.say(null, 'You give her your name again. She writes it on her cuff.');
  } else if (!familiar) await d.say(BESS, 'Bess Sedge. Mind your head. A joiner told me he could make a trunk that opened both ways. I didn’t expect him to be right.');
  else await d.say(BESS, w.has('bell-thief') ? 'Well, it’s cheaper than a window. Get your apron on.'
    : w.has('bell-partner') ? 'Your half of the oven wants sweeping. Come round in the morning before I light mine.'
    : 'I put clean sheets on the small bed. If you’re tired you needn’t say a word.');
  if (w.has('bell-paid')) {
    const loan = await d.choose(BESS, 'Fifteen silver in the sugar tin. Somebody’s written your name on every coin. Is this for you?', [
      { id: 'collect-rent', text: '“That’s the rent I lent you.”', why: 'Take back 15 silver' },
      { id: 'buy-breakfast', text: '“It’s for anyone who comes in hungry.”', why: 'Pay for fifteen breakfasts' },
    ]);
    if (loan.id === 'collect-rent') {
      w.earn(15); w.flag('rent-returned');
      await d.say(BESS, 'Don’t put those in with the clean ones. You’ll have ants up your trousers.');
    } else {
      w.flag('breakfast-paid');
      await d.say(null, 'Bess strikes your name off the first coin with the edge of a spoon. Somebody outside gets a hot breakfast.');
    }
  } else if (w.has('bell-favor')) await d.say(BESS, 'I’ve a pie on order for a friend of yours. I got the name on all right. Had to go round a corner.');
  if (w.has('bell-front')) await d.say(null, 'A row of boots on the stairs. A little card says BEDS UPSTAIRS. Somebody’s standing on a chair to add “Even if you see a lot of boots.”');
  if (w.has('bell-back-stair')) await d.say(null, 'She wraps a loaf in a street map. A woman at the back door traces the path to the river with her thumb.');
}

export async function bake(d: Director, w: World) {
  await home(d, w);
  await d.say(BESS, 'Watch the shop window. I put out thirteen rolls. The first dozen I can sell twice over. The last one’s got a customer I’ve never seen.');
  const seen = new Set<string>();
  for (;;) {
    await d.look({ x: 7, y: 4 }, 1.32);
    const stop = await d.roam([
      { id: 'bake-glass', at: { x: 10, y: 3 }, height: 3.9, label: 'Shop window', done: seen.has('bake-glass') },
      { id: 'bake-bench', at: bench, height: 2.1, label: 'Work bench', done: seen.has('bake-bench') },
      { id: 'bake-order', at: baker.at, actor: baker.id, label: 'Help Bess', purpose: 'lead' },
    ]);
    if (stop === 'bake-order') break;
    seen.add(stop);
    if (stop === 'bake-glass') {
      await d.look(windowSeat, 0.55);
      await d.say(null, 'Somebody’s drawn a pair of cherries in the steam. You go to wipe them off. They’re on the other side.');
    } else {
      await d.look(bench, 0.48);
      await d.say(null, w.has('bell-table') ? 'Under the flour, the old front door. A few grains of salt have fallen into the keyhole.'
        : 'A little blue bowl of salt. The grains are big enough to pick up one at a time.');
    }
  }
  const trade = trades[w.you.background];
  const shift = await d.choose(BESS, 'Keep me company till the next batch comes out?', [
    ...(trade ? [{ id: 'trade', text: trade[0], why: BACKGROUNDS[w.you.background]!.name + ' · Earn 6 silver' }] : []),
    { id: 'watch-bess', text: 'Pull up a stool. Watch her work.' },
  ]);
  await d.look(oven, 0.77);
  if (shift.id === 'trade' && trade) {
    w.earn(6); w.flag('bakery-shift');
    await d.say(null, trade[1]);
  } else await d.say(null, 'Every sixth roll she lets the dough fall from one hand to the other. You count along. She catches you doing it.');
  await d.look({ x: 10.6, y: 2.1 }, 0.77);
  await d.say(null, 'Thirteen on the tray. Thirteen in the glass. For a moment there’s a nose pressed flat against the pane.');
  await d.showObject('mirror-roll', false);
  await d.say(null, 'Now there are twelve in the glass. All thirteen still on the tray.');
  const bun = await d.choose(BESS, 'I can’t charge you for the last one. Half of it’s gone. What shall I put on yours?', [
    ...only(seen.size === 2, { id: 'bun-both', text: fillings.both.text }),
    ...only(seen.has('bake-glass'), { id: 'bun-jam', text: fillings.jam.text }),
    ...only(seen.has('bake-bench'), { id: 'bun-salt', text: fillings.salt.text }),
    { id: 'bun-butter', text: fillings.butter.text },
  ]);
  w.flag(bun.id);
  await d.say(null, 'Bess slips your roll into a paper bag. In the window you see a second bag, empty. On its way back for the filling.');
  await d.say(BESS, 'Hang on. You get some too.');
  await d.look({ x: 3, y: 8 }, 0.61);
  await d.lid({ x: 3, y: 8 }, true);
  w.did('You ate breakfast on Bell Street. The thirteenth roll fed two people.');
  await d.say(null, 'You finish your share and climb back in. The bag is still warm.');
}

export async function invitationForBess(d: Director, w: World, em: Speaker) {
  const bun = breadOrder(w.tale)!;
  await d.look(TRUNK, 0.57);
  await d.lid(TRUNK, true);
  await d.say(null, 'You turn out the paper bag over the trunk. A few crumbs fall out. Then a few more fall up.');
  if (w.has('breakfast-paid')) await d.say(null, 'A note in Bess’s hand. “All fifteen fed. Number fifteen got a job here. We’re up to sixteen.”');
  await d.look({ x: 10, y: 8 }, 0.64);
  await d.say(em, 'You kept it! I ate the other one in the window. ' + fillings[bun].reply);
  w.flag('bess-invited');
  await d.say(null, 'Em writes an order on the bag. “Bess Sedge. Thirteen rolls for my birthday. Same again on the other side.”');
  await d.lid(TRUNK, false);
}
