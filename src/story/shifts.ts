import { roofs } from './high-road';
import type { Chapter } from './director';
import { laundry } from './suds';
import { KAVI, LUZ } from './market';
import { ALBA, CITY_ACT, here } from './number-six';
import { exchange } from './exchange';
import type { World } from './world';

export const SHIFTS = [
  { id: 'laundry', name: 'Alba · Clear the laundry', aim: 'Open thirty flats for the families.' },
  { id: 'roofs', name: 'Kavi · Test the high road', aim: 'Route the train over the houses.' },
  { id: 'exchange', name: 'Luz · Call the train', aim: 'Give the missing passengers a voice.' },
] as const;
export type Shift = typeof SHIFTS[number]['id'];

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
    await d.scene('market', i ? 'dusk' : 'day', {
      marks: [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }],
    });
    const available = remaining(w);
    const staff = { laundry: here(ALBA, 'alba', 10, 9, 9, 10), roofs: here(KAVI, 'kavi', 6, 8, 9, 10), exchange: here(LUZ, 'luz', 10, 7, 9, 10) };
    await d.crowd(available.map(j => staff[j.id]));
    const completed = SHIFTS.find(job => w.has('shift-' + job.id));
    await d.look({ x: 9.2, y: 8.5 }, 0.95, { acting: { shiftBoard: completed?.id ?? null } });
    await d.say(null, i ? 'You make it back with two minutes to change your shoes. Somebody has put a line through the first job.'
      : 'Three luggage tags hang from the board. Take one to the person named on it. You’ll earn ten silver for the shift.');
    const pick = await d.choose(null, i ? 'One shift left. Which plan goes on the ballot too?' : 'Which tag do you take first?',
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
