import { returnLamp } from './watchlight';
import { type Cast, fit } from '../rules/monster';
import type { Bystander, Chapter, Director, Speaker } from './director';
import { ALDIS, CAROL, GIRL as girl, MOTHER as mother, COYLE, DENISE, HOB, JULES, KEEPER, NETTLE, RAY, TRAVELLER, VANE, VOICE, WORKER, as, battle, chorus, crowd, only, spoken } from './people';
import { streetNames } from './street-names';
import { rescueCrew, tollFare } from './toll';
import { appeal } from './knots';
import { handOver, nameFare } from './life-toll';
import { boat, crossing, takeBoat } from './ferry';
import { MATES, type Mate, type World, buildOf, firstName, namesOf } from './world';

const crank = { x: 5, y: 11 };
const station = { ...DENISE, at: crank, facing: { x: 5, y: 10 } };
const driver = { ...RAY, id: 'extra-ray', at: { x: 9, y: 3 }, facing: { x: 9, y: 2 } };
// Match the three silhouettes behind the glass, including the hands on the window in green.
export const platformRiders = [
  { id: 'extra-rider-coat', look: { ...TRAVELLER, cloth: '#964230', features: ['glasses'] }, at: { x: 6, y: 4 }, facing: crank },
  { id: 'extra-rider-boy', look: { ...TRAVELLER, cloth: '#292039', scale: 0.71 }, at: { x: 7, y: 4 }, facing: crank },
  { id: 'extra-rider-green', look: JULES.look, at: { x: 7, y: 3 }, facing: driver.at },
] satisfies Bystander[];
const COMMUTERS: Cast[] = [
  { id: 'plague-zombie', hpByParty: [23], easeBy: [1, 0] },
  { id: 'ruffian-foe', ...DENISE, guest: true, at: station.facing, duty: 'Turning the hand crank at the fare gate. She needs both hands.' },
  { id: 'zombie-shambler', soloRound: 3 }, { id: 'giant-rat', round: 2 }, { id: 'giant-rat', round: 2 }, { id: 'zombie-shambler', round: 3 },
];
/** Ray comes first, because he is the one to keep alive. */
const LAST_CAR: Cast[] = [{ id: 'ruffian-foe', name: RAY.name, look: RAY.look, guest: true, holding: { main: 'axe' } }, { id: 'zombie-shambler' }, { id: 'giant-rat' }, { id: 'zombie-shambler', round: 2 }, { id: 'zombie-shambler', round: 3 }];
/** One more answers each time the bell rings. */
function answering(short = false): Cast[] {
  const guards: Cast[] = [{ id: 'skeleton-guard' }, { id: 'skeleton-guard', round: 2 }];
  if (!short) guards.push({ id: 'skeleton-guard', round: 3 });
  // With nobody left to send away, a successful appeal shakes the Keeper himself.
  return [{ id: 'wight', ...KEEPER, hp: 35, hpByParty: [short ? 10 : 12], easeBy: [1, 1],
    at: { x: 10, y: 8 }, holding: { main: 'toll-keys', off: 'toll-book' } }, ...guards];
}
const reactions: [Mate, string][] = [
  ['brannoch', 'Oh, my friend. Give me your hand. No, give it here.'],
  ['maren', 'Spell your name for him. Slowly. He’s got the wrong person.'],
  ['pip', 'I was going to tell you. I was. I had it all worked out how I’d say it.'],
  ['grukka', 'Clean boots. All that mud on the hill and yours were clean.'],
  ['ilyrene', 'That’s consistent. I’m so sorry. That’s consistent with everything.'],
  ['fizzwick', 'I put “doomed” in the song because it rhymed. I was going to change it.'],
];
const permit = { off: 'permit-sign' };
const WARDENS: Cast[] = [{ id: 'archer-sentry', ...VANE, hp: 19 }, { id: 'cultist', ...COYLE, hp: 16 }, { id: 'cultist', name: 'Warden Tam', hp: 12, look: { ...VANE.look, cape: false, skin: '#e0a878', hair: '#ae5e30' } }];
const archer = { ...ALDIS, at: { x: 12, y: 5 }, facing: { x: 10, y: 7 } };
const WATCH: Cast[] = [{ id: 'ruffian-foe', name: 'Neighborhood watch captain' }, { id: 'archer-sentry', name: VANE.name, look: VANE.look, guest: true }, { id: 'bandit' }, { id: 'cultist', name: 'A man with a golf club', look: WORKER }];

/** The held train is still up the line. Ray’s stranded car is already here. */
async function delayAtGate(d: Director, w: World) {
  const letter = w.tale.letter;
  if (letter?.id !== 'relieved' || !letter.enclosure) return false;
  const operator = letter.enclosure;
  const choice = await d.choose(DENISE, 'They’re running for the next train. If I could get them to wait, I could get this gate up.', [
    { id: 'show-slip', text: `Show her Mouse’s slip. “Ask ${operator} to hold the train.”`, why: 'Two minutes to open the gate without a fight' },
    { id: 'defend', text: 'Keep the slip. “We’ll hold them here.”', why: 'Guard Denise for six rounds' },
  ]);
  if (choice.id === 'defend') { w.flag('delay-kept'); return false; }
  await d.look(crank, 0.58, { acting: { delaySlip: operator } });
  await d.say(DENISE, `“Please excuse the driver.” Bless her. ${operator}? Farragut North. Can you give me two minutes?`);
  await d.cue('doors');
  await d.look({ x: 15, y: 4 }, 0.6, { acting: 'listening' });
  await d.say({ name: `${operator} · on the radio` }, 'For you, Denise? Put me on the speakers.', 'Passengers at Farragut North, this is your driver. I’m running two minutes late. You haven’t missed me. Take your time.');
  w.flag('delay-used'); w.flag('denise-trusts');
  w.did(`${operator} held the train for two minutes. Mouse’s slip got the gate open without a fight.`);
  await d.look(crank, 0.64, { acting: 'hand-crank' });
  await d.say(null, 'The running stops. You can hear the click of the crank, one tooth at a time.');
  await d.meet([]);
  return true;
}

export const CITY: Record<'farragut' | 'mall' | 'street', Chapter> = {
  farragut: {
    id: 'farragut', title: 'Farragut North', place: 'Washington, D.C.',
    lead: w => w.has('riders-saved') || w.has('riders-lost') ? 'The gate is open. Head upstairs.'
      : w.has('gate-raised') ? 'The gate is open, but the last car is jammed shut.'
      : 'The woman with the radio is working the gate. It’s the only way upstairs.',
    async play(d, w) {
      await d.scene('metro');
      await d.showObject('lost-collar', true);
      await d.showObject('paper-boat', true);
      await d.meet(COMMUTERS);
      await d.look({ x: 6.15, y: -0.12 }, 1.08);
      await d.say(null, 'A river with a roof on it. Under the stone vault, a silver train. Along the platform edge, a hundred little flames without wicks.', 'You know where to stand. Weekdays, far end of the platform. Your fingers curl around a cup that isn’t there.');
      const woman = { id: 'denise', label: 'A woman with a radio', at: crank, actor: 'foe-1', height: 3, purpose: 'lead' as const };
      const collar = { id: 'collar', label: 'Red collar', model: 'lost-collar', at: { x: 8, y: 8 }, height: 2.1 };
      for (;;) {
        const id = await d.roam([woman, ...(w.has('red-collar') ? [] : [collar]), ...(w.has('paper-boat') ? [] : [boat])]);
        if (id === 'denise') break;
        if (id === 'boat') { await takeBoat(d, w); continue; }
        await d.look(collar.at, 0.55, { acting: 'collar-tag' });
        await d.showObject('lost-collar', false);
        w.flag('red-collar');
        w.did('You found Biscuit’s collar on a bench at Farragut North.');
        await d.say(null, 'A red collar, still warm. The brass tag says BISCUIT. You feel scratches on the back.', 'Somebody’s gone over each letter twice with the point of a compass. “If lost, find Milo. Reward.”');
      }
      await d.showObject('lost-collar', false);
      await d.showObject('paper-boat', false);
      await d.look(crank, 0.58);
      await d.say({ ...DENISE, acting: 'hand-crank' }, 'Farragut North, Denise Okafor speaking. Station’s closed. Station is extremely closed. If you’re with a convention, the convention is over.');
      await d.look({ x: 15, y: 4 }, 0.6, { acting: 'broken-wave' });
      await d.say(null, 'By the train, a passenger in red headphones starts to wave. The hand drops halfway up. Starts again.');
      await d.look(crank, 0.58);
      const atGate = { ...DENISE, acting: 'at-the-gate' as const };
      const c = await d.choose(atGate, 'You see them too? The one who keeps waving?', [
        ...only(w.has('phone'), { id: 'phone', text: 'Is this yours?', why: 'Show her the black glass from Thornwood' }),
        { id: 'yes', text: 'I see them. Where are we?' }, { id: 'calm', text: 'You’ve been alone down here a while. Tell us what happened.', check: { skill: 'diplomacy', dc: 14 } }, { id: 'heal', text: 'You’re bleeding. Sit down.', check: { skill: 'medicine', dc: 14 } },
      ]);
      if (c.id === 'phone') {
        await d.look(crank, 0.58, { acting: 'chip' });
        await d.say(null, 'She reads the glass. Her thumb finds a chip in the edge without looking.');
        w.flag('marcus'); w.flag('denise-trusts');
        await d.say({ ...DENISE, acting: 'plate-message' }, 'That’s my phone. “Save me a plate.” My brother Marcus sent that at eight forty-seven. I was so mad at him. He’s always late.', 'I did save him a plate. It’s in the microwave. He’ll say I put too much salt in it. Where did you get this?');
        await d.look(crank, 0.58, { acting: 'lend-phone' });
        await d.say(null, 'You tell her about the stairs under Thornwood. She gives you back the phone. “Hang on to it. I need both hands for this gate.”');
      } else if (c.passed) {
        w.flag('denise-trusts');
        await d.say(atGate, c.id === 'heal' ? 'That’s better. I can bend my fingers now. Might even get a grip on that crank.' : 'My relief was due at nine. You’re the first person who’s answered me since.');
      } else if (c.id === 'heal') await d.say(atGate, 'Ow. I need to feel those fingers. Here, let me loosen that.');
      else if (c.id === 'calm') await d.say(atGate, 'Alone? Take a look down this platform. I’d give a week’s pay for five minutes alone.');
      else await d.say(atGate, 'Farragut North. Washington, D.C. It’s Tuesday. Any of that helping?');
      await d.say(atGate, 'I let that whole crowd through this gate. Five minutes later the 8:47 pulls in again. Same people getting off. Same little wave. Third time I noticed nobody was breathing.');
      await d.look(crank, 0.58, { acting: 'empty-cup' });
      await d.say(null, 'You almost take a sip from an empty hand. Denise squints at you. “Didn’t you used to wear a—” A shoe scrapes on the platform.');
      if (!await delayAtGate(d, w)) {
        await d.look(crank, 0.58, { line: 1, at: { x: 4.84, y: 8.29 }, wide: 0.78 });
        await d.say(DENISE, 'They heard us. Watch the puddles. I put in a ticket about that pipe in October.');
        await d.look(crank, 0.58);
        await d.say({ ...DENISE, acting: 'hand-crank' }, 'This gate’s the only way upstairs. Keep them off me for six rounds while I crank it open.');
        await d.look(crank, 1);
        await battle(d, w, COMMUTERS, { kind: 'hold', rounds: 6, guard: 'foe-1' }, 'wet');
      }
      await d.crowd([station]);
      await d.look(crank);
      await d.openExit();
      await d.say({ ...DENISE, acting: 'gate-up' }, w.has('delay-used') ? 'Gate’s up. Nineteen years on this job. First time I’ve thanked a driver for being late.' : 'Gate’s up! Go, go, go. Nineteen years I’ve been telling people not to hold the doors.');
      await d.crowd([station, driver]);
      await d.showObject('trapped-riders', true);
      await d.look({ x: 8.55, y: 2.92 }, 0.5);
      await d.say(null, 'The driver runs down the platform, hammering on the windows of the last car. Someone inside hammers back.');
      w.flag('gate-raised');
      const lantern = w.tale.pack?.find(f => f.id === 'lantern'), returned = w.has('returned-lantern');
      const go = await d.choose(RAY, 'Three people still breathing in that car! This door’s jammed, and I’m staying till they’re out. Anybody got a key?', [
        { id: 'back', text: 'Go back for them. We’ll cover you.', why: 'Protect the driver for four rounds' },
        ...only(w.has('denise-trusts'), { id: 'announce', text: 'Denise, call the next train at the far end. They’ll follow your voice.', why: 'Denise trusts you · Rescue all four without a fight' }),
        ...only(!!lantern || returned, { id: 'three-shorts', text: returned ? 'The note said three short flashes. Ray, have you got a light?' : 'Three marks on the handle. Try three short flashes down the tunnel.', why: (returned ? 'Receipt' : 'Track Lantern') + ' · Rescue all four without a fight' }),
        { id: 'leave', text: 'The gate’s open now. It won’t be in five minutes. Go.' },
        ...only(w.has('cause'), { id: 'seats', text: 'Three passengers and the driver. Leave them. Four fewer to find.', why: 'Fill the train', tone: 'blood' as const }),
      ]);
      const tea = go.id === 'three-shorts';
      if (go.id === 'back' || go.id === 'announce' || tea) {
        w.judged({ maren: 2, brannoch: 1, pip: 1, fizzwick: 1, grukka: 1 });
        const call = go.id === 'announce' || tea;
        const line = call ? crowd(5, [17, 4, 1, 5], tea ? { x: 18, y: 4 } : { x: 17, y: 2 }, true).map((p, i) => ({ ...p, id: 'extra-queue-' + i })) : [];
        if (call) {
          if (tea) {
            w.flag('tea-call');
            await d.say(RAY, returned
              ? 'You’re the one who sent my lamp back? Here. Three short ones for a stranded train. My crew knows what to do.'
              : 'That’s my lamp! Hang on to it. Three short ones down the tunnel for a stranded train. My crew’ll see it.');
            await d.look(driver.at, 0.55, { acting: { lamp: true, stamp: lantern?.stamp } });
            await d.say(null, 'Three short flashes. In the dark, the squeak of a wheel. Then a voice. “Somebody bring me another sleeve of cups.”');
          } else if (w.has('delay-used')) {
            await d.say(DENISE, 'Two minutes. I can get them to the other end in two minutes.');
          } else {
            await d.say(DENISE, 'Give me a second. I’ve never told them a train was coming when it wasn’t.');
          }
          await d.cue('doors');
          await d.say(DENISE, tea
            ? 'Attention, customers. Hot tea at the far end of the platform. Please form a single line.'
            : 'Attention, customers. For the next train, please move to the far end of the platform. There’s room for everyone.');
          await d.crowd([station, driver, ...line]);
          if (tea) await d.showObject('tea-cart', true);
          await d.look({ x: 17.5, y: 5.96 }, 0.7);
          await d.say(null, tea ? 'The dead form a line. At the sight of the cups, the first man in line takes off his gloves.' : 'The dead form a line. Out of long habit they leave room for anyone who needs to get off.');
        }
        await d.look({ x: 7.65, y: 2.65 }, 0.46, { acting: call ? 'return-shoe' : 'lost-shoe' });
        await d.showObject('rescue-door', true);
        await d.showObject('trapped-riders', false);
        await d.crowd([station, driver, ...platformRiders, ...line]);
        await d.say(null, 'Denise tosses him the key. It takes a crowbar too. A woman in a green coat hops out on one foot.' + (call ? ' The driver goes back for her shoe.' : ' She leaves a red sneaker behind. The driver grabs a fire axe.'));
        await d.crowd([station, call ? driver : { ...driver, holding: { main: 'axe' } }, ...line]);
        if (call) {
          w.flag('boarding-call');
          await d.say(RAY, tea ? 'Ray Castellano. That wheel’s needed oil since the day we got the cart.' : 'Ray Castellano. That was a good call, Denise. I’ll stay and take the line.');
          await d.say(DENISE, tea ? 'Ray. Ask the man at the front what he wants.' : w.has('delay-used') ? 'Ray, they’ll be back in five minutes.' : 'Ray, there isn’t a train.');
          const at = { x: 16, y: 4 }, first = { name: 'First in line' };
          await d.crowd([station, { ...driver, at, facing: { x: 17, y: 5 } },
            ...line.map(p => ({ ...p, facing: at, ...(p.at.y === 4 && first) }))]);
          const queue = tea ? { x: 17.25, y: 4.64 } : { x: 17.35, y: 5.85 };
          const wide = tea ? 0.44 : 0.72;
          await d.look(queue, wide, { line: 1, at: queue, wide });
          await d.say({ ...RAY, to: first }, tea ? 'Sir? One to take home? Sure. I’ll double up the cups. Long way to go.' : w.has('delay-used') ? 'Then I’ve got five minutes to learn their names.' : 'Then somebody ought to be here to explain the delay.');
        } else {
          const waves = fit(LAST_CAR, w.party().length).some(c => c.round);
          await d.say(RAY, 'Ray Castellano. Normally I’d offer you a lift. Cover me till those three get up the stairs.' +
            (waves ? ' If you get a break in the crowd, wave us through. We’ll run.' : ' The kid keeps stopping to count us.'));
          await d.meet(LAST_CAR);
          await battle(d, w, LAST_CAR, { kind: 'hold', rounds: 4, guard: 'foe-0', stairs: true });
          await d.crowd([station]);
        }
        if (!w.dead('ray')) {
          w.flag('riders-saved'); w.flag('denise-trusts');
          w.did(tea ? 'Three flashes brought Ray’s tea cart. The line formed at the far end and all four got out.' : call ? 'Denise’s boarding call got all three passengers out safely. Ray stayed to look after the line.' : 'You went back for Ray and his three passengers. All four got out.');
          await d.say(DENISE, tea ? 'He remembered how his wife takes her tea. Two sugars. Ray, put a lid on that one.' : call ? 'He’s telling them where to change for the airport. Listen. They’re asking him questions.' : 'You went back. People don’t go back. I’ve got nineteen years of footage of people not going back.');
        }
      } else {
        if (go.id === 'seats') w.flag('riders-counted');
        w.board(4); w.flag('riders-lost'); w.did(go.id === 'seats' ? 'You left the driver and his three passengers to fill four seats.' : 'You left the driver and his three passengers behind.');
        w.judged(go.id === 'seats' ? { maren: w.has('maren-sum') ? -1 : -3, pip: -3, fizzwick: -2, brannoch: -1, grukka: -2 } : { maren: -1, brannoch: -1, pip: -1, fizzwick: -1 });
        await d.crowd([station]);
        await d.say(null, 'The banging follows you up the stairs. It stops about halfway.');
        await d.say(VOICE, 'Thank you for riding. Please take a seat.');
        await d.say(DENISE, 'I had the key. I kept thinking, I’ll never make it back up the stairs. I had it in my hand.');
      }
      await d.say(DENISE, w.has('denise-trusts') ? 'You’re coming up with me. Escalator’s out, obviously. There’s something over the Mall you need to see, and I’d rather not see it by myself again.' : 'Escalator’s out. It was out before this. Come on, there’s something up there you should see.');
    },
  },
  mall: {
    id: 'mall', title: 'Aboveground', place: 'The National Mall',
    lead: w => w.dead('keeper') || w.has('badge-used') || w.has('ferry-crossed') || w.has('toll-paid') || w.tale.flags.some(f => f.startsWith('paid-'))
      ? 'The toll is settled.'
      : w.has('know-dead') ? 'The Tollkeeper has your name in his book. Decide what you’re willing to pay.' : 'Catch up with Denise on the Mall.',
    async play(d, w) {
      await d.scene('mall', 'dusk');
      await d.showObject('ghost-tower', false);
      await d.look({ x: 5.2, y: -3.12 }, 2.22);
      await d.say(null, 'Sky, at last, and the right color. A lawn you could drill an army on. A white needle of stone, taller than anything in Tollgate, standing on its own reflection.');
      await d.look({ x: 5, y: 12 });
      await crossing(d, w);
      await d.say(DENISE, 'That’s the Monument. That’s supposed to be there.', 'The bell tower next to it isn’t.');
      await d.showObject('ghost-tower', true);
      await d.look({ x: 7.93, y: -4.5 }, 1.88);
      await d.cue('bell');
      await d.say(null, 'It hangs in the dusk over the far trees, faint as breath on glass, one arch and no rope. Thornwood. While you watch, it gets a little less faint.', 'The bell rings. All over the city, doors open.');
      await d.meet(answering());
      await d.look({ x: 10.1, y: 7.65 }, 0.58);
      await d.showObject('toll-door', true);
      await d.say(null, 'One of them opens at the edge of the pool, with no wall around it. What steps out wears a hat and coat ninety years out of fashion, with only bones to hang them on. He carries a ring of keys and a very long book.');
      await d.say(KEEPER, 'Bridge, road, or rail, it’s one toll. Fifty silver. Each.');
      const acolyte = w.worships('tollkeeper');
      if (acolyte) await d.say(KEEPER, `One of mine, I see, ${acolyte}. Then you know I can’t make exceptions.`);
      await d.say(null, 'He counts heads. When he gets to you, he starts over. This time he leaves you out.');
      w.flag('know-dead');
      await d.say({ ...KEEPER, acting: 'paid-already' }, `${w.you.name}. The 8:47. Boarded asleep, boarded alone. Fare paid in full.`, 'See that red line under your name? It means you’re dead. You weren’t supposed to get off.');
      const witness = reactions.find(([id]) => w.along(id));
      if (witness) await d.say({ ...as(witness[0]), acting: { atPool: witness[0] } }, witness[1]);
      if (w.tale.falls) await d.say(KEEPER, w.tale.falls === 1 ? 'It says here that you’ve died once since, and been put back. That’s untidy.' : `It says here that you’ve died ${w.tale.falls} times since, and been put back. That’s very untidy.`);
      const feel = await d.choose({ ...KEEPER, acting: 'no-pulse' }, 'Two fingers under your jaw. No pulse? Try the other side. I’ll wait.', [{ id: 'joke', text: w.has('hob') ? 'That explains the ale.' : 'I’d like to file a complaint.' }, { id: 'no', text: 'I remember my mother’s kitchen. I remember all of it.' }, { id: 'so', text: 'And yet here I am. What’s the fare?' }]);
      const passengers = w.beside.length;
      const count = passengers > 1 ? ` ${spoken(passengers)} passengers at fifty each.` : passengers ? ' One passenger. Fifty silver.' : '';
      const joke = w.has('hob') ? 'The Copper Kettle? No, that’s the ale. He waters it.' : 'I filed one myself. I keep my copy in the lining of this hat.';
      await d.say(KEEPER, feel.id === 'no' ? 'I believe you. I can still tell you which drawer my mother kept the good knives in.'
        : feel.id === 'joke' ? joke : 'For you, nothing. The woman’s on duty.' + count);
      const pip = w.along('pip') && w.bond('pip').regard >= 1 && !w.has('badge-used');
      const { fare, crew } = tollFare(w), rescue = rescueCrew(w);
      const guard = fit(answering(), passengers + 1).slice(1).at(-1);
      const advantage = guard?.round ? `Block reinforcements in round ${guard.round}` : guard ? 'Face the Tollkeeper alone' : 'Weaken the Tollkeeper';
      if (crew) {
        if (rescue) {
          await appeal(d, rescue);
          await d.say(DENISE, 'First aid and rescue. I’ve got two vacancies. Put the whole lot down as crew.');
        } else await d.say(DENISE, w.has('boarding-call') ? 'Hold on. They cleared my last car. Ray and I couldn’t have done it alone. Put them down as crew.' : 'Wait. They got my driver and three passengers out of there. Put them down as crew.');
        await d.say(KEEPER, 'That so? Crew travel on one ticket. I’ll need your signature, ma’am.');
      }
      const quote = crew ? `That brings it down from ${passengers * fare} to ${fare} silver. How will you pay?`
        : fare ? `${fare} silver. How will you pay?` : 'Just you, then. You’re paid up.';
      const c = await d.choose(KEEPER, quote, [
        ...only(w.has('ferry-pass'), { id: 'ferry', text: 'Show the night ferry pass. “Everyone here is in my care.”', why: 'Cross free with the whole party · Uses your pass' }),
        ...only(pip, { id: 'badge', text: 'Pip? You’ve gone a funny color.', why: 'Pip is holding something behind his back' }),
        ...only(w.tale.silver >= fare, { id: 'pay', text: fare ? `Pay ${fare} silver. “I want a receipt.”` : '“Then I’ll be on my way.”',
          why: fare ? `Cross without a fight · ${w.tale.silver - fare} silver left` : 'Cross free' }),
        { id: 'half', text: '“Get out of my way.” Draw your weapon.', why: w.tale.silver < fare ? `Fight · ${w.tale.silver} of ${fare} silver` : 'Fight the Tollkeeper' },
        { id: 'rite', text: 'Your shift ended ninety years ago. Go home.', why: `Fight · ${advantage} on success`, check: { skill: 'religion', dc: acolyte ? 11 : 15 } },
        ...only(w.has('knows-map'), { id: 'map', text: 'Show him where Ilyrene’s map ends. “Your line starts at Shady Grove.”', why: `Fight · ${advantage}` }),
        ...only(w.beside.length > 0, { id: 'one', text: 'I won’t pay for them all. Take one, and let the rest by.', why: 'Choose a companion to die', tone: 'blood' as const }),
      ]);
      const named = c.id === 'one' ? await nameFare(d, w) : undefined;
      if (c.id === 'pay' || named === 'pay') {
        w.flag('toll-paid');
        if (fare) {
          w.earn(-fare);
          if (crew) w.flag('crew-fare');
          if (rescue) w.flag('rescue-fare');
          w.flag('toll-receipt');
          w.did(`You paid ${fare} silver to cross the Mall. The Tollkeeper gave you a receipt.`);
          await d.say(KEEPER, 'I’ve been carrying this pad for ninety years. Nobody ever asks for a receipt.');
          if (rescue) {
            const pair = namesOf([rescue.healer, rescue.patient]);
            w.did(`${pair} got everyone across on one rescue crew ticket.`);
            await d.look({ x: 10.1, y: 7.65 }, 0.62, { acting: { rescueTicket: [firstName(rescue.healer), firstName(rescue.patient)] } });
            await d.say(null, `Denise signs. Under RESCUE CREW, ${pair} sign on the same line. The two red knots touch.`);
            await d.look({ x: 10.1, y: 7.65 }, 0.62);
          } else await d.say(null, crew ? 'He prints CREW in the space for a name. Denise signs, then takes the pencil back and adds all your names anyway.'
            : 'He counts it twice. He licks the end of a pencil, out of habit, and writes PAID IN FULL.');
        } else {
          w.did('You crossed alone on the fare you’d already paid.');
          await d.say(KEEPER, 'Mind the step. We’ve had complaints.');
        }
        await d.meet([]);
      } else if (c.id === 'ferry' || named === 'ferry') {
        await d.say(KEEPER, 'I wrote that rule. My wife used to come down to the landing with a light to walk me home.', 'First night she brought a stray dog. Second night, a little boy with no shoes. By the end of the month she was bringing half the town.');
        w.flag('ferry-crossed');
        w.did('The Tollkeeper honored the night ferry pass. Everybody crossed free.');
        await d.say(null, 'He punches a neat half-moon in the corner of the timetable. Where it asks how many, he writes EVERYONE.');
        await d.meet([]);
      } else if (c.id === 'badge') {
        w.regard('pip', 2);
        await d.say({ ...as('pip'), acting: 'on-a-nail' }, 'I was nine. It was on a nail. I thought it was treasure.');
        await d.look({ x: 10, y: 8 }, 0.5, { acting: 'between-bones' });
        await d.say(null, 'It’s a tin badge. It says RELIEF. The Tollkeeper takes it between two bones, and for a while the only sound on the whole lawn is the keys, shaking.');
        await d.say({ ...KEEPER, acting: 'nobody-came' }, 'I thought nobody came because nobody wanted to.');
        w.flag('badge-used'); w.flag('keys'); w.did('Pip gave back what he stole, and the Tollkeeper pinned the badge on you.');
        await d.look({ x: 10, y: 8 }, 0.5, { acting: 'ring-of-keys' });
        await d.say(null, 'He pins it on you, because you’re nearest. He puts the ring of keys in your hand, and closes the book, and takes off his hat. He walks into the long pool as if there were steps in it. The water doesn’t move.');
        await d.meet([]);
      } else if (named) {
        if (named === 'fight') await toll(d, w);
        else await handOver(d, w, named);
      } else {
        const short = c.id === 'map' || !!c.passed;
        if (c.id === 'map') {
          w.flag('map-checked');
          await d.look({ x: 10, y: 8 }, 0.52, { acting: 'check-route' });
          const change = guard?.round ? 'Somewhere under the grass, a door that was opening thinks better of it.'
            : guard ? 'He sends his guard to check. All the way to Shady Grove.' : 'The keys start to rattle. His hand is shaking.';
          await d.say(null, 'He takes out a folded sheet of colored lines. Ilyrene’s map, worn white at the folds. ' + change);
        }
        else if (c.passed) await d.say(KEEPER, 'Ninety. Is it.', 'Nobody came to relieve me.');
        else await d.say(KEEPER, c.passed === false ? 'I’ll go when I’m relieved.' : 'Mind the book. It’s the only copy.');
        await toll(d, w, short);
      }
      await d.showObject('toll-door', false);
      await d.crowd([{ ...DENISE, at: { x: 10, y: 10 }, facing: { x: 4, y: 14 } }]);
      if (c.id !== 'one' && w.along('ilyrene')) { await d.say(DENISE, 'That uniform’s ninety years old. This line opened in seventy-six.'); await d.say(as('ilyrene'), 'Yes. Time leaks. I have a chapter on it.'); }
      if (c.id !== 'one') await d.say(DENISE, w.has('denise-trusts') ? 'You can be dead. That’s fine. I’ve had worse on the Orange Line.' : 'I asked if you could see those people on the platform. I should’ve asked if you knew them.');
      const operator = w.has('delay-used') && w.tale.letter?.enclosure;
      const signal = operator ? `Another voice cuts in on the channel ${operator} used.` : 'The radio on her vest clears its throat.';
      await d.say(null, `${signal} “Anybody. This is Georgetown. There’s a door open on M Street, and there’s a whole TOWN coming out of it.”`);
      await d.say(DENISE, 'Georgetown? We don’t have a stop there. I’ll get my people under cover. You look like you need to sit down. Do you people have somewhere you sit down?');
    },
  },
  street: {
    id: 'street', title: 'M Street', place: 'Georgetown, Washington, D.C.',
    lead: w => w.has('street-peace') || w.has('street-blood') || w.dead('vane')
      ? 'Return to Farragut North for the last train.' : 'Tollgate and Georgetown now share a street. Find out why the Wardens are here.',
    async play(d, w) {
      await d.scene('georgetown', 'dusk');
      const nettle = w.has('goblin-friends') && !w.dead('nettle');
      const hob = { ...HOB, id: 'extra-hob', at: { x: 10, y: 8 }, facing: { x: 10, y: 2 } };
      const carol = { ...CAROL, id: 'extra-carol', holding: permit, at: { x: 11, y: 4 }, facing: { x: 10, y: 10 } };
      const residents = crowd(9, [9, 1, 9, 3], { x: 9, y: 8 });
      await d.crowd([
        hob, carol, ...(w.has('aldis') || w.has('house-path') ? [{ ...archer, id: 'extra-aldis', at: { x: 10, y: 6 }, holding: { main: 'bow' } }] : []),
        ...(nettle ? [{ ...NETTLE, at: { x: 9, y: 9 }, facing: { x: 6, y: 7 } }] : []),
        ...crowd(8, [3, 10, 9, 3], { x: 8, y: 6 }),
        { ...girl, id: 'extra-rake', at: { x: 13, y: 3 }, facing: { x: 9, y: 8 } },
        { ...mother, id: 'extra-miriam', at: { x: 13, y: 2 }, facing: { x: 9, y: 8 } },
        ...residents.filter(p => p.at.x !== 13 || p.at.y < 2).slice(0, 7),
      ]);
      await d.look({ x: 12.18, y: 7.53 }, 0.77);
      const cause = () => w.has('cause');
      await d.say(null, 'Tollgate has come to Georgetown. All of it. A hen has just laid an egg in the back of a police car, by the sound of it. Out in the road Hob Arden counts heads, comes up one short and starts again.');
      await d.say(HOB, 'You! You’re alive! Well. You look well. The whole hill went soft, and there was a street behind the stables. Vane brought us through. She’s been very calm. I don’t like how calm she’s been.');
      await d.look({ x: 11.86, y: 4.08 }, 0.54);
      await d.say(null, 'Nobody from Georgetown has crossed the yellow line. A white-haired woman in green has come as far as the taxi. She consults a laminated sign.');
      await d.say(CAROL, 'This is a residential permit zone.');
      if (w.has('minute-returned')) {
        await d.say(null, 'You know the voice. So does the rest of the street. Somebody at the back says, “Carol, the children.”');
        await d.say(CAROL, 'I’ve just had a call from my husband. He’s dead. So I take it you’ve come a long way. I’ve got six beds on my phone tree already. How many more?');
      } else if (w.has('minute-kept')) {
        await d.say(null, 'The woman’s looking at your pocket. You put a hand over it to quiet the ticking.');
        await d.say(CAROL, 'I used to be able to hear that thing from the other end of the house.');
      }
      if (nettle) await d.say(NETTLE, 'Oi! It’s you! This road’s got BEANS in it! And look, this carriage had four shiny hats on its feet, and nobody was even wearing them! Two silver each!');
      await d.meet(WARDENS.map(warden => ({ ...warden, holding: { main: 'bow' } })));
      await d.look({ x: 15.23, y: 5.18 }, 1.04);
      const count = !w.has('own-seat') ? '' : w.full ? ' She’s going by this morning’s count. The only empty seat left is yours.'
        : w.tale.aboard ? ` She’s still using this morning’s count. ${spoken(w.seats)} seats are empty now. One of them is yours.`
        : ' One of those seats is yours.';
      await d.say(null, 'Warden Vane has lined her people up in the road, bows strung. She counts off the people on the sidewalk. At nineteen she stops.' + count);
      await d.look({ x: 15.23, y: 5.18 }, 0.48);
      await d.say({ ...VANE, acting: 'six-wardens' }, w.has('vane-truth')
        ? 'The six I told you about. I sent them down to fill six seats. I told them it was a rescue.'
        : 'The first night the bell rang, I sent six Wardens down to fill six seats. I told them it was a rescue.',
      'Coyle asked why I’d only packed enough lamp oil for the way down. I said, “You’ll be carrying people back. You’ll need both hands.”');
      await d.say({ ...VANE, acting: 'third-track' }, (w.has('vane-truth')
        ? 'Remember the two marks I left in the ale? My watchman saw three come up those stairs.'
        : 'Only two of mine came back. My watchman saw three come up those stairs.') + ' I hired Grukka to track the third. You.');
      w.earn(25);
      await d.say({ ...VANE, acting: 'other-half' }, 'I gave you that flask to see if your hand would shake. Mine did. Here’s the rest of your fifty. ' + (w.dead('keeper') || w.has('badge-used') ? 'You stopped the bell.' : 'You went down. That’s what I was paying for.'));
      await d.look({ x: 15.23, y: 5.18 }, 1.04);
      await d.say(VANE, 'If I give the order to shoot, the dead fill the train and I get my town home. The people on that sidewalk are somebody else’s to look after.');
      await chorus(d, w, { maren: 'I know that voice. That’s what I sounded like.', brannoch: 'There’s a wee girl over there with a rake.', grukka: 'She’s hunting a pen of sheep, and she wants me to call it hunting.', pip: 'That lady’s only got a sign. She’s going up against longbows with a sign.', ilyrene: 'It’s the same sum. She’s only drawn a line around who counts.' });
      if (nettle) await d.say(NETTLE, w.has('watch-relieved')
        ? 'Oi, Warden! They let the dead go home. You’d think you could do as much for the living.'
        : 'You can’t shoot THEM! They fought for OUR stairs! You can shoot them, but then YOU’VE got to do the stairs!');
      const c = await d.choose(VANE, 'You can help, or you can stand aside. I’d take it as a kindness if you did one of them quickly.', [
        ...only(w.has('house-path'), { id: 'draw-road', text: 'Give the girl with the rake the blue chalk. “Can you finish our path?”', why: 'Shelter at the Siding for both towns' }),
        ...only(w.has('ferry-pass') && !w.has('ferry-crossed') && !w.has('town-ferry'), {
          id: 'town-ferry', text: '“Hob, count heads. I’ve got a ticket for everyone in my care.”', why: 'Give Tollgate your unused ferry pass',
        }),
        ...only(w.has('pike-steps'), { id: 'lamp-oil', text: 'Set Pike’s lamp between the two lines. “How much oil, Vane?”', why: 'A message from the four who never came back · No fight' }),
        ...only(w.has('watch-whistle'), { id: 'watch', text: 'Tap twice, scrape once. “Warden Coyle, this belonged to your brother.”', why: 'The whistle from Thornwood' }),
        ...only(w.has('minute-returned'), { id: 'neighbors', text: '“Carol, start with the children. Vane, send two of yours with each family.”', why: 'Arthur’s call' }),
        { id: 'expose', text: 'Tell her Wardens what happened to the six.', check: { skill: 'intimidation', dc: w.has('vane-truth') ? 12 : 16 } },
        { id: 'talk', text: w.full && w.has('own-seat') ? '“There’s one seat left, Vane. It’s mine. Count again.”' : 'You counted to nineteen. Count again, and look at them this time.', check: { skill: 'diplomacy', dc: nettle ? 14 : 16 } },
        ...only(w.has('keys'), { id: 'keys', text: 'Hold up the Tollkeeper’s keys. “The old road’s open. Nobody has to pay for it.”', why: w.dead('keeper') ? 'You took them off him' : 'You relieved him' }),
        { id: 'stop', text: 'You’ll have to go through us.', tone: 'blood' }, { id: 'aside', text: 'Stand aside.', why: 'Let the Wardens shoot into the crowd', tone: 'blood' },
        ...only(cause(), { id: 'help', text: w.full ? 'Let her believe it. Fight beside her.' : 'She’s right. Help her finish it.', why: w.full ? 'Their deaths won’t fill another seat' : 'Fill the train', tone: 'blood' as const }),
      ]);
      if (c.id === 'draw-road') {
        w.flag('house-open');
        w.did('A girl finished the chalk path to the Siding. Her mother offered the first bed to a Warden.');
        await d.showObject('chalk-road', true);
        await d.say({ ...girl, acting: 'chalk-road', to: mother }, 'Mum. I told you somebody could see it. Come on, you have to stand inside the lines.');
        await d.look({ x: 10.3, y: 6.7 }, 0.55, { acting: 'chalk-road' });
        await d.say(null, 'She makes the blue path wider and wider, until it reaches the boots of the first archer. Through a gap in the tarmac you can see the fire at the Siding.');
        await d.say({ ...mother, acting: 'first-archer', to: ALDIS }, 'You there with the bow. You look about ready to fall down. Go on. First bed’s yours.');
        await d.say(HOB, 'I know that smell. That’s my firewood. I’ll fetch another armful.');
      }
      if (c.id === 'town-ferry') {
        await d.say(HOB, 'Count heads? Half the little ones are asleep under coats. Give me that. Where it says how many, I’ll put Tollgate.');
        await d.say(VANE, 'I’m not in your care, Hob.');
        await d.say(HOB, 'Two slices. No crusts. Jam on the side. Every morning since you took the watch. I think I know who’s in my care.');
        w.flag('town-ferry');
        w.did('You gave Hob the night ferry pass for all of Tollgate, including Vane.');
        await d.say(null, 'Hob tears off the stub for you. Down by the river, three lamps come on. A bell answers each one.');
      }
      if (c.id === 'neighbors') {
        w.flag('street-beds');
        await d.say(CAROL, 'I’ve got four on O Street if they don’t mind a dog. You with the bow, take the little one’s hand. Where’s your coat?');
        await d.say(null, 'Somebody gives him a coat. By the time Vane finds her voice, half her archers have gone up the hill carrying children.');
      }
      if (c.id === 'watch') {
        await d.cue('knock');
        await d.showObject('coyle-whistle', true);
        await d.say(null, 'One archer steps out. You put the little whistle in his hand. His thumb covers one name exactly.');
        await d.showObject('coyle-whistle', false);
        await d.look({ x: 15.23, y: 5.18 }, 0.36);
        await d.say({ ...COYLE, to: VANE }, 'We shared it. Couldn’t afford two. That crooked Y’s mine. He made me laugh just as I struck it.', 'Vane. You told me he went down there to save people. These are people.');
        await d.look({ x: 15.23, y: 5.18 }, 0.81);
        await d.cue('watch');
        await d.showObject('lowered-bows', true);
        await d.say(null, 'He blows a long, ragged note. One by one the Wardens lower their bows. End of watch.');
        w.flag('watch-returned');
        w.did('You gave Coyle his brother’s whistle. He called the end of the watch on M Street.');
      }
      if (c.id === 'lamp-oil') await returnLamp(d, w);
      const swayed = c.id === 'lamp-oil' || c.id === 'draw-road' || c.id === 'town-ferry' || c.id === 'watch' || c.id === 'neighbors' || c.id === 'keys' || (!!c.passed && (await persuade(d, w, c.id)));
      if (swayed) {
        if (c.id === 'keys') w.flag('street-keys');
        if (c.id !== 'watch') await d.showObject('lowered-bows', true);
        await d.look({ x: 15.23, y: 5.18 }, 1.04);
        w.flag('street-peace'); w.judged({ maren: 2, brannoch: 2, pip: 1, fizzwick: 1, grukka: 1, ilyrene: 1 }); w.did('Nobody died on M Street.');
        await d.say(null, c.id === 'keys' ? 'The keys ring, just once, in the cold air. Every head on both sides of the street turns to look, as if they’d each heard their own front door.' : 'She takes the arrow off the string. It’s a small sound, and the whole street hears it.');
        await d.say(VANE, 'I’m so tired. Is somebody else going to do it now? Is that what’s happening?');
        await d.say({ ...HOB, to: CAROL, acting: 'roll-it-out' }, 'First thing, Warden, you sit down. I’ve rolled this barrel through two worlds and I mean to get a drink out of it.');
        await d.say({ ...CAROL, to: HOB, acting: 'permit-for-that' }, 'Do you have a permit for that? Oh, give me a minute. I’ll get some glasses.');
      } else if (c.id === 'aside') {
        w.board(6); w.flag('street-blood'); w.flag('stood-aside'); w.judged({ maren: -4, brannoch: -3, pip: -3, fizzwick: -2, grukka: -2, ilyrene: -1 }); w.did('You stood aside on M Street.');
        await d.say(null, 'It’s quick. The first volley goes high. The second doesn’t.', 'Then somebody drives a police car into the line, and after that there’s nobody who’s only on one side of it.');
        await d.say(VANE, 'Six. That’s all that stood still for it.');
      } else if (c.id === 'help') {
        const alreadyFull = w.full;
        await d.meet(WATCH);
        await d.say(CAROL, 'Carol Whitlock. Forty years on this block. I’ve buried a husband out of that house, and I’ve seen off two hotels, and I’m not moving for you.');
        await d.say({ name: 'Neighborhood watch captain' }, 'Ma’am, get behind the car. Ma’am. Carol. Please.');
        await d.say(VANE, 'Don’t let them talk. It’s worse if they talk.');
        await battle(d, w, WATCH, { kind: 'leader', id: 'foe-0' });
        w.flag('street-blood'); w.did(alreadyFull ? 'You fought beside Vane on M Street knowing the train had no seats left for the dead.' : 'You fought beside Vane on M Street, to fill the train.');
        await d.crowd([{ ...CAROL, seated: 'curb', at: carol.at, facing: carol.facing }, archer]);
        await d.showObject('dropped-permit', true);
        await d.look({ x: 11.54, y: 4.64 }, 0.46);
        await d.say(null, 'The sign is lying in the road. Its owner is sitting on the curb behind it, unhurt, with her hands in her lap. There are others in the doorways. They’ve stopped running. There’s nowhere they haven’t tried.');
        if (!w.full) {
          const left = w.seats - 1, more = await d.choose(VOICE, `${w.seats} empty seats. One is held.`, [
            { id: 'all', text: `${spoken(left)} more. Do it yourself, and learn every name first.`, tone: 'blood' }, { id: 'enough', text: 'That’s enough. That’s enough for tonight.' },
          ]);
          if (more.id === 'all') await byName(d, w);
        }
      } else {
        if (c.passed !== undefined) await d.say(VANE, 'You’re very good. I wish you’d been there when I sent the six.');
        if (c.passed) await d.say(null, 'Warden Tam lays his bow down on the curb and walks away up the hill, and nobody calls him back.');
        await d.say(null, 'Somebody’s first arrow goes through the tank of a parked car. What runs out of it finds its way downhill, across the street, between you and them.');
        await battle(d, w, c.passed ? WARDENS.slice(0, -1) : WARDENS, { kind: 'leader', id: 'foe-0' }, 'oil');
        w.bury('vane'); w.judged({ maren: 1, pip: 1, grukka: 1 }); w.did('You killed Warden Vane on M Street, and the street lived.');
        await d.crowd([hob, { ...carol, at: { x: 11, y: 6 } }, archer]);
        await d.look({ x: 11, y: 6 }, 0.72);
        await d.say(null, 'A Warden puts his bow down in the road. He doesn’t seem to know what his hands are for. A woman in a quilted vest crosses the street and gives him a bottle of water.');
        await d.say(HOB, 'She pulled this town through three winters. I want somebody to know that. I’m not saying it changes it.');
      }
      if (w.has('dance-card')) await tuesday(d, w);
      if (w.has('aldis') && !w.has('street-blood')) { await d.say(null, 'One of the Wardens is staring at you. He’s about eighteen. He’s got his bow in one hand and he’s forgotten it.'); await d.say(ALDIS, 'It’s you. It’s YOU. You shoved me under the gate. You haven’t got a day older. I always said that it was an angel, and people said, what sort of angel shoves you?'); }
      await mutiny(d, w);
      if (!w.has('street-blood')) {
        await d.departures('LAST TRAIN');
        await d.look({ x: 13.31, y: 2.31 }, 0.52);
      }
      await d.cue('doors');
      await d.say(null, w.has('street-blood') ? 'Down the hill a chime sounds, two notes. People on both sides of the street flinch, the same way, at the same time.' : 'Two notes, down the hill. A minute ago that post at the curb barely came up to your waist. Now it says LAST TRAIN.');
    },
  },
};

async function tuesday(d: Director, w: World) {
  w.unflag('dance-card');
  if (w.has('street-blood')) {
    w.flag('dance-missed');
    w.did('You left M Street with Carol’s ticket still in your pocket.');
    return;
  }
  w.flag('dance-returned');
  w.did('You gave Carol the ticket from Arthur’s lunch tin.');
  if (!w.has('street-peace')) {
    await d.say(null, 'You give Carol the ticket from the lunch tin. She smooths it against her knee. “I taught the beginners on Tuesdays,” she says. She stays there with the Warden.');
    return;
  }
  await d.look({ x: 11, y: 4 }, 0.55, { acting: 'dance-card' });
  await d.say(null, 'You hand Carol the ticket from Arthur’s lunch tin. She runs her thumb over the two little shoes. “ADMIT TWO.”');
  const c = await d.choose(CAROL, 'He drew those the night he broke my little toe. I led from then on. Who wants a lesson?', [
    { id: 'dance-you', text: '“I do. Which foot?”' },
    { id: 'dance-hob', text: '“Hob, I think she’s looking at you.”' },
    { id: 'dance-skip', text: 'Give her a minute to herself.' },
  ]);
  if (c.id === 'dance-skip') {
    await d.say(null, 'She slips the ticket into her coat. For a minute she stands there with her hand in the pocket.');
    return;
  }
  const hob = c.id === 'dance-hob', lesson = hob ? 'dance-hob' : 'dance-you';
  w.flag(lesson);
  w.did(hob ? 'Carol taught Hob to dance on M Street.' : 'Carol taught you to dance on M Street.');
  await d.look({ x: 10.3, y: 6.7 }, 0.55, { acting: lesson });
  await d.say(null, 'Carol steps out to the yellow line. “Heel. Toe. Kick. Good. Now the other foot.”', hob
    ? 'The first time through, Hob watches his boots. The second time he watches Carol. The third time he gets it right.'
    : 'You miss the kick. Carol misses it with you. “Arthur thought it took me six months to learn this one.”');
}

/** Vane has heard the argument. Now she wants to know what you'd do instead, and what you've already done is the best answer. */
async function persuade(d: Director, w: World, how: string): Promise<boolean> {
  await d.say(null, how === 'expose' ? 'Warden Coyle’s bow comes down first. “My brother was one of the six,” he says, to nobody. Then he says it again, to her.' : 'She does it. You see her lips move. She gets as far as four, and it’s the girl with the rake, and she has to stop.');
  const c = await d.choose(VANE, 'By morning there’ll be another door. Another street. You’ve told me what I can’t do. What are you going to do?', [
    ...only(w.has('vell-spared') && !w.has('cause'), { id: 'vell', text: '“There was a man who’d counted longer than you have. He put the sheet down.”', why: 'You talked the Conductor round' }),
    ...only(w.has('riders-saved'), { id: 'riders', text: '“I went back for four people at the station. I’m going back for the rest.”', why: 'You got the riders out' }),
    { id: 'ride', text: '“I’m one of its dead. I’ll go down there tonight and end it from the inside.”', check: { skill: 'religion', dc: 14 } },
    { id: 'ask', text: '“Then ask your own people. Which of you wants to loose first?”', check: { skill: 'intimidation', dc: 14 } },
    { id: 'honest', text: '“I don’t know yet.”' },
  ]);
  if (c.id === 'vell') await d.say(VANE, 'Nine years, and he put it down. I’ve only had a month. I thought it would feel like longer.');
  if (c.id === 'riders') await d.say(VANE, 'I had four, too. I stood at the top of the stairs and listened, and I didn’t go back.');
  if (c.id === 'ride' && c.passed) await d.say(null, 'She takes off her glove and puts two fingers to your neck, the way you’d check on a soldier. She leaves them there for a long time.');
  if (c.id === 'ask' && c.passed) await d.say(null, 'Nobody does. She looks down the whole line, one face at a time, and every one of them is looking at her.');
  if (c.id === 'honest') await d.say(VANE, 'No. Well. Thank you for not lying to me.');
  return c.id === 'vell' || c.id === 'riders' || !!c.passed;
}

/** The last seats on M Street. You ask the first few to their faces. */
async function byName(d: Director, w: World) {
  const ASKED: { who: Required<Speaker>; before: string; line: string; yes: string; then: string; no: string }[] = [
    { who: ALDIS, before: w.has('aldis') ? 'He’s eighteen or so, and he’s put his bow in the gutter. He looks up, and he knows you.' : 'He’s young, and he’s put his bow in the gutter.', line: w.has('aldis') ? 'You put me under the gate. I’ve thought about your face for five years. I thought, whoever that was, they wanted me to have the rest of it.' : 'Aldis Marsh. First arrow was mine. She hadn’t even given the order. Will you write that down?', yes: '“Aldis Marsh.” Say it back to him, and do it.', then: w.has('aldis') ? 'He doesn’t shut his eyes. “Was it for this?” he says. You don’t know. You’ll never know.' : 'He nods when you say it, as if you’d spelled it right.', no: 'Leave him with it.' },
    { who: CAROL, before: 'She has put the sign across her knees, face up, so you can read it.', line: 'I’m seventy-eight. I’ve had the letter from the hospital. If you want what’s left of my time, ask me properly.', yes: 'Ask for her consent. Read her name if she gives it.', then: w.has('minute-returned') ? '“Yes. Whitlock with an H.” She folds her glasses. “If I see Arthur first, I’ll tell him you waited for an answer.”' : 'She makes you wait while she finishes a call. “The spare key’s under the pot, honey.” Then she turns to you. “Yes. Whitlock with an H.”', no: '“No, ma’am. Go inside.”' },
    { who: mother, before: 'She holds the girl with the rake behind her with one hand. You have to lean in to hear her.', line: 'Miriam. My sister’s coming for her at six. Can it wait until six?', yes: 'Wait with Miriam until six. Then read her name.', then: 'You sit on the curb. The girl shows you how the rake works. Her aunt gets there early. Miriam makes you wait until six.', no: 'Take the girl’s hand, put it in Miriam’s and walk away from both of them.' },
  ];
  let spared = 0, asked = false;
  await d.look({ x: 11, y: 4 }, 0.74);
  const facing = { x: 9, y: 7 };
  const family = [
    { ...mother, at: { x: 10, y: 4 }, facing },
    { ...girl, at: { x: 10, y: 3 }, facing },
  ];
  for (const x of ASKED) {
    if (w.seats - 1 - spared <= 0) break;
    if (x.who === CAROL) await d.showObject('dropped-permit', false);
    await d.crowd([
      ...(x.who === ALDIS ? [archer] : []),
      ...(x.who !== mother ? [{ ...CAROL, seated: 'curb' as const, ...(x.who === CAROL ? { holding: permit } : {}), at: { x: 11, y: 4 }, facing: { x: 10, y: 10 } }] : []),
      ...family,
    ]);
    await d.say(null, x.before);
    const c = await d.choose(x.who, x.line, [{ id: 'yes', text: x.yes, tone: 'blood' }, { id: 'no', text: x.no }]);
    const read = c.id === 'yes';
    if (x.who === CAROL) w.flag(read ? 'carol-read' : 'carol-spared');
    if (x.who === mother) w.flag(read ? 'miriam-read' : 'miriam-spared');
    if (read) { if (x.who === ALDIS) w.flag('aldis-dead'); asked = true; w.board(1); await d.say(null, x.then); } else spared++;
  }
  await d.crowd([]);
  const rest = w.seats - 1 - spared;
  if (rest > 0) { asked = true; w.board(rest); await d.say(null, rest === 1 ? 'The last woman asks you to use her maiden name.' : 'One man spells his twice. A woman asks you to use her maiden name. By the time you finish, the streetlights have gone out.'); }
  if (asked) {
    w.flag('street-names');
    w.did('You learned their names before you did it.');
    const register = streetNames(w.tale);
    if (register.length) await d.look({ x: 11, y: 4 }, 0.74, { acting: { register } });
    await d.say(null, 'The voice reads the names back to you. Every one correct, down to the last syllable.');
  }
  if (spared) { w.did(`You let ${spared === 1 ? 'one of them' : `${spared} of them`} go, on M Street.`); await d.say(VOICE, `${w.seats} empty seats. One is held.`); }
}

async function toll(d: Director, w: World, short = false) {
  const cast = answering(short);
  if (short) await d.meet(cast);
  await d.say(null, 'He lifts the keys and the bell answers. He lowers them and it cuts off in the middle of a note. Stop the Tollkeeper and the bell goes quiet for good.');
  await d.showObject('toll-door', false);
  await battle(d, w, cast, { kind: 'leader', id: 'foe-0' });
  w.bury('keeper'); w.did('You put down the Tollkeeper, who had been waiting for ninety years to be told that he could stop.');
  await d.say(null, 'The keys hit the ground and the coat comes down after them, empty. The hour turns over, and nothing rings. The tower is still there. It has stopped getting clearer, and it hasn’t started going away.');
  if (w.along('pip')) { w.flag('keys'); await d.say(as('pip'), 'I’ve got the keys. I didn’t take them. They were on the ground. It’s different.'); }
}

/** She said she'd be quick, and you said you'd want it to be her. */
async function oath(d: Director, w: World) {
  const who = as('grukka');
  w.unflag('grukka-oath');
  await d.say(null, 'Grukka has got round in front of you. You didn’t see her do it. She’s got the small hatchet, the one she cooks with.');
  const c = await d.choose(who, 'You asked me for something, by the fire. I said I’d be quick.', [{ id: 'still', text: 'Stand still.' }, { id: 'wait', text: 'Not yet. Let me finish it, and then you can.' }, { id: 'try', text: '“Try.”', tone: 'blood' }]);
  if (c.id === 'still') {
    w.fell(1); w.did('You stood still for Grukka, and it didn’t take.');
    await d.say(null, 'She’s quick.', 'It’s a little while ago, and you’re on your feet, and she’s looking at the hatchet.');
    await d.say(who, 'It didn’t take. I did it right, and it didn’t take.');
    await d.say(null, 'She sits down where she is. She won’t try again, and she won’t get up and come with you, and she doesn’t look at your boots.');
    w.part('grukka', 'gone'); await d.gather();
  } else if (c.id === 'wait') { w.flag('grukka-waits'); await d.say(who, 'All right. I’ll walk behind you, then. So we both know where I am.'); }
  else await turnOn(d, w, ['grukka']);
}

async function turnOn(d: Director, w: World, against: Mate[]) {
  w.muster(w.beside.filter((m) => !against.includes(m)), w.teacher);
  await d.gather();
  const cast = against.map((m) => ({ id: m, build: w.grown(buildOf(m)) }));
  await d.meet(cast);
  const result = await d.fight(cast, undefined, undefined, 'let-go');
  const { fallen, living, yielded } = result;
  // Turning on a companion costs a life. Their shared gear comes back through part().
  w.fell(result.falls); w.board(living);
  if (yielded) {
    for (const m of against) { w.part(m, 'gone'); w.did(`You let ${firstName(m)} go after the fight.`); }
    await d.say(null, 'It’s a little while ago. You see the first blow coming again. This time you stand aside.');
    await d.say(null, `“I was hoping you’d do that,” says ${firstName(against[0]!)}. It takes you a moment to realize the shaking hands are theirs.`);
    await d.gather();
    return;
  }
  for (const m of against) { const died = fallen.includes(buildOf(m).name); if (died) w.bury(m); w.part(m, died ? 'dead' : 'gone'); w.did(died ? `You killed ${firstName(m)}.` : `${firstName(m)} got away from you.`); }
  const farewell: Record<Mate, string> = {
    maren: 'You set Maren’s shield against the wall. It slides down. You set it up again.',
    brannoch: 'There’s a strand of red wool caught in the buckle of Brannoch’s pack. You have to take your gloves off to get it loose.',
    grukka: 'Grukka’s little hatchet has a nick in the edge. At supper she used to give you the piece of apple with the ridge down the middle.',
    pip: 'You find a doorknob in Pip’s pocket. You close his hand around it.',
    fizzwick: 'There’s a verse on the back of Fizzwick’s hand. Half of it has come off on yours.',
    ilyrene: 'The last page of Ilyrene’s notebook is folded twice. You leave it folded.',
  };
  const lost = against.filter(m => w.dead(m));
  await d.say(null, ...(lost.length ? lost.map(m => farewell[m]) : ['It’s very quiet. Nobody comes back for their things.']));
  await d.gather();
}

/** Companions who can't go along with it say so, and you decide what that costs. Loving you doesn't change what they saw. */
export async function mutiny(d: Director, w: World, platform = false) {
  if (!platform && !w.has('street-blood')) return;
  if (w.along('grukka') && w.has('grukka-oath')) await oath(d, w);
  const won: Partial<Record<Mate, boolean>> = { maren: w.has('maren-sum'), brannoch: w.has('brannoch-sum'), ilyrene: w.has('ily-sum') || w.bond('ilyrene').regard >= 0, grukka: w.has('grukka-waits') || w.bond('grukka').regard >= 2 };
  const love = w.beside.find((m) => m === w.sweetheart), against = MATES.filter((m) => w.along(m) && !won[m] && !w.has(`witness-${m}`));
  if (love && won[love]) await d.say(as(love), 'I’m not leaving. Don’t thank me for it. I looked at the same sum you did, and I can’t stand to think of you doing it by yourself.');
  if (!against.length) return;
  const leaving = namesOf(against);
  await d.say(null, `${leaving} ${against.length > 1 ? 'have' : 'has'} stopped walking.`);
  const LINES: Record<Mate, string> = {
    maren: platform ? 'You’ve got that look. I had it. Mine lasted four seconds. You’ve had all night.' : 'I dropped a gate because there was no time. You had time.', brannoch: 'Hessa wouldn’t sit in a seat you’d got her that way. And I’d not ask her to.', grukka: 'This isn’t a hunt.',
    pip: 'I take things. I know what taking looks like. I’ve never taken anything somebody couldn’t get another of.', fizzwick: 'I can’t rhyme this. I’ve tried. I don’t want to be able to.', ilyrene: 'I said it checked. I never said to do it.',
  };
  for (const m of against) await d.say(as(m), m === love ? 'I’d have held any door in the world for you. That’s how I know what this is.' : LINES[m]);
  const lead = love && against.includes(love) ? love : against[0]!;
  const c = await d.choose(as(lead), against.length === 1 ? 'I’m going home. Are you going to stop me?' : 'We’re going home. Are you going to stop us?', [
    { id: 'go', text: 'No. Go home.', why: `${leaving} will leave the party` },
    { id: 'why', text: 'Forty-one thousand people. Tell me the number that would be enough for you.', why: 'Ask them to stay', check: { skill: 'diplomacy', dc: 17 } },
    { id: 'stop', text: 'There are still seats.', why: `Fight ${leaving} to stop them leaving`, tone: 'blood' },
  ]);
  if (c.passed) {
    for (const m of against) { w.regard(m, -1); w.flag(`witness-${m}`); }
    await d.say(as(lead), {
      maren: 'I can’t give you a number. I can stay. If anyone asks who gave the order, they’ll hear it from me.',
      brannoch: 'I don’t know. I’ll stay and see them off. Somebody should.',
      grukka: 'I’ll stay. I’ll count the ones you leave behind.',
      pip: 'All right. I’ll stay. And if you ever leave anything out when you tell it, I’ll put it back.',
      fizzwick: 'I’ll stay. I’m learning their names. Don’t try to talk to me while I’m doing it.',
      ilyrene: 'There isn’t a number. I’ll stay and write down exactly what we did. I’ll sign it too.',
    }[lead]);
    return;
  }
  if (c.id === 'stop') { await turnOn(d, w, against); return; }
  for (const m of against) { w.part(m, 'gone'); w.did(`${firstName(m)} walked away from you ${platform ? 'at Farragut North' : 'on M Street'}.`); }
  await d.say(null, against.length === 1
    ? `${leaving} stops halfway up the ${platform ? 'stairs' : 'hill'}. You almost call out. Then the footsteps start again.`
    : `They go up the ${platform ? 'stairs' : 'hill'}. None of them looks back, and you can see them deciding not to.`);
  await d.gather();
}
