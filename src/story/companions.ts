import type { Build } from '../rules/character';
import { PREMADES } from '../rules/premades';
import type { Mate } from './world';

export const buildOf = (m: Mate): Build => PREMADES.find((b) => b.id === m)!;
export const firstName = (m: Mate) => buildOf(m).name.split(' ')[0]!;
const list = new Intl.ListFormat('en');
export const namesOf = (mates: readonly Mate[]) => list.format(mates.map(firstName));
