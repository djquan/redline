import { roofs } from './high-road';
import type { Chapter } from './director';
import { laundry } from './suds';
import { KAVI, LUZ } from './market';
import { ALBA, CITY_ACT, here } from './number-six';
import { exchange } from './exchange';
import type { World } from './world';

export const SHIFTS = [
  { id: 'laundry', name: 'Alba · Clear the laundry', aim: 'Find thirty families somewhere to live.' },
  { id: 'roofs', name: 'Kavi · Test the high road', aim: 'Keep the train away from Plover Street.' },
  { id: 'exchange', name: 'Luz · Call the train', aim: 'Give the missing passengers a voice.' },
] as const;

export function remaining(w: World) {
  return SHIFTS.filter(job => !w.has('shift-' + job.id));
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
