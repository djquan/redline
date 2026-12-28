import { roofs } from './high-road';
import type { Chapter, Director } from './director';
import { laundry } from './suds';
import { KAVI, LUZ } from './market';
import { ALBA, CITY_ACT, here } from './number-six';
import { as, only } from './people';
import type { World } from './world';

export const SHIFTS = [
  { id: 'laundry', name: 'Alba · Clear the laundry', aim: 'Find thirty families somewhere to live.' },
  { id: 'roofs', name: 'Kavi · Test the high road', aim: 'Keep the train away from Plover Street.' },
  { id: 'exchange', name: 'Luz · Call the train', aim: 'Give the missing passengers a voice.' },
] as const;

export function remaining(w: World) {
  return SHIFTS.filter(job => !w.has('shift-' + job.id));
}

export const MAY = { name: 'May Flowers · on the phone', look: { ...LUZ.look, skin: '#653924', hair: '#c4c9bb', cloth: '#ba6239', features: ['glasses' as const] } };

async function exchange(d: Director, w: World) {
  await d.scene('exchange', 'night');
  const luz = here(LUZ, 'luz', 8, 2, 9, 1);
  await d.crowd([luz]);
  await d.look({ x: 9.2, y: 2 }, 0.94);
  await d.say(null, 'The Telephone Exchange. Every receiver is off the hook. A light on the board flashes three times, then once, then four times.');
  await d.say(LUZ, 'We hear the word “please” and the call cuts out. The switchboard lights up like that all the way to the end of the line.');
  if (w.has('clock-read')) await d.say(LUZ, 'I tried the connection on Sylvie’s clock. Eighty-three names in the third car. Our caller’s the first one.');
  const listen = await d.roam([
    { id: 'cord', label: 'Trace the patch cord', at: { x: 8, y: 0 }, height: 3.4 },
    { id: 'book', label: 'Read the call book', at: { x: 9, y: 6 } },
    { id: 'receiver', label: 'Take a receiver', at: { x: 1, y: 7 }, purpose: 'lead', height: 2.8 },
  ]);
  if (listen === 'cord') await d.say(null, 'The cord starts at a sign marked CAR, passes through ROW, and ends at SEAT. Three flashes. One. Four.');
  if (listen === 'book') {
    w.flag('flowers-book');
    await d.say(null, 'The first entry for Car Three. “Flowers, May. Aisle seat, front row, fourth from the door. Please keep her case upright.”');
  }
  const dial = await d.choose(LUZ, 'What number are you trying?', [
    { id: '341', text: '3 · 4 · 1' }, { id: '314', text: '3 · 1 · 4' }, { id: '413', text: '4 · 1 · 3' },
    ...only(w.along('fizzwick'), { id: 'play', text: 'Fizzwick, play the rhythm back to her.' }),
    { id: 'all', text: 'Ring the whole car.' },
  ]);
  if (dial.id === 'play') {
    await d.say(as('fizzwick'), 'Three, one, four. Lovely time for a waltz, provided you’ve got a limp.');
    w.regard('fizzwick', 1);
  } else if (dial.id !== '314') {
    await d.say(null, dial.id === 'all' ? 'Eighty-three receivers come off their hooks at once. It sounds like a great flock of birds taking flight.'
      : 'A man answers. You hear him call, “It’s for the lady with the jars.” The phone passes from hand to hand.');
    w.flag('party-line');
  }
  await d.say(MAY, '…please.');
  await d.say(LUZ, 'Hello? Can you hear me?');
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
    await d.say(null, 'You tape the receiver to the switchboard. On the other end, May takes the first vote. Somebody asks her to count the baby.');
  } else if (word.id === 'break') {
    w.flag('cut-cars');
    await d.say(MAY, 'I’ll ask. You’ll have to send somebody after the rest. Six jars in my case. Five full of soil. My husband’s in the other one.');
  } else {
    w.flag('flowers-witness');
    await d.say(MAY, 'Well. Some of us are carrying the last things there are of the places we came from. I’ve got six jars of soil. Nothing else will grow our tomatoes.');
  }
  await d.say(LUZ, 'I’m going to sit here for a bit. She’s put the receiver down by the window. You can hear them all breathing.');
  w.did(w.has('live-witness') ? 'Luz patched the whole train through to the hearing.' : 'May Flowers will speak for the train at the hearing.');
}

const work = { laundry, roofs, exchange };

export const CITY_JOBS: Chapter[] = ['One Hour on the Clock', 'The Second Shift'].map((title, i) => ({
  id: 'shift-' + (i + 1), title, place: CITY_ACT,
  lead(_w, scene) {
    if (scene === 'market') return i ? 'Pick one last job before the hearing.' : 'You have time for two jobs. Choose the first.';
    return SHIFTS.find(s => s.id === scene)?.aim ?? 'Get back to Union Market before the hearing.';
  },
  async play(d, w) {
    await d.scene('market', i ? 'dusk' : 'day');
    const available = remaining(w);
    const staff = { laundry: here(ALBA, 'alba', 11, 9, 9, 8), roofs: here(KAVI, 'kavi', 8, 8, 10, 8), exchange: here(LUZ, 'luz', 10, 7, 9, 8) };
    await d.crowd(available.map(j => staff[j.id]));
    await d.look({ x: 9.2, y: 8.5 }, 0.95);
    await d.say(null, i ? 'You make it back with two minutes to change your shoes. Somebody has put a line through the first job.'
      : 'The names of the people who need help are written on luggage tags. Each tag is worth ten silver.');
    const pick = await d.choose(null, i ? 'One shift left. The other job will have to wait.' : 'Which tag do you take first?',
      available.map(j => ({ id: j.id, text: j.name, why: j.aim })));
    const job = available.find(j => j.id === pick.id)!;
    await work[job.id](d, w);
    w.flag('shift-' + job.id);
    w.earn(10);
    if (i) {
      await d.say(null, 'The lamps along the street come on. The hearing starts in ten minutes.');
      w.grow(await d.grow());
    } else await d.say(null, 'A punch through the tag. Ten silver in your palm. One more shift before dark.');
  },
}));
