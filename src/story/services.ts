export const RIDER_NUMBER = '6 · 0 · 2';
export const PORTER_NUMBER = '6 · 0 · 3';

export const SERVICES = {
  calls: { name: 'The Night Window', note: 'Twenty calls home each evening. Three minutes in a blue booth with the curtain drawn.' },
  post: { name: 'The Letter Train', note: 'A hundred letters every evening. The wire carries the handwriting as well as the words.' },
  radio: { name: 'Radio Plover', note: 'One hour on the station speakers every evening. Anybody can listen. A different host each night.' },
} as const;
export type Service = keyof typeof SERVICES;
export function service(flags: readonly string[]): Service | undefined {
  return (Object.keys(SERVICES) as Service[]).find(key => flags.includes('wire-' + key));
}

export const GIFTS = {
  lantern: {
    name: 'A light in the clock', offer: 'Hang a red lantern in the window.', use: 'Guide late arrivals to the market',
    reply: 'The old hands have gone. I can hang it right in the middle. You’ll see it all the way down the line.',
    home: 'A red lantern in the round window guides people across the glass.',
  },
  quilt: {
    name: 'A bed for the night', offer: 'Leave a quilt for the next arrival.', use: 'Make a bed after the shelter shuts',
    reply: 'The floor’s warm just over the bakery. I’ll leave a lamp on. I woke up six times last night to make sure mine was still there.',
    home: 'There’s a warm place over the bakery where you can sleep till morning.',
  },
  directory: {
    name: 'Rooms and Work', offer: 'Start a book of addresses together.', use: 'Find people a job or a place to live',
    reply: 'Two columns. What you’re good at, and where you’d like to wake up. I know a woman who wants to keep bees on the roof.',
    home: 'Em keeps a book of people looking for a job or a place to live.',
  },
} as const;
export type Gift = keyof typeof GIFTS;
export function gift(flags: readonly string[]): Gift | undefined {
  return (Object.keys(GIFTS) as Gift[]).find(key => flags.includes('loft-' + key));
}
