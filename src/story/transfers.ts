import type { Chapter, Director, Speaker } from './director';
import { firstPenny } from './first-penny';
import { here } from './number-six';
import { ORANGE } from './furnace';
import { SILVER } from './long-table';
import { ADA } from './other-side';
import { type Line, TRANSFERS, unpunched } from './plover';
import { TRAVELLER, as, only, setOut } from './people';
import { twoKnots } from './knots';
import { campers } from './siding';
import { BLUE, GREEN } from './water-and-wood';
import type { World } from './world';

const atClock = [{ x: 7, y: 7 }, { x: 9, y: 7 }, { x: 7, y: 8 }, { x: 9, y: 6 }];
const guide = { ...ADA, addressParty: true };
const BERYL: Required<Speaker> = { name: 'Beryl Day', look: { ...TRAVELLER, cloth: '#385c72', hair: '#eadfcf', features: ['glasses', 'station-coat'] } };

const journeys: Record<Line, Chapter['play']> = { blue: BLUE, green: GREEN, orange: ORANGE, silver: SILVER };
const sceneFor: Record<Line, string> = { blue: 'tidecourt', green: 'orchard', orange: 'kiln', silver: 'annuity' };
const favors: Record<Line, string> = {
  blue: 'The cuttings will reach the surface.',
  green: 'Blue water might wake the roots.',
  orange: 'The club can pay the heat bill.',
  silver: 'Try humming Ada’s tune.',
};

function advice(w: World, id: Line) {
  if ((id === 'blue' && w.has('punch-green')) || (id === 'green' && w.has('punch-blue')) ||
      (id === 'orange' && w.has('punch-silver')) || (id === 'silver' && w.has('orange-song'))) return favors[id];
  if (id === 'orange' && w.has('punch-green')) return 'Try the pear cuttings as fuel.';
  if (id === 'silver' && w.has('punch-green')) return 'Show them the height marks.';
  return undefined;
}

const routeNames = ['Four Fares', 'A Hole in the Ticket', 'The Return Half', 'The Last Punch'];

export const TRANSFER_CHAPTERS: Chapter[] = routeNames.map((title, index) => ({
  id: 'line-' + (index + 1), title, place: 'Act II · The Other Lines',
  lead(w, scene) {
    const route = TRANSFERS.find(r => sceneFor[r.id] === scene);
    if (route && !w.has('punch-' + route.id)) return route.line + ' Line · ' + route.purpose;
    return unpunched(w.tale).length ? 'Ride each of the four lines to restore Plover Street.' : 'Take the punched tickets back to Ada.';
  },
  async play(d, w) {
    await d.scene('glass', 'night', { marks: index === 1 ? [
      { x: 9, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 8 }, { x: 5, y: 6 },
    ] : atClock });
    if (index === 1) await d.showObject('porter-cart', true, false);
    await d.crowd([here(ADA, 'ada', 7, 6, 7, 8), ...(index === 1 ? [here(BERYL, 'beryl', 9, 6, 7, 7)] : [])]);
    if (index === 0) await d.look({ x: 6.8, y: -2.25 }, 0.79);
    else await d.look({ x: 7.5, y: 5.7 }, 0.67);
    const left = unpunched(w.tale);
    if (index === 0) {
      await d.say(null, 'Behind the glass a train climbs straight into the stars. Under your feet a luggage cart rattles past. One wheel squeaks.');
      await d.look({ x: 7.5, y: 5.7 }, 0.67);
      await d.say(guide, 'I’ll wait by the clock. When the hands meet I can hear Mum. Bring me the tickets when you’ve got all four punched.');
    } else if (index === 1) {
      await d.say(guide, 'I tried calling your station. A nice lady answered. She said you’d only been gone a second.');
    } else if (index === 2) {
      await d.say(guide, 'Good news. Mum’s found the cat. Bad news. He can get through the flap and she can’t.');
    } else {
      await d.say(null, 'Ada has drawn a plan of her kitchen in the dust. She adds a chair for you.');
    }
    const tickets = left.map(route => ({
      id: route.id, text: route.line + ' Line · ' + route.stop, why: advice(w, route.id) ?? route.purpose,
    }));
    const question = left.length === 1 ? 'Just this one left. Then we can go home.' : 'Which ticket do you want?';
    let pick = await d.choose(guide, question, index === 1 ? [...tickets,
      { id: 'first-penny', text: 'Stop by the luggage cart.', why: 'Beryl Day · before you leave' },
    ] : tickets);
    if (pick.id === 'first-penny') {
      await firstPenny(d, w, BERYL);
      pick = await d.choose(guide, question, tickets);
    }
    const route = left.find(r => r.id === pick.id)!;
    if (!index) w.flag('first-' + route.id);
    await journeys[route.id](d, w);
    w.flag('punch-' + route.id);
    const remaining = unpunched(w.tale);
    w.tell(`${route.line} ticket punched · ${4 - remaining.length} of 4`);
    w.earn(6);
    await d.look(atClock[0]!, 0.72, { acting: { paidFare: route.id } });
    switch (remaining.length) {
      case 3:
        await d.say(null, 'The punch drops six silver into the tray. Each coin has an address stamped round the rim. 6 Plover Street.');
        break;
      case 2:
        await d.say(null, 'You pocket another six silver. Half the tickets punched. Time to see what’s come back to the Siding.');
        break;
      case 1:
        await d.say(null, `You collect six silver. One ticket left to punch. The ${remaining[0]!.line} Line to ${remaining[0]!.stop}.`);
        break;
      default:
        await d.say(null, 'The last six silver drop into your palm. Four tickets, four holes. Ada’s waiting by the clock.');
    }
  },
}));

async function layover(d: Director, w: World) {
  await d.scene('siding', 'night', 'solo');
  await d.crowd(campers(w));
}

export const MIDWAY: Chapter = {
  id: 'halfway', title: 'Half a House', place: 'The Siding · Act II',
  lead: () => 'Check what came back from Number Six, then get ready for the last two lines.',
  async play(d, w) {
    await layover(d, w);
    const ground = { x: 8, y: 11 };
    const kitchen = TRANSFERS.filter(r => w.has('punch-' + r.id)).map(r => r.id);
    await d.look(ground, 0.6, { acting: { kitchen, raised: false } });
    await d.say(null, 'Two tickets punched. Half of Ada’s kitchen has turned up at the Siding.',
      [w.has('punch-green') && 'A patch of floor with a clean rectangle where the stove stood.',
        w.has('punch-blue') && 'Running water, just the right height for Ada to wash her hands.',
        w.has('punch-orange') && 'A slice of toast, a shade darker each time you look.',
        w.has('punch-silver') && 'Niles’s good coat hangs from a peg in thin air.'].filter(Boolean).join(' '));
    const search = await d.choose({ name: '6 Plover Street', acting: { kitchen, raised: true } }, 'A sheet of paper is working its way out of the ground. Someone tugs from below.', [
      { id: 'lift', text: 'Pull it free and study the plan.' },
      { id: 'write', text: 'Write to Ada’s mother on the bit you can see.' },
      ...only(w.ours('pip'), { id: 'pip', text: 'Pip, can you get a hand underneath?' }),
    ]);
    const survey = search.id === 'pip' || search.id === 'write' ? search.id : 'lift';
    await d.look(ground, 0.6, { acting: { survey, reading: false } });
    if (survey === 'pip') {
      w.regard('pip', 1);
      w.flag('half-key');
      await d.say(as('pip'), 'Oh, her fingers are freezing. She’s pressed a brass key into my hand. See the narrow bit? I bet it fits through all four tickets.');
      w.did('A hand below the Siding passed Pip a brass key.');
    } else if (survey === 'write') {
      w.flag('half-note');
      await d.say(null, 'You write SHE’S WITH US. A wet ring soaks through from the other side. A fingertip traces a heart in the coffee.');
    } else {
      await d.say(null, 'The kitchen wall marked in red holds up the house. Someone’s circled a little door under the stairs.');
      w.flag('half-plan');
    }
    await d.look(ground, 0.6, { acting: { survey, reading: true } });
    await d.say(null, 'The bottom edge unfolds. “Compulsory purchase. Site of First Station.” The railway means to take Number Six whether the Bells agree to sell or not.');
    w.did('The railway plans to build First Station on the site of the Bells’ house.');
    await d.look({ x: 9.5, y: 7.5 }, 0.91);
    await twoKnots(d, w);
    w.grow(await d.grow());
    if (w.mates.length) await setOut(d, w);
    await d.gather();
    await d.departures('PLATFORM ZERO', unpunched(w.tale).map(r => r.line.toUpperCase() + ' LINE'));
    await d.say(null, 'The coins in your pocket roll to the same side. Back to Platform Zero. Ada’s waiting with the last two tickets.');
  },
};

export const CROSSING: Chapter = {
  id: 'plover-map', title: 'The Missing Street', place: 'Platform Zero · Act II',
  lead: () => 'Fit the four tickets together and find Number Six.',
  async play(d, w) {
    await d.scene('glass', 'night', { marks: atClock });
    await d.crowd([here(ADA, 'ada', 7, 6, 7, 8)]);
    await d.look({ x: 7.4, y: 5.8 }, 0.84, { acting: 'four-fares' });
    await d.say(null, 'Ada lays the four tickets on the glass. The holes line up. Through them you can see a blue door.');
    await d.look({ x: 7, y: 6 }, 0.55);
    await d.say(guide, 'Mum? We did it. You can let go now.');
    await d.look({ x: 7, y: 6 }, 0.55, { acting: { threshold: 'beckon' } });
    await d.say(null, 'Through the holes in the tickets you see the cat flap lift. A hand in a green cuff. One finger curls. Come here.');
    const call = await d.choose(guide, 'That’s Mum’s good green jumper. Do you think she can hear me?', [
      { id: 'low', text: 'Knock low, down by the cat flap.' },
      ...only(w.has('half-key'), { id: 'brass', text: 'Put the brass key through the holes.', why: 'Pip took it from her hand' }),
      { id: 'map', text: 'Turn all four tickets over.' },
    ]);
    if (call.id === 'brass') {
      w.flag('plover-under');
      await d.look({ x: 7, y: 6 }, 0.55, { acting: { threshold: 'stairs' } });
      await d.say(null, 'A staircase lights up under the street, one step at a time. A way in without going past the guards.');
    } else if (call.id === 'low') {
      w.flag('plover-knock');
      await d.look({ x: 7, y: 6 }, 0.55, { acting: { threshold: 'answer' } });
      await d.say(null, 'Three knocks come back. A voice, hoarse with dust. “Send for the tenants. All of them.”');
    }
    await d.look({ x: 7.4, y: 5.8 }, 0.84, { acting: 'street-map' });
    await d.say(null, 'On the backs, a map. A hundred streets cut from a hundred towns and stitched into a city. The blue line ends at Number Six. A crew is already taking up the pavement.');
    await d.look({ x: 7, y: 6 }, 0.55);
    await d.say(guide, call.id === 'brass' ? 'I know those stairs. That’s our cellar. Come on, we can get in round the back.'
      : call.id === 'low' ? 'The tenants. That’s everyone on our street. Come on, I’ll show you where they live.'
      : 'See where the blue line stops? That’s our house. Come on. I’m going to get Mum.');
    w.did('The four tickets make a map. Find Ada’s mother before the demolition crew takes Plover Street.');
    w.grow(await d.grow());
  },
};

export const OTHER_LINES = [...TRANSFER_CHAPTERS.slice(0, 2), MIDWAY, ...TRANSFER_CHAPTERS.slice(2), CROSSING];
