import type { Cast } from '../rules/monster';
import type { Chapter, Speaker } from './director';
import { TRAVELLER, WORKER, as, chorus, only } from './people';

export const FIN: Required<Speaker> = {
  name: 'Fin of the Nine Locks', look: { ...TRAVELLER, hair: '#d8efe7', cloth: '#14797c', accent: '#fae9aa', features: ['braids', 'mantle', 'lock-crown'], cape: true },
};
export const LEON: Required<Speaker> = {
  name: 'Leon Moss', look: { ...WORKER, skin: '#613c2d', hair: '#daece0', cloth: '#427148', accent: '#ffb046', features: ['glasses', 'pockets'] },
};

export const BLUE: Chapter['play'] = async (d, w) => {
  await d.scene('tidecourt');
  const queen = { ...FIN, id: 'extra-fin', at: { x: 9, y: 4 }, facing: { x: 10, y: 5 }, holding: { main: 'pipe-wrench' } };
  await d.crowd([queen]);
  await d.showObject('court-train', true);
  await d.look({ x: 9.6, y: 3.3 }, 1.03);
  await d.say(null, 'Blue Line. The Drowned Court.');
  await d.look({ x: 9.92, y: 4.14 }, 0.39);
  await d.say(null, 'The Queen of the Nine Locks has a wrench in one hand and half her coronation robes caught in a red fire hydrant.');
  await d.say(FIN, 'Hold the hem, please. There. That’s better. I have to wear this to open Parliament in half an hour.');
  await d.showObject('court-train', false);
  const sound = await d.roam([
    { id: 'vent', label: 'Listen at the window', at: { x: 7, y: 1 }, height: 2.7 },
    { id: 'fin', label: 'Help the Queen', actor: queen.id, at: queen.at, height: 3.3, purpose: 'lead' },
  ]);
  if (sound === 'vent') {
    w.flag('blue-breath');
    await d.look({ x: 6.55, y: 0.84 }, 0.49);
    await d.showObject('choir-breath', true);
    await d.say(null, 'Behind the glass, ten children in two neat rows take a breath. Out come ten silver bubbles.');
    await d.showObject('flap-sticks', true);
    await d.say(null, 'The bubbles lift a brass flap at the top of the window. The flap sticks halfway. A girl in a red cap gives it a thump.');
    await d.say(FIN, 'School choir. That’s Sprat in the red cap. You should hear them do a round.');
  }
  await d.say(FIN, 'Plover Street’s water turns that wheel. It pumps air into both wards. The children have gills. My mother still needs a tank by her bed.');
  await d.look({ x: 12.48, y: 1.25 }, 0.44);
  await d.say(null, 'West Ward on the left. East Ward on the right. Both air gauges read half full.');
  await d.say(FIN, 'If I give you back your water, one ward goes on reserve. They’ll have enough air if they sit still. Talking uses it up.');
  await chorus(d, w, {
    brannoch: 'I’ve done that sum in a field tent. You go on counting it for the rest of your life.',
    ilyrene: w.has('blue-breath') ? 'Those bubbles are going the wrong way. Who put a one-way valve on the sky?' : 'Your Majesty, supposing we could get the current to turn the other way?',
  }, 1);
  const tide = await d.choose(FIN, 'How do we keep both wards breathing?', [
    ...only(w.has('blue-breath'), { id: 'flap', text: 'Free the flap. The choir can sing air into the pipes.', why: 'You followed the bubbles' }),
    ...only(w.has('punch-green'), { id: 'reed', text: 'Run a breathing root all the way to the surface.', why: 'Cuttings from Leon' }),
    ...only(w.has('ada-mother'), { id: 'note', text: 'Send Mrs Bell a note. We’ll turn both taps together.', why: 'Ada told you the notes came through wet' }),
    { id: 'valve', text: 'Reverse the flow at low tide.', why: 'A slip wakes the guards', check: { skill: 'crafting', dc: 18 } },
    { id: 'divers', text: 'Send divers for a new pipe. We’ll hold off the guards.', why: 'Fight · Survive three rounds' },
    { id: 'rota', text: 'Take turns. Put your own name on the order.', why: 'Each ward rations air for ten minutes' },
  ]);
  if (tide.id === 'divers' || tide.passed === false) {
    if (tide.passed === false) await d.say(null, 'The wrench slips. A gush of black water hits you in the chest. Behind it, the drowned guards come up the steps.');
    await d.say(FIN, 'Give my divers three bells to lay a pipe. Stay on the stones. The guards will try to draw you into deep water.');
    await d.crowd([]);
    const drowned: Cast[] = [
      { id: 'skeletal-champion', name: 'Keeper of the Sluice', hp: 24, easeBy: [1, 0] },
      { id: 'skeleton-guard', name: 'Sluice Guard' }, { id: 'sewer-ooze', name: 'Black Tide', round: 2 },
      { id: 'skeleton-guard', name: 'Sluice Guard', round: 3 },
    ];
    await d.meet(drowned);
    w.afterFight(await d.fight(drowned, { kind: 'hold', rounds: 3 }, 'wet'));
    await d.crowd([queen]);
    await d.say(null, 'On the third bell, divers break the surface. The new pipe hums beneath the flagstones. One diver salutes with his feet.');
  } else if (tide.id === 'note') {
    await d.look({ x: 9.65, y: 4.1 }, 0.49, { acting: { hem: 'hem-left' } });
    await d.say(null, 'Fin tears a strip off her hem. You write LEFT on the silk and draw an arrow.');
    const message = await d.choose(FIN, 'Anything for her on the other side? Mind you press hard. It’s a long way to that sink.', [
      { id: 'hem-safe', text: '“Ada is safe.” Let her mum breathe too.' },
      { id: 'hem-water', text: '“Two knocks for water.” Arrange a signal in case you need the pressure on the street.' },
    ]);
    const hem = message.id === 'hem-water' ? 'hem-water' : 'hem-safe';
    w.flag(hem);
    await d.look({ x: 9.65, y: 4.1 }, 0.49, { acting: { hem } });
    await d.say(null, 'Fin feeds one end into the pipe. The current takes the rest.');
    await d.look({ x: 9.65, y: 4.1 }, 0.49, { acting: { hem: 'tap' } });
    await d.say(null, 'A long wait. Then, from the far end of the pipe, a careful quarter turn to the left.');
    if (hem === 'hem-safe') await d.say(FIN, 'Listen. She’s still there. I think she’s crying.');
    else await d.say(FIN, 'Feel that? She’s left the main full for you. Knock twice on any pipe on Plover Street. She’ll open it all the way.');
  } else if (tide.id === 'flap') {
    await d.look({ x: 6.35, y: 1 }, 0.54);
    await d.showObject('flap-free', true);
    await d.look({ x: 6.72, y: 1.41 }, 0.265);
    await d.cue('knock');
    w.flag('blue-rehearsal');
    await d.say(null, 'A twist of the wrench and the hinge comes free. Sprat gives the glass two knocks with a teaspoon. Nine pairs of eyes turn to her.');
    await d.say(FIN, 'Two knocks means it’s your turn to conduct. She’s been carrying that spoon since September.');
    await d.say(FIN, 'Who knows a song with a long chorus?');
    if (w.along('fizzwick')) await d.say(as('fizzwick'), 'Your Majesty, how long is the school day?');
  } else if (tide.id === 'reed') {
    await d.say(null, 'The root goes up quick as a startled eel. A moment later, from the mouth of the hydrant, you hear a bus braking on wet leaves.');
  }
  if (tide.id === 'rota') {
    w.flag('blue-ration');
    await d.look({ x: 12.48, y: 1.25 }, 0.44);
    await d.showObject('ward-reserve', true);
    await d.say(null, 'Fin writes her own address first. The west needle drops to reserve. For ten minutes you can hear every clock across the water.');
  } else {
    w.flag('blue-air');
    w.judged({ brannoch: 1 });
    await d.say(FIN, 'Oh. Listen to that. Somebody’s whistling. You have to have a little left over to whistle.');
  }
  await d.say(null, 'Fin crimps the blue ticket with her wrench. A line of clear water wells up along the crease.');
  w.did(w.has('blue-air') ? 'Both wards have air. The water is running again on Plover Street.' : 'Plover Street has water again. Fin’s wards take turns on reserve, ten minutes each.');
};

export const GREEN: Chapter['play'] = async (d, w) => {
  await d.scene('orchard', 'dusk');
  await d.showObject('six-fifteen', false);
  const gardener = { ...LEON, id: 'extra-leon', at: { x: 8, y: 5 }, facing: { x: 5, y: 8 } };
  await d.crowd([gardener]);
  await d.look({ x: 7.8, y: 4.3 }, 1.08);
  await d.say(null, 'Green Line. The Walking Orchard.', 'A bus stop leans out of the weeds. Someone has taped a new timetable over the old one. It gives the arrival times of individual trees.');
  await d.say(LEON, 'Mind your toes. That’s the six-fifteen pear backing in. She’s got a wide turn.');
  await d.look({ x: 16.7, y: 1.1 }, 0.84);
  await d.showObject('pear-arrives', true);
  await d.look({ x: 15.5, y: 0.15 }, 0.71);
  await d.say(null, 'The pear tests the curb with one long toe. A green sign swings round on her trunk. “6:15.” Right on time.');
  const found = await d.roam([
    { id: 'bench', label: 'Read the bench', at: { x: 13, y: 9 } },
    { id: 'car', label: 'Try the car radio', at: { x: 4, y: 4 }, footprint: [{ x: 4, y: 4 }, { x: 5, y: 4 }] },
    { id: 'roots', actor: gardener.id, label: 'Follow Leon', at: gardener.at, height: 3, purpose: 'lead' },
  ]);
  if (found === 'bench') {
    w.flag('green-bench');
    await d.look({ x: 13.5, y: 9.5 }, 0.56);
    await d.say(null, 'On the underside of the seat somebody has written in marker. “If found outside Anacostia, please water thoroughly and point toward home.”');
  } else if (found === 'car') {
    w.flag('green-radio');
    await d.say(null, 'The radio plays the traffic report. The announcer is crying with laughter. “It’s a whole block now. It just ran the light at Good Hope Road.”');
    if (w.has('radio-air') || w.has('radio-line')) await d.say(null, 'You know Lou’s laugh. He’s left the microphone on again.');
    await d.say(null, 'A woman cuts in. “Send the trucks down to Plover. And could you please stop laughing? My house is on that block.”');
  }
  await d.look({ x: 10, y: 1 }, 0.75);
  await d.say(null, 'The seed library has four legs. Each foot wears a shoe made of green floorboards.');
  await d.say(LEON, 'We were going to move it on a flatbed. Got as far as taking the wheels off the truck. Then it grew legs.',
    'Those boards came out of a kitchen on Plover Street. I could get them off if it would stand still for five minutes.');
  const pack: Cast[] = [
    { id: 'wolf', name: 'The Orchard Hound', at: { x: 12, y: 3 }, hp: 34, look: { ...WORKER, body: 'wolf', tint: '#8f4929', features: ['collar'], scale: 1.18 } },
    { id: 'wolf', name: 'Windfall', at: { x: 13, y: 4 } }, { id: 'wolf', name: 'Bramble', round: 2 },
  ];
  await d.meet(pack);
  await d.look({ x: 12.1, y: 2.9 }, 0.74);
  await d.showObject('drawer-out', true);
  await d.say(null, 'A hound in a brass collar barks at the loose board. A drawer shoots open.');
  const respond = (read: boolean) => d.choose(LEON, read ? 'She’s waiting. You going to read her something?' : 'She thinks it’s a stick. In a minute the whole pack will be on it.', [
    read ? { id: 'read-peaches', text: 'Read Peaches the packet with the big red tomato.', why: 'Keep the pack busy while Leon works' }
      : { id: 'drawer-card', text: 'Look at the card on the drawer.', why: 'Take a closer look first' },
    ...only(w.has('ada-pear'), { id: 'stem', text: 'Plant the stem outside the library.', why: 'Ada gave you the key' }),
    ...only(w.has('punch-blue') && w.has('green-bench'), { id: 'water', text: 'Water it with the Blue ticket. Point toward home.', why: 'The inscription on the bench' }),
    ...only(w.along('grukka'), { id: 'track', text: 'Grukka, lead the pack away.', why: 'A ranger at your side' }),
    { id: 'graft', text: 'Graft a new set of feet from the roots.', check: { skill: 'nature', dc: 18 } },
    { id: 'stand', text: 'Face the pack while Leon frees the boards.', why: 'Drive off the lead hound' },
    { id: 'lumber', text: 'Give it the bench to walk on.', why: 'Leave the bus stop without a seat' },
  ]);
  let move = await respond(false);
  if (move.id === 'drawer-card') {
    await d.look({ x: 11.3, y: 2.84 }, 0.42);
    await d.say(null, 'THURSDAYS AT 6:15. READ TO A DOG. Beginners welcome. Your dog today is Peaches.',
      'The last line is in pencil. “She knows if you turn two pages at once.”');
    move = await respond(true);
  }
  if (move.id === 'read-peaches') {
    await d.showObject('april-packet', false);
    await d.showObject('story-time', true);
    await d.look({ x: 12.3, y: 3.05 }, 0.49);
    await d.say(null, '“Porchlight tomatoes. Start indoors six weeks before the last frost.” Both dogs sit down.',
      'You get all the way through the planting instructions. Peaches nudges your hand. There’s a story on the back.');
    await d.say(null, '“My girls used to sit on the steps with the salt shaker and eat them like apples. I kept waiting for enough to put up. Never did get a jarful.”',
      'Signed, April Flowers. Two seeds left in the packet.');
    await d.say(LEON, 'Take it. Her girls used to come here to read to the dogs. One of them still owes me a book about trucks.');
    w.flag('porchlight');
    w.did('Peaches lent you two tomato seeds. Look for April Flowers’ daughters.');
  }
  await d.showObject('drawer-in', true);
  const fight = move.id === 'stand' || move.passed === false;
  if (!fight) await d.meet([]);
  if (fight) {
    await d.say(LEON, 'That big one with the collar is calling the shots. Once she’s out of it the others will scatter.');
    await d.crowd([]);
    w.afterFight(await d.fight(pack, { kind: 'leader', id: 'foe-0' }));
    await d.crowd([gardener]);
    await d.say(LEON, 'Here. A handful of pips for your pocket. If one comes up a dogwood, you let me know.');
    w.flag('green-hounds');
  } else if (move.id === 'read-peaches') {
    w.flag('green-library');
    await d.say(null, 'By the time you finish the second reading, Leon has the last nail out.');
  } else if (move.id === 'track') {
    await d.say(as('grukka'), 'They’re following the grease on the axles. Take that rag. Run. Yes, Leon, I mean you.');
    w.regard('grukka', 1);
  } else if (move.id === 'lumber') {
    w.flag('green-bench-gone');
    await d.showObject('green-bench', false);
    await d.say(LEON, 'I hope you’re good at writing letters. I’m going to need one for every old lady on this route.');
  } else {
    await d.say(null, move.id === 'stem' ? 'The stem turns a quarter turn in the soil. You hear a bolt slide back. A little green door opens in the library wall.'
      : 'The house settles with a long wooden sigh. Upstairs, a bottle rolls the full length of a shelf and stops.');
    w.flag('green-library');
  }
  await d.say(LEON, 'Look at this. Someone’s been measuring a kid against the skirting. See that last pencil mark? She’s just passed the windowsill.');
  await d.look({ x: 11.4, y: 2.87 }, 0.9);
  await d.showObject('floor-home', true);
  await d.say(null, 'You take a rubbing of the marks. Leon bites a hole in the ticket and threads a pear cutting through it. The boards start home in single file.');
  w.did('Leon returned the floor of Number Six. A cutting from the walking pear travels with your ticket.');
};
