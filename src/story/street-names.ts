import type { Tale } from './world';

export type Neighbor = 'aldis' | 'carol' | 'miriam';
export interface StreetName { id: Neighbor; name: string; note?: string }

/** Only the people whose names the player actually read. A place on the
 * street or a conversation with the party doesn't put someone on the train. */
export function streetNames(tale: Tale) {
  const has = (id: string) => tale.flags.includes(id);
  const names: StreetName[] = [];
  const add = (id: Neighbor, name: string, note: string) => {
    names.push({ id, name, ...(has('street-margins') && { note }) });
  };
  if (has('aldis-dead')) add('aldis', 'Aldis Marsh', has('aldis') ? 'I was an uncle. Twice.' : 'I fired the first arrow.');
  if (has('carol-read')) add('carol', 'Carol Whitlock', 'I said yes.');
  if (has('miriam-read')) add('miriam', 'Miriam', 'I had until six.');
  return names;
}
