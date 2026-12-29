import type { Tale } from './world';

export const TRANSFERS = [
  { id: 'blue', line: 'Blue', stop: 'The Drowned Court', purpose: 'Bring back the water.' },
  { id: 'green', line: 'Green', stop: 'The Walking Orchard', purpose: 'Find the missing floor.' },
  { id: 'orange', line: 'Orange', stop: 'The Memory Works', purpose: 'Recover a stolen morning.' },
  { id: 'silver', line: 'Silver', stop: 'The Long Table', purpose: 'Get the deed to Number Six.' },
] as const;
export type Line = typeof TRANSFERS[number]['id'];

export function unpunched(t: Tale) {
  return TRANSFERS.filter(route => !t.flags.includes('punch-' + route.id));
}

export function ticketText(t: Tale) {
  const left = unpunched(t);
  const list = left.map(r => r.line).join(' · ');
  return left.length ? `6 Plover Street. ${4 - left.length} of 4 punched. Still to ride — ${list}.`
    : 'All four punched. On the back, a street map of the Unfinished City. Number Six has a blue door.';
}
