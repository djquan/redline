export const SERVICES = {
  calls: { name: 'The Night Window', note: 'Twenty calls home each evening. Three minutes in a blue booth with the curtain drawn.' },
  post: { name: 'The Letter Train', note: 'A hundred letters every evening. The wire carries the handwriting as well as the words.' },
  radio: { name: 'Radio Plover', note: 'One hour on the station speakers every evening. Anybody can listen. A different host each night.' },
} as const;
export type Service = keyof typeof SERVICES;
export function service(flags: readonly string[]): Service | undefined {
  return (Object.keys(SERVICES) as Service[]).find(key => flags.includes('wire-' + key));
}
