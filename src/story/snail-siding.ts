import type { Director, Speaker } from './director';
import type { World } from './world';

const stops = ['leaf', 'ticket', 'daisy'] as const;
type Stop = typeof stops[number];
export interface Crossing { red: Stop; blue: Stop }
export interface SnailShot {
  snails: Crossing;
  from?: Crossing;
  tin: boolean;
  party?: boolean;
}

const start: Crossing = { red: 'leaf', blue: 'daisy' };
export const across: Crossing = { red: 'daisy', blue: 'leaf' };
export const puddle = { x: 4, y: 10 };

export function vacancy(pair: Crossing) {
  return stops.find(stop => stop !== pair.red && stop !== pair.blue)!;
}

/** Only the empty stop can take a passenger. Moving the same snail twice undoes the move. */
export function nextPassenger(pair: Crossing) {
  if (pair.red === 'ticket') return pair.blue === 'leaf' ? 'red' : 'blue';
  if (pair.blue === 'ticket') return pair.red === 'daisy' ? 'blue' : 'red';
  return 'red';
}

export async function snailFight(d: Director, w: World, umpire: Speaker) {
  const tin = !!w.tale.pack?.some(p => p.id === 'snail');
  let pair = start, previous: Crossing | undefined, moves = 0;
  await d.look(puddle, 0.7, { acting: { snails: pair, tin } });
  await d.say(null, 'The fight so far. Two snails on a stick over a puddle. They’ve touched antennae twice. Someone’s laid a tram ticket across the middle.');
  for (;;) {
    const empty = vacancy(pair), hint = nextPassenger(pair);
    const rule = moves >= 4 ? 'Try the other snail after each move.' : 'Move one at a time.';
    const prompt = tin ? 'Your Tin Snail points to ' + (hint === 'red' ? 'Red.' : 'Blue.') : rule;
    const pick = await d.choose({ ...umpire, acting: { snails: pair, from: previous, tin } }, 'Red wants the daisy. Blue wants the leaf. ' + prompt, [
      { id: 'snail-red-' + empty, text: 'Red · ' + pair.red + ' to ' + empty },
      { id: 'snail-blue-' + empty, text: 'Blue · ' + pair.blue + ' to ' + empty },
      { id: 'snail-stop', text: 'Leave them to it' },
    ]);
    if (pick.id === 'snail-stop') {
      w.flag('snail-stop');
      return;
    }
    previous = pair;
    const rider = pick.id === 'snail-red-' + empty ? 'red' : 'blue';
    pair = { ...pair, [rider]: empty };
    moves++;
    if (pair.red !== across.red || pair.blue !== across.blue) continue;
    w.flag('snail-' + rider);
    w.flag('snail-solved');
    if (moves === 3) w.flag('snail-express');
    if (tin) w.flag('snail-conductor');
    await d.look(puddle, 0.7, { acting: { snails: pair, from: previous, tin } });
    await d.say(null, 'Both across. Two silver spirals on the back of the ticket. The crowd goes wild, very quietly, so the snails won’t go back in.');
    await d.say({ ...umpire, acting: { yardPaper: 'ticket', red: rider === 'red', express: moves === 3 } },
      (moves === 3 ? 'Three moves! That’s the record.' : 'You took them the scenic way.') + ' Keep the ticket. Nico’s opening a ticket office.');
    return;
  }
}
