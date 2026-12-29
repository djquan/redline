import type { FightPlan } from '../../src/game/timeline';
import { PREMADES } from '../../src/rules/premades';
import { RAY } from '../../src/story/people';

export const stairPlan: FightPlan = {
  scene: 'metro', time: 'night', seed: 7,
  goal: { kind: 'hold', rounds: 4, guard: 'foe-0', stairs: true },
  party: ['maren', 'grukka', 'pip'].map((id, i) => ({ build: PREMADES.find(b => b.id === id)!, at: { x: 2 + i, y: 9 } })),
  foes: [
    { id: 'ruffian-foe', name: RAY.name, look: RAY.look, guest: true, at: { x: 2, y: 8 }, holding: { main: 'axe' } },
    { id: 'zombie-shambler', hp: 1, at: { x: 3, y: 8 } },
    { id: 'zombie-shambler', round: 3, at: { x: 15, y: 9 } },
  ],
};
