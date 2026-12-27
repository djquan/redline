import type { Tale } from './world';

export const LOCAL_STOPS = {
  bridge: 'Tollgate Bridge', hall: 'Coronation', creek: 'Two Rivers', lecture: 'Lecture Hall B', yard: 'Eckington Yard',
} as const;
export type LocalStop = keyof typeof LOCAL_STOPS;

export function requestedStop(tale: Tale) {
  return Object.entries(LOCAL_STOPS).find(([id]) => tale.flags.includes('request-' + id))?.[1];
}

/** The extra stop belongs to the ticket. Reassigning the tool cannot change a replay. */
export function requestSource(tale: Tale, left: number, visits: number) {
  if (left <= visits || requestedStop(tale)) return;
  if (tale.flags.includes('returned-punch')) return 'receipt';
  if (tale.pack?.some(f => f.id === 'punch')) return 'punch';
}
