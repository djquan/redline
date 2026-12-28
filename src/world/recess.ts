export const STONES = [
  { id: 'fish', label: 'Fish', at: { x: 7, y: 8 }, chalk: '#86eaff' },
  { id: 'key', label: 'Key', at: { x: 10, y: 5 }, chalk: '#ffbd63' },
  { id: 'star', label: 'Star', at: { x: 13, y: 8 }, chalk: '#fffaa0' },
  { id: 'boot', label: 'Boot', at: { x: 10, y: 11 }, chalk: '#f291b5' },
] as const;

export const HOPS = [
  { answer: 'boot', clue: 'First stop. Take me to the one with a tongue and a heel.', tip: 'What do you pull on over a sock?' },
  { answer: 'fish', clue: 'Next stop. Find the one with scales and no pockets.', tip: 'It swims. Come on, you know this one.' },
  { answer: 'key', clue: 'Last stop. Teeth but no mouth. Turn me to get home.', tip: 'It goes in a lock.' },
] as const satisfies readonly { answer: typeof STONES[number]['id']; clue: string; tip: string }[];
