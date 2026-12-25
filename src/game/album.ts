import { JOBS, jobIds } from './jobs';
import { FINDS } from '../rules/boons';
import { owners } from './claims';
import { type Passenger, PASSENGERS, completeTrip, guests } from './passengers';
import { type Ride, STATIONS } from './run';

/** Only regular finds can be requested. Personal gifts have to change hands in person. */
export const GIFTS: Record<string, string> = {
  ...Object.fromEntries(owners.map(o => [o.gift, 'Trade with ' + o.name + ' at Union Station.'])),
  ...Object.fromEntries(Object.values(PASSENGERS).map(p => [p.gift, 'Share the ride with ' + p.name + '.'])),
  ...Object.fromEntries(jobIds.map(id => [JOBS[id].gift, 'Finish the night job “' + JOBS[id].title + '” and collect your pay.'])),
  'half-ticket': 'Take the detour at Union Station and face your double.',
};
export const COLLECTIBLES = [...FINDS, ...Object.keys(GIFTS)];
export const RIDES_KEPT = 12;

export function validAlbum(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= COLLECTIBLES.length && new Set(value).size === value.length &&
    value.every(id => COLLECTIBLES.includes(id));
}

/** Reconstruct old albums from surviving tickets. Include the original item on an exchange. */
export function albumFrom(previous: string[], rides: Ride[]): string[] {
  const known = new Set(previous);
  for (const ride of rides) {
    if (!ride.cleared) continue;
    if (ride.claim) known.add(ride.claim.item);
    for (const id of ride.finds) if (COLLECTIBLES.includes(id)) known.add(id);
  }
  return [...known];
}

/** Keep the latest ending of each passenger story, even after its ticket rolls off the logbook. */
export function postcardsFrom(rides: Ride[], previous: Passenger[]) {
  const cards = [...previous];
  for (const { cleared, passenger } of rides.toReversed()) {
    if (cleared !== STATIONS.length || !passenger || !completeTrip(passenger)) continue;
    const old = cards.findIndex(card => card.id === passenger.id && !!card.previous === !!passenger.previous);
    if (old >= 0) cards.splice(old, 1);
    cards.unshift(structuredClone(passenger));
  }
  return cards;
}

export function validPostcards(value: unknown): value is Passenger[] {
  return Array.isArray(value) && value.length <= 2 * guests.length && value.every(completeTrip) &&
    new Set(value.map(p => p.id + (p.previous ? '-return' : ''))).size === value.length;
}

export function collectRide(book: { rides: Ride[]; album: string[]; postcards: Passenger[] }, ride: Ride) {
  book.postcards = postcardsFrom([ride], book.postcards);
  const before = book.album.length;
  book.album = albumFrom(book.album, [ride]);
  book.rides = [ride, ...book.rides].slice(0, RIDES_KEPT);
  return book.album.slice(before);
}
