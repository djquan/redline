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
  const fin = { ...FIN, acting: 'ward-pressure' as const };
  await d.say({ ...FIN, acting: 'snagged-hem' }, 'Hold the hem, please. Mind the gold thread. I open Parliament in half an hour. I’d rather stay here and fix the leak.');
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
    await d.say(fin, 'School choir. Sprat’s the one in the red cap. When she holds a high note my office door blows open.');
  }
  await d.say(fin, 'I diverted the water from Plover Street to drive that wheel. It pumps air to both wards. The children have gills. My mother sleeps with a tank beside her bed.');
  await d.look({ x: 12.48, y: 1.25 }, 0.44);
  await d.say(null, 'West Ward on the left. East Ward on the right. Both air gauges read half full.');
  await d.say(fin, 'Open the main to Plover Street and I can only run one pump at a time. The other ward gets ten minutes on reserve. Less if anyone talks.');
  await chorus(d, w, {
    brannoch: 'In the field tent I went to the ones who called for me first. Took me a day to learn to look for the quiet ones.',
    ilyrene: w.has('blue-breath') ? 'Those bubbles are going the wrong way. Who put a one-way valve on the sky?' : 'Your Majesty, supposing we could get the current to turn the other way?',
  }, 1);
  const tide = await d.choose(fin, 'How do we keep both wards breathing?', [
    ...only(w.has('blue-breath'), { id: 'flap', text: 'Free the flap. The choir can sing air into the pipes.', why: 'You followed the bubbles' }),
    ...only(w.has('punch-green'), { id: 'reed', text: 'Run a breathing root all the way to the surface.', why: 'Cuttings from Leon' }),
    ...only(w.has('ada-mother'), { id: 'note', text: 'Send Mrs Bell a note. We’ll turn both taps together.', why: 'Ada told you the notes came through wet' }),
    { id: 'valve', text: 'Reverse the flow at low tide.', why: 'A slip wakes the guards', check: { skill: 'crafting', dc: 18 } },
    { id: 'divers', text: 'Send divers for a new pipe. We’ll hold off the guards.', why: 'Fight · Survive three rounds' },
    { id: 'rota', text: 'Ration the air. Start with your own ward.', why: 'Each ward rations air for ten minutes' },
  ]);
  if (tide.id === 'divers' || tide.passed === false) {
    if (tide.passed === false) await d.say(null, 'The wrench slips. A gush of black water hits you in the chest. Behind it, the drowned guards come up the steps.');
    await d.say(fin, 'Give my divers three bells to lay a pipe. Stay on the stones. The guards will try to draw you into deep water.');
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
    const message = await d.choose(fin, 'Anything for her on the other side? Mind you press hard. It’s a long way to that sink.', [
      { id: 'hem-safe', text: '“Ada is safe.” Let her mum breathe too.' },
      { id: 'hem-water', text: '“Two knocks for water.” Arrange a signal in case you need the pressure on the street.' },
    ]);
    const hem = message.id === 'hem-water' ? 'hem-water' : 'hem-safe';
    w.flag(hem);
    await d.look({ x: 9.65, y: 4.1 }, 0.49, { acting: { hem } });
    await d.say(null, 'Fin feeds one end into the pipe. The current takes the rest.');
    await d.look({ x: 9.65, y: 4.1 }, 0.49, { acting: { hem: 'tap' } });
    await d.say(null, 'A long wait. Then, from the far end of the pipe, a careful quarter turn to the left.');
    if (hem === 'hem-safe') await d.say(fin, 'Listen. She’s still there. I think she’s crying.');
    else await d.say(fin, 'Feel that? She’s left the main full for you. Knock twice on any pipe on Plover Street. She’ll open it all the way.');
  } else if (tide.id === 'flap') {
    await d.look({ x: 6.35, y: 1 }, 0.54);
    await d.showObject('flap-free', true);
    await d.look({ x: 6.72, y: 1.41 }, 0.265);
    await d.cue('knock');
    w.flag('blue-rehearsal');
    await d.say(null, 'A twist of the wrench and the hinge comes free. Sprat gives the glass two knocks with a teaspoon. Nine pairs of eyes turn to her.');
    await d.say(fin, 'Two knocks means it’s your turn to conduct. She’s been carrying that spoon since September.');
    await d.say(fin, 'Who knows a song with a long chorus?');
    if (w.along('fizzwick')) await d.say(as('fizzwick'), 'Your Majesty, how long is the school day?');
  } else if (tide.id === 'reed') {
    await d.say(null, 'The root goes up quick as a startled eel. A moment later, from the mouth of the hydrant, you hear a bus braking on wet leaves.');
  }
  if (tide.id === 'rota') {
    w.flag('blue-ration');
    await d.look({ x: 12.48, y: 1.25 }, 0.44);
    await d.showObject('ward-reserve', true);
    await d.say(null, 'Fin writes her own address first. The west needle drops to reserve. For ten minutes you hear every clock across the water.');
  } else {
    w.flag('blue-air');
    w.judged({ brannoch: 1 });
    await d.say(fin, 'Oh. Listen to that. Somebody’s whistling. You have to have a little left over to whistle.');
  }
  await d.say(null, 'Fin crimps the blue ticket with her wrench. A line of clear water wells up along the crease.');
  w.did(w.has('blue-air') ? 'Both wards have air. The water is running again on Plover Street.' : 'Plover Street has water again. Fin’s wards take turns on reserve, ten minutes each.');
};

export const GREEN: Chapter['play'] = async (d, w) => {
  await d.scene('orchard', 'dusk');
  await d.showObject('six-fifteen', false);
  const gardener = { ...LEON, id: 'extra-leon' as const, at: { x: 8, y: 5 }, facing: { x: 5, y: 8 } };
  await d.crowd([gardener]);
  await d.look({ x: 7.8, y: 4.3 }, 1.08, { line: 2, at: { x: 13.5, y: 9.5 }, wide: 0.46 });
  await d.say(null, 'Green Line. The Walking Orchard.', 'A bus stop leans out of the weeds. Someone has taped a new timetable over the old one. It gives the arrival times of individual trees.');
  await d.look(gardener.at, 0.54);
  await d.say(LEON, 'Mind your toes. That’s the six-fifteen pear backing in. She’s got a wide turn.');
  await d.look({ x: 16.7, y: 1.1 }, 0.84);
  await d.showObject('pear-arrives', true);
  await d.look({ x: 15.5, y: 0.15 }, 0.71);
  await d.say(null, 'The pear feels for a parking spot with one long toe. The green sign on her trunk says “6:15.” Right on time.');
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
  const byDrawer = { x: 11, y: 4 };
  await d.look({ x: 10, y: 2 }, 0.75);
  await d.walk(gardener.id, [byDrawer]);
  await d.say(null, 'Leon stops at the foot of the seed library. It has four of them, each wearing a shoe made of green floorboards.');
  await d.look({ x: 11.6, y: 3.3 }, 0.49);
  await d.say(LEON, 'I hired a flatbed to move this place. While I was signing for the truck, the library walked half a mile.',
    'See those green shoes? That’s the kitchen floor from Six Plover Street. Give me five minutes to pull the nails.');
  const pack: Cast[] = [
    { id: 'wolf', name: 'The Orchard Hound', at: { x: 12, y: 3 }, hp: 34, look: { ...WORKER, body: 'wolf', tint: '#8f4929', features: ['collar'], scale: 1.18 } },
    { id: 'wolf', name: 'Windfall', at: { x: 13, y: 4 } }, { id: 'wolf', name: 'Bramble', round: 2 },
  ];
  await d.meet(pack);
  await d.look({ x: 12.1, y: 2.9 }, 0.74);
  await d.showObject('drawer-out', true);
  await d.say(null, 'Leon lifts one end of a board. A hound in a brass collar barks, and a drawer full of seed packets shoots open.');
  const respond = (read: boolean) => d.choose(LEON, read ? 'She’s waiting. You going to read her something?' : 'She brings me a stick, I throw it. I take a board, she brings it right back. Any ideas?', [
    read ? { id: 'read-peaches', text: 'Read Peaches the packet with the big red tomato.', why: 'Keep the pack busy while Leon works' }
      : { id: 'drawer-card', text: 'Look at the card on the drawer.', why: 'Take a closer look first' },
    ...only(w.has('ada-pear'), { id: 'stem', text: 'Plant the stem outside the library.', why: 'Ada gave you the key' }),
    ...only(w.has('punch-blue') && w.has('green-bench'), { id: 'water', text: 'Water it with the Blue ticket. Point toward home.', why: 'The inscription on the bench' }),
    ...only(w.along('grukka'), { id: 'track', text: 'Grukka, lead the pack away.', why: 'A ranger at your side' }),
    { id: 'graft', text: 'Graft a new set of feet from the roots.', check: { skill: 'nature', dc: 18 } },
    { id: 'stand', text: 'Face the pack while Leon frees the boards.', why: 'Fight the lead hound' },
    { id: 'lumber', text: 'Offer the library the bench for new shoes.', why: 'Leave the stop without a seat' },
  ]);
  let move = await respond(false);
  if (move.id === 'drawer-card') {
    await d.look({ x: 11.55, y: 2.63 }, 0.37);
    await d.say(null, 'THURSDAYS AT 6:15. READ TO A DOG. Beginners welcome. Your dog today is Peaches.',
      'The last line is in pencil. “She knows if you turn two pages at once.”');
    await d.look(byDrawer, 0.74);
    move = await respond(true);
  }
  if (move.id === 'read-peaches') {
    await d.walk(gardener.id, [{ x: 10, y: 4 }]);
    await d.regroup([byDrawer, { x: 10, y: 5 }, { x: 9, y: 4 }, { x: 9, y: 5 }]);
    await d.showObject('april-packet', false);
    await d.showObject('story-time', true);
    await d.look({ x: 11.65, y: 3.6 }, 0.55, { acting: 'read-peaches' });
    await d.say(null, '“Porchlight tomatoes. Start indoors six weeks before the last frost.” Both dogs sit down.',
      'You get all the way through the planting instructions. Peaches nudges your hand. There’s a story on the back.');
    await d.look(byDrawer, 0.55, { acting: 'porchlight-packet' });
    await d.say(null, '“My girls used to sit on the steps with the salt shaker and eat them like apples. I kept waiting for enough to put up. Never did get a jarful.”',
      'Signed, April Flowers. Two seeds left in the packet.');
    await d.say(LEON, 'Take it. Her girls used to come here to read to the dogs. One of them still owes me a book about trucks.');
    w.flag('porchlight');
    w.did('Peaches lent you two tomato seeds. Look for April Flowers’ daughters.');
  }
  await d.showObject('drawer-in', true);
  const fight = move.id === 'stand' || move.passed === false;
  if (move.id === 'track') {
    await d.walk('grukka', [{ x: 11, y: 5 }]);
    await d.say({ ...as('grukka'), to: LEON }, 'Leon, give me a stick. A good straight one. I can keep them running till dark.');
    w.regard('grukka', 1);
  }
  if (!fight) await d.meet([]);
  if (fight) {
    await d.say(LEON, move.passed === false
      ? 'There goes your graft. Get the Orchard Hound off those roots! The others will follow her.'
      : 'Just drive off the Orchard Hound, the one in the collar. The rest will follow her.');
    await d.crowd([]);
    w.afterFight(await d.fight(pack, { kind: 'leader', id: 'foe-0' }));
    await d.crowd([{ ...gardener, at: byDrawer }]);
    await d.say(LEON, 'That’s the last nail. You know, I planted a handful of pips here last year. Fellow swore they’d come up dogwood.');
    w.flag('green-hounds');
  } else if (move.id === 'read-peaches') {
    w.flag('green-library');
    await d.say(null, 'By the time you finish the second reading, Leon has the last nail out.');
  } else if (move.id === 'lumber') {
    w.flag('green-bench-gone');
    await d.showObject('green-bench', false);
    await d.say(LEON, 'I hope you’re good at writing letters. I’m going to need one for every old lady on this route.');
  } else if (move.id !== 'track') {
    await d.say(null, move.id === 'stem' ? 'You hold the thick end, just as Ada showed you. One quarter turn in the soil and every nail in the floor clicks loose.'
      : move.id === 'water' ? 'One drop from the Blue ticket on each shoe. You point toward Plover Street. All twelve boards strain at their nails.'
        : 'The graft takes. Tiny roots curl around Leon’s fingers as he eases the boards free.');
    w.flag('green-library');
  }
  await d.say({ ...LEON, acting: 'leon-board' }, 'Hang on. My dad did this on the pantry door every birthday. See that last pencil mark? “Ada. Tall enough to see out.”');
  await d.look({ x: 11.4, y: 2.87 }, 0.9);
  await d.showObject('floor-home', true);
  await d.say(null, 'You take a rubbing of the marks. Leon bites a hole in the ticket and threads a pear cutting through it. The boards start home in single file.');
  w.did('Leon returned the floor of Number Six. A cutting from the walking pear travels with your ticket.');
};
